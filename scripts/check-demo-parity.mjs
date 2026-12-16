import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const websiteRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demoRoot = join(websiteRoot, "src/demo");
const configuredAppDir = process.env.TOKENFLOW_APP_DIR ?? "../TokenFlow";
const appRoot = resolve(websiteRoot, configuredAppDir);
const appSrcRoot = join(appRoot, "src");

const syncMode = process.argv.includes("--sync");
const isolationOnly =
  process.argv.includes("--isolation-only") ||
  process.env.ALLOW_MISSING_APP_REPO === "1";

// Files under src/demo/ that intentionally differ from (or do not exist in) TokenFlow/src/.
const DEMO_OVERRIDES = new Set([
  "DemoApp.tsx",
  "components/Sidebar.tsx",
  "lib/api.ts",
  "lib/mock.ts",
  "lib/useDemoSnapshot.ts",
  "pages/About.tsx",
]);

// Files under TokenFlow/src/{components,lib,pages} excluded from the
// byte-identical parity comparison: desktop-app-only files and files the demo
// adapts locally (each must also be listed in DEMO_OVERRIDES). lib/mock.ts is
// adapted here because the website's sample numbers are marketing-specific
// (non-zero "today" stats, ~87% cache hit).
const APP_ONLY = new Set([
  "components/Sidebar.tsx",
  "lib/api.ts",
  "lib/mock.ts",
  "lib/useCoreSnapshot.ts",
  "pages/Settings.tsx",
  "pages/About.tsx",
]);

const SHARED_DIRS = ["components", "lib", "pages"];
const SHARED_ASSETS = [
  ["assets/logo-mark.png", "src/demo/assets/logo-mark.png"],
  ["assets/logo-mark.png", "src/assets/logo-mark.png"],
];

function toPosix(relPath) {
  return relPath.split(sep).join(posix.sep);
}

function* walk(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(fullPath);
    else yield fullPath;
  }
}

let failures = 0;

if (!existsSync(appSrcRoot)) {
  if (!syncMode && isolationOnly) {
    console.warn(
      `demo:check warning: TokenFlow app repo not found at ${appRoot}; running import-isolation check only.`,
    );
  } else {
    console.error(
      `demo:check failed: TokenFlow app source tree not found at ${appSrcRoot}.`,
    );
    console.error(
      "Clone siddheshgunjal/TokenFlow at ../TokenFlow or set TOKENFLOW_APP_DIR.",
    );
    process.exit(1);
  }
} else {
  const sharedRelPaths = new Set();

  for (const dir of SHARED_DIRS) {
    for (const file of walk(join(appSrcRoot, dir))) {
      const rel = toPosix(relative(appSrcRoot, file));
      if (!APP_ONLY.has(rel)) sharedRelPaths.add(rel);
    }
    for (const file of walk(join(demoRoot, dir))) {
      const rel = toPosix(relative(demoRoot, file));
      if (!DEMO_OVERRIDES.has(rel)) sharedRelPaths.add(rel);
    }
  }

  let syncedCount = 0;
  let removedCount = 0;

  for (const rel of [...sharedRelPaths].sort()) {
    const appFile = join(appSrcRoot, rel);
    const demoFile = join(demoRoot, rel);
    const demoLabel = `src/demo/${rel}`;
    const appLabel = `TokenFlow/src/${rel}`;
    const hasApp = existsSync(appFile);
    const hasDemo = existsSync(demoFile);

    if (syncMode) {
      if (hasApp) {
        if (!hasDemo || !readFileSync(appFile).equals(readFileSync(demoFile))) {
          mkdirSync(dirname(demoFile), { recursive: true });
          copyFileSync(appFile, demoFile);
          syncedCount += 1;
          console.log(`synced ${demoLabel} <- ${appLabel}`);
        }
      } else if (hasDemo) {
        rmSync(demoFile);
        removedCount += 1;
        console.log(`removed stale ${demoLabel}`);
      }
      continue;
    }

    if (!hasDemo) {
      console.error(
        `demo:check failed: ${demoLabel} is missing (expected copy of ${appLabel}).`,
      );
      failures += 1;
    } else if (!hasApp) {
      console.error(
        `demo:check failed: ${demoLabel} has no counterpart at ${appLabel}.`,
      );
      failures += 1;
    } else if (!readFileSync(appFile).equals(readFileSync(demoFile))) {
      console.error(
        `demo:check failed: ${demoLabel} differs from ${appLabel}.`,
      );
      failures += 1;
    }
  }

  for (const [appAssetRel, websiteAssetRel] of SHARED_ASSETS) {
    const appFile = join(appSrcRoot, appAssetRel);
    const websiteFile = join(websiteRoot, websiteAssetRel);
    if (!existsSync(appFile)) continue;

    if (syncMode) {
      if (
        !existsSync(websiteFile) ||
        !readFileSync(appFile).equals(readFileSync(websiteFile))
      ) {
        mkdirSync(dirname(websiteFile), { recursive: true });
        copyFileSync(appFile, websiteFile);
        syncedCount += 1;
        console.log(
          `synced ${websiteAssetRel} <- TokenFlow/src/${appAssetRel}`,
        );
      }
    } else if (
      !existsSync(websiteFile) ||
      !readFileSync(appFile).equals(readFileSync(websiteFile))
    ) {
      console.error(
        `demo:check failed: ${websiteAssetRel} differs from TokenFlow/src/${appAssetRel}.`,
      );
      failures += 1;
    }
  }

  if (!syncMode && failures > 0) {
    console.error(
      "Run `npm run demo:sync` to sync shared files from TokenFlow, preserving demo-only overrides.",
    );
  } else if (syncMode) {
    console.log(
      `demo:sync finished: ${syncedCount} file(s) updated, ${removedCount} stale file(s) removed.`,
    );
  }
}

const forbidden = ["@tauri-apps/", "src/lib/api", "src/lib/useCoreSnapshot"];
const forbiddenCoreSnapshotImport =
  /\b(?:from|import)\s*\(?["'][^"']*useCoreSnapshot["']/;
const forbiddenSource = /from\s+["'][^"']*\/src\//;

for (const file of walk(demoRoot)) {
  if (!/\.(ts|tsx)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  const label = toPosix(relative(websiteRoot, file));

  for (const token of forbidden) {
    if (text.includes(token)) {
      console.error(`demo:check failed: ${label} references ${token}.`);
      failures += 1;
    }
  }

  if (forbiddenCoreSnapshotImport.test(text)) {
    console.error(`demo:check failed: ${label} imports useCoreSnapshot.`);
    failures += 1;
  }

  if (forbiddenSource.test(text)) {
    console.error(
      `demo:check failed: ${label} imports from outside the demo tree.`,
    );
    failures += 1;
  }
}

if (failures > 0) process.exit(1);

console.log(
  "demo:check passed: ported demo files are in sync and demo imports are isolated.",
);

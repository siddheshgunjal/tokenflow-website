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
const rebaseOverrides = process.argv.includes("--rebase-overrides");
const isolationOnly =
  process.argv.includes("--isolation-only") ||
  process.env.ALLOW_MISSING_APP_REPO === "1";

if (syncMode && rebaseOverrides) {
  console.error(
    "demo:check failed: --sync and --rebase-overrides are mutually exclusive.",
  );
  process.exit(1);
}

// Files under src/demo/ that intentionally differ from (or do not exist in) TokenFlow/src/.
// Overrides that have an app counterpart are drift-tracked: scripts/demo-overrides/
// holds a baseline copy of the app file from the last reconciliation, and
// check/sync fail when the app file changes afterwards so stale overrides
// cannot slip through unnoticed.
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

// Baseline copies of the app-side counterparts of drift-tracked overrides,
// written by `demo:sync` / `demo:rebase` and compared by `demo:check`.
const overrideBaselineRoot = join(websiteRoot, "scripts", "demo-overrides");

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

// `demo:rebase` refreshes the override baselines after app changes have been
// ported into the demo overrides by hand. It only touches the baseline copies,
// so it exits before the shared-file sync/check.
if (rebaseOverrides) {
  if (!existsSync(appSrcRoot)) {
    console.error(
      `demo:rebase failed: TokenFlow app source tree not found at ${appSrcRoot}.`,
    );
    process.exit(1);
  }
  const tracked = [...DEMO_OVERRIDES]
    .filter((rel) => existsSync(join(appSrcRoot, rel)))
    .sort();
  for (const rel of tracked) {
    const baselineFile = join(overrideBaselineRoot, rel);
    mkdirSync(dirname(baselineFile), { recursive: true });
    copyFileSync(join(appSrcRoot, rel), baselineFile);
    console.log(`rebased override baseline ${rel} <- TokenFlow/src/${rel}`);
  }
  console.log(
    `demo:rebase finished: ${tracked.length} override baseline(s) updated. Reminder: port the app changes into src/demo/ first.`,
  );
  process.exit(0);
}

let failures = 0;
let overrideIssues = 0;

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

  // Drift management for demo-specific overrides. Each override that exists
  // in the app tree is compared against its baseline copy; when the app file
  // changed since the override was last reconciled, the changes must be
  // ported into src/demo/ by hand and then rebased with `demo:rebase`.
  const trackedOverrides = [...DEMO_OVERRIDES]
    .filter((rel) => existsSync(join(appSrcRoot, rel)))
    .sort();
  const tag = syncMode ? "demo:sync" : "demo:check";

  for (const rel of trackedOverrides) {
    if (!APP_ONLY.has(rel)) {
      console.error(
        `${tag} configuration error: ${rel} is listed in DEMO_OVERRIDES but not APP_ONLY; files that exist in both trees must be listed in both sets.`,
      );
      process.exit(1);
    }
  }

  for (const rel of trackedOverrides) {
    const appFile = join(appSrcRoot, rel);
    const demoFile = join(demoRoot, rel);
    const baselineFile = join(overrideBaselineRoot, rel);
    const appLabel = `TokenFlow/src/${rel}`;
    const demoLabel = `src/demo/${rel}`;

    if (!existsSync(demoFile)) {
      console.error(
        `${tag} failed: ${demoLabel} override is missing (expected a demo-specific adaptation of ${appLabel}).`,
      );
      overrideIssues += 1;
      continue;
    }

    if (syncMode && !existsSync(baselineFile)) {
      mkdirSync(dirname(baselineFile), { recursive: true });
      copyFileSync(appFile, baselineFile);
      console.log(`baselined override ${rel} <- ${appLabel}`);
      continue;
    }

    if (!existsSync(baselineFile)) {
      console.error(
        `${tag} failed: no reconciled baseline for override ${rel}; run \`npm run demo:sync\` to create it.`,
      );
      overrideIssues += 1;
      continue;
    }

    if (!readFileSync(appFile).equals(readFileSync(baselineFile))) {
      console.error(
        `${tag} failed: ${appLabel} changed since override ${rel} was last reconciled.`,
      );
      console.error(
        `  Review the app changes: diff ${toPosix(relative(websiteRoot, baselineFile))} ${toPosix(relative(websiteRoot, appFile))}`,
      );
      console.error(
        `  Port them into ${demoLabel}, then run \`npm run demo:rebase\`.`,
      );
      overrideIssues += 1;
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
  if (overrideIssues > 0) {
    console.error(
      `${tag}: ${overrideIssues} demo override issue(s) need manual reconciliation.`,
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

if (failures > 0 || overrideIssues > 0) process.exit(1);

console.log(
  "demo:check passed: ported demo files are in sync and demo imports are isolated.",
);

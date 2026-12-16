# TokenFlow Website

Public marketing website and interactive dashboard demo for [TokenFlow](https://github.com/siddheshgunjal/TokenFlow), deployed at [token-flow.xyz](https://token-flow.xyz/).

## Local Setup

Clone this repository next to `TokenFlow` so the interactive demo parity check can compare shared UI files directly:

```text
parent-dir/
├── TokenFlow/
└── tokenflow-website/
```

If `TokenFlow` lives elsewhere, set `TOKENFLOW_APP_DIR=/path/to/TokenFlow`.

```bash
npm install
npm run dev
```

## Commands

- `npm run dev` — Start Vite dev server on port 5173
- `npm run demo:check` — Verify `src/demo/` matches shared components/libs in `../TokenFlow/src/` and contains no desktop-only Tauri imports
- `npm run demo:sync` — Copy updated shared files from `../TokenFlow/src/` into `src/demo/` (preserving demo-only overrides: `DemoApp.tsx`, `components/Sidebar.tsx`, `lib/api.ts`, `lib/mock.ts`, `lib/useDemoSnapshot.ts`, `pages/About.tsx`)
- `npm run version:sync` — Refresh `src/site/releaseVersion.ts` and `src/site/releaseDownloads.ts` from `siddheshgunjal/TokenFlow` GitHub Releases
- `npm run typecheck` — Run TypeScript typecheck (`tsc --noEmit`)
- `npm run build` — Run `version:sync`, `demo:check`, `typecheck`, and `vite build`
- `npm run assets:generate` — Regenerate favicons and social preview assets from `src/assets/logo-mark.png`

## Deployment

`.github/workflows/deploy-website.yml` deploys `dist/` to GitHub Pages (`public/CNAME` -> `token-flow.xyz`) on:
- `repository_dispatch` (`tokenflow-release`) triggered from `siddheshgunjal/TokenFlow` after release assets upload (configure `WEBSITE_DISPATCH_TOKEN` in `TokenFlow` secrets with a fine-grained PAT granting `Contents: Read and write` on `tokenflow-website`)
- Scheduled sync twice a month (the 1st and 15th at 06:00 UTC)
- Manual `workflow_dispatch`

`.github/workflows/ci.yml` runs `demo:check`, `typecheck`, and the production build on pull requests to `main`.

## License

GPL-3.0-only. See [LICENSE](LICENSE).

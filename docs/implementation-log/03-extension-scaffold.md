# 03: Chrome extension scaffold (WXT)

Branch: `phase1/extension-scaffold`. Implements Step 2 of `docs/roadmap/implementation-guide.md`.

## What changed

- New workspace `apps/extension`: WXT 0.21 + React 19 + TypeScript, Manifest V3, Tailwind CSS 4 (same version as the web app).
- Entry points: `entrypoints/popup` (placeholder UI; sign-in and the save form come next) and `entrypoints/background.ts` (empty service worker, kept for F6-3).
- Manifest (`wxt.config.ts`):
  - `permissions`: `activeTab`, `scripting`, `storage`.
  - `host_permissions`: the web app's origin from `WXT_API_ORIGIN`. Development builds (`--mode development`, `pnpm dev:extension`) also get `http://localhost:3000/*`; production builds do not.
  - A production build fails if `WXT_API_ORIGIN` is missing, so it cannot silently point at localhost.
- Icons: 16/32/48/128 px, resized from the web app's 512 px icon.
- ESLint: `apps/extension/eslint.config.mjs` mirrors the web app's rules (TSDoc, type-aware promise rules) with `typescript-eslint` and `react-hooks` in place of the Next.js presets. `postinstall` runs `wxt prepare`, which generates the `.wxt/tsconfig.json` the type-aware rules need.
- Root scripts: `pnpm dev:extension`, `pnpm build:extension`; `pnpm lint` covers both apps.
- `.gitignore` / `.prettierignore`: `.output/`, `.wxt/`.

## Verified

- `pnpm install`, `pnpm lint`, `pnpm format:check`, `pnpm build` (web), `pnpm --filter extension typecheck` pass.
- `pnpm build:extension` without `WXT_API_ORIGIN` fails with a clear message; with a dummy origin it builds. The production manifest lists only that origin; a `--mode development` build adds `http://localhost:3000/*`.
- Playwright Chromium loads `.output/chrome-mv3` unpacked: the service worker registers and the popup page renders with no console errors.

## Manual steps

1. `cp apps/extension/.env.example apps/extension/.env.production` and set `WXT_API_ORIGIN` to the Vercel URL.
2. `pnpm build:extension`, then `chrome://extensions` → Developer mode → Load unpacked → `apps/extension/.output/chrome-mv3`.

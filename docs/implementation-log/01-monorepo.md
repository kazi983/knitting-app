# 01: Monorepo layout (pnpm workspaces)

Branch: `phase1/monorepo`. Implements Step 0, Option A, of `docs/roadmap/implementation-guide.md`.

## What changed

- The Next.js app moved from the repository root to `apps/web` (`src/`, `public/`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `.env.example`, Next's `AGENTS.md`). File contents are unchanged.
- npm → pnpm: `package-lock.json` was replaced by `pnpm-lock.yaml`. The lockfile was created with `pnpm import` from the npm lockfile, so every package keeps the version npm had installed.
- Root `package.json` pins `"packageManager": "pnpm@12.26.0"` and keeps only repository-wide tools (Prettier, Husky, lint-staged). Its `dev`, `build` and `start` scripts run the web app; `lint` runs every workspace.
- `pnpm-workspace.yaml` lists `apps/*` and `packages/*`.
- `.gitignore` patterns are no longer anchored to the root (`node_modules/`, `.next/`, ...), so they match inside `apps/*`.
- Prettier: `tailwindStylesheet` points at `apps/web/src/app/globals.css`.
- lint-staged: the root config runs Prettier; `apps/web/.lintstagedrc.json` (the closest config wins) also runs ESLint there. The Husky hook calls `pnpm exec lint-staged`.
- `CLAUDE.md` and `README.md` describe the new layout and pnpm commands.

## Behavior

No behavior change. The build output lists the same routes as before.

## Verified

- `pnpm install`, `pnpm lint`, `pnpm format:check`, `pnpm build` pass (with dummy `NEXT_PUBLIC_SUPABASE_*` values).

## Known issue (unchanged from npm)

`pnpm peers check` reports that `eslint-config-next`'s plugins (`eslint-plugin-import`, `-jsx-a11y`, `-react`) declare peer support up to ESLint 9 while ESLint 10 is installed. npm had the same mismatch; lint runs fine.

## Manual steps

- Vercel → Project Settings → Build and Deployment → **Root Directory** = `apps/web` before this reaches `main`. Keep "Include files outside the root directory" on (the default), because `packages/shared` will be imported later.
- Locally: delete the old root `node_modules/` and `.next/`, then run `pnpm install`. Move a root `.env.local` to `apps/web/.env.local`.

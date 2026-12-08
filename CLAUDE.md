# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

The repository is a pnpm workspaces monorepo: the Next.js web app lives in `apps/web`, the Chrome extension (WXT) in `apps/extension`, and code both use in `packages/shared` (see `docs/roadmap/implementation-guide.md`). The source of truth for scope and decisions is the Claude Doc **"Knitting App — Functional Requirements"** (draft v0.1): https://claude.ai/artifact/XjkwgCHYBYhie6mL4Wk8qL. Read it with the Claude Docs connector before planning features; feature IDs below (F1–F6, F1-2, etc.) refer to it. A repository copy lives at `docs/requirements/functional-requirements.md`.

## Commands

Use pnpm (version pinned by `packageManager` in the root `package.json`), never npm or yarn. Run these from the repository root:

- `pnpm install`: install every workspace
- `pnpm dev`: start the web app's development server
- `pnpm build`: production build of the web app
- `pnpm dev:extension` / `pnpm build:extension`: the Chrome extension (WXT); output in `apps/extension/.output/`. A production build needs `WXT_API_ORIGIN` (see `apps/extension/.env.example`)
- `pnpm lint`: ESLint in every workspace
- `pnpm format` / `pnpm format:check`: Prettier (write / check) for the whole repository

Add a dependency to the workspace that uses it, for example `pnpm --filter web add <pkg>`. There is no test runner yet. Do not assume commands that are not in a `package.json`.

## What the app is

A mobile-first web app for knitters who work from both English and Japanese patterns and videos. Knitting only (crochet is out of scope). The UI is English by default because this is a school assignment and the instructor reads English; a Japanese UI is a later Could item.

| ID  | Feature                                                               | Where it runs                             |
| --- | --------------------------------------------------------------------- | ----------------------------------------- |
| F1  | Needle size chart (mm / US / UK / Japanese, "same" vs "closest" size) | Browser only, static JSON                 |
| F2  | Yarn weight chart (Craft Yarn Council categories 0–7 as the axis)     | Browser only, static JSON                 |
| F3  | Japanese–English dictionary with fuzzy search                         | Browser only, JSON shipped with the app   |
| F4  | Row/stitch/repeat counters                                            | Browser only, IndexedDB, never synced     |
| F5  | Favorites (videos, patterns, articles)                                | Supabase, per-user                        |
| F6  | Chrome extension that saves the current page to F5 (Phase 1)          | WXT, same account and data as the web app |

## Release phases

- **Phase 0 (school assignment)**: a React front end and a backend, deployed to Vercel (hosting moved to an OVH VPS in Phase 1).
  - Login: passwordless sign-in with a 6-digit email code (Supabase Auth email OTP). Codes are sent through Gmail SMTP for now, because Supabase's built-in email service only sends to members of the Supabase team (the instructor must be able to sign in).
  - F5: create, edit, delete, card list, keyword search and filters, and a detail page (F5-1 to F5-4).
  - F1: chart, highlight on selection, data sources (F1-1, F1-2, F1-6).
  - F2: chart with guideline values and data sources (F2-1, F2-2, F2-5).
  - F3: English/Japanese and abbreviation search, partial match only (F3-1, F3-2).
  - F4: one counter with +1 / −1 stitch, Next row, and reset, saved in IndexedDB (F4-1 to F4-4).
  - API: Next.js Route Handlers `GET`/`POST /api/favorites` and `GET`/`PATCH`/`DELETE /api/favorites/[id]`, with Zod validation and an auth check.
  - PWA: installable (web app manifest and icons); F1–F4 work offline through a Serwist service worker; favorites show an offline message.
  - Not included: fuzzy search, file uploads, term requests, and the Chrome extension.
  - The `favorites` table and RLS policies are in place; the schema is in `README.md`.
- **Phase 1**: F6 Chrome extension, then F5-5 URL auto-fill. Steps are in `docs/roadmap/implementation-guide.md`.
- **Phase 2 (public MVP)**: remaining Must items of F1–F5, fuzzy search, pattern uploads, term requests with Discord notifications, a Supabase plan review, and a switch of sign-in emails from the interim Gmail SMTP to Resend with the app's own domain.
- **Phase 3**: remaining Should/Could items and future improvements.

Build only what the current phase needs.

## Architecture decisions

- **Stack**: Next.js 16 App Router (16.4.1 or later, for the October 2026 security fixes) + TypeScript, Tailwind CSS (shadcn/ui if needed), Supabase via `@supabase/ssr`, self-hosted on an OVH VPS: `apps/web` runs as a Docker container (Next.js `output: "standalone"`) started with Docker Compose. A Caddy shared by every app on the VPS (its own Compose project, `~/proxy`) owns ports 80/443 and HTTPS and reaches the app on the external `proxy` network as `yarn-ledger-web`; this repository's `compose.yaml` never adds its own Caddy or `ports:`. Deployment steps are in `docs/deploy/ovh.md`; `NEXT_PUBLIC_*` values are build args because Next.js inlines them at build time.
- **Repository layout**: pnpm workspaces monorepo with `apps/web` (Next.js), `apps/extension` (WXT, Phase 1), and `packages/shared` (`@knitting/shared`: the favorites Zod schemas and labels; more shared code such as the metadata parser goes here). Shared code ships as TypeScript source, compiled by Next.js (`transpilePackages`) and by WXT.
- **Data split**: reference data (needle chart, yarn chart, dictionary) is static JSON bundled with the app, so F1–F4 work offline. User data (favorites, term requests) lives in Supabase Postgres. Counters are the exception: device-only in IndexedDB (`idb` or Dexie), never synced.
- **Database access**: only the server (Route Handlers) talks to Supabase for favorites; the browser never holds a database key. Supabase Auth plus Row Level Security limit each user to their own rows, so user data goes through a client that carries the user's session, not the admin client that bypasses RLS.
- **Server-side work**: OGP fetching for URL auto-fill (F5-5) runs on the server, because browser requests to other sites fail on CORS. It is the Route Handler `GET /api/metadata?url=` (sign-in required). Any server fetch of a user-supplied URL must go through `safeFetch` (`apps/web/src/lib/metadata/safeFetch.ts`), which blocks SSRF: http(s) on default ports only, public addresses only (checked at connect time, redirects included), a timeout and a size limit. The HTML/oEmbed parsing rules live in `packages/shared` (`@knitting/shared/metadata`).
- **API auth**: Route Handlers get the user with `getRequestUser(request)` (`apps/web/src/lib/supabase/supabaseRequest.ts`): `Authorization: Bearer` (the Chrome extension) or the session cookies (the web app). Never add `Access-Control-Allow-Origin: *`; the extension reaches the API through its `host_permissions`.
- **Term requests (F3-5)**: no admin page. A Database Webhook on new `term_requests` rows calls an Edge Function that posts to a private Discord channel (the webhook URL is an Edge Function secret). Approved terms are added to the dictionary JSON and released with the next deploy.
- **Libraries chosen per requirement**: Serwist (PWA, production builds only), Fuse.js + WanaKana (fuzzy search with romaji/kana matching), next-intl (set up from the start with English only), React Hook Form + Zod (forms), browser-image-compression (resize to 2,000 px and convert to WebP before upload).
- **Uploads (F5-7)**: Supabase Storage. Images up to 5 MB, PDFs up to 10 MB, 50 MB per user. Files are for personal use only; there is no sharing feature.

## Domain notes

- Japanese needle sizes step in 0.3 mm and often do not match US sizes exactly, so F1 distinguishes "same size" from "closest size". Cells without a match show "—".
- Yarn weight categories do not match exactly across countries; label every F2 value as a guideline.
- Both charts show their data sources (F1-6, F2-5). Chart values must be checked against manufacturer references before implementation.
- The dictionary lists both US and UK terms where they differ (bind off / cast off, gauge / tension).
- The initial dictionary (96 terms) was drafted with AI and must be reviewed by hand before release. Its 11 categories are `stitch`, `increase`, `decrease`, `cast_on_bind_off`, `technique`, `stitch_pattern`, `garment_part`, `seaming`, `pattern_reading`, `tool`, and `yarn`.

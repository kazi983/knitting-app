# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

The repository has no code yet. The source of truth for scope and decisions is the Claude Doc **"Knitting App — Functional Requirements"** (draft v0.1): https://claude.ai/artifact/XjkwgCHYBYhie6mL4Wk8qL. Read it with the Claude Docs connector before planning features; feature IDs below (F1–F6, F1-2, etc.) refer to it. The next planned step is database design (Supabase tables and Row Level Security policies).

When the project is scaffolded, add the real build, lint, and test commands to this file. Do not assume commands that are not in `package.json`.

## What the app is

A mobile-first web app for knitters who work from both English and Japanese patterns and videos. Knitting only (crochet is out of scope). The UI is English by default because this is a school assignment and the instructor reads English; a Japanese UI is a later Could item.

| ID | Feature | Where it runs |
| --- | --- | --- |
| F1 | Needle size chart (mm / US / UK / Japanese, "same" vs "closest" size) | Browser only, static JSON |
| F2 | Yarn weight chart (Craft Yarn Council categories 0–7 as the axis) | Browser only, static JSON |
| F3 | Japanese–English dictionary with fuzzy search | Browser only, JSON shipped with the app |
| F4 | Row/stitch/repeat counters | Browser only, IndexedDB, never synced |
| F5 | Favorites (videos, patterns, articles) | Supabase, per-user |
| F6 | Chrome extension that saves the current page to F5 (Phase 2) | WXT, same account and data as the web app |

## Release phases

- **Phase 0 (school assignment, ~2 hours)**: minimal F5 (create, card list, delete) and minimal F1 (static JSON table), deployed to Vercel. No login, editing, search, detail page, or F2–F4. If time allows, the F4 counter saved in `localStorage` is the first add-on.
  - Table `favorites`: `id`, `title`, `url`, `type` (`video` / `pattern`), `notes`, `created_at`.
  - API: Next.js Route Handlers `GET`/`POST /api/favorites` and `DELETE /api/favorites/[id]`.
- **Phase 1 (public MVP)**: login and cloud storage, Must items of F1–F5, fuzzy search, PWA offline, pattern uploads, term requests with Discord notifications.
- **Phase 2**: F6 Chrome extension and F5-5 URL auto-fill.
- **Phase 3**: remaining Should/Could items and future improvements.

Build only what the current phase needs.

## Architecture decisions

- **Stack**: Next.js 16 App Router (16.4.1 or later, for the October 2026 security fixes) + TypeScript, Tailwind CSS (shadcn/ui if needed), Supabase via `@supabase/ssr`, hosted on Vercel.
- **Repository layout (planned)**: pnpm workspaces monorepo with `apps/web` (Next.js), `apps/extension` (WXT, Phase 2), and `packages/shared` (types, Supabase client, dictionary JSON).
- **Data split**: reference data (needle chart, yarn chart, dictionary) is static JSON bundled with the app, so F1–F4 work offline. User data (favorites, term requests) lives in Supabase Postgres. Counters are the exception: device-only in IndexedDB (`idb` or Dexie), never synced.
- **Database access**: in Phase 0, only the server (Route Handlers) talks to Supabase; the browser never holds a database key. From Phase 1, Supabase Auth plus Row Level Security limit each user to their own rows.
- **Server-side work**: OGP fetching for URL auto-fill must run on the server (for example a Supabase Edge Function), because browser requests to other sites fail on CORS.
- **Term requests (F3-5)**: no admin page. A Database Webhook on new `term_requests` rows calls an Edge Function that posts to a private Discord channel (the webhook URL is an Edge Function secret). Approved terms are added to the dictionary JSON and released with the next deploy.
- **Libraries chosen per requirement**: Serwist (PWA, production builds only), Fuse.js + WanaKana (fuzzy search with romaji/kana matching), next-intl (set up from the start with English only), React Hook Form + Zod (forms), browser-image-compression (resize to 2,000 px and convert to WebP before upload).
- **Uploads (F5-7)**: Supabase Storage. Images up to 5 MB, PDFs up to 10 MB, 50 MB per user. Files are for personal use only; there is no sharing feature.

## Domain notes

- Japanese needle sizes step in 0.3 mm and often do not match US sizes exactly, so F1 distinguishes "same size" from "closest size". Cells without a match show "—".
- Yarn weight categories do not match exactly across countries; label every F2 value as a guideline.
- Both charts show their data sources (F1-6, F2-5). Chart values must be checked against manufacturer references before implementation.
- The dictionary lists both US and UK terms where they differ (bind off / cast off, gauge / tension).
- The initial dictionary (96 terms, 11 categories) was drafted with AI and must be reviewed by hand before release.

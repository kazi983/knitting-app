# Knitting App — Functional Requirements

> Copy of the Claude Doc "Knitting App — Functional Requirements" (draft v0.1, rev 66, synced 2026-12-06):
> https://claude.ai/artifact/XjkwgCHYBYhie6mL4Wk8qL. The Claude Doc is the source of truth; update this copy when it changes.

## Overview and Goals

Yarn Ledger is a web app for knitters who move between English and Japanese patterns and videos. It brings four jobs into one place: converting needle and yarn standards, looking up knitting terms in both languages, counting rows and stitches, and organizing saved references. The default UI language is English, because this is a school assignment and the instructor reads English.

The scope is knitting only; crochet is out of scope. The app is public. Anyone can use F1–F4 without an account; signing in is needed only for favorites, which are stored in the cloud from day one.

This is draft v0.1. It will be updated as the open questions in the last section are resolved.

## Target Users and Use Cases

The main users are people who knit from both English and Japanese patterns and YouTube videos, including the author. The app supports English speakers reading Japanese patterns and Japanese speakers reading English patterns.

- An English pattern says "US 7 needles" and the user wants the matching Japanese needle size
- A Japanese pattern says "8号" and "並太" and the user wants the US needle size and yarn weight
- The user wants the meaning and translation of an abbreviation (k2tog, ssk) or a Japanese term (such as 右上2目一度)
- With both hands busy, the user wants to count rows or pattern repeats
- The user wants to save favorite videos and patterns and find them again later

## Feature List

The five web app features are Must for the MVP; the Chrome extension follows in a later phase. Priorities use three levels: Must (required for the MVP), Should (wanted soon), and Could (if time allows).

| ID  | Feature                              | Summary                                                      | Priority |
| --- | ------------------------------------ | ------------------------------------------------------------ | -------- |
| F1  | Needle size chart                    | Show and convert sizes across mm, US, UK, and Japanese       | Must     |
| F2  | Yarn weight chart                    | Match US, UK, and Japanese yarn weight names with guidelines | Must     |
| F3  | Japanese–English knitting dictionary | Look up terms and abbreviations with translations            | Must     |
| F4  | Counter                              | Count rows, stitches, and pattern repeats                    | Must     |
| F5  | Favorites                            | Save, edit, and view videos and patterns                     | Must     |
| F6  | Chrome extension                     | Save the current page to F5 in one click                     | Should   |

## F1 Needle Size Chart

One chart shows US, UK (old sizes), and Japanese sizes against millimeters. Japanese sizes step in 0.3 mm and often do not match US sizes exactly, so the chart separates "same size" from "closest size".

| ID   | Requirement                                                                                                                        | Priority |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- | -------- |
| F1-1 | Show the mm / US / UK / Japanese chart. Cells with no matching size show "—"                                                       | Must     |
| F1-2 | When the user picks a size in any system, highlight the same and closest sizes in the others (e.g. US 7 = 4.5 mm → Japanese No. 8) | Must     |
| F1-3 | Show the difference in mm (e.g. "Japanese No. 7 is 4.2 mm, 0.3 mm smaller")                                                        | Should   |
| F1-4 | Include Japanese jumbo needles (labeled in mm)                                                                                     | Should   |
| F1-5 | Let users mark the needles they own and highlight them in the chart                                                                | Could    |
| F1-6 | Show data sources below the chart                                                                                                  | Must     |

Chart data is stored as static JSON. Values will be checked against manufacturer references before implementation.

## F2 Yarn Weight Chart

The chart uses the Craft Yarn Council standard categories (0–7) as its axis and lists US names (Fingering, DK, Worsted, etc.), UK names (4ply, DK, Aran, Chunky, etc.), and Japanese names (極細 to 超極太). Categories do not match exactly across countries, so every value is labeled as a guideline.

| ID   | Requirement                                                              | Priority |
| ---- | ------------------------------------------------------------------------ | -------- |
| F2-1 | Show the category number, US name, UK name, and Japanese name on one row | Must     |
| F2-2 | Show the suggested needle size (mm) and stitches per 10 cm on each row   | Must     |
| F2-3 | Tapping a needle size jumps to that row in F1                            | Should   |
| F2-4 | Add a short guide to reading yarn labels (WPI, gauge)                    | Could    |
| F2-5 | Show data sources below the chart                                        | Must     |

## F3 Japanese–English Knitting Dictionary

Users look up knitting terms as Japanese–English pairs. Search works from either language, and explanations are shown in English (Japanese explanations appear once bilingual support is added). Terms that differ between US and UK usage (bind off / cast off, gauge / tension, etc.) list both.

Fields per entry: English term (including abbreviations), full form, Japanese term, reading (romaji), English explanation, Japanese explanation, category (one of 11: stitch, increase, decrease, cast on and bind off, technique, stitch pattern, garment part, seaming, pattern reading, tool, yarn), US/UK label, and a reference video link.

| ID   | Requirement                                                                                                                                                                        | Priority |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| F3-1 | Search in English or Japanese (partial match, case-insensitive)                                                                                                                    | Must     |
| F3-2 | Match both abbreviations (k2tog, ssk, yo, etc.) and full forms                                                                                                                     | Must     |
| F3-3 | Fuzzy search: tolerate typos and spelling variants (e.g. "stockinet" finds stockinette), and treat hiragana, katakana, and romaji as the same (e.g. "meriyasu" finds メリヤス編み) | Must     |
| F3-4 | Filter by category                                                                                                                                                                 | Should   |
| F3-5 | Term request form: logged-in users request a new term (English, Japanese, notes). Requests are saved with a status (new, added, declined) for the admin to review                  | Should   |
| F3-6 | Let users add and edit their own terms                                                                                                                                             | Could    |
| F3-7 | Show recently viewed and favorite terms                                                                                                                                            | Could    |
| F3-8 | Paste pattern text and get explanations for every abbreviation in it                                                                                                               | Could    |
| F3-9 | Show Japanese knitting chart symbols as images                                                                                                                                     | Could    |

The initial dictionary has 96 terms in 11 categories, drafted with AI and to be reviewed by hand before release. The data ships as JSON with the app, so fuzzy search can run in the browser (e.g. Fuse.js, with romaji-to-kana conversion via WanaKana). Approved term requests are added to the JSON file and released with the next deploy.

## F4 Counter

One counter that follows how people knit: tap once for each stitch, then once at the end of the row. Counts are saved on the device and are not synced across devices.

| ID    | Requirement                                                                                                                                                                                                      | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| F4-1  | Stitch count: a large button adds one stitch; a small button removes one                                                                                                                                         | Must     |
| F4-2  | "Next row" adds one row and resets the stitch count to 0                                                                                                                                                         | Must     |
| F4-3  | Counts persist after a page reload or closing the browser                                                                                                                                                        | Must     |
| F4-4  | Reset rows and stitches to 0, after a confirmation                                                                                                                                                               | Must     |
| F4-5  | Set stitches per row (e.g. 20) to show progress such as "12 / 20". When it is reached, Next row is highlighted. The app never moves to the next row on its own, because increases and decreases change the count | Should   |
| F4-6  | Undo an accidental Next row                                                                                                                                                                                      | Should   |
| F4-7  | Keyboard shortcuts (e.g. Space for +1 stitch, Enter for Next row)                                                                                                                                                | Should   |
| F4-8  | Keep the screen awake while the counter is in use                                                                                                                                                                | Should   |
| F4-9  | Pattern repeat count linked to rows (e.g. a repeat every 8 rows)                                                                                                                                                 | Could    |
| F4-10 | Several counters, one per project or piece (e.g. left and right sleeves)                                                                                                                                         | Could    |

## F5 Favorites (Videos and Patterns)

Users save videos, patterns, and articles by URL, then browse, search, and view them. Auto-filling the title and thumbnail from a pasted URL makes saving much faster.

Fields per item: title, type (video, pattern, article, other), URL, thumbnail, author/source, tags, yarn weight (F2 category), needle size (F1, in mm), difficulty, status (optional: on the needles or done; empty means just saved, so technique videos and reference articles need no status), notes, and date added.

| ID   | Requirement                                                                                                                 | Priority |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | -------- |
| F5-1 | Create, edit, and delete items                                                                                              | Must     |
| F5-2 | Show items as cards (thumbnail, title, tags)                                                                                | Must     |
| F5-3 | Keyword search and filters by type, tag, and status                                                                         | Must     |
| F5-4 | The detail page plays YouTube videos inline and shows images                                                                | Must     |
| F5-5 | Auto-fill title, thumbnail, and author from a URL (oEmbed for YouTube, OGP for other sites)                                 | Should   |
| F5-6 | Sort by date added, title, or status                                                                                        | Should   |
| F5-7 | Upload pattern images and PDFs                                                                                              | Could    |
| F5-8 | Save a video timestamp together with a note                                                                                 | Could    |
| F5-9 | On the create and edit form, pick tags from the user's existing tags (suggestions as they type), as well as typing new ones | Should   |

Fetching OGP data directly from the browser usually fails because of other sites' CORS rules, so it needs server-side processing (e.g. a Supabase Edge Function). Pattern files are stored for personal use only; the app has no sharing feature. Phase 0 stores title, type, URL, thumbnail, tags, status, notes, and date added; author/source, yarn weight, needle size, and difficulty come in a later phase.

## F6 Chrome Extension

Users save the current page to F5 in one click without opening the app. The extension logs in with the same account as the web app and reads and writes the same cloud data.

| ID   | Requirement                                                                                                                | Priority |
| ---- | -------------------------------------------------------------------------------------------------------------------------- | -------- |
| F6-1 | The toolbar button opens a popup prefilled with the page title, URL, and thumbnail; the user adds tags and notes and saves | Must     |
| F6-2 | On YouTube, also capture the channel name                                                                                  | Should   |
| F6-3 | Change the button state on pages that are already saved                                                                    | Should   |
| F6-4 | Context menu: save an image as a pattern                                                                                   | Could    |
| F6-5 | Context menu: look up the selected word in F3                                                                              | Could    |
| F6-6 | Save a YouTube video with the current playback position                                                                    | Could    |

## Common and Non-functional Requirements

- **Devices**: Built for use on a phone while knitting. Mobile first, with a responsive layout for desktop
- **Offline**: F1–F4 work without a connection (PWA, installable to the home screen)
- **Language**: English by default. Switching the UI to Japanese (bilingual support) is Could
- **Usability**: Large touch targets and dark mode
- **Data**: Charts and the initial dictionary ship with the app. User data (favorites, added terms) is stored in Supabase (Postgres) and syncs across devices. Counters are the exception: they stay on the device
- **Authentication**: Passwordless sign-in with a 6-digit code sent by email (Supabase Auth email OTP). The same code creates an account for a new email, so there is no password and no password reset. Only favorites (F5) require sign-in; F1–F4 work without an account. Signed-out users who open Favorites see the sign-in screen. Row Level Security ensures each user can only access their own data
- **Files**: Pattern images and PDFs, if allowed, are stored in Supabase Storage. Limits: images up to 5 MB and PDFs up to 10 MB per file; images are resized (longest side 2,000 px) and converted to WebP in the browser before upload; each user can store up to 50 MB in total. Limits are reviewed when total storage nears the 1 GB free-plan quota
- **Counter storage**: Counters are saved only on the device (IndexedDB) and are not synced to the cloud, so they work fully offline. Clearing browser data or switching devices resets them
- **Backup**: Export and import user data as JSON (Should)
- **Hosting limits**: Supabase free-plan projects pause after one week of inactivity, so the plan must be reviewed before public launch

## Release Scope

Phase 0 is the school assignment. It shows a React front end and a backend: login, full create, read, update, and delete for favorites through the app's own API, and four features that run in the browser. Phases 1–3 build the public app.

### Phase 0: Assignment

| Feature              | Scope                                                                                                                                                                        | What it demonstrates                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Login                | Passwordless sign-in with a 6-digit email code (Supabase Auth), sent through Gmail SMTP for now so that people outside the Supabase team, such as the instructor, receive it | Authentication                         |
| F5 Favorites         | Create, edit, delete, list, and detail (F5-1 to F5-4)                                                                                                                        | CRUD with the backend (main feature)   |
| F1 Needle size chart | Chart and highlight on selection (F1-1, F1-2, F1-6)                                                                                                                          | Static data display and interaction    |
| F2 Yarn weight chart | Chart with guideline values (F2-1, F2-2, F2-5)                                                                                                                               | Static data display and interaction    |
| F3 Dictionary        | English and Japanese search, abbreviation search (F3-1, F3-2)                                                                                                                | Search UI                              |
| F4 Counter           | One counter: +1 / −1 stitch, Next row, reset, saved on the device (F4-1 to F4-4)                                                                                             | State management                       |
| PWA                  | Installable to the home screen (web app manifest and icons); F1–F4 work offline through a Serwist service worker; favorites show an offline message                          | Offline support and an installable app |

- **Backend**: Favorites go through Next.js Route Handlers (`GET`/`POST /api/favorites`, `GET`/`PATCH`/`DELETE /api/favorites/[id]`) with Zod validation and an auth check. The handlers call Supabase; the browser never holds the database key
- **Not included**: fuzzy search, file uploads, term requests, and the Chrome extension

### Later Phases

1. **Phase 1**: The F6 Chrome extension, then F5-5 URL auto-fill
2. **Phase 2 (public MVP)**: The remaining Must items of F1–F5, fuzzy search, pattern file uploads, term requests with Discord notifications, a Supabase plan review, and a switch of sign-in emails from the interim Gmail SMTP (used in Phase 0) to Resend with the app's own domain before launch
3. **Phase 3**: Remaining Should and Could items, and the items under Future Improvements

## Tech Stack

The app is built with Next.js and Supabase, with one library chosen for each requirement below.

| Area                                 | Technology                                                             | Reason                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Framework                            | Next.js 16 (App Router, 16.4.1 or later) + TypeScript                  | Required. 16.4.1+ includes the October 2026 critical security fixes                              |
| Styling                              | Tailwind CSS (shadcn/ui if needed)                                     | Fast to build consistent UI                                                                      |
| Auth, database, files, notifications | Supabase (Auth, Postgres, Storage, Edge Functions) via `@supabase/ssr` | Decided service                                                                                  |
| PWA and offline                      | Serwist                                                                | Service worker for offline F1–F4; enabled in production builds only                              |
| Counter storage                      | IndexedDB (`idb` or Dexie)                                             | Device-only storage for F4                                                                       |
| Dictionary search                    | Fuse.js + WanaKana                                                     | Fuzzy search in the browser; romaji-to-kana matching                                             |
| Internationalization                 | next-intl                                                              | Set up from the start with English only, so adding Japanese later means adding one messages file |
| Forms and validation                 | React Hook Form + Zod                                                  | Typed validation for favorites and term requests                                                 |
| Image compression                    | browser-image-compression                                              | Resize and convert to WebP before upload                                                         |
| Chrome extension                     | WXT                                                                    | Actively maintained, Vite-based (Plasmo has had no release since 2025)                           |
| Hosting                              | OVH VPS (Docker Compose + Caddy)                                       | Self-hosted; Next.js standalone server in Docker, Caddy for automatic HTTPS                      |

Repository: today a single Next.js app at the repository root (npm). A pnpm workspaces monorepo is planned for Phase 1, with `apps/web` (Next.js), `apps/extension` (WXT, Phase 1), and `packages/shared` (types, Supabase client, dictionary JSON).

## Future Improvements

- **Subscription**: A paid plan (e.g. more storage for pattern uploads) to cover hosting costs such as the Supabase Pro plan
- **Bilingual UI**: Switch the whole UI between English and Japanese

## Decisions

| Item                     | Decision                                                                                                                                                                                                                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scope                    | Knitting only. Crochet is out of scope                                                                                                                                                                                                                                                             |
| Audience                 | Public. F1–F4 are open to everyone without an account; favorites (F5) require sign-in                                                                                                                                                                                                              |
| Data storage             | Cloud storage from the start                                                                                                                                                                                                                                                                       |
| Auth and storage service | Supabase (Auth, Postgres database, Storage)                                                                                                                                                                                                                                                        |
| Language                 | English by default, because this is a school assignment and the instructor reads English. A Japanese–English bilingual UI is Could                                                                                                                                                                 |
| Pattern file uploads     | Allowed if possible (F5-7, Could). Files go to Supabase Storage                                                                                                                                                                                                                                    |
| Initial dictionary       | 96 terms drafted with AI, reviewed by hand                                                                                                                                                                                                                                                         |
| Monetization             | Not in scope now. A subscription is listed under Future Improvements                                                                                                                                                                                                                               |
| Term request review      | No admin page. A Database Webhook on new rows in term_requests calls an Edge Function that posts a notification to a private Discord channel (the webhook URL is kept as an Edge Function secret). The admin updates the status in the Supabase dashboard and adds approved terms to the JSON file |
| Sign-in method           | Email and a 6-digit code (Supabase email OTP), no password. Chosen over magic links because a link can open in a different browser from the installed app or the Chrome extension                                                                                                                  |
| App name                 | Yarn Ledger                                                                                                                                                                                                                                                                                        |

## Open Questions

None at the moment. The favorites table and its Row Level Security policies are in place; the schema is in the repository README.

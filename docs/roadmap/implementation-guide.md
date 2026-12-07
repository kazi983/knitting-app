# Implementation Guide: Chrome Extension First (Phase 1), then URL Auto-fill

Status: draft. The phase order changed on 2026-12-07: the F6 Chrome extension and F5-5 URL auto-fill now come before the public MVP.

| Phase       | Scope                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Phase 0     | School assignment (done)                                                                                      |
| **Phase 1** | F6 Chrome extension (F6-1 Must; F6-2, F6-3 Should), then F5-5 URL auto-fill                                   |
| **Phase 2** | Public MVP: remaining Must items of F1–F5, fuzzy search, uploads, term requests, Supabase plan review, Resend |
| Phase 3     | Remaining Should/Could items and future improvements                                                          |

## Why this order works

- F6-1 does not depend on F5-5. The extension runs inside the page the user is saving, so it reads the title, URL, and `og:image` from the DOM directly. No server-side fetch and no CORS problem.
- F5-5 then reuses what the extension taught: the metadata rules (OGP keys, YouTube oEmbed) can live in `packages/shared` and serve both the extension and the server.
- Risk to note: the public MVP moves later, so the extension's first users are people who already have an account. Sign-up still happens on the web app.

## Step 0: Repository layout

The extension needs the favorites Zod schema and types that live in `src/lib/schema`. Two options:

| Option                                                                                     | Pros                                                        | Cons                                                                                |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A. pnpm workspaces now (`apps/web`, `apps/extension`, `packages/shared`) — **recommended** | Matches the planned layout; one source of truth for schemas | Moves every web file; Vercel "Root Directory" must change to `apps/web`; npm → pnpm |
| B. `extension/` folder that imports `../src/lib/schema` by relative path                   | Smallest change                                             | Two build tools reaching into one tree; has to be undone later                      |

Do the move as its own PR with no feature changes, and confirm the Vercel preview deploy before starting the extension.

## Step 1: Let the API accept a bearer token

The Route Handlers currently read the session from cookies (`@supabase/ssr`). The extension has no access to the web app's cookies, so it sends `Authorization: Bearer <access_token>` instead.

- In `/api/favorites` and `/api/favorites/[id]`, build the Supabase client from the bearer token when the header is present, otherwise from cookies. Keep `getUser()` (it validates the token with the Auth server); RLS keeps working because the client carries the user's JWT.
- CORS: a fetch from the extension's popup or service worker is not blocked by CORS when the manifest lists the API origin in `host_permissions`. Do not add `Access-Control-Allow-Origin: *`.
- Check that `proxy.ts` does not redirect `/api/*` requests that have no cookie to the login page.

## Step 2: Extension skeleton (WXT)

- `apps/extension` with WXT + React + TypeScript, Manifest V3.
- Permissions: `activeTab`, `scripting`, `storage`, and `host_permissions` for the production API origin (plus `http://localhost:3000` in dev builds only).
- Entry points: `popup` (save form) and `background` (service worker, used later for F6-3).

## Step 3: Sign-in inside the extension

- Use `@supabase/supabase-js` with a custom `storage` adapter backed by `chrome.storage.local`, so the session survives popup close and browser restart.
- Same email OTP flow as the web app (`signInWithOtp` → `verifyOtp`).
- Pitfall: the popup closes when the user switches to their mail to copy the code. Save the "code sent to <email>" state in `chrome.storage` so the popup reopens on the code input step.
- Only the anon key goes into the extension, never a service-role key. The anon key is public by design; RLS is the protection.

## Step 4: F6-1 Save the current page

1. Popup opens → `chrome.scripting.executeScript` on the active tab reads `document.title`, `location.href`, and `meta[property="og:image"]`.
2. Prefill the form; the user adds tags and notes.
3. Validate with the shared Zod schema, then `POST /api/favorites` with the bearer token.
4. Show success or the API's error message; on `401`, return to sign-in.

Done when: a saved page appears in the web app's favorites list on a phone.

## Step 5: F6-2 and F6-3 (Should)

- F6-2: on `youtube.com`, read the channel name from the page. YouTube's DOM changes often, so fall back to oEmbed (`author_name`) if the selector fails.
- F6-3: needs an API to ask "is this URL saved?" (for example `GET /api/favorites?url=`). Normalize URLs the same way on save and lookup (strip tracking parameters, trailing slash). The background worker updates the toolbar badge on tab change.

## Step 6: F5-5 URL auto-fill on the web app

- Add `GET /api/metadata?url=` as a Route Handler (simpler than an Edge Function, and auth already works there). YouTube → oEmbed; others → fetch HTML and read OGP tags.
- Security (SSRF): the server fetches a URL the user typed. Allow only `http`/`https`, reject private and localhost addresses, set a timeout and a response size limit, and require sign-in.
- Put the HTML → metadata parser in `packages/shared` so the extension and the server use the same rules.

## Release checklist for the extension

- Chrome Web Store developer account (one-time fee) and a privacy policy page (the extension handles an email address and browsing URLs).
- Explain each permission in the store listing.
- Unlisted publication first is enough for testing with real users.

## Open questions

- Option A or B in Step 0?
- Publish to the Chrome Web Store in Phase 1, or load unpacked only?
- Update the Claude Doc "Knitting App — Functional Requirements" (source of truth) to the new phase order.

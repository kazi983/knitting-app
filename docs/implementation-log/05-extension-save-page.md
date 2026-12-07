# 05: F6-1 Save the current page

Branch: `phase1/extension-save-page`. Implements Step 4 of `docs/roadmap/implementation-guide.md`.

## What changed

### `packages/shared` (new)

- `@knitting/shared/favorites`: the Zod schemas (`FavoriteInput`, `FavoritePatch`, `FavoriteListQuery`, `FavoriteId`), `FAVORITE_TYPES` / `FAVORITE_STATUSES`, the type and status labels, and `parseTags`. Moved from `apps/web/src/lib/schema/favorites.ts` and the web form; contents unchanged.
- The package ships TypeScript source (`exports` points at `src/*.ts`). Next.js compiles it through `transpilePackages`; WXT (Vite) compiles it directly.
- It has its own `lint` and `typecheck` scripts; `pnpm lint` at the root runs it.
- The web app imports from `@knitting/shared/favorites`. `lib/favorites/favorite.ts` re-exports the labels and types, so its other imports stay the same. No behavior change in the web app.

### Extension

- `lib/readPage.ts`: `chrome.tabs.query` + `chrome.scripting.executeScript` (allowed by `activeTab` after the toolbar click) read `og:title` or `document.title`, `location.href`, and `og:image` (or `og:image:url`, `twitter:image`), made absolute. Pages that cannot be scripted (Chrome's own pages, the Web Store) show a message instead of a form; non-http(s) URLs too.
- `components/SaveForm.tsx`: title (prefilled), type (guessed: YouTube, youtu.be, TikTok, Vimeo → Video; else Article), tags (comma-separated, `parseTags`), notes, and an "use the page image as the thumbnail" checkbox. The input is checked with the shared `FavoriteInput` before sending; field errors show under each field.
- `lib/api.ts`: `POST {WXT_API_ORIGIN}/api/favorites` with `Authorization: Bearer <access token>`. The token is read with `getSession()` just before sending, so an expired token is refreshed first.
- Results: 201 → "Saved to your favorites." with a link to the favorite on the web app; 401 → local sign-out and the sign-in form with "Your session has expired."; other errors → the API's `error` message.

## Verified

- `pnpm install --frozen-lockfile`, `pnpm lint` (shared, extension, web), `pnpm format:check`, `pnpm build` (web), extension `typecheck` and `build` (dummy values) pass.

## Not verified here

- The popup in a browser. A Playwright script (seeded session, stubbed tab read, mocked API) was written, but this cloud session could not run it.
- The "Done when" of the guide (a saved page appears in the web app's list on a phone) needs the deployed app.

Manual test:

1. Load the extension unpacked (see README), sign in.
2. Open a YouTube video, click the toolbar button → title and thumbnail are prefilled, type is Video.
3. Add tags `Lace, socks`, save → "Saved to your favorites."; "Open in Knitting App" shows the item with tags `lace`, `socks`.
4. On `chrome://extensions`, click the button → "This page cannot be saved…".
5. Sign out on the web app does not affect the extension (separate sessions). To test 401, delete the user's sessions in Supabase (Authentication → Users → sign out user) and wait for the access token to expire, then save.

## Fix: sign out of this browser only

The popup's "Sign out" called `signOut()` with the default `global` scope, which revoked every session of the user: the web app and the extension in other browsers then got 401 ("Your session has expired"). It now uses `scope: "local"`, like the web app's account menu. Each browser keeps its own Supabase session.

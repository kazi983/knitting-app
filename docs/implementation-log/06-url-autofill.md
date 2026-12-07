# 06: F5-5 URL auto-fill

Branch: `phase1/url-autofill`. Implements Step 6 of `docs/roadmap/implementation-guide.md`.

## What changed

### `packages/shared`

- `@knitting/shared/video`: `getYouTubeId` and `getTikTokId`, moved from `apps/web/src/lib/favorites/favorite.ts` (unchanged).
- `@knitting/shared/metadata`: pure parsing rules, no DOM and no network.
  - `parseHtmlMetadata(html, pageUrl)`: reads `<meta>` tags in `<head>` only. Title: `og:title` → `twitter:title` → `<title>`; image: `og:image` → `og:image:url` → `og:image:secure_url` → `twitter:image`. HTML entities are decoded, whitespace collapsed, titles cut to 200 characters (the schema's limit), images made absolute and kept only if http(s).
  - `youTubeOEmbedUrl(url)` and `parseOEmbed(json, url)` for YouTube.
  - `suggestType(url)`: YouTube, TikTok and Vimeo → `video`, else null.
- `@knitting/shared/favorites`: `MetadataQuery` (`{ url }`, http(s) only).

### `GET /api/metadata?url=`

- Validates the query, then requires sign-in (`getRequestUser`: cookie or bearer, so the extension can use it later).
- YouTube → `https://www.youtube.com/oembed`; other URLs → the page itself.
- Returns `{ title, thumbnail_url, type }`; any field may be null (no metadata, non-HTML response, 4xx/5xx page, private video).
- Errors: 400 invalid or blocked URL, 401 not signed in, 502 could not read the page, 504 timeout. Responses carry `Cache-Control: private, max-age=300`.

### SSRF protection (`apps/web/src/lib/metadata/safeFetch.ts`)

- Only `http:` / `https:`, only default ports, no `user:pass@`.
- IP literals are checked before connecting; host names are resolved by a custom `lookup` passed to `http.get`, which resolves all addresses and fails if any is not public. The socket connects to the address that was checked, so DNS rebinding cannot swap in a private address after the check.
- Blocked ranges (`net.BlockList`): IPv4 `0/8`, `10/8`, `100.64/10`, `127/8`, `169.254/16` (cloud metadata), `172.16/12`, `192.0.0/24`, `192.0.2/24`, `192.88.99/24`, `192.168/16`, `198.18/15`, `198.51.100/24`, `203.0.113/24`, `224/4`, `240/4`; IPv6 `::`, `::1`, `::ffff:0:0/96` (IPv4-mapped), `64:ff9b::/96`, `64:ff9b:1::/48`, `100::/64`, `2001::/32`, `2001:db8::/32`, `2002::/16`, `fc00::/7`, `fe80::/10`, `ff00::/8`.
- Redirects are followed by hand (at most 3); each target goes through the same checks.
- A 5-second total timeout (`AbortSignal.timeout`) across redirects.
- Size limit counted after decompression (gzip, deflate, br), so a small compressed body cannot expand without bound: 512 KB of HTML (then parsing what was read), 64 KB of oEmbed JSON.
- Charset from the `Content-Type` header, then `<meta charset>`, then UTF-8 (Japanese sites in Shift_JIS or EUC-JP decode correctly).
- A generic `User-Agent`; nothing about the user is sent.

### Favorites form

- Create: leaving the URL field with a valid URL and an empty title fills the form in. Edit and create: a "Fill in from URL" button runs it on demand.
- Only empty fields are filled (title, thumbnail URL); the type is set to the suggestion on create only. A status line says what was filled or why not.

## Verified

- `pnpm install --frozen-lockfile`, `pnpm lint` (shared, extension, web), `pnpm format:check`, `pnpm build` (web, `/api/metadata` listed as dynamic), extension typecheck and build pass.

## Not verified here

- Runtime checks: a script exercising the address filter, the blocked URLs, and the parser was written, but this cloud session could not run it; outbound fetches from the route also need a network this session does not have. Manual test after deploy (signed in, in the browser's address bar or DevTools):
  - `/api/metadata?url=https://www.youtube.com/watch?v=<id>` → the video title and `i.ytimg.com` thumbnail, `type: "video"`.
  - `/api/metadata?url=https://www.ravelry.com/patterns/library/<pattern>` (or any blog) → its `og:title` / `og:image`.
  - `http://127.0.0.1/`, `http://localhost/`, `http://169.254.169.254/`, `http://[::1]/`, `https://example.com:8443/`, `ftp://example.com/` → 400.
  - Signed out → 401.
  - New favorite: paste a YouTube URL, tab out → title, thumbnail and Video filled in.

## Follow-ups

- The extension still reads `og:*` tags itself in the page (F6-1). It could pass `document.head.outerHTML` to `parseHtmlMetadata` for identical rules, but YouTube's `og:title` goes stale after in-page navigation, so that needs the F6-2 oEmbed fallback first.
- No rate limit on `/api/metadata` beyond sign-in. Add one (for example per user per minute) before the public MVP.

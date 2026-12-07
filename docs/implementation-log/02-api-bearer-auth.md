# 02: Favorites API accepts a bearer token

Branch: `phase1/api-bearer-auth`. Implements Step 1 of `docs/roadmap/implementation-guide.md`.

## Why

The Chrome extension cannot read the web app's cookies, so it signs in with its own Supabase session and sends `Authorization: Bearer <access token>`.

## What changed

- New `apps/web/src/lib/supabase/supabaseRequest.ts` with `getRequestUser(request)`:
  - `Authorization` header present → a `@supabase/supabase-js` client that sends the token on every query, and `auth.getUser(token)` to validate it with the Auth server. Cookies are not read, so a bad token is a 401 even when the browser also has a cookie session.
  - Header absent → the existing cookie client (`createSupabaseServerClient`) and `auth.getUser()`, as before.
  - A header that is not `Bearer <token>` → not signed in (401).
  - It uses the publishable key only. Row Level Security keeps working because PostgREST sees the user's JWT.
- `GET`/`POST /api/favorites` and `GET`/`PATCH`/`DELETE /api/favorites/[id]` use it. Responses are unchanged.
- `proxy.ts`: the matcher already skips `/api/*`, so API requests without a cookie are never redirected to `/login`. A comment now says why.
- CORS: no `Access-Control-Allow-Origin` header is added. The extension's requests are allowed through `host_permissions` in its manifest; web pages on other origins still cannot read the API.

## Verified

- `pnpm lint`, `pnpm format:check`, `pnpm build` pass.
- `next start` with `NEXT_PUBLIC_SUPABASE_URL` pointing at a local mock of Supabase: `GET /api/favorites` with no cookie and no header → 401 JSON, not a redirect.

## Not verified here

- The bearer cases against the mock (a valid token → 200/201, a bad token or a `Basic` header → 401, no `Access-Control-*` headers) could not be run in the cloud session.
- A real Supabase project (needs secrets).

Manual check after deploy: sign in on the web app, copy the `access_token` from the `sb-…-auth-token` cookie or from the extension, then:

```sh
curl -s -w '\n%{http_code}\n' -H "Authorization: Bearer $TOKEN" https://<app>/api/favorites
```

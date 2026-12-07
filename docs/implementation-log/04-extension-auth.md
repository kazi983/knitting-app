# 04: Sign-in inside the extension

Branch: `phase1/extension-auth`. Implements Step 3 of `docs/roadmap/implementation-guide.md`.

## What changed

- `@supabase/supabase-js` added to `apps/extension` (same range as the web app).
- `lib/supabase.ts`: one client with a custom `storage` adapter backed by `chrome.storage.local` (`persistSession`, `autoRefreshToken` on; `detectSessionInUrl` off). The session survives the popup closing and browser restarts, and the service worker (F6-3) can read it later; `localStorage` would not work there.
- `lib/env.ts` + `env.d.ts`: `WXT_SUPABASE_URL`, `WXT_SUPABASE_PUBLISHABLE_KEY`, `WXT_API_ORIGIN`, read from `.env.<mode>` at build time. `wxt.config.ts` refuses to build without the two Supabase values (and, for production, the API origin). Only the publishable key ships; never the secret key.
- `components/SignIn.tsx`: the web app's two-step flow (`signInWithOtp` → `verifyOtp` with `type: "email"`), styled with the web app's palette.
  - `shouldCreateUser: false`: accounts are made on the web app, as the guide says. An unknown address gets Supabase's error message.
  - The "code sent to <email>" step is stored in `chrome.storage.local` (`lib/pendingSignIn.ts`, via WXT `storage`) with the send time. Reopening the popup within the code's 1-hour lifetime returns to the code input; the resend cooldown (60 s) is computed from the stored time, so it also survives reopening. "Use a different email" and a successful sign-in clear it.
- `entrypoints/popup/App.tsx`: follows `onAuthStateChange` (its `INITIAL_SESSION` event reads the stored session) and shows the sign-in form or "Signed in as … / Sign out". The save form comes in the next branch.

## Verified

- `pnpm lint`, `pnpm format:check`, `pnpm build` (web), extension `typecheck` pass.
- `pnpm build:extension` with dummy values builds; without them it fails and names the missing variables.

## Not verified here

- The sign-in flow in a browser. A Playwright script that mocks Supabase Auth was written, but this cloud session could not run it. Manual test:
  1. Build with the real `WXT_SUPABASE_*` values and load the extension unpacked.
  2. Open the popup, enter an address that already has an account → "Check your email".
  3. Click outside the popup (it closes), open your mail, reopen the popup → it is still on the code step.
  4. Enter a wrong code → error message; enter the right code → "Signed in as …".
  5. Restart Chrome → still signed in. "Sign out" → back to the email step.

## Supabase settings

None new. The extension calls Supabase Auth directly from the popup; Supabase allows cross-origin requests, so the Supabase URL does not need to be in `host_permissions`.

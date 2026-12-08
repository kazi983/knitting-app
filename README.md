# Knitting App

A mobile-first web app for knitters who work from both English and Japanese patterns and videos.

<p>
  <img src="docs/images/favorites.png" alt="Favorites list with type and status filters" width="200">
  <img src="docs/images/needles.png" alt="Needle size chart with a selected size" width="200">
  <img src="docs/images/terms.png" alt="Knitting terms search for k2tog" width="200">
  <img src="docs/images/counter.png" alt="Row and stitch counter" width="200">
</p>

- **Favorites**: save videos, patterns and articles, then search and filter them (sign-in required)
- **Needle sizes**: compare mm, US, UK and Japanese sizes, with "same size" and "closest size"
- **Yarn weights**: Craft Yarn Council categories 0–7 with UK and Japanese names
- **Knitting terms**: an English–Japanese dictionary with abbreviations such as k2tog
- **Counter**: count rows and stitches; saved on the device

The charts, the dictionary and the counter work offline. See the [app tour](docs/overview/app-tour.md) for each screen.

## Repository layout

A pnpm workspaces monorepo:

| Path              | What it is                                  |
| ----------------- | ------------------------------------------- |
| `apps/web`        | Next.js web app (self-hosted on an OVH VPS) |
| `apps/extension`  | Chrome extension (Phase 1, not added yet)   |
| `packages/shared` | Code shared by the apps (favorites schemas) |

## Getting started

Install [pnpm](https://pnpm.io) (the version is pinned by `packageManager` in `package.json`; `corepack enable` picks it up), then:

```bash
pnpm install
```

```bash
cp apps/web/.env.example apps/web/.env.local
```

Fill in `apps/web/.env.local` from the Supabase dashboard, then start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Chrome extension

```bash
cp apps/extension/.env.example apps/extension/.env.production
```

Set `WXT_API_ORIGIN` to the web app's URL, then build:

```bash
pnpm build:extension
```

In Chrome, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose `apps/extension/.output/chrome-mv3`. `pnpm dev:extension` instead opens a browser with a development build that may also call `http://localhost:3000`.

## Deploying

The web app runs on an OVH VPS with Docker Compose: the Next.js server (`Dockerfile`, `compose.yaml`) behind a Caddy shared by the apps on the VPS, which handles HTTPS. Steps are in [`docs/deploy/ovh.md`](docs/deploy/ovh.md).

## Database

```sql
create table public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (url ~* '^https?://'),
  type text not null check (type in ('video', 'pattern', 'article', 'other')),
  thumbnail_url text null,
  tags text[] not null default '{}',
  status text check (status in ('trying', 'done')),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.favorites enable row level security;

create policy "favorites_select_own" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "favorites_insert_own" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "favorites_update_own" on public.favorites
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "favorites_delete_own" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

create index favorites_user_id_created_at_idx
  on public.favorites (user_id, created_at desc);

-- Sets updated_at on every update, whichever client runs it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger favorites_set_updated_at
  before update on public.favorites
  for each row
  execute function public.set_updated_at();

grant select, insert, update, delete on public.favorites to service_role;
```

## Authentication

Sign-in uses a 6-digit email code (Supabase Auth email OTP). These settings live in the Supabase Dashboard, not in this repository, so set them by hand in each project.

- **Email OTP Length** (Authentication → Sign In / Providers → Email): `6`. The login form accepts exactly 6 digits, and a longer code pasted into it is cut off without warning.
- **Email OTP Expiration**: 1 hour (`3600` seconds), as the email and the login page say.
- **SMTP** (Authentication → Emails → SMTP Settings): Gmail (`smtp.gmail.com`, an App Password) until Phase 2 moves to Resend. Supabase's built-in sender only sends to members of the Supabase team.
- **Email templates** (Authentication → Emails → Templates): set both **Magic Link** (existing users) and **Confirm signup** (first sign-in) to the template below. Do not include `{{ .ConfirmationURL }}`: opening the link, or a mail scanner opening it, uses up the code.

Subject:

```text
{{ .Token }} is your verification code
```

Body:

```html
<h2>Verification code</h2>

<p>Enter the following verification code when prompted:</p>
<p style="font-size:24px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>

<p>To protect your account, do not share this code.</p>
<p>
  The code expires in 1 hour. If you didn't request it, you can ignore this
  email.
</p>
```

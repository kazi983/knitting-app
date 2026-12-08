# Deploying to an OVH VPS

The web app (`apps/web`) runs on an OVH VPS as two Docker Compose services:

- `web`: the Next.js standalone server built by `Dockerfile` (port 3000, not published on the host).
- `caddy`: the reverse proxy on ports 80/443. It gets and renews a Let's Encrypt certificate for `SITE_HOST` by itself.

Supabase stays the hosted service; nothing about the database changes.

## 1. Prepare the VPS

- An OVH VPS with Ubuntu or Debian. Building Next.js needs about 2 GB of RAM; on a smaller VPS add swap first (`fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`, plus a line in `/etc/fstab`).
- Install Docker Engine and the Compose plugin: https://docs.docker.com/engine/install/
- Open TCP 22, 80, 443 and UDP 443 (in `ufw` if you use it, and in the OVH Network Firewall if it is on).

## 2. Point the subdomain at the VPS

Create a DNS `A` record (and `AAAA` for IPv6) for the subdomain, for example `knit.example.com`, pointing at the VPS's IP address. Wait until it resolves before the first start, or Caddy cannot get a certificate.

## 3. Configure and start

```bash
git clone https://github.com/kazi983/knitting-app.git
cd knitting-app
cp deploy/.env.example .env   # then fill in the four values
docker compose up -d --build
```

`.env` holds the Supabase URL, publishable key and secret key (the same values as `apps/web/.env.local`) and `SITE_HOST`. `NEXT_PUBLIC_*` values are built into the browser code, so changing them needs a rebuild (`--build`), not only a restart.

Check it with `docker compose ps` and `docker compose logs -f`.

## 4. Supabase and extension settings

- Supabase dashboard → Authentication → URL Configuration: set **Site URL** to `https://<SITE_HOST>` and add it to **Redirect URLs**.
- Chrome extension: set `WXT_API_ORIGIN=https://<SITE_HOST>` in `apps/extension/.env.production` and rebuild it.

## Updating

```bash
git pull
docker compose up -d --build
docker image prune -f
```

## Notes

- The image builds from the repository root so that the pnpm workspace and `packages/shared` are available; `outputFileTracingRoot` in `apps/web/next.config.ts` makes the standalone output keep the monorepo layout, so the server entry is `apps/web/server.js`.
- Caddy's certificates live in the `caddy_data` volume. Do not delete it, or Caddy requests new certificates and can hit Let's Encrypt rate limits.

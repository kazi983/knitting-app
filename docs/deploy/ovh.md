# Deploying to an OVH VPS

The VPS can host several apps. One shared Caddy, in its own Compose project (`~/proxy`), owns ports 80/443, gets and renews Let's Encrypt certificates, and forwards each host name to its app. The apps publish no ports; they join the external Docker network `proxy` under an alias that Caddy uses.

```
Internet ──▶ ~/proxy (Caddy, 80/443)
               ├─ yarn-ledger.kaorukajihara.dev ──▶ yarn-ledger-web:3000   (~/yarn-ledger, this repository)
               └─ other-app.example.com        ──▶ other-app-frontend:4321 (~/other-app)
```

Only one process can listen on 80/443, so an app must never bring its own Caddy: a second one gets no traffic and cannot obtain a certificate (clients then see `tlsv1 alert internal error`).

Supabase stays the hosted service; nothing about the database changes.

## 1. Prepare the VPS

- An OVH VPS with Ubuntu or Debian. Building Next.js needs about 2 GB of RAM; on a smaller VPS add swap first (`fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`, plus a line in `/etc/fstab`).
- Install Docker Engine and the Compose plugin from Docker's apt repository: https://docs.docker.com/engine/install/ubuntu/. Avoid the snap package: its containers can end up with `127.0.0.53` as their DNS server, which does not exist inside a container, so Caddy cannot reach Let's Encrypt.
- Open TCP 22, 80, 443 and UDP 443 (in `ufw` if you use it, and in the OVH Network Firewall if it is on). Ports published by Docker bypass `ufw`, so only the proxy may have a `ports:` entry.

## 2. Point the subdomain at the VPS

Create a DNS `A` record (and `AAAA` only if the VPS serves IPv6) for the subdomain, for example `yarn-ledger.kaorukajihara.dev`, pointing at the VPS. Wait until it resolves before starting, or Caddy cannot get a certificate. If the domain has CAA records, one must allow `letsencrypt.org`.

## 3. The shared proxy (once per VPS)

```bash
docker network create proxy
mkdir ~/proxy
```

`~/proxy/compose.yaml`:

```yaml
services:
  caddy:
    image: caddy:2-alpine
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    networks: [proxy]
    restart: unless-stopped

networks:
  proxy:
    external: true

volumes:
  caddy_data:
  caddy_config:
```

`~/proxy/Caddyfile`, one block per app:

```
yarn-ledger.kaorukajihara.dev {
	encode zstd gzip
	reverse_proxy yarn-ledger-web:3000
}

other-app.example.com {
	encode zstd gzip
	reverse_proxy other-app-frontend:4321
}
```

```bash
cd ~/proxy && docker compose up -d
```

Certificates live in the `caddy_data` volume. Do not delete it, or Caddy requests new certificates and can hit Let's Encrypt rate limits.

## 4. This app

```bash
git clone https://github.com/kazi983/knitting-app.git ~/yarn-ledger
cd ~/yarn-ledger
cp deploy/.env.example .env   # then fill in the three values
docker compose up -d --build
```

`.env` holds the Supabase URL, publishable key and secret key (the same values as `apps/web/.env.local`). `NEXT_PUBLIC_*` values are built into the browser code, so changing them needs a rebuild (`--build`), not only a restart.

`compose.yaml` puts the `web` service on the `proxy` network with the alias `yarn-ledger-web`, the name the Caddyfile uses. Check it with `docker compose ps` and `docker compose logs -f web`, and the certificate with `cd ~/proxy && docker compose logs caddy`.

## 5. Adding another app

1. Remove any Caddy service and any `ports:` from the app's `compose.yaml`.
2. Put the service Caddy should reach on the `proxy` network with a unique alias (service names such as `web` or `frontend` clash between projects):

   ```yaml
   services:
     frontend:
       networks:
         default: {}
         proxy:
           aliases: [other-app-frontend]

   networks:
     proxy:
       external: true
   ```

3. Add a block for its host name to `~/proxy/Caddyfile`, then reload Caddy without downtime:

   ```bash
   cd ~/proxy && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
   ```

## 6. Supabase and extension settings

- Supabase dashboard → Authentication → URL Configuration: set **Site URL** to `https://yarn-ledger.kaorukajihara.dev` and keep `http://localhost:3000` in **Redirect URLs** for development. The 6-digit code sign-in does not use these URLs, but magic links, OAuth and password resets do.
- Chrome extension: set `WXT_API_ORIGIN=https://yarn-ledger.kaorukajihara.dev` in `apps/extension/.env.production` and rebuild it.

## Updating

```bash
cd ~/yarn-ledger
git pull
docker compose up -d --build
docker image prune -f
```

## Notes

- The image builds from the repository root so that the pnpm workspace and `packages/shared` are available; `outputFileTracingRoot` in `apps/web/next.config.ts` makes the standalone output keep the monorepo layout, so the server entry is `apps/web/server.js`.

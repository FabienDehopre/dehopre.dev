# Packages the static files that `pnpm nx build website` writes. `pnpm nx image website` runs both.
FROM caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0
COPY apps/website/Caddyfile /etc/caddy/Caddyfile
COPY dist/apps/website/analog/public /srv
USER nobody

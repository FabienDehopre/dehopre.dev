# Host the site on the VPS

Every push to `main` deploys the site, and so does a weekly run that refreshes the Project data:

1. `.github/workflows/deploy.yml` builds the image, tests the running container, and pushes the image to `ghcr.io/fabiendehopre/dehopre.dev`.
2. The workflow commits a `compose.yaml` that pins the image by digest to the `deploy` branch.
3. Portainer polls that branch and replaces the container, which listens on `127.0.0.1:8090`.
4. Caddy on the VPS terminates TLS and forwards requests to the container. Cloudflare proxies the public traffic.

[ADR 0002](adr/0002-static-container-on-vps.md) explains why.

## Set up the VPS

Do this once, after the first **Deploy** run on `main` succeeds.

1. In the GitHub [package settings](https://github.com/users/FabienDehopre/packages/container/dehopre.dev/settings), set the visibility to **Public**. Portainer can then pull the image without credentials.
2. In Portainer, select the VPS environment and add a stack from a Git repository:
   - Name: `dehopre-dev`
   - Repository URL: `https://github.com/FabienDehopre/dehopre.dev`
   - Repository reference: `refs/heads/deploy`
   - Compose path: `compose.yaml`
   - GitOps updates: on, with **Polling** every `5m`
3. On the VPS, check that `curl -I http://127.0.0.1:8090/` answers 200.
4. In Cloudflare, open the `dehopre.dev` zone, then **SSL/TLS** > **Origin Server**, and create a certificate for `dehopre.dev` and `*.dehopre.dev`. Caddy cannot get a public certificate before the DNS points to the VPS, and this one works before and after the switch.
5. On the VPS, save the certificate and the key, and make them readable by Caddy only:

   ```sh
   sudo install -d -o root -g caddy -m 750 /etc/caddy/certs
   sudo install -o root -g caddy -m 640 /dev/null /etc/caddy/certs/dehopre.dev.pem
   sudo install -o root -g caddy -m 640 /dev/null /etc/caddy/certs/dehopre.dev.key
   sudoedit /etc/caddy/certs/dehopre.dev.pem
   sudoedit /etc/caddy/certs/dehopre.dev.key
   ```

6. Add this block to `/etc/caddy/Caddyfile`:

   ```caddy
   dehopre.dev, www.dehopre.dev {
   	tls /etc/caddy/certs/dehopre.dev.pem /etc/caddy/certs/dehopre.dev.key

   	@www host www.dehopre.dev
   	redir @www https://dehopre.dev{uri} permanent

   	reverse_proxy 127.0.0.1:8090 {
   		# Hold requests while Portainer replaces the container.
   		lb_try_duration 15s
   	}
   }
   ```

7. Load the configuration:

   ```sh
   sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
   ```

## Switch the DNS

1. From your own computer, test the VPS before any visitor reaches it. `-k` is needed because only Cloudflare trusts its origin certificates:

   ```sh
   curl -kI --resolve dehopre.dev:443:<VPS address> https://dehopre.dev/projects
   ```

2. In Cloudflare, set the **SSL/TLS** encryption mode to **Full (strict)**. **Flexible** causes a redirect loop.
3. Point the `dehopre.dev` and `www` records at the VPS address, and keep them **Proxied**. Browsers reject the origin certificate on an unproxied record.
4. Check that `curl -sI https://dehopre.dev/` no longer returns an `x-nf-request-id` header, which only Netlify sends.
5. Delete the Netlify site and the `NETLIFY_BUILD_HOOK_URL` secret of the GitHub repository. Until then, a DNS change back to Netlify undoes the switch.

## Roll back a deployment

Revert the last commit of the `deploy` branch. Portainer restores the previous image at its next poll.

```sh
git fetch origin deploy && git switch deploy && git pull
git revert --no-edit HEAD && git push
```

The next push to `main` or weekly run deploys again, so fix `main` too.

## Run the production container on your computer

```sh
GITHUB_TOKEN=$(gh auth token) pnpm nx image website
IMAGE=dehopre.dev:local docker compose --file deploy/compose.yaml up --wait
BASE_URL=http://localhost:8090 pnpm nx e2e website-e2e --skip-nx-cache
```

# The site is a static container on Fabien's VPS, deployed through a Git branch

The site moved from Netlify to a Docker container on Fabien's VPS. The container holds only files and a web server, because Netlify had hidden that the "static" site still needed one: the router requests page data from `/api/_analog/pages/...` in the browser, even on the first load, and a Netlify function answered each request by calling GitHub again. The build now writes those responses, the Open Graph images, and the not-found page to disk (`STATIC_RESPONSES` in `apps/website/vite.config.mjs`), so GitHub is on the build path only, as ADR 0001 intended. The cost is that a new page with a `*.server.ts` file or an Open Graph image needs an entry in that list. The tests that run against the container fail when an entry is missing on a page they visit.

Portainer deploys the container, and it redeploys when the Git reference it follows gets a new commit, not when an image tag moves. The deploy workflow therefore commits a `compose.yaml` that pins the new image by digest to the `deploy` branch. That branch is also the deployment history: a revert there is a rollback.

## Considered Options

- **Analog's Node server in the container**: no list to maintain, but the browser's data requests would call the GitHub API from the VPS, twelve calls each, against a limit of 60 per hour without a token. It also does not serve `sitemap.xml`.
- **The `latest` tag with Portainer's forced redeployment**: no `deploy` branch, but it recreates the container on every poll, and nothing records which image is live.
- **A Portainer webhook or SSH from GitHub Actions**: deploys without the polling delay, but either one opens the VPS or Portainer, which is behind Cloudflare Access, to GitHub.

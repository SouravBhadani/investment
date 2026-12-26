# SKYR Investment Dashboard — Cloudflare deployment

## Architecture

The dashboard is deployed as Cloudflare Workers Static Assets. The Worker is configured with
`run_worker_first: true`, so HTTP Basic Authentication runs before **every** request, including
HTML, JavaScript, CSS, stock pages, and `assets/data/holdings.json`. The Worker serves assets
from its own deployment; it does not proxy GitHub Pages.

The build uploads only `index.html`, `assets/`, and `stocks/` to the Worker. Repository
metadata, workflow files, documentation, and Worker source are not published as static assets.

## GitHub repository secrets

Add these Actions secrets under Settings → Secrets and variables → Actions:

- `CLOUDFLARE_API_TOKEN`: API token with permission to edit Workers for the target account.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare account ID (not a secret, but stored here for consistency).

Configure Worker secrets after the first deployment, using the Cloudflare dashboard or Wrangler:

- `BASIC_AUTH_USERNAME`
- `BASIC_AUTH_PASSWORD`

Use a unique, long password (at least 20 characters). Do not commit credentials, put them in
Wrangler configuration, or share them in chat. Basic Auth requires HTTPS; use the Cloudflare
Worker custom domain with TLS.

## Initial deployment

1. Connect the GitHub repository to Cloudflare Workers Builds, or configure the two GitHub
   Actions secrets above and use the included workflow.
2. Deploy the Worker and static assets. The first deployment should be verified at its
   `workers.dev` URL before changing production DNS.
3. Set the Worker secrets `BASIC_AUTH_USERNAME` and `BASIC_AUTH_PASSWORD`.
4. Test unauthenticated and wrong-password requests against `/`, `/assets/data/holdings.json`,
   `/assets/js/app.js`, and `/stocks/stock.html?symbol=INTELLECT`. Each must return 401.
5. Test valid credentials on those same paths and verify the dashboard loads.

## Production domain cutover

The domain `investment.skyr.space` must be in a Cloudflare zone whose authoritative nameservers
are managed by Cloudflare. A Worker Custom Domain cannot be attached if the domain's DNS is
managed elsewhere.

Before cutover, record the current DNS record and GitHub Pages custom-domain configuration.
Then:

1. Confirm the Worker and credentials are working on its `workers.dev` URL.
2. In Cloudflare DNS, record and then remove the existing `CNAME` pointing to
   `SouravBhadani.github.io` (or any GitHub Pages A/AAAA records for this hostname).
3. In GitHub repository Settings → Pages, remove the custom domain and disable the Pages
   deployment. Do not leave the GitHub Pages origin serving the portfolio.
4. Immediately add `investment.skyr.space` as a Custom Domain for Worker
   `skyr-investment-dashboard`. Cloudflare provisions DNS and TLS for the Worker.
5. Verify the custom domain returns 401 without credentials and the dashboard with valid
   credentials. Also verify the old `github.io` URL and any old Pages hostname no longer
   serve the private data.
6. Only after successful verification, make the GitHub repository private. GitHub may
   automatically unpublish Pages when visibility changes; doing this after the cutover avoids
   an avoidable outage. Confirm Pages is disabled and the old origin is inaccessible.

Keep the prior DNS record details and Pages settings for rollback until verification is complete.
Never restore public Pages hosting with portfolio data. If rollback is required, use a private
origin or keep the dashboard unavailable until the Worker is restored.

## Security notes

- Worker authentication is fail-closed when either credential secret is missing.
- Auth is checked before static asset lookup. Direct JSON/JS paths are protected.
- Responses are marked private/no-store.
- Basic Auth is not a multi-user identity system. Anyone holding the credentials can access
  the dashboard; rotate the password if it is shared or exposed.
- Add a Cloudflare rate-limiting rule for this hostname if available on the account.
- Browser Basic Auth credentials may remain cached by the browser until its auth cache/session
  is cleared.
- This is access control for the dashboard, not encryption of stored portfolio data at rest.

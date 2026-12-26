# Investment Ledger

Static HTML/CSS/vanilla JavaScript portfolio dashboard for GitHub Pages.

## Features
- Dashboard for all 48 unique symbols parsed from the uploaded share-holdings CSV (56 purchase lots).
- Equity, ETF and SGB classifications; grouped portfolio totals.
- Search, asset-type/performance filters and sorting.
- One dedicated research page per holding, shared through a reusable stock template and URL symbol.
- Purchase lots and broker labels retained.
- Editable investment thesis, financial research fields, checklist and dated discussion log.
- Browser localStorage notes with JSON export/import.

## Deploy

The production dashboard is intended to run on Cloudflare Workers Static Assets with HTTP Basic
Authentication. See [Cloudflare setup and migration](docs/CLOUDFLARE-SETUP.md).

GitHub Actions deploys the Worker on pushes to `main` after these repository Actions secrets
are configured: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Worker runtime secrets
`BASIC_AUTH_USERNAME` and `BASIC_AUTH_PASSWORD` must be configured separately in Cloudflare.

Do not re-enable public GitHub Pages hosting for this repository after migration: the portfolio
data is intended to be served only through the authenticated Worker.

## Notes
Notes are stored in the current browser only; they are not automatically synced or committed to GitHub. Export a JSON backup from the dashboard regularly. Do not store account identifiers, PAN, demat credentials, or other sensitive information.

## Updating holdings
Replace `assets/data/holdings.json` with an updated file using the same structure. The displayed prices and P&L are the imported CSV snapshot dated 2026-12-25, not live market data. Research fields are editable working notes; include reporting periods and source URLs when adding financial data.

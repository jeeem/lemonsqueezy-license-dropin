# lemonsqueezy-license-dropin

Drop-in replacement for the Lemon Squeezy License API. Lemon Squeezy stops processing on March 31, 2027, and hosted license checks at `api.lemonsqueezy.com` go away with it. This project keeps existing apps working after a one line base URL swap.

MIT licensed. Self-host the Cloudflare Worker, run the Node server, or use the hosted app.

Hosted app: https://license-dropin.apps.grok.bot

## One line swap

Keep the same form fields and JSON response shape. Change only the host.

```diff
- POST https://api.lemonsqueezy.com/v1/licenses/activate
- POST https://api.lemonsqueezy.com/v1/licenses/validate
- POST https://api.lemonsqueezy.com/v1/licenses/deactivate
+ POST https://YOUR_DROPIN_HOST/t/TENANT_ID/v1/licenses/activate
+ POST https://YOUR_DROPIN_HOST/t/TENANT_ID/v1/licenses/validate
+ POST https://YOUR_DROPIN_HOST/t/TENANT_ID/v1/licenses/deactivate
```

Self-hosted single tenant mode can keep the original path:

```diff
- POST https://api.lemonsqueezy.com/v1/licenses/validate
+ POST https://licenses.example.com/v1/licenses/validate
```

Requests still accept `application/x-www-form-urlencoded` and `application/json`.

```bash
curl -X POST "$DROPIN_BASE/v1/licenses/validate" \
  -H "Accept: application/json" \
  -d "license_key=38b1460a-5104-4067-a91d-77b872934d51"
```

Successful responses still include `valid`, `error`, `license_key` (`id`, `status`, `key`, `activation_limit`, `activation_usage`, `created_at`, `expires_at`), `instance`, and `meta`. Activate returns `activated` and `instance`. Deactivate returns `deactivated`.

## What you get

| Piece | Role |
| --- | --- |
| `packages/core` | License API contract, CSV/JSON import parsers, unit tests |
| `packages/cli` (`lemonsqueezy-license-dropin`) | Export keys from Lemon Squeezy, import them, verify a live endpoint |
| `apps/worker` | Cloudflare Worker + D1, Node HTTP server, hosted tenant URLs, migration UI |

Hosted plans apply only to https://license-dropin.apps.grok.bot:

- Free forever: import up to 25 keys and get `/t/:tenantId/v1/licenses/validate` immediately. No account or password.
- Pro: $19 one-time, up to 5,000 imported keys, no monthly fee. Checkout uses `https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00?client_reference_id=<tenantId>`. The webhook upgrades the tenant automatically.

Self-hosted installs can run without those hosted limits. Set `SELF_HOST=1` on the Worker or Node server, or write a D1 seed with the CLI and load it into your own database.

The landing page includes a live sandbox with demo key `38b1460a-5104-4067-a91d-77b872934d51`.

## CLI

Export a portable backup before March 31, 2027:

```bash
npx lemonsqueezy-license-dropin export \
  --api-key "$LEMON_SQUEEZY_API_KEY" \
  --out backup.json
```

This paginates `/v1/license-keys` and `/v1/license-key-instances`, then writes `backup.json` and `backup.csv`.

Create a hosted tenant from that backup:

```bash
npx lemonsqueezy-license-dropin import \
  --file backup.json
```

The command defaults to the hosted endpoint `https://license-dropin.apps.grok.bot`. Pass `--endpoint` to target a self-hosted server. The command prints `tenantId`, `adminToken`, and the drop-in base URL. Save the admin token. Later imports need it:

```bash
npx lemonsqueezy-license-dropin import \
  --file backup.json \
  --tenant tn_... \
  --token lsd_...
```

Smoke test compatibility:

```bash
npx lemonsqueezy-license-dropin verify \
  --endpoint https://YOUR_DROPIN_HOST/t/TENANT_ID \
  --key 38b1460a-5104-4067-a91d-77b872934d51
```

Generate a D1 seed for self-hosting:

```bash
npx lemonsqueezy-license-dropin import \
  --file backup.json \
  --sql-out seed.sql \
  --tenant selfhost
```

## Hosted migration

Hosted app: https://license-dropin.apps.grok.bot

1. Open the hosted app.
2. Click Activate, Validate, or Deactivate in the sandbox to see the live JSON.
3. Export keys with `npx lemonsqueezy-license-dropin export`, then paste or upload that backup, or click Load Sample Keys. Lemon Squeezy order CSVs do not include license keys.
4. Create the hosted endpoint. You get a live validate URL for up to 25 keys.
5. Click Test `/v1/licenses/validate`.
6. Save the tenant ID, admin token, and recovery file before checkout. If you need more than 25 keys, use the $19 Pro button. The page creates or reuses a tenant first, then opens checkout with `?client_reference_id=<tenantId>` on the default Stripe Payment Link `https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00`, or on `CHECKOUT_URL` when that env var is set. After payment, pending keys import into that tenant.
7. Use Manage licenses on the hosted page to search keys, add a key, disable or re-enable a key, reset devices, download an export, or delete the tenant.

Create a tenant over HTTP:

```bash
curl -X POST https://YOUR_DROPIN_HOST/api/tenants \
  -H "Content-Type: application/json" \
  -d '{"payload":"key,status\nabc-1,inactive\n"}'
```

## Self-host on Cloudflare D1

```bash
git clone https://github.com/jeeem/lemonsqueezy-license-dropin.git
cd lemonsqueezy-license-dropin
npm install
npx wrangler d1 create lemonsqueezy-license-dropin
```

Put the returned database id into `apps/worker/wrangler.toml`. That file already sets `SELF_HOST=1`, so a Cloudflare self-host deploy does not use the hosted Free and Pro limits. Then:

```bash
npx wrangler d1 migrations apply lemonsqueezy-license-dropin --remote --config apps/worker/wrangler.toml
npx wrangler deploy --config apps/worker/wrangler.toml
```

Optional Worker vars and secrets:

| Name | Purpose |
| --- | --- |
| `SINGLE_TENANT_ID` | Enables root `/v1/licenses/*` routes for one self-hosted tenant |
| `SELF_HOST` | Set to `1` to lift the hosted Free and Pro key limits. Cloudflare self-host already sets this in `apps/worker/wrangler.toml` |
| `CHECKOUT_URL` | Optional override for the Pro checkout URL. Defaults to `https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00` |
| `PUBLIC_BASE_URL` | Public origin used in API responses |
| `STRIPE_WEBHOOK_SECRET` | Stripe endpoint secret (`whsec_...`) |
| `POLAR_WEBHOOK_SECRET` | Polar webhook secret |

Point Stripe at `POST /api/webhooks/stripe` and Polar at `POST /api/webhooks/polar`. Stripe events should carry `client_reference_id` or `metadata.tenant_id`. Polar events should carry `metadata.tenant_id`.

Apply a CLI seed after migrations:

```bash
npx wrangler d1 execute lemonsqueezy-license-dropin --remote --file seed.sql --config apps/worker/wrangler.toml
```

## Node server

`apps/worker` also builds and starts as a standard Node HTTP server. It listens on `0.0.0.0` and `PORT`, which is what Grok Build and other Node hosts expect.

```bash
cd apps/worker
npm install
npm run build
SELF_HOST=1 DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DB PORT=8787 npm start
```

The server uses Postgres when `DATABASE_URL` is set, and PGlite otherwise. `DATABASE_URL` is needed for persistence. Without it, a production Node process keeps data only in memory. Root `/v1/licenses/*` routes default to the seeded `demo` tenant. `SELF_HOST=1` makes this Node server ignore the hosted Free and Pro key limits. The hosted app at https://license-dropin.apps.grok.bot leaves `SELF_HOST` unset and keeps those limits.

## Migration guide

The searchable guide lives in [`docs/`](docs/) and is meant for GitHub Pages:

- [Lemon Squeezy license key migration before March 31, 2027](docs/index.html)

It covers export, import, the URL swap, caching a valid license during outages, un-updated app versions that still call Lemon Squeezy, and self-hosting. Examples for Electron, Tauri, and WordPress are in [`examples/`](examples/).

## Data and support

The hosted app stores tenant IDs, hashed admin tokens, hashed recovery codes, license keys, activations, pending imports, and the Stripe email and checkout session ID from a paid upgrade. Buyer email and checkout session ID are not shown publicly. Download an export from the admin panel, or delete the tenant there after confirmation. This service has no uptime guarantee. Payment questions can use the receipt email from Stripe.

## Local development

```bash
npm install
npm test
npm run build
npm run dev
```

The local server listens on `http://0.0.0.0:8787` unless `HOST` or `PORT` is set.

## API map

License drop-in (same contract as Lemon Squeezy):

- `POST /t/:tenantId/v1/licenses/activate`
- `POST /t/:tenantId/v1/licenses/validate`
- `POST /t/:tenantId/v1/licenses/deactivate`
- `POST /v1/licenses/*` for the demo tenant, or for `SINGLE_TENANT_ID` when that env var is set

Migration (no user accounts):

- `GET /api/tenants`
- `POST /api/tenants`
- `POST /api/tenants/:tenantId/import` with `Authorization: Bearer <adminToken>`
- `GET /api/tenants/:tenantId/status`
- `GET /api/tenants/:tenantId/keys` with the admin token
- `POST /api/tenants/:tenantId/keys` with the admin token
- `GET /api/tenants/:tenantId/export` with the admin token
- `DELETE /api/tenants/:tenantId` with the admin token
- `POST /api/tenants/:tenantId/recover` with a recovery code
- `GET /health`

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Coding agents should also read [AGENTS.md](AGENTS.md).

## License

MIT. See [LICENSE](LICENSE).

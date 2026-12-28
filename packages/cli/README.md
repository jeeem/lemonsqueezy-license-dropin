# lemonsqueezy-license-dropin

CLI for the Lemon Squeezy license key migration. Export every license key and instance before March 31, 2027, then import that backup into a drop-in License API that keeps `/v1/licenses/activate`, `/v1/licenses/validate`, and `/v1/licenses/deactivate` working.

MIT licensed. The published package is self-contained, so `npx lemonsqueezy-license-dropin` does not need a separate SDK install.

## Install

```bash
npx lemonsqueezy-license-dropin --help
```

Or install globally:

```bash
npm install -g lemonsqueezy-license-dropin
```

## Export a backup

```bash
npx lemonsqueezy-license-dropin export \
  --api-key "$LEMON_SQUEEZY_API_KEY" \
  --out backup.json
```

This paginates `GET /v1/license-keys` and `GET /v1/license-key-instances`, then writes `backup.json` and `backup.csv`.

## Import into a hosted drop-in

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

Free hosted tenants accept up to 25 keys with no account. Pro is $19 one-time for up to 5,000 keys. Those limits apply to the hosted app at https://license-dropin.apps.grok.bot. A self-hosted server can run without them.

## Verify the Lemon Squeezy JSON contract

```bash
npx lemonsqueezy-license-dropin verify \
  --endpoint https://YOUR_DROPIN_HOST/t/TENANT_ID \
  --key 38b1460a-5104-4067-a91d-77b872934d51
```

A compatible endpoint accepts form or JSON bodies and returns `valid`, `error`, `license_key`, `instance`, and `meta`.

## Write a D1 seed for self-hosting

```bash
npx lemonsqueezy-license-dropin import \
  --file backup.json \
  --sql-out seed.sql \
  --tenant selfhost
```

## One line URL swap

```diff
- POST https://api.lemonsqueezy.com/v1/licenses/validate
+ POST https://YOUR_DROPIN_HOST/t/TENANT_ID/v1/licenses/validate
```

Keep sending `license_key`, and `instance_name` or `instance_id` when you activate or deactivate.

## Links

- Hosted app: https://license-dropin.apps.grok.bot
- Repository: https://github.com/jeeem/lemonsqueezy-license-dropin
- Issues: https://github.com/jeeem/lemonsqueezy-license-dropin/issues

## License

MIT. See [LICENSE](LICENSE).

# Electron migration example

Electron apps often call the Lemon Squeezy License API from the main process. After March 31, 2027 those hosted checks stop. Import existing keys first, then change only the base URL.

## Import current keys

```bash
npx lemonsqueezy-license-dropin export --api-key "$LEMON_SQUEEZY_API_KEY" --out backup.json
npx lemonsqueezy-license-dropin import --file backup.json
```

Save the tenant ID. Point the app at `https://license-dropin.apps.grok.bot/t/TENANT_ID` or your self-hosted host.

## Before and after

`before.js` calls `https://api.lemonsqueezy.com/v1/licenses/activate` with `instance_name`.

`after.js` uses the same body and stores the returned instance id with `electron-store`. Only the base URL changes.

Un-updated installs keep calling Lemon Squeezy until the customer installs a new build.

# Worker

Cloudflare Worker and Node HTTP server for the Lemon Squeezy license drop-in.

```bash
npm install
npm run build
PORT=8787 npm start
```

The Node server listens on `0.0.0.0` and `process.env.PORT`. Cloudflare deploys still use `wrangler.toml` and the D1 binding.

See the root README for deploy steps.

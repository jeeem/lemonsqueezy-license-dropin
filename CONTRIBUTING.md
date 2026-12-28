# Contributing

Issues and pull requests are welcome at https://github.com/jeeem/lemonsqueezy-license-dropin.

1. Run `npm install`, `npm run typecheck`, `npm test`, and `npm run build`.
2. Keep the Lemon Squeezy license response contract unchanged. Activate, validate, and deactivate should still accept the same form or JSON fields and return the same JSON shape.
3. Do not add telemetry.
4. Keep changes small.
5. A pull request should say what changed and how it was tested.

Hosted Free and Pro limits apply only to the hosted app at https://license-dropin.apps.grok.bot. A self-hosted install can run without those limits. Set `SELF_HOST=1`, or generate a D1 seed with the CLI and load it into your own database.

## Contributor Rules

1. **No paid bounties or paid-work solicitations.** This is an unpaid open-source repository. Comments asking for payment to work on issues will be hidden or closed as spam.
2. **No `/assign` reservations.** Do not wait for assignment. The first clean, well-tested pull request that solves the issue wins.
3. **Local verification required.** Before opening a pull request, run `npm run typecheck`, `npm test`, and `npm run build` locally and confirm they pass. Also pack the CLI and confirm `npx lemonsqueezy-license-dropin --help` exits 0 from a clean install. Unverified or drive-by pull requests will be closed.

Coding agents follow the same rules. See [AGENTS.md](AGENTS.md).

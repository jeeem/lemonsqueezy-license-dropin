import { flagString, parseArgs, requireFlag } from "./args.js";
import { exportLicenseKeys } from "./export.js";
import { importLicenseKeys } from "./import-cmd.js";
import { verifyEndpoint } from "./verify.js";

const HELP = `lemonsqueezy-license-dropin

Drop-in replacement toolkit for the Lemon Squeezy License API.

Usage:
  lemonsqueezy-license-dropin export --api-key <key> --out <file>
  lemonsqueezy-license-dropin import --file <file> [--endpoint <url>] [--tenant <id> --token <token>]
  lemonsqueezy-license-dropin import --file <file> --sql-out <file> [--tenant <id>]
  lemonsqueezy-license-dropin verify --endpoint <url> --key <license_key>

Hosted endpoint default: https://license-dropin.apps.grok.bot

Commands:
  export   Paginate Lemon Squeezy license keys and instances into JSON + CSV
  import   Upload an export to a hosted drop-in, or write a D1 SQL seed
  verify   Smoke test /v1/licenses/validate for Lemon Squeezy compatibility
`;

export async function runCli(argv: string[], io: { log: (msg: string) => void; error: (msg: string) => void } = {
  log: console.log,
  error: console.error,
}): Promise<number> {
  const parsed = parseArgs(argv);
  if (parsed.flags.help || parsed.command === "help" || parsed.command === "--help" || parsed.command === "-h") {
    io.log(HELP);
    return 0;
  }
  if (!parsed.command) {
    io.log(HELP);
    return 1;
  }

  try {
    if (parsed.command === "export") {
      const result = await exportLicenseKeys({
        apiKey: requireFlag(parsed.flags, "api-key"),
        out: requireFlag(parsed.flags, "out"),
      });
      io.log(`Exported ${result.keys.length} keys`);
      io.log(`JSON: ${result.jsonPath}`);
      io.log(`CSV:  ${result.csvPath}`);
      return 0;
    }

    if (parsed.command === "import") {
      const result = await importLicenseKeys({
        file: requireFlag(parsed.flags, "file"),
        endpoint: flagString(parsed.flags, "endpoint"),
        tenant: flagString(parsed.flags, "tenant"),
        token: flagString(parsed.flags, "token"),
        sqlOut: flagString(parsed.flags, "sql-out"),
      });
      io.log(`Imported ${result.imported} keys`);
      if (result.sqlPath) {
        io.log(`SQL: ${result.sqlPath}`);
      }
      if (result.response) {
        io.log(JSON.stringify(result.response, null, 2));
      }
      return 0;
    }

    if (parsed.command === "verify") {
      const result = await verifyEndpoint({
        endpoint: requireFlag(parsed.flags, "endpoint"),
        key: requireFlag(parsed.flags, "key"),
      });
      io.log(JSON.stringify(result.body, null, 2));
      if (!result.ok) {
        io.error(`Compatibility check failed: ${result.problems.join("; ")}`);
        return 1;
      }
      io.log(`Compatible validate response (HTTP ${result.status})`);
      return 0;
    }

    io.error(`Unknown command: ${parsed.command}`);
    io.log(HELP);
    return 1;
  } catch (error) {
    io.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

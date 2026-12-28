import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOSTED_ENDPOINT, importLicenseKeys } from "../src/import-cmd.js";

describe("importLicenseKeys hosted default", () => {
  it("defaults the hosted endpoint to the live drop-in", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ls-import-"));
    const file = join(dir, "backup.json");
    await writeFile(file, JSON.stringify({ keys: [{ key: "abc-1", status: "inactive" }] }), "utf8");

    let requested = "";
    const fetchImpl: typeof fetch = async (input) => {
      requested = String(input);
      return new Response(JSON.stringify({ imported: 1, tenantId: "tn_1", adminToken: "lsd_1" }), { status: 200 });
    };

    const result = await importLicenseKeys({ file, fetchImpl });
    expect(HOSTED_ENDPOINT).toBe("https://license-dropin.apps.grok.bot");
    expect(requested).toBe("https://license-dropin.apps.grok.bot/api/tenants");
    expect(result.imported).toBe(1);
  });
});

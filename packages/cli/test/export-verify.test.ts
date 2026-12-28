import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { exportLicenseKeys } from "../src/export.js";
import { compatibilityProblems, verifyEndpoint } from "../src/verify.js";

describe("exportLicenseKeys", () => {
  it("paginates keys and instances into JSON and CSV", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ls-export-"));
    const out = join(dir, "backup.json");
    const fetchImpl: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("/license-keys")) {
        return new Response(
          JSON.stringify({
            data: [
              {
                type: "license-keys",
                id: "1",
                attributes: {
                  key: "exported-key",
                  user_email: "dev@example.com",
                  activation_limit: 2,
                  status: "inactive",
                },
              },
            ],
            links: {},
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              type: "license-key-instances",
              id: "1",
              attributes: {
                license_key_id: 1,
                identifier: "inst-1",
                name: "laptop",
                created_at: "2024-01-01T00:00:00.000000Z",
              },
            },
          ],
        }),
        { status: 200 },
      );
    };

    const result = await exportLicenseKeys({
      apiKey: "test",
      out,
      fetchImpl,
      apiBase: "https://api.lemonsqueezy.test/v1",
    });
    expect(result.keys).toHaveLength(1);
    expect(result.keys[0]?.instances[0]?.id).toBe("inst-1");
    const json = JSON.parse(await readFile(result.jsonPath, "utf8")) as { keys: unknown[] };
    expect(json.keys).toHaveLength(1);
    const csv = await readFile(result.csvPath, "utf8");
    expect(csv).toContain("exported-key");
  });
});

describe("verifyEndpoint", () => {
  it("accepts a Lemon Squeezy compatible validate payload", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          valid: true,
          error: null,
          license_key: {
            id: 1,
            status: "inactive",
            key: "abc",
            activation_limit: 1,
            activation_usage: 0,
            created_at: "2024-01-01T00:00:00.000000Z",
            expires_at: null,
          },
          instance: null,
          meta: { store_id: 1 },
        }),
        { status: 200 },
      );
    const result = await verifyEndpoint({
      endpoint: "https://dropin.test",
      key: "abc",
      fetchImpl,
    });
    expect(result.ok).toBe(true);
  });

  it("flags missing compatibility fields", () => {
    expect(compatibilityProblems({ valid: true, error: null })).toContain(
      "Successful validate responses must include license_key",
    );
  });
});

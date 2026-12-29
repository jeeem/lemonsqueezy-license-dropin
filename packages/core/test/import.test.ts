import { describe, expect, it } from "vitest";
import { parseCsv, stringifyCsv } from "../src/csv.js";
import { parseCsvImport, parseImportPayload, parseJsonImport, toCsvExport } from "../src/import.js";
import { SAMPLE_CSV } from "../src/sample.js";

describe("csv helpers", () => {
  it("parses quoted commas and escaped quotes", () => {
    const rows = parseCsv('key,name\n"a,b","Say ""hi"""\n');
    expect(rows).toEqual([
      ["key", "name"],
      ["a,b", 'Say "hi"'],
    ]);
  });

  it("round trips stringifyCsv", () => {
    const csv = stringifyCsv([
      ["key", "name"],
      ["abc", "A, B"],
    ]);
    expect(parseCsv(csv)[1]).toEqual(["abc", "A, B"]);
  });
});

describe("parseCsvImport", () => {
  it("parses the sample CSV and groups instances", () => {
    const keys = parseCsvImport(SAMPLE_CSV);
    expect(keys).toHaveLength(3);
    const active = keys.find((item) => item.key.startsWith("80e15db5"));
    expect(active?.instances).toEqual([
      {
        id: "f70a79fa-6054-433e-9c1b-6075344292e4",
        name: "office-mac",
        created_at: "2024-06-02T10:00:00.000000Z",
      },
    ]);
    expect(active?.customer_email).toBe("grace@example.com");
    expect(active?.product_name).toBe("Studio Plugin");
  });

  it("accepts Lemon Squeezy dashboard style headers", () => {
    const csv = `License Key,User Email,Activation Limit,Status,Expires At
abc-1,dev@example.com,5,inactive,
`;
    const keys = parseCsvImport(csv);
    expect(keys[0]).toMatchObject({
      key: "abc-1",
      customer_email: "dev@example.com",
      activation_limit: 5,
      status: "inactive",
    });
  });

  it("joins pipe-separated instances from export scripts", () => {
    const csv = `key,instance_id,instance_name,instance_created_at
abc-1,id-1|id-2,Mac|Windows,2024-01-01T00:00:00.000000Z|2024-01-02T00:00:00.000000Z
`;
    const keys = parseCsvImport(csv);
    expect(keys[0]?.instances.map((item) => item.id)).toEqual(["id-1", "id-2"]);
  });

  it("treats unlimited aliases as a null limit", () => {
    const keys = parseCsvImport("key,activation_limit\nabc-1,unlimited\n");
    expect(keys[0]?.activation_limit).toBeNull();
  });

  it("ignores non-export text that has no key header", () => {
    expect(parseCsvImport("export const SAMPLE_KEYS = []\n")).toEqual([]);
  });

  it("marks a CSV key disabled when only status=disabled is present", () => {
    const keys = parseCsvImport("key,status\nabc-disabled,disabled\n");
    expect(keys[0]).toMatchObject({ key: "abc-disabled", status: "disabled", disabled: true });
  });
});

describe("parseJsonImport", () => {
  it("parses a portable export", () => {
    const keys = parseJsonImport({
      format: "lemonsqueezy-license-dropin",
      version: 1,
      keys: [{ key: "abc", status: "inactive", activation_limit: 2, instances: [] }],
    });
    expect(keys[0]?.key).toBe("abc");
    expect(keys[0]?.activation_limit).toBe(2);
  });

  it("parses Lemon Squeezy JSON:API license key lists and instances", () => {
    const keys = parseJsonImport({
      data: [
        {
          type: "license-keys",
          id: "9",
          attributes: {
            key: "json-api-key",
            user_email: "dev@example.com",
            user_name: "Dev",
            activation_limit: 4,
            status: "inactive",
            expires_at: null,
            created_at: "2024-05-24T14:15:07.000000Z",
            store_id: 1,
            product_id: 2,
            customer_id: 3,
            order_id: 4,
            disabled: 0,
          },
        },
      ],
      instances: [
        {
          type: "license-key-instances",
          id: "1",
          attributes: {
            license_key_id: 9,
            identifier: "inst-json",
            name: "laptop",
            created_at: "2024-06-01T00:00:00.000000Z",
          },
        },
      ],
    });
    expect(keys[0]).toMatchObject({
      id: 9,
      key: "json-api-key",
      customer_email: "dev@example.com",
      customer_name: "Dev",
      activation_limit: 4,
    });
    expect(keys[0]?.instances[0]?.id).toBe("inst-json");
  });

  it("parses a raw array of keys", () => {
    const keys = parseImportPayload(JSON.stringify([{ license_key: "arr-1", variant_name: "Pro" }]));
    expect(keys[0]).toMatchObject({ key: "arr-1", variant_name: "Pro" });
  });
});

describe("toCsvExport", () => {
  it("writes one row per instance", () => {
    const csv = toCsvExport(parseCsvImport(SAMPLE_CSV));
    expect(csv.split("\n").filter(Boolean).length).toBe(4);
  });
});

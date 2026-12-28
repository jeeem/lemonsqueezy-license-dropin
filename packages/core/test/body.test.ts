import { describe, expect, it } from "vitest";
import { parseLicenseRequestBodySync } from "../src/body.js";

describe("parseLicenseRequestBodySync", () => {
  it("parses application/x-www-form-urlencoded bodies", () => {
    const fields = parseLicenseRequestBodySync(
      "application/x-www-form-urlencoded",
      "license_key=abc&instance_name=MacBook",
    );
    expect(fields).toEqual({
      license_key: "abc",
      instance_name: "MacBook",
      instance_id: undefined,
    });
  });

  it("parses application/json bodies", () => {
    const fields = parseLicenseRequestBodySync(
      "application/json",
      JSON.stringify({ license_key: "abc", instance_id: "inst-1" }),
    );
    expect(fields.license_key).toBe("abc");
    expect(fields.instance_id).toBe("inst-1");
  });

  it("detects JSON even without a content type", () => {
    const fields = parseLicenseRequestBodySync(null, '{"license_key":"xyz"}');
    expect(fields.license_key).toBe("xyz");
  });

  it("returns empty fields for blank bodies", () => {
    expect(parseLicenseRequestBodySync("application/json", "  ")).toEqual({});
  });

  it("ignores invalid JSON", () => {
    expect(parseLicenseRequestBodySync("application/json", "{nope")).toEqual({});
  });
});

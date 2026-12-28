import { describe, expect, it } from "vitest";
import { parseArgs, requireFlag } from "../src/args.js";

describe("parseArgs", () => {
  it("parses commands and flags", () => {
    const parsed = parseArgs(["export", "--api-key", "secret", "--out", "backup.json"]);
    expect(parsed.command).toBe("export");
    expect(parsed.flags["api-key"]).toBe("secret");
    expect(parsed.flags.out).toBe("backup.json");
  });

  it("parses --flag=value syntax", () => {
    const parsed = parseArgs(["verify", "--endpoint=https://example.test", "--key=abc"]);
    expect(parsed.flags.endpoint).toBe("https://example.test");
    expect(parsed.flags.key).toBe("abc");
  });

  it("throws when a required flag is missing", () => {
    expect(() => requireFlag({}, "file")).toThrow("Missing required flag --file");
  });
});

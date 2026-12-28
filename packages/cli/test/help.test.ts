import { describe, expect, it } from "vitest";
import { runCli } from "../src/cli.js";

describe("runCli help", () => {
  it("prints help and exits 0 for --help", async () => {
    const lines: string[] = [];
    const code = await runCli(["--help"], {
      log: (msg) => lines.push(msg),
      error: (msg) => lines.push(msg),
    });
    expect(code).toBe(0);
    expect(lines.join("\n")).toContain("lemonsqueezy-license-dropin export");
  });
});

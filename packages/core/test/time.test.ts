import { describe, expect, it } from "vitest";
import { formatLsTimestamp, isExpired, parseFlexibleDate } from "../src/time.js";

describe("time helpers", () => {
  it("formats timestamps with Lemon Squeezy microseconds", () => {
    expect(formatLsTimestamp("2021-01-24T14:15:07.000Z")).toBe("2021-01-24T14:15:07.000000Z");
  });

  it("parses space-separated timestamps", () => {
    const date = parseFlexibleDate("2023-03-25 11:10:18");
    expect(date?.toISOString()).toBe("2023-03-25T11:10:18.000Z");
  });

  it("detects expired timestamps", () => {
    expect(isExpired("2020-01-01T00:00:00.000000Z", new Date("2026-01-01T00:00:00Z"))).toBe(true);
    expect(isExpired(null)).toBe(false);
  });
});

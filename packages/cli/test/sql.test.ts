import { describe, expect, it } from "vitest";
import { generateD1SeedSql, sqlString } from "../src/sql.js";

describe("generateD1SeedSql", () => {
  it("escapes quotes and writes keys plus instances", () => {
    const sql = generateD1SeedSql(
      [
        {
          id: 7,
          key: "abc'def",
          status: "active",
          activation_limit: 2,
          expires_at: null,
          created_at: "2024-01-01T00:00:00.000000Z",
          customer_email: "dev@example.com",
          customer_name: "O'Neil",
          product_name: "Plugin",
          variant_name: "Default",
          store_id: 1,
          order_id: 2,
          order_item_id: 3,
          product_id: 4,
          variant_id: 5,
          customer_id: 6,
          disabled: false,
          subscription_active: true,
          instances: [{ id: "inst-1", name: "Mac", created_at: "2024-01-02T00:00:00.000000Z" }],
        },
      ],
      { tenantId: "selfhost" },
    );
    expect(sql).toContain("INSERT OR IGNORE INTO tenants");
    expect(sql).toContain("1000000");
    expect(sql).toContain("'abc''def'");
    expect(sql).toContain("'O''Neil'");
    expect(sql).toContain("INSERT OR REPLACE INTO instances");
    expect(sqlString("a'b")).toBe("'a''b'");
  });
});

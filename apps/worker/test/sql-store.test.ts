import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseCsvImport } from "@lemonsqueezy-license-dropin/core";
import { describe, expect, it } from "vitest";
import { openSqliteStore } from "../src/storage/sqlite.js";
import { SqlLicenseStore } from "../src/storage/sql.js";

describe("sql license store", () => {
  it("does not restore deactivated devices on reimport and keeps disabled keys disabled", async () => {
    const dir = mkdtempSync(join(tmpdir(), "lsd-sql-"));
    const opened = openSqliteStore(join(dir, "test.sqlite"));
    const store = new SqlLicenseStore(opened.db);
    await store.createTenant({
      id: "tn_sql",
      adminTokenHash: "hash",
      plan: "pro",
      keyLimit: 25,
      createdAt: new Date().toISOString(),
    });

    const backup = parseCsvImport(
      "key,status,instance_id,instance_name\nlive-key,active,dev-1,laptop\ndisabled-key,disabled,dev-2,desk\n",
    );
    await store.upsertKeys("tn_sql", backup, 25);
    await store.deleteInstance("tn_sql", "live-key", "dev-1");
    await store.deleteInstance("tn_sql", "disabled-key", "dev-2");

    const again = await store.upsertKeys("tn_sql", backup, 25);
    expect(again.skipped).toBe(2);
    expect((await store.getKey("tn_sql", "live-key"))?.instances).toEqual([]);
    const disabled = await store.getKey("tn_sql", "disabled-key");
    expect(disabled?.disabled).toBe(true);
    expect(disabled?.status).toBe("disabled");

    const refreshed = await store.upsertKeys("tn_sql", backup, 25, { refresh: true });
    expect(refreshed.updated).toBe(2);
    expect((await store.getKey("tn_sql", "live-key"))?.instances).toEqual([]);
    expect(await store.wasInstanceDeactivated("tn_sql", "live-key", "dev-1")).toBe(true);
    opened.close();
  });
});

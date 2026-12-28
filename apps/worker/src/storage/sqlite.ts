import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { SqlDatabase, SqlStatement } from "./sql.js";

export function openSqliteStore(path: string): { db: SqlDatabase; close: () => void } {
  mkdirSync(dirname(path), { recursive: true });
  const sqlite = new DatabaseSync(path);
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      admin_token_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      key_limit INTEGER NOT NULL DEFAULT 25,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS license_keys (
      id INTEGER NOT NULL,
      tenant_id TEXT NOT NULL,
      key TEXT NOT NULL,
      status TEXT NOT NULL,
      activation_limit INTEGER,
      expires_at TEXT,
      created_at TEXT NOT NULL,
      disabled INTEGER NOT NULL DEFAULT 0,
      subscription_active INTEGER NOT NULL DEFAULT 1,
      store_id INTEGER,
      order_id INTEGER,
      order_item_id INTEGER,
      product_id INTEGER,
      product_name TEXT,
      variant_id INTEGER,
      variant_name TEXT,
      customer_id INTEGER,
      customer_name TEXT,
      customer_email TEXT,
      PRIMARY KEY (tenant_id, key)
    );
    CREATE TABLE IF NOT EXISTS instances (
      id TEXT NOT NULL,
      tenant_id TEXT NOT NULL,
      license_key_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      deactivated_at TEXT,
      PRIMARY KEY (tenant_id, id)
    );
  `);

  const db: SqlDatabase = {
    prepare(query: string): SqlStatement {
      const statement = sqlite.prepare(query);
      let bound: unknown[] = [];
      const api: SqlStatement = {
        bind(...values: unknown[]) {
          bound = values;
          return api;
        },
        async first<T>() {
          const row = statement.get(...(bound as never[])) as T | undefined;
          return row ?? null;
        },
        async all<T>() {
          const results = statement.all(...(bound as never[])) as T[];
          return { results };
        },
        async run() {
          return statement.run(...(bound as never[]));
        },
      };
      return api;
    },
  };

  return {
    db,
    close: () => sqlite.close(),
  };
}

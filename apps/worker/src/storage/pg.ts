import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import type { SqlBatchStatement, SqlDatabase, SqlStatement } from "./sql.js";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
const cache = globalThis as unknown as {
  dropinPool?: pg.Pool;
  dropinLocal?: Promise<PGlite>;
};

export async function openPgStore(): Promise<SqlDatabase> {
  if (databaseUrl !== "") {
    cache.dropinPool ??= new pg.Pool({
      connectionString: databaseUrl,
      max: 5,
      connectionTimeoutMillis: 5000,
    });
    await migratePg(cache.dropinPool);
    return wrapPg(cache.dropinPool);
  }

  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error("DATABASE_URL is not set: declare the database in cursor-app.json and publish again");
  }

  cache.dropinLocal ??= startLocal().catch((error: unknown) => {
    cache.dropinLocal = undefined;
    throw error;
  });
  return wrapPglite(await cache.dropinLocal);
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  await db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set(
    (await db.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name),
  );
  const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((name) => !done.has(name))) {
    await db.exec(await readFile(`migrations/${file}`, "utf8"));
    await db.query("insert into schema_migrations (name) values ($1)", [file]);
  }
  return db;
}

async function migratePg(pool: pg.Pool): Promise<void> {
  await pool.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set((await pool.query("select name from schema_migrations")).rows.map((row) => row.name));
  const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((name) => !done.has(name))) {
    await pool.query(await readFile(`migrations/${file}`, "utf8"));
    await pool.query("insert into schema_migrations (name) values ($1)", [file]);
  }
}

function wrapPg(pool: pg.Pool): SqlDatabase {
  return {
    prepare(query: string): SqlStatement {
      return makeStatement(async (sql, params) => {
        const result = await pool.query(sql, params);
        return result.rows as Record<string, unknown>[];
      }, query);
    },
    async batch(statements: SqlBatchStatement[]) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const statement of statements) {
          await client.query(toPg(statement.sql), statement.params ?? []);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

function wrapPglite(db: PGlite): SqlDatabase {
  return {
    prepare(query: string): SqlStatement {
      return makeStatement(async (sql, params) => {
        const result = await db.query(sql, params);
        return result.rows as Record<string, unknown>[];
      }, query);
    },
    async batch(statements: SqlBatchStatement[]) {
      await db.transaction(async (tx) => {
        for (const statement of statements) {
          await tx.query(toPg(statement.sql), statement.params ?? []);
        }
      });
    },
  };
}

function makeStatement(
  runQuery: (sql: string, params: unknown[]) => Promise<Record<string, unknown>[]>,
  query: string,
): SqlStatement {
  let bound: unknown[] = [];
  const statement: SqlStatement = {
    bind(...values: unknown[]) {
      bound = values;
      return statement;
    },
    async first<T>() {
      const rows = await runQuery(toPg(query), bound);
      return ((rows[0] as T | undefined) ?? null) as T | null;
    },
    async all<T>() {
      const rows = await runQuery(toPg(query), bound);
      return { results: rows as T[] };
    },
    async run() {
      await runQuery(toPg(query), bound);
    },
  };
  return statement;
}

function toPg(query: string): string {
  let index = 0;
  return query.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
}

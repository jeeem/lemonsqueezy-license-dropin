import { resolveCheckoutUrl, type WorkerEnv } from "./env.js";
import { openPgStore } from "./storage/pg.js";
import { SqlLicenseStore } from "./storage/sql.js";
import type { LicenseStore } from "./storage/types.js";

export interface Runtime {
  env: WorkerEnv;
  store: LicenseStore;
}

let runtimePromise: Promise<Runtime> | undefined;

export function getRuntime(): Promise<Runtime> {
  runtimePromise ??= createRuntime();
  return runtimePromise;
}

async function createRuntime(): Promise<Runtime> {
  const store = new SqlLicenseStore(await openPgStore());
  const env: WorkerEnv = {
    SINGLE_TENANT_ID: process.env.SINGLE_TENANT_ID ?? "demo",
    SELF_HOST: process.env.SELF_HOST,
    CHECKOUT_URL: resolveCheckoutUrl(process.env.CHECKOUT_URL),
    PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    POLAR_WEBHOOK_SECRET: process.env.POLAR_WEBHOOK_SECRET,
    STORAGE: process.env.DATABASE_URL?.trim() ? "postgres" : "pglite",
  };
  return { env, store };
}

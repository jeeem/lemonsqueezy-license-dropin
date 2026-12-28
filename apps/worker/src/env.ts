export const DEFAULT_CHECKOUT_URL = "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00";

export interface WorkerEnv {
  DB?: D1DatabaseLike;
  SINGLE_TENANT_ID?: string;
  SELF_HOST?: string;
  CHECKOUT_URL?: string;
  PUBLIC_BASE_URL?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  POLAR_WEBHOOK_SECRET?: string;
  STORAGE?: "postgres" | "pglite" | "d1";
}

export function resolveCheckoutUrl(checkoutUrl?: string | null): string {
  const value = checkoutUrl?.trim();
  return value ? value : DEFAULT_CHECKOUT_URL;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch?(statements: D1PreparedStatementLike[]): Promise<unknown>;
  exec?(query: string): Promise<unknown>;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

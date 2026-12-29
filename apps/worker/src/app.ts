import {
  FREE_KEY_LIMIT,
  PRO_KEY_LIMIT,
  SELF_HOST_KEY_LIMIT,
  activateLicense,
  deactivateLicense,
  parseImportPayload,
  parseLicenseRequestBodySync,
  SAMPLE_KEYS,
  validateLicense,
  type NormalizedLicenseKey,
} from "@lemonsqueezy-license-dropin/core";
import { randomId, sha256Hex, timingSafeEqual } from "./crypto.js";
import { resolveCheckoutUrl, type WorkerEnv } from "./env.js";
import { bearerToken, emptyCors, json, readRawBody, requestOrigin, text } from "./http.js";
import { allowTenantCreate, clientIp } from "./rate-limit.js";
import type { LicenseStore } from "./storage/types.js";
import { renderAppHtml } from "./ui.js";
import {
  configuredWebhookSecret,
  extractTenantIdFromPolar,
  extractTenantIdFromStripe,
  isPolarUpgradeEvent,
  isStripeUpgradeEvent,
  verifyPolarSignature,
  verifyStripeSignature,
} from "./webhooks.js";

export async function handleRequest(request: Request, env: WorkerEnv, store: LicenseStore): Promise<Response> {
  if (request.method === "OPTIONS") {
    return emptyCors();
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  try {
    await ensureDemoTenant(store, env);
    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      return text(renderAppHtml(), 200, "text/html; charset=utf-8");
    }
    if (request.method === "GET" && path === "/api/config") {
      return json({
        checkoutUrl: resolveCheckoutUrl(env.CHECKOUT_URL),
        freeKeyLimit: FREE_KEY_LIMIT,
        proKeyLimit: PRO_KEY_LIMIT,
        proPriceUsd: 19,
        selfHost: isSelfHost(env),
      });
    }
    if (request.method === "GET" && path === "/health") {
      return json({ ok: true, storage: env.STORAGE ?? "unknown" });
    }
    if (request.method === "GET" && path === "/favicon.ico") {
      return new Response(null, { status: 204 });
    }
    if (request.method === "GET" && path === "/api/tenants") {
      return json({
        ok: true,
        create: "POST /api/tenants",
        demoTenantId: "demo",
        demoKey: SAMPLE_KEYS[0]?.key ?? null,
      });
    }
    if (request.method === "POST" && path === "/api/tenants") {
      return createTenant(request, env, store);
    }

    const tenantApi = path.match(/^\/api\/tenants\/([^/]+)(?:\/(import|status))?$/);
    if (tenantApi) {
      const tenantId = decodeURIComponent(tenantApi[1] ?? "");
      const action = tenantApi[2];
      if (request.method === "GET" && action === "status") {
        return tenantStatus(request, env, store, tenantId);
      }
      if (request.method === "POST" && action === "import") {
        return importKeys(request, env, store, tenantId);
      }
    }

    if (request.method === "POST" && path === "/api/webhooks/stripe") {
      return stripeWebhook(request, env, store);
    }
    if (request.method === "POST" && path === "/api/webhooks/polar") {
      return polarWebhook(request, env, store);
    }

    const tenantLicense = path.match(/^\/t\/([^/]+)\/v1\/licenses\/(activate|validate|deactivate)$/);
    if (tenantLicense && request.method === "POST") {
      return licenseAction(request, store, decodeURIComponent(tenantLicense[1] ?? ""), tenantLicense[2] as LicenseAction);
    }

    const rootLicense = path.match(/^\/v1\/licenses\/(activate|validate|deactivate)$/);
    if (rootLicense && request.method === "POST") {
      const tenantId = env.SINGLE_TENANT_ID || "demo";
      await ensureTenant(store, tenantId, isSelfHost(env) ? SELF_HOST_KEY_LIMIT : PRO_KEY_LIMIT);
      return licenseAction(request, store, tenantId, rootLicense[1] as LicenseAction);
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    if (error instanceof Error && error.message === "PAYLOAD_TOO_LARGE") {
      return json({ error: "Payload too large." }, 413);
    }
    return json({ error: "Internal server error." }, 500);
  }
}

type LicenseAction = "activate" | "validate" | "deactivate";

async function createTenant(request: Request, env: WorkerEnv, store: LicenseStore): Promise<Response> {
  if (!allowTenantCreate(clientIp(request))) {
    return json({ error: "Too many tenants created from this address. Try again later.", code: "RATE_LIMIT" }, 429);
  }

  const raw = await readRawBody(request);
  const parsed = parseCreateBody(raw, request.headers.get("Content-Type"));
  const selfHost = isSelfHost(env);
  const keyLimit = selfHost ? SELF_HOST_KEY_LIMIT : FREE_KEY_LIMIT;
  const overLimit = !selfHost && parsed.keys.length > FREE_KEY_LIMIT;

  const tenantId = randomId("tn_");
  const adminToken = randomId("lsd_", 24);
  await store.createTenant({
    id: tenantId,
    adminTokenHash: await sha256Hex(adminToken),
    plan: selfHost ? "pro" : "free",
    keyLimit,
    createdAt: new Date().toISOString(),
  });

  let importResult = { imported: 0, updated: 0, total: 0 };
  if (!overLimit && parsed.keys.length > 0) {
    importResult = await store.upsertKeys(tenantId, parsed.keys, keyLimit);
  }

  const origin = requestOrigin(request, env.PUBLIC_BASE_URL);
  const checkoutUrl = overLimit ? tenantCheckoutUrl(env, tenantId) : undefined;
  return json({
    tenantId,
    adminToken,
    plan: selfHost ? "pro" : "free",
    keyLimit,
    keyCount: importResult.total,
    dropInBaseUrl: `${origin}/t/${tenantId}`,
    imported: importResult.imported,
    upgrade: overLimit,
    pendingImport: overLimit,
    pendingKeyCount: overLimit ? parsed.keys.length : 0,
    code: overLimit ? "FREE_KEY_LIMIT" : undefined,
    checkoutUrl,
    message: overLimit
      ? `Free tenants can import up to ${FREE_KEY_LIMIT} keys. Upgrade to Pro for ${PRO_KEY_LIMIT} keys. ${checkoutUrl}`
      : undefined,
  });
}

async function importKeys(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  const tenant = await authorizeTenant(request, store, tenantId);
  if (tenant instanceof Response) return tenant;
  const raw = await readRawBody(request);
  const keys = parseIncomingKeys(raw, request.headers.get("Content-Type"));
  const keyLimit = isSelfHost(env) ? SELF_HOST_KEY_LIMIT : tenant.keyLimit;
  try {
    const result = await store.upsertKeys(tenantId, keys, keyLimit);
    return json({
      tenantId,
      plan: tenant.plan,
      keyLimit,
      ...result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "KEY_LIMIT") {
      const checkoutUrl = tenant.plan === "free" ? tenantCheckoutUrl(env, tenantId) : undefined;
      return json(
        {
          error:
            tenant.plan === "free"
              ? `Free tenants can import up to ${FREE_KEY_LIMIT} keys. Upgrade to Pro for ${PRO_KEY_LIMIT} keys. ${checkoutUrl}`
              : `This tenant can import up to ${tenant.keyLimit} keys.`,
          code: "KEY_LIMIT",
          upgrade: tenant.plan === "free",
          checkoutUrl,
        },
        402,
      );
    }
    throw error;
  }
}

async function tenantStatus(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  const tenant = await store.getTenant(tenantId);
  if (!tenant) {
    return json({ error: "Tenant not found." }, 404);
  }
  const origin = requestOrigin(request, env.PUBLIC_BASE_URL);
  return json({
    tenantId,
    plan: tenant.plan,
    keyCount: await store.countKeys(tenantId),
    keyLimit: tenant.keyLimit,
    dropInBaseUrl: `${origin}/t/${tenantId}`,
  });
}

async function licenseAction(
  request: Request,
  store: LicenseStore,
  tenantId: string,
  action: LicenseAction,
): Promise<Response> {
  const tenant = await store.getTenant(tenantId);
  if (!tenant) {
    return json({ error: "Tenant not found." }, 404);
  }
  const raw = await readRawBody(request);
  const fields = parseLicenseRequestBodySync(request.headers.get("Content-Type"), raw);
  const key = fields.license_key ? await store.getKey(tenantId, fields.license_key) : null;

  if (action === "activate") {
    const result = activateLicense(key, fields);
    if (result.mutation && fields.license_key) {
      await store.createInstance(tenantId, fields.license_key, result.mutation.instance);
    }
    return json(result.body, result.status);
  }

  if (action === "validate") {
    const result = validateLicense(key, fields);
    return json(result.body, result.status);
  }

  const previouslyDeactivated =
    fields.license_key && fields.instance_id
      ? await store.wasInstanceDeactivated(tenantId, fields.license_key, fields.instance_id)
      : false;
  const result = deactivateLicense(key, fields, { previouslyDeactivated });
  if (result.mutation && fields.license_key) {
    await store.deleteInstance(tenantId, fields.license_key, result.mutation.instanceId);
  }
  return json(result.body, result.status);
}

async function stripeWebhook(request: Request, env: WorkerEnv, store: LicenseStore): Promise<Response> {
  const secret = configuredWebhookSecret(env.STRIPE_WEBHOOK_SECRET);
  if (!secret) {
    return json({ error: "Stripe webhook secret is not configured." }, 503);
  }
  const raw = await readRawBody(request);
  const valid = await verifyStripeSignature(raw, request.headers.get("Stripe-Signature"), secret);
  if (!valid) {
    return json({ error: "Invalid Stripe signature." }, 400);
  }
  const event = JSON.parse(raw) as Record<string, unknown>;
  if (!isStripeUpgradeEvent(event)) {
    return json({ received: true, upgraded: false });
  }
  return upgradeFromWebhook(store, env, extractTenantIdFromStripe(event));
}

async function polarWebhook(request: Request, env: WorkerEnv, store: LicenseStore): Promise<Response> {
  const secret = configuredWebhookSecret(env.POLAR_WEBHOOK_SECRET);
  if (!secret) {
    return json({ error: "Polar webhook secret is not configured." }, 503);
  }
  const raw = await readRawBody(request);
  const valid = await verifyPolarSignature(
    raw,
    {
      id: request.headers.get("webhook-id"),
      timestamp: request.headers.get("webhook-timestamp"),
      signature: request.headers.get("webhook-signature"),
    },
    secret,
  );
  if (!valid) {
    return json({ error: "Invalid Polar signature." }, 403);
  }
  const event = JSON.parse(raw) as Record<string, unknown>;
  if (!isPolarUpgradeEvent(event)) {
    return json({ received: true, upgraded: false });
  }
  return upgradeFromWebhook(store, env, extractTenantIdFromPolar(event));
}

async function upgradeFromWebhook(
  store: LicenseStore,
  env: WorkerEnv,
  tenantId: string | null,
): Promise<Response> {
  if (!tenantId || isReservedTenant(tenantId, env)) {
    return json({ received: true, upgraded: false });
  }
  const existing = await store.getTenant(tenantId);
  if (!existing) {
    return json({ received: true, upgraded: false });
  }
  if (existing.plan === "pro" && existing.keyLimit >= PRO_KEY_LIMIT) {
    return json({
      received: true,
      upgraded: true,
      already: true,
      tenantId,
      plan: existing.plan,
      keyLimit: existing.keyLimit,
    });
  }
  const tenant = await store.upgradeTenant(tenantId, PRO_KEY_LIMIT);
  if (!tenant) {
    return json({ received: true, upgraded: false });
  }
  return json({ received: true, upgraded: true, tenantId, plan: tenant.plan, keyLimit: tenant.keyLimit });
}

function isReservedTenant(tenantId: string, env: WorkerEnv): boolean {
  return tenantId === "demo" || tenantId === (env.SINGLE_TENANT_ID || "demo");
}

async function authorizeTenant(request: Request, store: LicenseStore, tenantId: string) {
  const tenant = await store.getTenant(tenantId);
  if (!tenant) {
    return json({ error: "Tenant not found." }, 404);
  }
  const token = bearerToken(request);
  if (!token) {
    return json({ error: "Missing admin token." }, 401);
  }
  const hash = await sha256Hex(token);
  if (!timingSafeEqual(hash, tenant.adminTokenHash)) {
    return json({ error: "Invalid admin token." }, 403);
  }
  return tenant;
}

async function ensureDemoTenant(store: LicenseStore, env: WorkerEnv): Promise<void> {
  const keyLimit = isSelfHost(env) ? SELF_HOST_KEY_LIMIT : PRO_KEY_LIMIT;
  await ensureTenant(store, "demo", keyLimit);
  if ((await store.countKeys("demo")) === 0) {
    await store.upsertKeys("demo", SAMPLE_KEYS, keyLimit);
  }
}

async function ensureTenant(store: LicenseStore, tenantId: string, keyLimit = PRO_KEY_LIMIT): Promise<void> {
  const existing = await store.getTenant(tenantId);
  if (existing) return;
  await store.createTenant({
    id: tenantId,
    adminTokenHash: await sha256Hex(randomId("boot_")),
    plan: "pro",
    keyLimit,
    createdAt: new Date().toISOString(),
  });
}

function isSelfHost(env: WorkerEnv): boolean {
  const value = env.SELF_HOST?.trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

function tenantCheckoutUrl(env: WorkerEnv, tenantId: string): string {
  const url = new URL(resolveCheckoutUrl(env.CHECKOUT_URL));
  url.searchParams.set("client_reference_id", tenantId);
  return url.toString();
}

function parseCreateBody(raw: string, contentType: string | null): { keys: NormalizedLicenseKey[] } {
  if (!raw.trim()) {
    return { keys: [] };
  }
  const type = (contentType ?? "").toLowerCase();
  if (type.includes("application/json") || raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      if (typeof record.csv === "string") {
        return { keys: parseImportPayload(record.csv) };
      }
      if (typeof record.payload === "string") {
        return { keys: parseImportPayload(record.payload) };
      }
    }
    return { keys: parseImportPayload(raw) };
  }
  return { keys: parseImportPayload(raw) };
}

function parseIncomingKeys(raw: string, contentType: string | null): NormalizedLicenseKey[] {
  return parseCreateBody(raw, contentType).keys;
}

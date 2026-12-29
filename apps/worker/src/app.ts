import {
  FREE_KEY_LIMIT,
  PRO_KEY_LIMIT,
  SELF_HOST_KEY_LIMIT,
  activateLicense,
  deactivateLicense,
  parseImportPayload,
  parseLicenseRequestBodySync,
  SAMPLE_KEYS,
  toPortableExport,
  validateLicense,
  type NormalizedLicenseKey,
  type StoredLicenseKey,
} from "@lemonsqueezy-license-dropin/core";
import { randomId, sha256Hex, timingSafeEqual } from "./crypto.js";
import { resolveCheckoutUrl, type WorkerEnv } from "./env.js";
import { bearerToken, emptyCors, json, readRawBody, requestOrigin, text } from "./http.js";
import { allowAdminAction, allowRecover, allowTenantCreate, clientIp } from "./rate-limit.js";
import type { LicenseStore, TenantRecord } from "./storage/types.js";
import { renderAppHtml } from "./ui.js";
import {
  configuredWebhookSecret,
  extractStripeBuyer,
  extractTenantIdFromPolar,
  extractTenantIdFromStripe,
  isPolarUpgradeEvent,
  isStripeUpgradeEvent,
  verifyPolarSignature,
  verifyStripeSignature,
} from "./webhooks.js";

const IMPORT_BODY_LIMIT = 16_000_000;
const PENDING_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const LICENSE_BODY_LIMIT = 2_000_000;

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

    const recoverMatch = path.match(/^\/api\/tenants\/([^/]+)\/recover$/);
    if (recoverMatch && request.method === "POST") {
      return recoverTenant(request, env, store, decodeURIComponent(recoverMatch[1] ?? ""));
    }

    const tenantApi = path.match(
      /^\/api\/tenants\/([^/]+)(?:\/(import|status|keys|export)(?:\/(disable|enable|reset-devices))?)?$/,
    );
    if (tenantApi) {
      const tenantId = decodeURIComponent(tenantApi[1] ?? "");
      const action = tenantApi[2];
      const keyAction = tenantApi[3];
      if (request.method === "GET" && action === "status") {
        return tenantStatus(request, env, store, tenantId);
      }
      if (request.method === "POST" && action === "import") {
        return importKeys(request, env, store, tenantId);
      }
      if (request.method === "GET" && action === "keys" && !keyAction) {
        return listTenantKeys(request, env, store, tenantId, url);
      }
      if (request.method === "POST" && action === "keys" && !keyAction) {
        return createTenantKey(request, env, store, tenantId);
      }
      if (request.method === "POST" && action === "keys" && keyAction) {
        return mutateTenantKey(request, env, store, tenantId, keyAction);
      }
      if (request.method === "GET" && action === "export") {
        return exportTenantKeys(request, env, store, tenantId);
      }
      if (request.method === "DELETE" && !action) {
        return deleteTenant(request, env, store, tenantId);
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

  const raw = await readRawBody(request, IMPORT_BODY_LIMIT);
  const parsed = parseCreateBody(raw, request.headers.get("Content-Type"));
  const selfHost = isSelfHost(env);
  const keyLimit = selfHost ? SELF_HOST_KEY_LIMIT : FREE_KEY_LIMIT;
  const overLimit = !selfHost && parsed.keys.length > FREE_KEY_LIMIT;
  if (!selfHost && parsed.keys.length > PRO_KEY_LIMIT) {
    return json({ error: `Hosted tenants can import up to ${PRO_KEY_LIMIT} keys.`, code: "KEY_LIMIT" }, 402);
  }

  const tenantId = randomId("tn_");
  const adminToken = randomId("lsd_", 24);
  const recoveryCode = randomId("rcv_", 18);
  await store.createTenant({
    id: tenantId,
    adminTokenHash: await sha256Hex(adminToken),
    plan: selfHost ? "pro" : "free",
    keyLimit,
    createdAt: new Date().toISOString(),
    recoveryCodeHash: await sha256Hex(recoveryCode),
  });

  let importResult = { imported: 0, updated: 0, skipped: 0, total: 0 };
  if (!overLimit && parsed.keys.length > 0) {
    importResult = await store.upsertKeys(tenantId, parsed.keys, keyLimit);
  }
  if (overLimit) {
    await savePending(store, tenantId, raw, parsed.keys.length);
  }

  const origin = requestOrigin(request, env.PUBLIC_BASE_URL);
  const checkoutUrl = overLimit ? tenantCheckoutUrl(env, tenantId) : undefined;
  return json({
    tenantId,
    adminToken,
    recoveryCode,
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
      ? `Free tenants can import up to ${FREE_KEY_LIMIT} keys. Upgrade to Pro for ${PRO_KEY_LIMIT} keys. After payment, the pending keys import automatically. ${checkoutUrl}`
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
  const raw = await readRawBody(request, IMPORT_BODY_LIMIT);
  const keys = parseIncomingKeys(raw, request.headers.get("Content-Type"));
  const refresh = wantsRefresh(raw, request.headers.get("Content-Type"));
  const keyLimit = isSelfHost(env) ? SELF_HOST_KEY_LIMIT : tenant.keyLimit;
  try {
    const result = await store.upsertKeys(tenantId, keys, keyLimit, { refresh });
    if (keys.length > 0) {
      await store.clearPendingImport(tenantId);
    }
    return json({
      tenantId,
      plan: tenant.plan,
      keyLimit,
      ...result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "KEY_LIMIT") {
      if (tenant.plan === "free" && keys.length > 0 && keys.length <= PRO_KEY_LIMIT) {
        await savePending(store, tenantId, raw, keys.length);
      }
      const checkoutUrl = tenant.plan === "free" ? tenantCheckoutUrl(env, tenantId) : undefined;
      return json(
        {
          error:
            tenant.plan === "free"
              ? `Free tenants can import up to ${FREE_KEY_LIMIT} keys. Upgrade to Pro for ${PRO_KEY_LIMIT} keys. After payment, the pending keys import automatically. ${checkoutUrl}`
              : `This tenant can import up to ${tenant.keyLimit} keys.`,
          code: "KEY_LIMIT",
          upgrade: tenant.plan === "free",
          checkoutUrl,
          pendingImport: tenant.plan === "free",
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
  const pending = await store.getPendingImport(tenantId);
  const origin = requestOrigin(request, env.PUBLIC_BASE_URL);
  return json({
    tenantId,
    plan: tenant.plan,
    keyCount: await store.countKeys(tenantId),
    keyLimit: tenant.keyLimit,
    pendingImport: Boolean(pending),
    pendingKeyCount: pending?.keyCount ?? 0,
    dropInBaseUrl: `${origin}/t/${tenantId}`,
  });
}

async function listTenantKeys(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
  url: URL,
): Promise<Response> {
  const tenant = await authorizeAdmin(request, env, store, tenantId);
  if (tenant instanceof Response) return tenant;
  const result = await store.listKeys(tenantId, {
    q: url.searchParams.get("q") ?? undefined,
    limit: Number(url.searchParams.get("limit") ?? 50),
    offset: Number(url.searchParams.get("offset") ?? 0),
  });
  return json({
    tenantId,
    total: result.total,
    keys: result.keys.map(publicAdminKey),
  });
}

async function createTenantKey(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  const tenant = await authorizeAdmin(request, env, store, tenantId, true);
  if (tenant instanceof Response) return tenant;
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
  const body = parseJsonObject(raw);
  const keyValue = typeof body.key === "string" && body.key.trim() ? body.key.trim() : crypto.randomUUID();
  const item = emptyAdminKey(keyValue, body);
  try {
    const created = await store.createKey(tenantId, item, adminKeyLimit(env, tenant));
    return json({ tenantId, key: publicAdminKey(created) });
  } catch (error) {
    if (error instanceof Error && error.message === "KEY_EXISTS") {
      return json({ error: "That license key already exists." }, 409);
    }
    if (error instanceof Error && error.message === "KEY_LIMIT") {
      return json({ error: `This tenant can store up to ${adminKeyLimit(env, tenant)} keys.`, code: "KEY_LIMIT" }, 402);
    }
    throw error;
  }
}

async function mutateTenantKey(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
  action: string,
): Promise<Response> {
  const tenant = await authorizeAdmin(request, env, store, tenantId, true);
  if (tenant instanceof Response) return tenant;
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
  const body = parseJsonObject(raw);
  const keyValue = typeof body.key === "string" ? body.key.trim() : "";
  if (!keyValue) {
    return json({ error: "A license key is required." }, 400);
  }
  let updated: StoredLicenseKey | null = null;
  if (action === "disable") updated = await store.setKeyDisabled(tenantId, keyValue, true);
  if (action === "enable") updated = await store.setKeyDisabled(tenantId, keyValue, false);
  if (action === "reset-devices") updated = await store.resetKeyDevices(tenantId, keyValue);
  if (!updated) {
    return json({ error: "License key not found." }, 404);
  }
  return json({ tenantId, key: publicAdminKey(updated) });
}

async function exportTenantKeys(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  const tenant = await authorizeAdmin(request, env, store, tenantId);
  if (tenant instanceof Response) return tenant;
  const listed = await store.listKeys(tenantId, { limit: 200, offset: 0 });
  const keys: StoredLicenseKey[] = [...listed.keys];
  let offset = listed.keys.length;
  while (offset < listed.total) {
    const page = await store.listKeys(tenantId, { limit: 200, offset });
    keys.push(...page.keys);
    offset += page.keys.length;
    if (page.keys.length === 0) break;
  }
  const portable = toPortableExport(keys.map(toNormalizedExportKey));
  return new Response(`${JSON.stringify(portable, null, 2)}\n`, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${tenantId}-keys.json"`,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

async function deleteTenant(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  const tenant = await authorizeAdmin(request, env, store, tenantId, true);
  if (tenant instanceof Response) return tenant;
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
  const body = parseJsonObject(raw);
  if (body.confirm !== tenantId) {
    return json({ error: "Confirm deletion with the tenant ID." }, 400);
  }
  await store.deleteTenant(tenantId);
  return json({ deleted: true, tenantId });
}

async function recoverTenant(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
): Promise<Response> {
  if (!allowRecover(clientIp(request))) {
    return json({ error: "Too many recovery attempts. Try again later.", code: "RATE_LIMIT" }, 429);
  }
  if (isReservedTenant(tenantId, env)) {
    return json({ error: "The demo tenant cannot be recovered." }, 403);
  }
  const tenant = await store.getTenant(tenantId);
  if (!tenant?.recoveryCodeHash) {
    return json({ error: "Tenant not found." }, 404);
  }
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
  const body = parseJsonObject(raw);
  const recoveryCode = typeof body.recoveryCode === "string" ? body.recoveryCode.trim() : "";
  if (!recoveryCode) {
    return json({ error: "A recovery code is required." }, 400);
  }
  const hash = await sha256Hex(recoveryCode);
  if (!timingSafeEqual(hash, tenant.recoveryCodeHash)) {
    return json({ error: "Invalid recovery code." }, 403);
  }
  const adminToken = randomId("lsd_", 24);
  await store.rotateAdminToken(tenantId, await sha256Hex(adminToken));
  return json({ tenantId, adminToken });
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
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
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
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
  const valid = await verifyStripeSignature(raw, request.headers.get("Stripe-Signature"), secret);
  if (!valid) {
    return json({ error: "Invalid Stripe signature." }, 400);
  }
  const event = JSON.parse(raw) as Record<string, unknown>;
  if (!isStripeUpgradeEvent(event)) {
    return json({ received: true, upgraded: false });
  }
  const buyer = extractStripeBuyer(event);
  return upgradeFromWebhook(store, env, extractTenantIdFromStripe(event), buyer.email, buyer.sessionId);
}

async function polarWebhook(request: Request, env: WorkerEnv, store: LicenseStore): Promise<Response> {
  const secret = configuredWebhookSecret(env.POLAR_WEBHOOK_SECRET);
  if (!secret) {
    return json({ error: "Polar webhook secret is not configured." }, 503);
  }
  const raw = await readRawBody(request, LICENSE_BODY_LIMIT);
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
  buyerEmail: string | null = null,
  checkoutSessionId: string | null = null,
): Promise<Response> {
  if (!tenantId || isReservedTenant(tenantId, env)) {
    return json({ received: true, upgraded: false });
  }
  const existing = await store.getTenant(tenantId);
  if (!existing) {
    return json({ received: true, upgraded: false });
  }
  if (buyerEmail || checkoutSessionId) {
    await store.setBuyerInfo(tenantId, buyerEmail, checkoutSessionId);
  }
  let tenant = existing;
  let already = existing.plan === "pro" && existing.keyLimit >= PRO_KEY_LIMIT;
  if (!already) {
    const upgraded = await store.upgradeTenant(tenantId, PRO_KEY_LIMIT);
    if (!upgraded) {
      return json({ received: true, upgraded: false });
    }
    tenant = upgraded;
  }
  const imported = await importPendingIfPresent(store, tenant);
  return json({
    received: true,
    upgraded: true,
    already: already || undefined,
    tenantId,
    plan: tenant.plan,
    keyLimit: tenant.keyLimit,
    importedPending: imported,
  });
}

async function importPendingIfPresent(store: LicenseStore, tenant: TenantRecord): Promise<boolean> {
  const pending = await store.getPendingImport(tenant.id);
  if (!pending) return false;
  const keys = parseIncomingKeys(pending.payload, "application/json");
  if (keys.length === 0) {
    await store.clearPendingImport(tenant.id);
    return false;
  }
  try {
    await store.upsertKeys(tenant.id, keys, tenant.keyLimit);
    await store.clearPendingImport(tenant.id);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message === "KEY_LIMIT") {
      return false;
    }
    throw error;
  }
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

async function authorizeAdmin(
  request: Request,
  env: WorkerEnv,
  store: LicenseStore,
  tenantId: string,
  write = false,
) {
  if (isReservedTenant(tenantId, env)) {
    return json({ error: "The demo tenant cannot be managed from the admin panel." }, 403);
  }
  if (write && !allowAdminAction(clientIp(request))) {
    return json({ error: "Too many admin changes from this address. Try again later.", code: "RATE_LIMIT" }, 429);
  }
  return authorizeTenant(request, store, tenantId);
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

async function savePending(store: LicenseStore, tenantId: string, payload: string, keyCount: number): Promise<void> {
  const byteSize = new TextEncoder().encode(payload).length;
  if (keyCount > PRO_KEY_LIMIT || byteSize > IMPORT_BODY_LIMIT) {
    throw new Error("PAYLOAD_TOO_LARGE");
  }
  const now = Date.now();
  await store.savePendingImport({
    tenantId,
    payload,
    keyCount,
    byteSize,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + PENDING_TTL_MS).toISOString(),
  });
}

function isSelfHost(env: WorkerEnv): boolean {
  const value = env.SELF_HOST?.trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

function adminKeyLimit(env: WorkerEnv, tenant: TenantRecord): number {
  return isSelfHost(env) ? SELF_HOST_KEY_LIMIT : tenant.keyLimit;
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

function wantsRefresh(raw: string, contentType: string | null): boolean {
  const type = (contentType ?? "").toLowerCase();
  if (!(type.includes("application/json") || raw.trim().startsWith("{"))) return false;
  try {
    const parsed = JSON.parse(raw) as { refresh?: unknown };
    return parsed.refresh === true;
  } catch {
    return false;
  }
}

function parseJsonObject(raw: string): Record<string, unknown> {
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw) as unknown;
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
}

function emptyAdminKey(key: string, body: Record<string, unknown>): NormalizedLicenseKey {
  const status = body.status === "disabled" || body.disabled === true ? "disabled" : "inactive";
  return {
    id: null,
    key,
    status,
    activation_limit: typeof body.activation_limit === "number" ? body.activation_limit : 1,
    expires_at: typeof body.expires_at === "string" ? body.expires_at : null,
    created_at: new Date().toISOString(),
    customer_email: typeof body.customer_email === "string" ? body.customer_email : null,
    customer_name: typeof body.customer_name === "string" ? body.customer_name : null,
    product_name: typeof body.product_name === "string" ? body.product_name : null,
    variant_name: typeof body.variant_name === "string" ? body.variant_name : null,
    store_id: null,
    order_id: null,
    order_item_id: null,
    product_id: null,
    variant_id: null,
    customer_id: null,
    disabled: status === "disabled",
    subscription_active: true,
    instances: [],
  };
}

function publicAdminKey(key: StoredLicenseKey) {
  return {
    id: key.id,
    key: key.key,
    status: key.disabled ? "disabled" : key.status,
    disabled: key.disabled,
    activation_limit: key.activation_limit,
    activation_usage: key.instances.length,
    expires_at: key.expires_at,
    created_at: key.created_at,
    customer_email: key.customer_email,
    customer_name: key.customer_name,
    product_name: key.product_name,
    instances: key.instances,
  };
}

function toNormalizedExportKey(key: StoredLicenseKey): NormalizedLicenseKey {
  return {
    id: key.id,
    key: key.key,
    status: key.disabled ? "disabled" : key.status,
    activation_limit: key.activation_limit,
    expires_at: key.expires_at,
    created_at: key.created_at,
    customer_email: key.customer_email,
    customer_name: key.customer_name,
    product_name: key.product_name,
    variant_name: key.variant_name,
    store_id: key.store_id,
    order_id: key.order_id,
    order_item_id: key.order_item_id,
    product_id: key.product_id,
    variant_id: key.variant_id,
    customer_id: key.customer_id,
    disabled: key.disabled,
    subscription_active: key.subscription_active,
    instances: key.instances.map((instance) => ({
      id: instance.id,
      name: instance.name,
      created_at: instance.created_at,
    })),
  };
}

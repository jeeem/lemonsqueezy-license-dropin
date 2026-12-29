import { SAMPLE_CSV } from "@lemonsqueezy-license-dropin/core";
import { beforeEach, describe, expect, it } from "vitest";
import { handleRequest } from "../src/app.js";
import type { WorkerEnv } from "../src/env.js";
import { resetTenantCreateLimit } from "../src/rate-limit.js";
import { MemoryLicenseStore } from "../src/storage/memory.js";
import { signPolarPayload, signStripePayload } from "../src/webhooks.js";

const env: WorkerEnv = {
  CHECKOUT_URL: "https://buy.stripe.com/test_link",
  STRIPE_WEBHOOK_SECRET: "whsec_test_stripe",
  POLAR_WEBHOOK_SECRET: "whsec_test_polar_secret",
};

function makeStore() {
  return new MemoryLicenseStore();
}

async function call(store: MemoryLicenseStore, path: string, init: RequestInit = {}, customEnv: WorkerEnv = env) {
  return handleRequest(new Request(`http://dropin.test${path}`, init), customEnv, store);
}

async function signedStripe(
  store: MemoryLicenseStore,
  event: Record<string, unknown>,
  customEnv: WorkerEnv = env,
) {
  const payload = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await signStripePayload(customEnv.STRIPE_WEBHOOK_SECRET as string, payload, timestamp);
  return call(
    store,
    "/api/webhooks/stripe",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "Stripe-Signature": signature },
      body: payload,
    },
    customEnv,
  );
}

describe("worker app", () => {
  beforeEach(() => {
    resetTenantCreateLimit();
  });

  it("returns the default Stripe Payment Link when CHECKOUT_URL is unset", async () => {
    const response = await call(makeStore(), "/api/config", {}, {});
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      checkoutUrl: "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00",
      proPriceUsd: 19,
      selfHost: false,
    });
  });

  it("lets CHECKOUT_URL override the default checkout link", async () => {
    const response = await call(makeStore(), "/api/config");
    expect(await response.json()).toMatchObject({
      checkoutUrl: "https://buy.stripe.com/test_link",
    });
  });

  it("serves the landing page", async () => {
    const response = await call(makeStore(), "/");
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(html).toContain("Keep your Lemon Squeezy license keys working.");
    expect(html).toContain("Export your keys, upload them here, and change one URL in your app before March 31, 2027.");
    expect(html).toContain("Free up to 25 keys. Pro is $19 one-time for up to 5,000 keys. No account needed.");
    expect(html).toContain("Try the live License API");
    expect(html).toContain("og:title");
    expect(html).toContain("/v1/licenses/activate");
    expect(html).toContain("/v1/licenses/deactivate");
    expect(html).toContain("https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00");
    expect(html).toContain('id="payBtn"');
    expect(html).toContain('id="importBtn"');
    expect(html).toContain("localStorage");
    expect(html).toContain("/api/tenants/");
    expect(html).toContain("/import");
    expect(html).toContain("Start a new tenant");
    expect(html).toContain("Restore access");
    expect(html).toContain("npx lemonsqueezy-license-dropin export");
    expect(html).toContain("Download recovery file");
    expect(html).toContain("Show details");
    expect(html).toContain("License keys");
    expect(html).toContain("Refresh existing keys from this backup");
    expect(html).toContain("There is no account. This recovery file is how you get back in.");
    expect(html).toContain("--config apps/worker/wrangler.toml");
    expect(html).toContain("Pay $19 and import");
    expect(html).not.toContain("Load Sample Keys");
    expect(html).toContain("Hosted tenants can import up to 5,000 keys.");
    expect(html).toContain('id="proPriceCard"');
    expect(html).toContain("Self-hosted installs do not use hosted Pro checkout.");
    expect(html).toContain('id="pageFooter"');
    expect(html).not.toContain('id="pricingUpgrade"');
    expect(html).not.toContain('id="upgradeBtn"');
    expect(html).not.toContain('href="https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00"');
    expect(html).not.toContain("\u2014");
    const script = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
    expect(() => new Function(script)).not.toThrow();
  });

  it("creates a tenant, imports sample keys, and validates them", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    expect(created.status).toBe(200);
    const tenant = (await created.json()) as {
      tenantId: string;
      adminToken: string;
      dropInBaseUrl: string;
      keyCount: number;
    };
    expect(tenant.keyCount).toBe(3);

    const validate = await call(store, `/t/${tenant.tenantId}/v1/licenses/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: "license_key=38b1460a-5104-4067-a91d-77b872934d51",
    });
    const body = (await validate.json()) as { valid: boolean; license_key: { key: string }; instance: null };
    expect(validate.status).toBe(200);
    expect(body.valid).toBe(true);
    expect(body.license_key.key).toBe("38b1460a-5104-4067-a91d-77b872934d51");
    expect(body.instance).toBeNull();
  });

  it("activates, validates an instance, and deactivates idempotently", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string };

    const activate = await call(store, `/t/${tenant.tenantId}/v1/licenses/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "38b1460a-5104-4067-a91d-77b872934d51",
        instance_name: "studio-mac",
      }),
    });
    const activated = (await activate.json()) as { activated: boolean; instance: { id: string } };
    expect(activate.status).toBe(200);
    expect(activated.activated).toBe(true);

    const validate = await call(store, `/t/${tenant.tenantId}/v1/licenses/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "38b1460a-5104-4067-a91d-77b872934d51",
        instance_id: activated.instance.id,
      }),
    });
    expect(((await validate.json()) as { valid: boolean }).valid).toBe(true);

    const deactivate = await call(store, `/t/${tenant.tenantId}/v1/licenses/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `license_key=38b1460a-5104-4067-a91d-77b872934d51&instance_id=${activated.instance.id}`,
    });
    expect(((await deactivate.json()) as { deactivated: boolean }).deactivated).toBe(true);

    const again = await call(store, `/t/${tenant.tenantId}/v1/licenses/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "38b1460a-5104-4067-a91d-77b872934d51",
        instance_id: activated.instance.id,
      }),
    });
    expect(again.status).toBe(200);
    expect(((await again.json()) as { deactivated: boolean }).deactivated).toBe(true);
  });

  it("creates an empty tenant for checkout", async () => {
    const store = makeStore();
    const response = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { tenantId: string; adminToken: string; keyCount: number; plan: string };
    expect(body.tenantId.startsWith("tn_")).toBe(true);
    expect(body.adminToken.startsWith("lsd_")).toBe(true);
    expect(body.keyCount).toBe(0);
    expect(body.plan).toBe("free");
  });

  it("lets a self-hosted server import more than 25 keys without hosted limits", async () => {
    const store = makeStore();
    const keys = Array.from({ length: 26 }, (_, index) => `self-${index}`).join("\n");
    const response = await call(
      store,
      "/api/tenants",
      {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: `key\n${keys}`,
      },
      { ...env, SELF_HOST: "1" },
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { keyCount: number; plan: string; pendingImport: boolean; keyLimit: number };
    expect(body.keyCount).toBe(26);
    expect(body.plan).toBe("pro");
    expect(body.pendingImport).toBe(false);
    expect(body.keyLimit).toBe(1_000_000);

    const config = await call(store, "/api/config", {}, { ...env, SELF_HOST: "1" });
    expect(await config.json()).toMatchObject({ selfHost: true });
  });

  it("creates a free tenant for imports over 25 keys and keeps them pending", async () => {
    const store = makeStore();
    const keys = Array.from({ length: 26 }, (_, index) => `key-${index}`).join("\n");
    const response = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "text/csv" },
      body: `key\n${keys}`,
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      tenantId: string;
      adminToken: string;
      keyCount: number;
      code: string;
      upgrade: boolean;
      pendingImport: boolean;
      pendingKeyCount: number;
    };
    expect(body.code).toBe("FREE_KEY_LIMIT");
    expect(body.upgrade).toBe(true);
    expect(body.pendingImport).toBe(true);
    expect(body.pendingKeyCount).toBe(26);
    expect(body.keyCount).toBe(0);
    expect(body.tenantId.startsWith("tn_")).toBe(true);
    const createdCheckout = `https://buy.stripe.com/test_link?client_reference_id=${body.tenantId}`;
    expect(body.checkoutUrl).toBe(createdCheckout);
    expect(body.message).toContain(createdCheckout);

    const blocked = await call(store, `/api/tenants/${body.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${body.adminToken}`,
      },
      body: JSON.stringify({ payload: `key\n${keys}` }),
    });
    expect(blocked.status).toBe(402);
    const blockedBody = (await blocked.json()) as { error: string; checkoutUrl: string; upgrade: boolean };
    expect(blockedBody.upgrade).toBe(true);
    expect(blockedBody.checkoutUrl).toBe(createdCheckout);
    expect(blockedBody.error).toContain(createdCheckout);

    await store.upgradeTenant(body.tenantId, 5000);
    const imported = await call(store, `/api/tenants/${body.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${body.adminToken}`,
      },
      body: JSON.stringify({ payload: `key\n${keys}` }),
    });
    expect(imported.status).toBe(200);
    expect(((await imported.json()) as { total: number }).total).toBe(26);
  });

  it("rate limits tenant creation", async () => {
    const store = makeStore();
    for (let index = 0; index < 8; index += 1) {
      const created = await call(store, "/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.10" },
        body: JSON.stringify({}),
      });
      expect(created.status).toBe(200);
    }
    const blocked = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": "203.0.113.10" },
      body: JSON.stringify({}),
    });
    expect(blocked.status).toBe(429);
    expect(((await blocked.json()) as { code: string }).code).toBe("RATE_LIMIT");
  });

  it("rejects payment webhooks when secrets are not configured", async () => {
    const store = makeStore();
    const stripe = await call(
      store,
      "/api/webhooks/stripe",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "checkout.session.completed" }),
      },
      { CHECKOUT_URL: env.CHECKOUT_URL },
    );
    expect(stripe.status).toBe(503);

    const polar = await call(
      store,
      "/api/webhooks/polar",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "order.paid" }),
      },
      { CHECKOUT_URL: env.CHECKOUT_URL },
    );
    expect(polar.status).toBe(503);
  });

  it("fails closed when webhook secrets are empty", async () => {
    const store = makeStore();
    const stripe = await call(
      store,
      "/api/webhooks/stripe",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "checkout.session.completed" }),
      },
      { ...env, STRIPE_WEBHOOK_SECRET: "   " },
    );
    expect(stripe.status).toBe(503);

    const polar = await call(
      store,
      "/api/webhooks/polar",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "order.paid" }),
      },
      { ...env, POLAR_WEBHOOK_SECRET: "" },
    );
    expect(polar.status).toBe(503);
  });

  it("upgrades a tenant from a signed paid Stripe webhook", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string };
    const webhook = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: tenant.tenantId, payment_status: "paid" } },
    });
    expect(webhook.status).toBe(200);
    const status = await call(store, `/api/tenants/${tenant.tenantId}/status`);
    const body = (await status.json()) as { plan: string; keyLimit: number };
    expect(body.plan).toBe("pro");
    expect(body.keyLimit).toBe(5000);

    const again = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: tenant.tenantId, payment_status: "paid" } },
    });
    expect(again.status).toBe(200);
    expect(((await again.json()) as { already: boolean; upgraded: boolean }).already).toBe(true);
  });

  it("does not upgrade unpaid Stripe sessions, demo tenants, or unknown tenants", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string };

    const unpaid = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: tenant.tenantId, payment_status: "unpaid" } },
    });
    expect(unpaid.status).toBe(200);
    expect(((await unpaid.json()) as { upgraded: boolean }).upgraded).toBe(false);
    expect(((await (await call(store, `/api/tenants/${tenant.tenantId}/status`)).json()) as { plan: string }).plan).toBe(
      "free",
    );

    const demo = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: "demo", payment_status: "paid" } },
    });
    expect(((await demo.json()) as { upgraded: boolean }).upgraded).toBe(false);

    const missing = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: "tn_missing", payment_status: "paid" } },
    });
    expect(missing.status).toBe(200);
    expect(((await missing.json()) as { upgraded: boolean }).upgraded).toBe(false);
  });

  it("upgrades a no_payment_required Stripe session", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const tenant = (await created.json()) as { tenantId: string };
    const webhook = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: tenant.tenantId, payment_status: "no_payment_required" } },
    });
    expect(((await webhook.json()) as { upgraded: boolean }).upgraded).toBe(true);
  });

  it("upgrades a tenant from a signed Polar webhook", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string };
    const payload = JSON.stringify({
      type: "order.paid",
      data: { metadata: { tenant_id: tenant.tenantId } },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await signPolarPayload(
      env.POLAR_WEBHOOK_SECRET as string,
      payload,
      "evt_1",
      timestamp,
      "legacy",
    );
    const webhook = await call(store, "/api/webhooks/polar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "webhook-id": "evt_1",
        "webhook-timestamp": String(timestamp),
        "webhook-signature": signature,
      },
      body: payload,
    });
    expect(webhook.status).toBe(200);
    const status = await call(store, `/api/tenants/${tenant.tenantId}/status`);
    expect(((await status.json()) as { plan: string }).plan).toBe("pro");
  });

  it("requires the admin token to import more keys", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string; adminToken: string };
    const denied = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: [{ key: "extra-1" }] }),
    });
    expect(denied.status).toBe(401);

    const allowed = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tenant.adminToken}`,
      },
      body: JSON.stringify({ keys: [{ key: "extra-1" }] }),
    });
    expect(allowed.status).toBe(200);
    expect(((await allowed.json()) as { total: number }).total).toBe(4);
  });

  it("returns tenant bootstrap info for the landing sandbox", async () => {
    const response = await call(makeStore(), "/api/tenants");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      demoTenantId: "demo",
      demoKey: "38b1460a-5104-4067-a91d-77b872934d51",
    });
  });

  it("seeds the demo tenant and validates the demo key on root routes", async () => {
    const store = makeStore();
    const page = await call(store, "/");
    expect(page.status).toBe(200);
    const validate = await call(store, "/v1/licenses/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: "38b1460a-5104-4067-a91d-77b872934d51" }),
    });
    expect(validate.status).toBe(200);
    expect(((await validate.json()) as { valid: boolean }).valid).toBe(true);
  });

  it("serves root license routes in single tenant mode", async () => {
    const store = makeStore();
    await store.createTenant({
      id: "selfhost",
      adminTokenHash: "x",
      plan: "pro",
      keyLimit: 5000,
      createdAt: new Date().toISOString(),
    });
    await store.upsertKeys(
      "selfhost",
      [
        {
          id: 1,
          key: "root-key",
          status: "inactive",
          activation_limit: 1,
          expires_at: null,
          created_at: "2024-01-01T00:00:00.000000Z",
          customer_email: null,
          customer_name: null,
          product_name: null,
          variant_name: null,
          store_id: null,
          order_id: null,
          order_item_id: null,
          product_id: null,
          variant_id: null,
          customer_id: null,
          disabled: false,
          subscription_active: true,
          instances: [],
        },
      ],
      5000,
    );
    const response = await call(
      store,
      "/v1/licenses/validate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ license_key: "root-key" }),
      },
      { ...env, SINGLE_TENANT_ID: "selfhost" },
    );
    expect(response.status).toBe(200);
    expect(((await response.json()) as { valid: boolean }).valid).toBe(true);
  });

  it("stores pending over-limit keys and imports them after a paid webhook", async () => {
    const store = makeStore();
    const keys = Array.from({ length: 26 }, (_, index) => `pending-${index}`).join("\n");
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: keys.split("\n").map((key) => ({ key })) }),
    });
    const tenant = (await created.json()) as {
      tenantId: string;
      adminToken: string;
      message: string;
      pendingImport: boolean;
      recoveryCode: string;
    };
    expect(tenant.pendingImport).toBe(true);
    expect(tenant.message).toContain("import automatically");
    expect(tenant.recoveryCode.startsWith("rcv_")).toBe(true);
    expect(await store.countKeys(tenant.tenantId)).toBe(0);
    expect((await store.getPendingImport(tenant.tenantId))?.keyCount).toBe(26);

    const empty = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tenant.adminToken}`,
      },
      body: JSON.stringify({ payload: "" }),
    });
    expect(empty.status).toBe(200);
    expect((await store.getPendingImport(tenant.tenantId))?.keyCount).toBe(26);

    const webhook = await signedStripe(store, {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_123",
          client_reference_id: tenant.tenantId,
          payment_status: "paid",
          customer_details: { email: "buyer@example.com" },
        },
      },
    });
    expect(webhook.status).toBe(200);
    expect(((await webhook.json()) as { importedPending: boolean }).importedPending).toBe(true);
    expect(await store.countKeys(tenant.tenantId)).toBe(26);
    const stored = await store.getTenant(tenant.tenantId);
    expect(stored?.buyerEmail).toBe("buyer@example.com");
    expect(stored?.checkoutSessionId).toBe("cs_test_123");
    const status = await call(store, `/api/tenants/${tenant.tenantId}/status`);
    const statusBody = (await status.json()) as Record<string, unknown>;
    expect(statusBody.buyerEmail).toBeUndefined();
    expect(statusBody.checkoutSessionId).toBeUndefined();
    expect(statusBody.keyCount).toBe(26);

    const again = await signedStripe(store, {
      type: "checkout.session.completed",
      data: { object: { client_reference_id: tenant.tenantId, payment_status: "paid" } },
    });
    expect(((await again.json()) as { already: boolean; importedPending: boolean }).already).toBe(true);
    expect(await store.countKeys(tenant.tenantId)).toBe(26);
  });

  it("lets an admin manage keys and blocks the demo tenant", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string; adminToken: string };
    const auth = { Authorization: `Bearer ${tenant.adminToken}`, "Content-Type": "application/json" };

    const listed = await call(store, `/api/tenants/${tenant.tenantId}/keys?q=ada`, { headers: auth });
    expect(listed.status).toBe(200);
    expect(((await listed.json()) as { total: number }).total).toBe(1);

    const createdKey = await call(store, `/api/tenants/${tenant.tenantId}/keys`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ key: "manual-key", customer_email: "new@example.com" }),
    });
    expect(createdKey.status).toBe(200);

    const disabled = await call(store, `/api/tenants/${tenant.tenantId}/keys/disable`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ key: "manual-key" }),
    });
    expect(((await disabled.json()) as { key: { status: string } }).key.status).toBe("disabled");

    const enabled = await call(store, `/api/tenants/${tenant.tenantId}/keys/enable`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ key: "manual-key" }),
    });
    expect(((await enabled.json()) as { key: { status: string } }).key.status).toBe("inactive");

    const exported = await call(store, `/api/tenants/${tenant.tenantId}/export`, { headers: auth });
    const portable = (await exported.json()) as { format: string; keys: Array<{ key: string }> };
    expect(portable.format).toBe("lemonsqueezy-license-dropin");
    expect(portable.keys.some((item) => item.key === "manual-key")).toBe(true);

    const demo = await call(store, "/api/tenants/demo/keys", { headers: auth });
    expect(demo.status).toBe(403);

    const deleted = await call(store, `/api/tenants/${tenant.tenantId}`, {
      method: "DELETE",
      headers: auth,
      body: JSON.stringify({ confirm: tenant.tenantId }),
    });
    expect(deleted.status).toBe(200);
    expect(await store.getTenant(tenant.tenantId)).toBeNull();
  });

  it("rotates the admin token with a recovery code", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const tenant = (await created.json()) as { tenantId: string; adminToken: string; recoveryCode: string };
    const recovered = await call(store, `/api/tenants/${tenant.tenantId}/recover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recoveryCode: tenant.recoveryCode }),
    });
    expect(recovered.status).toBe(200);
    const next = (await recovered.json()) as { adminToken: string };
    expect(next.adminToken).not.toBe(tenant.adminToken);
    const denied = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tenant.adminToken}` },
      body: JSON.stringify({ payload: "" }),
    });
    expect(denied.status).toBe(403);
  });

  it("does not clobber live key state when an older backup is imported again", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    const tenant = (await created.json()) as { tenantId: string; adminToken: string };
    const activate = await call(store, `/t/${tenant.tenantId}/v1/licenses/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "38b1460a-5104-4067-a91d-77b872934d51",
        instance_name: "live-mac",
      }),
    });
    const instanceId = ((await activate.json()) as { instance: { id: string } }).instance.id;
    await call(store, `/t/${tenant.tenantId}/v1/licenses/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "38b1460a-5104-4067-a91d-77b872934d51",
        instance_id: instanceId,
      }),
    });
    await call(store, `/t/${tenant.tenantId}/v1/licenses/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: "80e15db5-c796-436b-850c-8f9c98a48abe",
        instance_id: "f70a79fa-6054-433e-9c1b-6075344292e4",
      }),
    });

    const reimport = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tenant.adminToken}`,
      },
      body: JSON.stringify({ payload: SAMPLE_CSV }),
    });
    expect(reimport.status).toBe(200);
    expect(((await reimport.json()) as { skipped: number }).skipped).toBe(3);

    const live = await store.getKey(tenant.tenantId, "38b1460a-5104-4067-a91d-77b872934d51");
    expect(live?.instances).toEqual([]);
    const restoredDevice = await store.getKey(tenant.tenantId, "80e15db5-c796-436b-850c-8f9c98a48abe");
    expect(restoredDevice?.instances).toEqual([]);
    expect(await store.wasInstanceDeactivated(tenant.tenantId, "80e15db5-c796-436b-850c-8f9c98a48abe", "f70a79fa-6054-433e-9c1b-6075344292e4")).toBe(true);

    const refresh = await call(store, `/api/tenants/${tenant.tenantId}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tenant.adminToken}`,
      },
      body: JSON.stringify({ payload: SAMPLE_CSV, refresh: true }),
    });
    expect(refresh.status).toBe(200);
    expect(((await refresh.json()) as { updated: number }).updated).toBe(3);
    expect((await store.getKey(tenant.tenantId, "80e15db5-c796-436b-850c-8f9c98a48abe"))?.instances).toEqual([]);
    expect(await store.wasInstanceDeactivated(tenant.tenantId, "80e15db5-c796-436b-850c-8f9c98a48abe", "f70a79fa-6054-433e-9c1b-6075344292e4")).toBe(true);
  });

  it("keeps a CSV disabled key invalid after a device is deactivated", async () => {
    const store = makeStore();
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        payload:
          "key,status,instance_id,instance_name\ndisabled-csv,disabled,dev-1,laptop\n",
      }),
    });
    const tenant = (await created.json()) as { tenantId: string };
    const before = await call(store, `/t/${tenant.tenantId}/v1/licenses/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: "disabled-csv" }),
    });
    expect(before.status).toBe(400);
    expect(((await before.json()) as { valid: boolean }).valid).toBe(false);

    const deactivated = await call(store, `/t/${tenant.tenantId}/v1/licenses/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: "disabled-csv", instance_id: "dev-1" }),
    });
    expect(deactivated.status).toBe(200);

    const after = await call(store, `/t/${tenant.tenantId}/v1/licenses/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_key: "disabled-csv" }),
    });
    expect(after.status).toBe(400);
    expect(((await after.json()) as { valid: boolean; error: string }).error).toContain("disabled");
  });

  it("accepts a realistic export larger than 2 MB", async () => {
    const store = makeStore();
    const payload = realisticExport(5000);
    expect(payload.length).toBeGreaterThan(2_000_000);
    const created = await call(
      store,
      "/api/tenants",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      },
      { ...env, SELF_HOST: "1" },
    );
    expect(created.status).toBe(200);
    expect(((await created.json()) as { keyCount: number }).keyCount).toBe(5000);
  });

  it("keeps a realistic over-limit CLI export pending and imports it after payment", async () => {
    const store = makeStore();
    const payload = realisticExport(5000);
    expect(payload.length).toBeGreaterThan(2_000_000);
    const created = await call(store, "/api/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
    expect(created.status).toBe(200);
    const tenant = (await created.json()) as {
      tenantId: string;
      pendingImport: boolean;
      pendingKeyCount: number;
      message: string;
      checkoutUrl: string;
    };
    expect(tenant.pendingImport).toBe(true);
    expect(tenant.pendingKeyCount).toBe(5000);
    expect(tenant.message).toContain("import automatically");
    expect(tenant.checkoutUrl).toContain(`client_reference_id=${tenant.tenantId}`);
    expect(await store.countKeys(tenant.tenantId)).toBe(0);
    expect((await store.getPendingImport(tenant.tenantId))?.keyCount).toBe(5000);

    const webhook = await signedStripe(store, {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_bulk",
          client_reference_id: tenant.tenantId,
          payment_status: "paid",
          customer_details: { email: "bulk@example.com" },
        },
      },
    });
    expect(webhook.status).toBe(200);
    expect(((await webhook.json()) as { importedPending: boolean }).importedPending).toBe(true);
    expect(await store.countKeys(tenant.tenantId)).toBe(5000);
    expect(await store.getPendingImport(tenant.tenantId)).toBeNull();
  });
});

function realisticExport(count: number): string {
  const keys = Array.from({ length: count }, (_, index) => {
    const n = String(index).padStart(4, "0");
    return {
      id: index + 1,
      key: `aaaaaaaa-bbbb-cccc-dddd-${n}${n}${n}`,
      status: "active",
      activation_limit: 3,
      activation_usage: 2,
      created_at: "2024-05-24T14:15:07.000000Z",
      expires_at: null,
      customer_email: `buyer.${index}.license.customer@example-company.com`,
      customer_name: `Customer Name ${index} Example`,
      product_name: "Studio Plugin Professional Edition",
      variant_name: "Annual Commercial License",
      store_id: 12345,
      order_id: 100000 + index,
      order_item_id: 200000 + index,
      product_id: 300,
      variant_id: 400,
      customer_id: 500000 + index,
      disabled: false,
      instances: [
        {
          id: `11111111-2222-3333-4444-${n}${n}${n}a`,
          name: "studio-macbook-pro-16",
          created_at: "2024-06-02T10:00:00.000000Z",
        },
        {
          id: `11111111-2222-3333-4444-${n}${n}${n}b`,
          name: "office-windows-desktop-01",
          created_at: "2024-07-02T10:00:00.000000Z",
        },
      ],
    };
  });
  return JSON.stringify({ keys });
}

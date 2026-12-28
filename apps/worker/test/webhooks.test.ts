import { describe, expect, it } from "vitest";
import {
  configuredWebhookSecret,
  isStripeUpgradeEvent,
  signStripePayload,
  verifyPolarSignature,
  verifyStripeSignature,
  signPolarPayload,
} from "../src/webhooks.js";

describe("webhook signatures", () => {
  it("accepts a valid Stripe signature and rejects a tampered body", async () => {
    const secret = "whsec_test";
    const body = '{"ok":true}';
    const timestamp = Math.floor(Date.now() / 1000);
    const header = await signStripePayload(secret, body, timestamp);
    expect(await verifyStripeSignature(body, header, secret, timestamp)).toBe(true);
    expect(await verifyStripeSignature('{"ok":false}', header, secret, timestamp)).toBe(false);
  });

  it("accepts Polar legacy and standard signatures", async () => {
    const secret = "whsec_polar_legacy_secret";
    const body = '{"type":"order.paid"}';
    const timestamp = Math.floor(Date.now() / 1000);
    const legacy = await signPolarPayload(secret, body, "id-1", timestamp, "legacy");
    expect(
      await verifyPolarSignature(
        body,
        { id: "id-1", timestamp: String(timestamp), signature: legacy },
        secret,
        timestamp,
      ),
    ).toBe(true);
  });

  it("upgrades only paid or no_payment_required Stripe sessions", () => {
    expect(
      isStripeUpgradeEvent({
        type: "checkout.session.completed",
        data: { object: { payment_status: "paid" } },
      }),
    ).toBe(true);
    expect(
      isStripeUpgradeEvent({
        type: "checkout.session.completed",
        data: { object: { payment_status: "no_payment_required" } },
      }),
    ).toBe(true);
    expect(
      isStripeUpgradeEvent({
        type: "checkout.session.completed",
        data: { object: { payment_status: "unpaid" } },
      }),
    ).toBe(false);
  });

  it("treats blank webhook secrets as unset", () => {
    expect(configuredWebhookSecret(undefined)).toBeNull();
    expect(configuredWebhookSecret("")).toBeNull();
    expect(configuredWebhookSecret("   ")).toBeNull();
    expect(configuredWebhookSecret("whsec_live")).toBe("whsec_live");
  });
});

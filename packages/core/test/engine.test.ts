import { describe, expect, it } from "vitest";
import { activateLicense, deactivateLicense, validateLicense } from "../src/engine.js";
import { LS_ERRORS } from "../src/types.js";
import { makeKey } from "./helpers.js";

const NOW = new Date("2026-12-28T00:00:00.000Z");

describe("activateLicense", () => {
  it("requires license_key and instance_name", () => {
    const result = activateLicense(makeKey(), {}, { now: NOW });
    expect(result.status).toBe(422);
    expect(result.body).toMatchObject({
      message: "The license key field is required.",
    });
  });

  it("returns 404 when the key is missing", () => {
    const result = activateLicense(null, { license_key: "missing", instance_name: "Mac" }, { now: NOW });
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ activated: false, error: LS_ERRORS.notFound });
  });

  it("activates a valid key and returns the Lemon Squeezy shape", () => {
    const result = activateLicense(
      makeKey(),
      { license_key: "38b1460a-5104-4067-a91d-77b872934d51", instance_name: "Test" },
      { now: NOW, instanceId: "47596ad9-a811-4ebf-ac8a-03fc7b6d2a17" },
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      activated: true,
      error: null,
      license_key: {
        id: 1,
        status: "active",
        key: "38b1460a-5104-4067-a91d-77b872934d51",
        activation_limit: 2,
        activation_usage: 1,
      },
      instance: {
        id: "47596ad9-a811-4ebf-ac8a-03fc7b6d2a17",
        name: "Test",
      },
      meta: {
        store_id: 1,
        product_name: "Lemonade",
        customer_email: "john@example.com",
      },
    });
    expect(result.mutation?.type).toBe("create_instance");
  });

  it("rejects disabled keys", () => {
    const result = activateLicense(
      makeKey({ disabled: true, status: "disabled" }),
      { license_key: "k", instance_name: "Mac" },
      { now: NOW },
    );
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ activated: false, error: LS_ERRORS.disabled });
  });

  it("rejects expired keys", () => {
    const result = activateLicense(
      makeKey({ expires_at: "2020-01-01T00:00:00.000000Z" }),
      { license_key: "k", instance_name: "Mac" },
      { now: NOW },
    );
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ activated: false, error: LS_ERRORS.expired });
  });

  it("rejects inactive subscriptions on activate", () => {
    const result = activateLicense(
      makeKey({ subscription_active: false }),
      { license_key: "k", instance_name: "Mac" },
      { now: NOW },
    );
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: LS_ERRORS.subscriptionInactive });
  });

  it("enforces activation limits", () => {
    const result = activateLicense(
      makeKey({
        activation_limit: 1,
        instances: [{ id: "a", name: "One", created_at: "2024-01-01T00:00:00.000000Z" }],
      }),
      { license_key: "k", instance_name: "Two" },
      { now: NOW },
    );
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: LS_ERRORS.activationLimit });
  });

  it("treats null and zero limits as unlimited", () => {
    for (const limit of [null, 0]) {
      const result = activateLicense(
        makeKey({
          activation_limit: limit,
          instances: [
            { id: "a", name: "One", created_at: "2024-01-01T00:00:00.000000Z" },
            { id: "b", name: "Two", created_at: "2024-01-01T00:00:00.000000Z" },
          ],
        }),
        { license_key: "k", instance_name: "Three" },
        { now: NOW, instanceId: "c" },
      );
      expect(result.status).toBe(200);
    }
  });
});

describe("validateLicense", () => {
  it("requires license_key", () => {
    const result = validateLicense(makeKey(), {}, { now: NOW });
    expect(result.status).toBe(422);
  });

  it("returns valid true for an inactive key with instance null", () => {
    const result = validateLicense(makeKey(), { license_key: "k" }, { now: NOW });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      valid: true,
      error: null,
      instance: null,
      license_key: { status: "inactive" },
    });
  });

  it("validates a matching instance", () => {
    const result = validateLicense(
      makeKey({
        instances: [{ id: "inst-1", name: "Mac", created_at: "2024-01-01T00:00:00.000000Z" }],
      }),
      { license_key: "k", instance_id: "inst-1" },
      { now: NOW },
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      valid: true,
      instance: { id: "inst-1", name: "Mac" },
    });
  });

  it("returns 404 for an unknown instance", () => {
    const result = validateLicense(
      makeKey(),
      { license_key: "k", instance_id: "missing" },
      { now: NOW },
    );
    expect(result.status).toBe(404);
    expect(result.body).toMatchObject({ valid: false, error: LS_ERRORS.instanceNotFound });
  });

  it("returns 404 for an unknown key", () => {
    const result = validateLicense(null, { license_key: "missing" }, { now: NOW });
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ valid: false, error: LS_ERRORS.notFound });
  });

  it("rejects disabled and expired keys", () => {
    expect(
      validateLicense(makeKey({ disabled: true }), { license_key: "k" }, { now: NOW }).body,
    ).toMatchObject({ valid: false, error: LS_ERRORS.disabled });
    expect(
      validateLicense(
        makeKey({ expires_at: "2020-01-01T00:00:00.000000Z" }),
        { license_key: "k" },
        { now: NOW },
      ).body,
    ).toMatchObject({ valid: false, error: LS_ERRORS.expired });
  });
});

describe("deactivateLicense", () => {
  it("requires license_key and instance_id", () => {
    const result = deactivateLicense(makeKey(), { license_key: "k" }, { now: NOW });
    expect(result.status).toBe(422);
  });

  it("deactivates an existing instance and drops usage", () => {
    const result = deactivateLicense(
      makeKey({
        instances: [{ id: "inst-1", name: "Mac", created_at: "2024-01-01T00:00:00.000000Z" }],
      }),
      { license_key: "k", instance_id: "inst-1" },
      { now: NOW },
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({
      deactivated: true,
      error: null,
      license_key: { status: "inactive", activation_usage: 0 },
    });
    expect(result.mutation).toEqual({ type: "delete_instance", instanceId: "inst-1" });
  });

  it("is idempotent when the instance was already deactivated", () => {
    const result = deactivateLicense(
      makeKey(),
      { license_key: "k", instance_id: "inst-1" },
      { now: NOW, previouslyDeactivated: true },
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ deactivated: true, error: null });
  });

  it("returns 404 for an unknown instance that was never seen", () => {
    const result = deactivateLicense(
      makeKey(),
      { license_key: "k", instance_id: "missing" },
      { now: NOW },
    );
    expect(result.status).toBe(404);
    expect(result.body).toMatchObject({ error: LS_ERRORS.instanceNotFound });
  });
});

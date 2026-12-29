import {
  decodeBase64,
  decodeHex,
  encodeBase64,
  hmacSha256,
  timingSafeEqual,
  timingSafeEqualBytes,
} from "./crypto.js";

const TOLERANCE_SECONDS = 300;

export async function verifyStripeSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!header || !secret) return false;
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [key, value] = part.split("=");
    if (key === "t" && value) timestamp = Number(value);
    if (key === "v1" && value) signatures.push(value);
  }
  if (timestamp == null || !Number.isFinite(timestamp) || signatures.length === 0) {
    return false;
  }
  if (Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) {
    return false;
  }
  const expected = await hmacSha256(secret, `${timestamp}.${rawBody}`);
  return signatures.some((signature) => {
    const decoded = decodeHex(signature);
    return decoded ? timingSafeEqualBytes(expected, decoded) : false;
  });
}

export async function signStripePayload(secret: string, rawBody: string, timestamp: number): Promise<string> {
  const digest = await hmacSha256(secret, `${timestamp}.${rawBody}`);
  const hex = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

export async function verifyPolarSignature(
  rawBody: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  if (!headers.id || !headers.timestamp || !headers.signature || !secret) {
    return false;
  }
  const timestamp = Number(headers.timestamp);
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) {
    return false;
  }
  const signed = `${headers.id}.${headers.timestamp}.${rawBody}`;
  const candidates = polarKeys(secret);
  const provided = headers.signature
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean);

  for (const key of candidates) {
    const digest = await hmacSha256(key, signed);
    const encoded = encodeBase64(digest);
    for (const item of provided) {
      const value = item.startsWith("v1,") ? item.slice(3) : item;
      if (timingSafeEqual(encoded, value)) {
        return true;
      }
    }
  }
  return false;
}

export async function signPolarPayload(
  secret: string,
  rawBody: string,
  id: string,
  timestamp: number,
  mode: "legacy" | "standard" = "standard",
): Promise<string> {
  const key = mode === "legacy" ? secret : standardPolarKey(secret);
  const digest = await hmacSha256(key, `${id}.${timestamp}.${rawBody}`);
  return `v1,${encodeBase64(digest)}`;
}

export function extractStripeBuyer(event: Record<string, unknown>): {
  email: string | null;
  sessionId: string | null;
} {
  const data = asRecord(event.data);
  const object = asRecord(data?.object);
  const details = asRecord(object?.customer_details);
  return {
    email: stringField(details, "email") ?? stringField(object, "customer_email"),
    sessionId: stringField(object, "id"),
  };
}

export function extractTenantIdFromStripe(event: Record<string, unknown>): string | null {
  const data = asRecord(event.data);
  const object = asRecord(data?.object);
  const clientRef = stringField(object, "client_reference_id");
  if (clientRef) return clientRef;
  const metadata = asRecord(object?.metadata);
  return stringField(metadata, "tenant_id");
}

export function extractTenantIdFromPolar(event: Record<string, unknown>): string | null {
  const data = asRecord(event.data) ?? event;
  const metadata = asRecord(data.metadata) ?? asRecord(asRecord(data.attributes)?.metadata);
  return stringField(metadata, "tenant_id") ?? stringField(data, "tenant_id");
}

export function isStripeUpgradeEvent(event: Record<string, unknown>): boolean {
  const type = stringField(event, "type");
  if (type !== "checkout.session.completed" && type !== "checkout.session.async_payment_succeeded") {
    return false;
  }
  const data = asRecord(event.data);
  const object = asRecord(data?.object);
  const paymentStatus = stringField(object, "payment_status");
  return paymentStatus === "paid" || paymentStatus === "no_payment_required";
}

export function isPolarUpgradeEvent(event: Record<string, unknown>): boolean {
  const type = stringField(event, "type");
  if (type === "order.paid" || type === "subscription.active") {
    return true;
  }
  if (type !== "checkout.updated") {
    return false;
  }
  const data = asRecord(event.data) ?? event;
  const status = stringField(data, "status") ?? stringField(asRecord(data.attributes), "status");
  return status === "succeeded" || status === "paid" || status === "confirmed";
}

export function configuredWebhookSecret(value: string | undefined): string | null {
  const secret = value?.trim() ?? "";
  return secret ? secret : null;
}

function polarKeys(secret: string): Array<string | Uint8Array> {
  const keys: Array<string | Uint8Array> = [secret];
  try {
    keys.push(standardPolarKey(secret));
  } catch {
    // Ignore secrets that are not valid base64 after the prefix.
  }
  return keys;
}

function standardPolarKey(secret: string): Uint8Array {
  const raw = secret.startsWith("whsec_") ? secret.slice("whsec_".length) : secret;
  return decodeBase64(raw);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function stringField(record: Record<string, unknown> | null, key: string): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export type LicenseRequestFields = {
  license_key?: string;
  instance_name?: string;
  instance_id?: string;
};

export async function parseLicenseRequestBody(
  contentType: string | null | undefined,
  rawBody: string,
): Promise<LicenseRequestFields> {
  const type = (contentType ?? "").toLowerCase();
  const trimmed = rawBody.trim();
  if (!trimmed) {
    return {};
  }

  if (type.includes("application/json") || looksLikeJson(trimmed)) {
    return parseJsonBody(trimmed);
  }

  return parseFormBody(trimmed);
}

export function parseLicenseRequestBodySync(
  contentType: string | null | undefined,
  rawBody: string,
): LicenseRequestFields {
  const type = (contentType ?? "").toLowerCase();
  const trimmed = rawBody.trim();
  if (!trimmed) {
    return {};
  }
  if (type.includes("application/json") || looksLikeJson(trimmed)) {
    return parseJsonBody(trimmed);
  }
  return parseFormBody(trimmed);
}

function looksLikeJson(value: string): boolean {
  return value.startsWith("{") || value.startsWith("[");
}

function parseJsonBody(raw: string): LicenseRequestFields {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  const record = parsed as Record<string, unknown>;
  return {
    license_key: asOptionalString(record.license_key),
    instance_name: asOptionalString(record.instance_name),
    instance_id: asOptionalString(record.instance_id),
  };
}

function parseFormBody(raw: string): LicenseRequestFields {
  const params = new URLSearchParams(raw);
  return {
    license_key: emptyToUndefined(params.get("license_key")),
    instance_name: emptyToUndefined(params.get("instance_name")),
    instance_id: emptyToUndefined(params.get("instance_id")),
  };
}

function asOptionalString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function emptyToUndefined(value: string | null): string | undefined {
  if (value == null) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function missingFieldError(fields: string[]): {
  message: string;
  errors: Record<string, string[]>;
} {
  const errors: Record<string, string[]> = {};
  for (const field of fields) {
    const label = field.replaceAll("_", " ");
    errors[field] = [`The ${label} field is required.`];
  }
  const first = fields[0] ?? "license_key";
  const firstLabel = first.replaceAll("_", " ");
  return {
    message: `The ${firstLabel} field is required.`,
    errors,
  };
}

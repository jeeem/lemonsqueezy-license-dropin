export async function parseLicenseRequestBody(contentType, rawBody) {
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
export function parseLicenseRequestBodySync(contentType, rawBody) {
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
function looksLikeJson(value) {
    return value.startsWith("{") || value.startsWith("[");
}
function parseJsonBody(raw) {
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        return {};
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return {};
    }
    const record = parsed;
    return {
        license_key: asOptionalString(record.license_key),
        instance_name: asOptionalString(record.instance_name),
        instance_id: asOptionalString(record.instance_id),
    };
}
function parseFormBody(raw) {
    const params = new URLSearchParams(raw);
    return {
        license_key: emptyToUndefined(params.get("license_key")),
        instance_name: emptyToUndefined(params.get("instance_name")),
        instance_id: emptyToUndefined(params.get("instance_id")),
    };
}
function asOptionalString(value) {
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? trimmed : undefined;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
        return String(value);
    }
    return undefined;
}
function emptyToUndefined(value) {
    if (value == null) {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
}
export function missingFieldError(fields) {
    const errors = {};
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

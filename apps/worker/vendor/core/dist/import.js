import { cell, headerIndex, parseCsv, stringifyCsv } from "./csv.js";
import { formatLsTimestamp } from "./time.js";
const KEY_ALIASES = ["key", "license_key", "licensekey", "licence_key"];
const EMAIL_ALIASES = ["customer_email", "user_email", "email", "customer"];
const NAME_ALIASES = ["customer_name", "user_name", "name"];
const LIMIT_ALIASES = ["activation_limit", "limit", "activations"];
const STATUS_ALIASES = ["status"];
const EXPIRES_ALIASES = ["expires_at", "expires", "expiry", "expiration"];
const CREATED_ALIASES = ["created_at", "created"];
const PRODUCT_ALIASES = ["product_name", "product"];
const VARIANT_ALIASES = ["variant_name", "variant"];
const INSTANCE_ID_ALIASES = ["instance_id", "identifier", "instance"];
const INSTANCE_NAME_ALIASES = ["instance_name"];
const INSTANCE_CREATED_ALIASES = ["instance_created_at"];
export function parseImportPayload(input) {
    const trimmed = input.trim();
    if (!trimmed) {
        return [];
    }
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        return parseJsonImport(JSON.parse(trimmed));
    }
    return parseCsvImport(trimmed);
}
export function parseJsonImport(value) {
    if (Array.isArray(value)) {
        return mergeNormalized(value.flatMap((item) => normalizeUnknownRecord(item)));
    }
    if (!value || typeof value !== "object") {
        return [];
    }
    const record = value;
    if (Array.isArray(record.keys)) {
        return mergeNormalized(record.keys.flatMap((item) => normalizeUnknownRecord(item)));
    }
    if (Array.isArray(record.license_keys)) {
        return mergeNormalized(record.license_keys.flatMap((item) => normalizeUnknownRecord(item)));
    }
    if (Array.isArray(record.data)) {
        const keys = record.data.flatMap((item) => normalizeUnknownRecord(item));
        const instances = Array.isArray(record.instances)
            ? record.instances
            : Array.isArray(record.license_key_instances)
                ? record.license_key_instances
                : [];
        return attachInstances(mergeNormalized(keys), instances);
    }
    return mergeNormalized(normalizeUnknownRecord(record));
}
export function parseCsvImport(text) {
    const rows = parseCsv(text);
    if (rows.length === 0) {
        return [];
    }
    const headers = rows[0] ?? [];
    const looksLikeHeader = headers.some((header) => KEY_ALIASES.includes(header.trim().toLowerCase().replace(/[\s-]+/g, "_")));
    if (!looksLikeHeader) {
        const firstCells = rows.map((row) => (row[0] ?? "").trim()).filter(Boolean);
        if (firstCells.length === 0 || firstCells.some((value) => !looksLikeLicenseKey(value))) {
            return [];
        }
    }
    const dataRows = looksLikeHeader ? rows.slice(1) : rows;
    const index = looksLikeHeader
        ? headerIndex(headers)
        : headerIndex(["key", "customer_email", "customer_name", "activation_limit", "status"]);
    const grouped = new Map();
    for (const row of dataRows) {
        const keyValue = looksLikeHeader ? cell(row, index, KEY_ALIASES) : (row[0] ?? "").trim();
        if (!keyValue) {
            continue;
        }
        const existing = grouped.get(keyValue) ?? emptyKey(keyValue);
        if (looksLikeHeader) {
            existing.customer_email = emptyToNull(cell(row, index, EMAIL_ALIASES)) ?? existing.customer_email;
            existing.customer_name = emptyToNull(cell(row, index, NAME_ALIASES)) ?? existing.customer_name;
            existing.activation_limit = parseLimit(cell(row, index, LIMIT_ALIASES), existing.activation_limit);
            existing.status = parseStatus(cell(row, index, STATUS_ALIASES), existing.status);
            if (existing.status === "disabled") {
                existing.disabled = true;
            }
            existing.expires_at = formatLsTimestamp(emptyToNull(cell(row, index, EXPIRES_ALIASES))) ?? existing.expires_at;
            existing.created_at = formatLsTimestamp(emptyToNull(cell(row, index, CREATED_ALIASES))) ?? existing.created_at;
            existing.product_name = emptyToNull(cell(row, index, PRODUCT_ALIASES)) ?? existing.product_name;
            existing.variant_name = emptyToNull(cell(row, index, VARIANT_ALIASES)) ?? existing.variant_name;
            existing.store_id = parseOptionalInt(cell(row, index, ["store_id"])) ?? existing.store_id;
            existing.order_id = parseOptionalInt(cell(row, index, ["order_id"])) ?? existing.order_id;
            existing.order_item_id = parseOptionalInt(cell(row, index, ["order_item_id"])) ?? existing.order_item_id;
            existing.product_id = parseOptionalInt(cell(row, index, ["product_id"])) ?? existing.product_id;
            existing.variant_id = parseOptionalInt(cell(row, index, ["variant_id"])) ?? existing.variant_id;
            existing.customer_id = parseOptionalInt(cell(row, index, ["customer_id"])) ?? existing.customer_id;
            existing.id = parseOptionalInt(cell(row, index, ["id", "license_key_id"])) ?? existing.id;
            const disabledRaw = cell(row, index, ["disabled"]);
            if (disabledRaw) {
                existing.disabled = parseBoolean(disabledRaw);
                if (existing.disabled)
                    existing.status = "disabled";
            }
        }
        const instanceIds = splitMulti(looksLikeHeader ? cell(row, index, INSTANCE_ID_ALIASES) : "");
        const instanceNames = splitMulti(looksLikeHeader ? cell(row, index, INSTANCE_NAME_ALIASES) : "");
        const instanceCreated = splitMulti(looksLikeHeader ? cell(row, index, INSTANCE_CREATED_ALIASES) : "");
        instanceIds.forEach((id, i) => {
            if (!id)
                return;
            if (existing.instances.some((item) => item.id === id))
                return;
            existing.instances.push({
                id,
                name: instanceNames[i] || "Imported instance",
                created_at: formatLsTimestamp(instanceCreated[i] ?? null),
            });
        });
        grouped.set(keyValue, finalizeKey(existing));
    }
    return [...grouped.values()];
}
export function toPortableExport(keys, exportedAt = new Date()) {
    return {
        format: "lemonsqueezy-license-dropin",
        version: 1,
        exported_at: exportedAt.toISOString(),
        keys,
    };
}
export function toCsvExport(keys) {
    const rows = [
        [
            "id",
            "key",
            "status",
            "activation_limit",
            "expires_at",
            "created_at",
            "customer_email",
            "customer_name",
            "product_name",
            "variant_name",
            "store_id",
            "order_id",
            "product_id",
            "instance_id",
            "instance_name",
            "instance_created_at",
        ],
    ];
    for (const key of keys) {
        if (key.instances.length === 0) {
            rows.push(csvRow(key, null));
            continue;
        }
        for (const instance of key.instances) {
            rows.push(csvRow(key, instance));
        }
    }
    return stringifyCsv(rows);
}
function csvRow(key, instance) {
    return [
        key.id,
        key.key,
        key.status,
        key.activation_limit,
        key.expires_at,
        key.created_at,
        key.customer_email,
        key.customer_name,
        key.product_name,
        key.variant_name,
        key.store_id,
        key.order_id,
        key.product_id,
        instance?.id ?? "",
        instance?.name ?? "",
        instance?.created_at ?? "",
    ];
}
function normalizeUnknownRecord(value) {
    if (!value || typeof value !== "object") {
        return [];
    }
    const record = value;
    const attributes = record.attributes && typeof record.attributes === "object"
        ? record.attributes
        : record;
    const keyValue = firstString(attributes, ["key", "license_key"]);
    if (!keyValue) {
        return [];
    }
    const instances = normalizeInstances(record.instances ?? attributes.instances);
    const status = parseStatus(firstString(attributes, ["status"]) ?? "", "inactive");
    const disabled = parseBoolean(attributes.disabled) || status === "disabled";
    return [
        finalizeKey({
            id: parseOptionalInt(record.id ?? attributes.id),
            key: keyValue,
            status: disabled ? "disabled" : status,
            activation_limit: parseLimit(attributes.activation_limit, null),
            expires_at: formatLsTimestamp(firstString(attributes, ["expires_at"])),
            created_at: formatLsTimestamp(firstString(attributes, ["created_at"])),
            customer_email: firstString(attributes, ["customer_email", "user_email"]),
            customer_name: firstString(attributes, ["customer_name", "user_name"]),
            product_name: firstString(attributes, ["product_name"]),
            variant_name: firstString(attributes, ["variant_name"]),
            store_id: parseOptionalInt(attributes.store_id),
            order_id: parseOptionalInt(attributes.order_id),
            order_item_id: parseOptionalInt(attributes.order_item_id),
            product_id: parseOptionalInt(attributes.product_id),
            variant_id: parseOptionalInt(attributes.variant_id),
            customer_id: parseOptionalInt(attributes.customer_id),
            disabled,
            subscription_active: attributes.subscription_active === false ? false : true,
            instances,
        }),
    ];
}
function attachInstances(keys, rawInstances) {
    const byId = new Map();
    const byKey = new Map();
    for (const key of keys) {
        if (key.id != null)
            byId.set(key.id, key);
        byKey.set(key.key, key);
    }
    for (const raw of rawInstances) {
        if (!raw || typeof raw !== "object")
            continue;
        const record = raw;
        const attributes = record.attributes && typeof record.attributes === "object"
            ? record.attributes
            : record;
        const identifier = firstString(attributes, ["identifier", "instance_id", "id"]);
        if (!identifier)
            continue;
        const licenseKeyId = parseOptionalInt(attributes.license_key_id);
        const licenseKeyValue = firstString(attributes, ["license_key", "key"]);
        const target = (licenseKeyId != null ? byId.get(licenseKeyId) : undefined) ??
            (licenseKeyValue ? byKey.get(licenseKeyValue) : undefined);
        if (!target)
            continue;
        if (target.instances.some((item) => item.id === identifier))
            continue;
        target.instances.push({
            id: identifier,
            name: firstString(attributes, ["name", "instance_name"]) ?? "Imported instance",
            created_at: formatLsTimestamp(firstString(attributes, ["created_at"])),
        });
        finalizeKey(target);
    }
    return keys;
}
function normalizeInstances(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    const instances = [];
    for (const item of value) {
        if (!item || typeof item !== "object")
            continue;
        const record = item;
        const attributes = record.attributes && typeof record.attributes === "object"
            ? record.attributes
            : record;
        const id = firstString(attributes, ["id", "identifier", "instance_id"]);
        if (!id)
            continue;
        instances.push({
            id,
            name: firstString(attributes, ["name", "instance_name"]) ?? "Imported instance",
            created_at: formatLsTimestamp(firstString(attributes, ["created_at"])),
        });
    }
    return instances;
}
function mergeNormalized(keys) {
    const map = new Map();
    for (const key of keys) {
        const existing = map.get(key.key);
        if (!existing) {
            map.set(key.key, finalizeKey({ ...key, instances: [...key.instances] }));
            continue;
        }
        for (const instance of key.instances) {
            if (!existing.instances.some((item) => item.id === instance.id)) {
                existing.instances.push(instance);
            }
        }
        map.set(key.key, finalizeKey(existing));
    }
    return [...map.values()];
}
function emptyKey(key) {
    return {
        id: null,
        key,
        status: "inactive",
        activation_limit: null,
        expires_at: null,
        created_at: null,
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
    };
}
function finalizeKey(key) {
    if (key.disabled || key.status === "disabled") {
        key.disabled = true;
        key.status = "disabled";
    }
    else if (key.status !== "expired") {
        key.status = key.instances.length > 0 || key.status === "active" ? "active" : "inactive";
    }
    return key;
}
function parseStatus(value, fallback) {
    const normalized = value.trim().toLowerCase();
    if (normalized === "inactive" || normalized === "active" || normalized === "expired" || normalized === "disabled") {
        return normalized;
    }
    return fallback;
}
function parseLimit(value, fallback) {
    if (value == null || value === "") {
        return fallback;
    }
    if (typeof value === "number") {
        if (!Number.isFinite(value) || value < 0)
            return null;
        return value;
    }
    const raw = String(value).trim().toLowerCase();
    if (!raw || raw === "null" || raw === "unlimited" || raw === "-1") {
        return null;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
        return fallback;
    }
    if (parsed < 0) {
        return null;
    }
    return parsed;
}
function parseOptionalInt(value) {
    if (value == null || value === "") {
        return null;
    }
    const parsed = typeof value === "number" ? value : Number(String(value).trim());
    if (!Number.isFinite(parsed)) {
        return null;
    }
    return Math.trunc(parsed);
}
function parseBoolean(value) {
    if (typeof value === "boolean")
        return value;
    if (typeof value === "number")
        return value !== 0;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return normalized === "1" || normalized === "true" || normalized === "yes";
    }
    return false;
}
function firstString(record, names) {
    for (const name of names) {
        const value = record[name];
        if (typeof value === "string" && value.trim()) {
            return value.trim();
        }
        if (typeof value === "number" && Number.isFinite(value)) {
            return String(value);
        }
    }
    return null;
}
function emptyToNull(value) {
    return value.trim() ? value.trim() : null;
}
function looksLikeLicenseKey(value) {
    return /^[A-Za-z0-9._:-]{8,}$/.test(value);
}
function splitMulti(value) {
    if (!value.trim()) {
        return [];
    }
    if (value.includes("|")) {
        return value.split("|").map((item) => item.trim()).filter(Boolean);
    }
    return [value.trim()];
}

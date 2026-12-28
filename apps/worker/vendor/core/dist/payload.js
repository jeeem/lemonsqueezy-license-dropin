import { formatLsTimestamp, isExpired } from "./time.js";
export function computeStatus(key, now = new Date()) {
    if (key.disabled || key.status === "disabled") {
        return "disabled";
    }
    if (key.status === "expired" || isExpired(key.expires_at, now)) {
        return "expired";
    }
    if (key.instances.length > 0) {
        return "active";
    }
    return "inactive";
}
export function toLicenseKeyPayload(key, now = new Date()) {
    return {
        id: key.id,
        status: computeStatus(key, now),
        key: key.key,
        activation_limit: key.activation_limit,
        activation_usage: key.instances.length,
        created_at: formatLsTimestamp(key.created_at) ?? key.created_at,
        expires_at: formatLsTimestamp(key.expires_at),
    };
}
export function toMetaPayload(key) {
    return {
        store_id: key.store_id,
        order_id: key.order_id,
        order_item_id: key.order_item_id,
        product_id: key.product_id,
        product_name: key.product_name,
        variant_id: key.variant_id,
        variant_name: key.variant_name,
        customer_id: key.customer_id,
        customer_name: key.customer_name,
        customer_email: key.customer_email,
    };
}
export function toInstancePayload(instance) {
    return {
        id: instance.id,
        name: instance.name,
        created_at: formatLsTimestamp(instance.created_at) ?? instance.created_at,
    };
}
export function isUnlimited(limit) {
    return limit == null || limit === 0;
}

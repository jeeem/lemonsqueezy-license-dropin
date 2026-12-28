export function formatLsTimestamp(value) {
    if (value == null || value === "") {
        return null;
    }
    const date = value instanceof Date ? value : parseFlexibleDate(value);
    if (!date) {
        return typeof value === "string" ? value : null;
    }
    const iso = date.toISOString();
    return iso.replace("Z", "000Z");
}
export function nowLsTimestamp(now = new Date()) {
    return formatLsTimestamp(now) ?? now.toISOString();
}
export function parseFlexibleDate(value) {
    const trimmed = value.trim();
    if (!trimmed) {
        return null;
    }
    const normalized = trimmed.includes("T") ? trimmed : trimmed.replace(" ", "T");
    const withZone = /Z$|[+-]\d{2}:\d{2}$/.test(normalized) ? normalized : `${normalized}Z`;
    const date = new Date(withZone);
    if (Number.isNaN(date.getTime())) {
        return null;
    }
    return date;
}
export function isExpired(expiresAt, now = new Date()) {
    if (!expiresAt) {
        return false;
    }
    const date = parseFlexibleDate(expiresAt);
    if (!date) {
        return false;
    }
    return date.getTime() <= now.getTime();
}

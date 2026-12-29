const WINDOW_MS = 10 * 60 * 1000;
const MAX_CREATES = 8;
const MAX_ADMIN = 60;
const MAX_RECOVER = 8;

const hits = new Map<string, number[]>();
const adminHits = new Map<string, number[]>();
const recoverHits = new Map<string, number[]>();

export function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function allowTenantCreate(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= MAX_CREATES) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export function allowAdminAction(ip: string, now = Date.now()): boolean {
  return allowHit(adminHits, ip, MAX_ADMIN, now);
}

export function allowRecover(ip: string, now = Date.now()): boolean {
  return allowHit(recoverHits, ip, MAX_RECOVER, now);
}

export function resetTenantCreateLimit(): void {
  hits.clear();
  adminHits.clear();
  recoverHits.clear();
}

function allowHit(store: Map<string, number[]>, key: string, max: number, now: number): boolean {
  const recent = (store.get(key) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);
  if (recent.length >= max) {
    store.set(key, recent);
    return false;
  }
  recent.push(now);
  store.set(key, recent);
  return true;
}

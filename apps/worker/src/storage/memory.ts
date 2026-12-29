import type { NormalizedLicenseKey, StoredInstance, StoredLicenseKey } from "@lemonsqueezy-license-dropin/core";
import type {
  ImportOptions,
  ImportResult,
  KeyListQuery,
  KeyListResult,
  LicenseStore,
  PendingImportRecord,
  TenantRecord,
} from "./types.js";

interface MemoryKey extends StoredLicenseKey {
  deactivated: Set<string>;
}

export class MemoryLicenseStore implements LicenseStore {
  private tenants = new Map<string, TenantRecord>();
  private keys = new Map<string, Map<string, MemoryKey>>();
  private pending = new Map<string, PendingImportRecord>();
  private nextIds = new Map<string, number>();

  async createTenant(tenant: TenantRecord): Promise<void> {
    this.tenants.set(tenant.id, { ...tenant });
    if (!this.keys.has(tenant.id)) {
      this.keys.set(tenant.id, new Map());
    }
  }

  async getTenant(id: string): Promise<TenantRecord | null> {
    const tenant = this.tenants.get(id);
    return tenant ? { ...tenant } : null;
  }

  async upgradeTenant(id: string, keyLimit: number): Promise<TenantRecord | null> {
    const tenant = this.tenants.get(id);
    if (!tenant) return null;
    tenant.plan = "pro";
    tenant.keyLimit = keyLimit;
    return { ...tenant };
  }

  async setBuyerInfo(id: string, buyerEmail: string | null, checkoutSessionId: string | null): Promise<void> {
    const tenant = this.tenants.get(id);
    if (!tenant) return;
    if (buyerEmail) tenant.buyerEmail = buyerEmail;
    if (checkoutSessionId) tenant.checkoutSessionId = checkoutSessionId;
  }

  async rotateAdminToken(id: string, adminTokenHash: string): Promise<TenantRecord | null> {
    const tenant = this.tenants.get(id);
    if (!tenant) return null;
    tenant.adminTokenHash = adminTokenHash;
    return { ...tenant };
  }

  async deleteTenant(id: string): Promise<void> {
    this.tenants.delete(id);
    this.keys.delete(id);
    this.pending.delete(id);
    this.nextIds.delete(id);
  }

  async countKeys(tenantId: string): Promise<number> {
    return this.keys.get(tenantId)?.size ?? 0;
  }

  async getKey(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    return record ? cloneKey(record) : null;
  }

  async listKeys(tenantId: string, query: KeyListQuery = {}): Promise<KeyListResult> {
    const needle = query.q?.trim().toLowerCase() ?? "";
    const all = [...(this.keys.get(tenantId)?.values() ?? [])]
      .filter((item) => matchesQuery(item, needle))
      .sort((a, b) => a.key.localeCompare(b.key));
    const offset = Math.max(0, query.offset ?? 0);
    const limit = Math.min(200, Math.max(1, query.limit ?? 50));
    return {
      total: all.length,
      keys: all.slice(offset, offset + limit).map(cloneKey),
    };
  }

  async createKey(tenantId: string, key: NormalizedLicenseKey, keyLimit: number): Promise<StoredLicenseKey> {
    const bucket = this.ensureBucket(tenantId);
    if (bucket.has(key.key)) {
      throw new Error("KEY_EXISTS");
    }
    if (bucket.size + 1 > keyLimit) {
      throw new Error("KEY_LIMIT");
    }
    const id = key.id ?? this.allocateId(tenantId, bucket);
    const record = fromNormalized(key, id);
    bucket.set(key.key, record);
    return cloneKey(record);
  }

  async setKeyDisabled(tenantId: string, licenseKey: string, disabled: boolean): Promise<StoredLicenseKey | null> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return null;
    record.disabled = disabled;
    record.status = disabled ? "disabled" : record.instances.length > 0 ? "active" : "inactive";
    return cloneKey(record);
  }

  async resetKeyDevices(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return null;
    for (const instance of record.instances) {
      record.deactivated.add(instance.id);
    }
    record.instances = [];
    record.activation_usage = 0;
    if (!record.disabled && record.status !== "expired" && record.status !== "disabled") {
      record.status = "inactive";
    }
    return cloneKey(record);
  }

  async upsertKeys(
    tenantId: string,
    incoming: NormalizedLicenseKey[],
    keyLimit: number,
    options: ImportOptions = {},
  ): Promise<ImportResult> {
    const snapshot = cloneBucket(this.keys.get(tenantId));
    const nextIds = this.nextIds.get(tenantId);
    try {
      const bucket = this.ensureBucket(tenantId);
      const newKeys = incoming.filter((item) => !bucket.has(item.key));
      if (bucket.size + newKeys.length > keyLimit) {
        throw new Error("KEY_LIMIT");
      }

      let imported = 0;
      let updated = 0;
      let skipped = 0;
      for (const item of incoming) {
        const existing = bucket.get(item.key);
        if (!existing) {
          const id = item.id ?? this.allocateId(tenantId, bucket);
          bucket.set(item.key, fromNormalized(item, id));
          imported += 1;
          continue;
        }
        if (!options.refresh) {
          skipped += 1;
          continue;
        }
        refreshKey(existing, item);
        updated += 1;
      }
      return { imported, updated, skipped, total: bucket.size };
    } catch (error) {
      if (snapshot) this.keys.set(tenantId, snapshot);
      else this.keys.delete(tenantId);
      if (nextIds == null) this.nextIds.delete(tenantId);
      else this.nextIds.set(tenantId, nextIds);
      throw error;
    }
  }

  async createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return;
    record.instances.push({ ...instance });
    record.deactivated.delete(instance.id);
    record.activation_usage = record.instances.length;
    if (!record.disabled && record.status !== "expired" && record.status !== "disabled") {
      record.status = "active";
    }
  }

  async deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return;
    record.instances = record.instances.filter((item) => item.id !== instanceId);
    record.deactivated.add(instanceId);
    record.activation_usage = record.instances.length;
    if (record.disabled || record.status === "disabled") {
      record.status = "disabled";
      record.disabled = true;
      return;
    }
    if (record.status === "expired") {
      return;
    }
    record.status = record.instances.length > 0 ? "active" : "inactive";
  }

  async wasInstanceDeactivated(tenantId: string, licenseKey: string, instanceId: string): Promise<boolean> {
    return this.keys.get(tenantId)?.get(licenseKey)?.deactivated.has(instanceId) ?? false;
  }

  async savePendingImport(record: PendingImportRecord): Promise<void> {
    this.pending.set(record.tenantId, { ...record });
  }

  async getPendingImport(tenantId: string): Promise<PendingImportRecord | null> {
    const record = this.pending.get(tenantId);
    if (!record) return null;
    if (Date.parse(record.expiresAt) <= Date.now()) {
      this.pending.delete(tenantId);
      return null;
    }
    return { ...record };
  }

  async clearPendingImport(tenantId: string): Promise<void> {
    this.pending.delete(tenantId);
  }

  private ensureBucket(tenantId: string): Map<string, MemoryKey> {
    let bucket = this.keys.get(tenantId);
    if (!bucket) {
      bucket = new Map();
      this.keys.set(tenantId, bucket);
    }
    return bucket;
  }

  private allocateId(tenantId: string, bucket: Map<string, MemoryKey>): number {
    const used = new Set([...bucket.values()].map((item) => item.id));
    let next = this.nextIds.get(tenantId) ?? 1;
    while (used.has(next)) next += 1;
    this.nextIds.set(tenantId, next + 1);
    return next;
  }
}

function fromNormalized(item: NormalizedLicenseKey, id: number): MemoryKey {
  const disabled = item.disabled || item.status === "disabled";
  return {
    id,
    key: item.key,
    status: disabled ? "disabled" : item.status,
    activation_limit: item.activation_limit,
    activation_usage: item.instances.length,
    created_at: item.created_at ?? new Date().toISOString(),
    expires_at: item.expires_at,
    disabled,
    subscription_active: item.subscription_active,
    store_id: item.store_id,
    order_id: item.order_id,
    order_item_id: item.order_item_id,
    product_id: item.product_id,
    product_name: item.product_name,
    variant_id: item.variant_id,
    variant_name: item.variant_name,
    customer_id: item.customer_id,
    customer_name: item.customer_name,
    customer_email: item.customer_email,
    instances: item.instances.map((instance) => ({
      id: instance.id,
      name: instance.name,
      created_at: instance.created_at ?? new Date().toISOString(),
    })),
    deactivated: new Set(),
  };
}

function refreshKey(existing: MemoryKey, item: NormalizedLicenseKey): void {
  const disabled = item.disabled || item.status === "disabled";
  existing.disabled = disabled;
  existing.status = disabled ? "disabled" : item.status;
  existing.activation_limit = item.activation_limit;
  existing.expires_at = item.expires_at;
  existing.subscription_active = item.subscription_active;
  existing.customer_email = item.customer_email ?? existing.customer_email;
  existing.customer_name = item.customer_name ?? existing.customer_name;
  existing.product_name = item.product_name ?? existing.product_name;
  existing.variant_name = item.variant_name ?? existing.variant_name;
  existing.store_id = item.store_id ?? existing.store_id;
  existing.order_id = item.order_id ?? existing.order_id;
  existing.product_id = item.product_id ?? existing.product_id;
  for (const instance of item.instances) {
    if (existing.deactivated.has(instance.id)) continue;
    if (!existing.instances.some((current) => current.id === instance.id)) {
      existing.instances.push({
        id: instance.id,
        name: instance.name,
        created_at: instance.created_at ?? new Date().toISOString(),
      });
    }
  }
  existing.activation_usage = existing.instances.length;
  if (!disabled && existing.status !== "expired") {
    existing.status = existing.instances.length > 0 ? "active" : existing.status === "active" ? "inactive" : existing.status;
  }
}

function cloneKey(record: MemoryKey): StoredLicenseKey {
  return {
    ...record,
    instances: record.instances.map((item) => ({ ...item })),
  };
}

function cloneBucket(bucket: Map<string, MemoryKey> | undefined): Map<string, MemoryKey> | undefined {
  if (!bucket) return undefined;
  const copy = new Map<string, MemoryKey>();
  for (const [key, value] of bucket) {
    copy.set(key, {
      ...value,
      instances: value.instances.map((item) => ({ ...item })),
      deactivated: new Set(value.deactivated),
    });
  }
  return copy;
}

function matchesQuery(key: StoredLicenseKey, needle: string): boolean {
  if (!needle) return true;
  return [key.key, key.customer_email, key.customer_name, key.product_name]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle));
}

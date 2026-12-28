import type { NormalizedLicenseKey, StoredInstance, StoredLicenseKey } from "@lemonsqueezy-license-dropin/core";
import type { ImportResult, LicenseStore, TenantRecord } from "./types.js";

interface MemoryKey extends StoredLicenseKey {
  deactivated: Set<string>;
}

export class MemoryLicenseStore implements LicenseStore {
  private tenants = new Map<string, TenantRecord>();
  private keys = new Map<string, Map<string, MemoryKey>>();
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

  async countKeys(tenantId: string): Promise<number> {
    return this.keys.get(tenantId)?.size ?? 0;
  }

  async getKey(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    return record ? cloneKey(record) : null;
  }

  async upsertKeys(tenantId: string, incoming: NormalizedLicenseKey[], keyLimit: number): Promise<ImportResult> {
    const bucket = this.ensureBucket(tenantId);
    const newKeys = incoming.filter((item) => !bucket.has(item.key));
    if (bucket.size + newKeys.length > keyLimit) {
      const error = new Error("KEY_LIMIT");
      (error as Error & { limit: number; attempted: number }).limit = keyLimit;
      (error as Error & { attempted: number }).attempted = bucket.size + newKeys.length;
      throw error;
    }

    let imported = 0;
    let updated = 0;
    for (const item of incoming) {
      const existing = bucket.get(item.key);
      if (!existing) {
        const id = item.id ?? this.allocateId(tenantId, bucket);
        bucket.set(item.key, fromNormalized(item, id));
        imported += 1;
        continue;
      }
      mergeKey(existing, item);
      updated += 1;
    }
    return { imported, updated, total: bucket.size };
  }

  async createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return;
    record.instances.push({ ...instance });
    record.deactivated.delete(instance.id);
    record.status = "active";
    record.activation_usage = record.instances.length;
  }

  async deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void> {
    const record = this.keys.get(tenantId)?.get(licenseKey);
    if (!record) return;
    record.instances = record.instances.filter((item) => item.id !== instanceId);
    record.deactivated.add(instanceId);
    record.activation_usage = record.instances.length;
    record.status = record.instances.length > 0 ? "active" : "inactive";
  }

  async wasInstanceDeactivated(tenantId: string, licenseKey: string, instanceId: string): Promise<boolean> {
    return this.keys.get(tenantId)?.get(licenseKey)?.deactivated.has(instanceId) ?? false;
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
  return {
    id,
    key: item.key,
    status: item.status,
    activation_limit: item.activation_limit,
    activation_usage: item.instances.length,
    created_at: item.created_at ?? new Date().toISOString(),
    expires_at: item.expires_at,
    disabled: item.disabled,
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

function mergeKey(existing: MemoryKey, item: NormalizedLicenseKey): void {
  existing.status = item.status;
  existing.activation_limit = item.activation_limit;
  existing.expires_at = item.expires_at;
  existing.disabled = item.disabled;
  existing.subscription_active = item.subscription_active;
  existing.customer_email = item.customer_email ?? existing.customer_email;
  existing.customer_name = item.customer_name ?? existing.customer_name;
  existing.product_name = item.product_name ?? existing.product_name;
  existing.variant_name = item.variant_name ?? existing.variant_name;
  existing.store_id = item.store_id ?? existing.store_id;
  existing.order_id = item.order_id ?? existing.order_id;
  existing.product_id = item.product_id ?? existing.product_id;
  for (const instance of item.instances) {
    if (!existing.instances.some((current) => current.id === instance.id)) {
      existing.instances.push({
        id: instance.id,
        name: instance.name,
        created_at: instance.created_at ?? new Date().toISOString(),
      });
    }
  }
  existing.activation_usage = existing.instances.length;
}

function cloneKey(record: MemoryKey): StoredLicenseKey {
  return {
    ...record,
    instances: record.instances.map((item) => ({ ...item })),
  };
}

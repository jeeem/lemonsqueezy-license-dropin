import type { NormalizedLicenseKey, StoredInstance, StoredLicenseKey } from "@lemonsqueezy-license-dropin/core";
import type { ImportResult, LicenseStore, TenantRecord } from "./types.js";

export interface SqlStatement {
  bind(...values: unknown[]): SqlStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface SqlDatabase {
  prepare(query: string): SqlStatement;
}

interface TenantRow {
  id: string;
  admin_token_hash: string;
  plan: "free" | "pro";
  key_limit: number;
  created_at: string;
}

interface KeyRow {
  id: number;
  tenant_id: string;
  key: string;
  status: StoredLicenseKey["status"];
  activation_limit: number | null;
  expires_at: string | null;
  created_at: string;
  disabled: number;
  subscription_active: number;
  store_id: number | null;
  order_id: number | null;
  order_item_id: number | null;
  product_id: number | null;
  product_name: string | null;
  variant_id: number | null;
  variant_name: string | null;
  customer_id: number | null;
  customer_name: string | null;
  customer_email: string | null;
}

interface InstanceRow {
  id: string;
  name: string;
  created_at: string;
  deactivated_at: string | null;
}

export class SqlLicenseStore implements LicenseStore {
  constructor(private readonly db: SqlDatabase) {}

  async createTenant(tenant: TenantRecord): Promise<void> {
    await this.db
      .prepare(
        "INSERT INTO tenants (id, admin_token_hash, plan, key_limit, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(tenant.id, tenant.adminTokenHash, tenant.plan, tenant.keyLimit, tenant.createdAt)
      .run();
  }

  async getTenant(id: string): Promise<TenantRecord | null> {
    const row = await this.db.prepare("SELECT * FROM tenants WHERE id = ?").bind(id).first<TenantRow>();
    return row ? mapTenant(row) : null;
  }

  async upgradeTenant(id: string, keyLimit: number): Promise<TenantRecord | null> {
    await this.db.prepare("UPDATE tenants SET plan = 'pro', key_limit = ? WHERE id = ?").bind(keyLimit, id).run();
    return this.getTenant(id);
  }

  async countKeys(tenantId: string): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS count FROM license_keys WHERE tenant_id = ?")
      .bind(tenantId)
      .first<{ count: number }>();
    return Number(row?.count ?? 0);
  }

  async getKey(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null> {
    const row = await this.db
      .prepare("SELECT * FROM license_keys WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .first<KeyRow>();
    if (!row) return null;
    const instances = await this.db
      .prepare(
        "SELECT id, name, created_at, deactivated_at FROM instances WHERE tenant_id = ? AND license_key_id = ? AND deactivated_at IS NULL",
      )
      .bind(tenantId, row.id)
      .all<InstanceRow>();
    return mapKey(row, instances.results);
  }

  async upsertKeys(tenantId: string, incoming: NormalizedLicenseKey[], keyLimit: number): Promise<ImportResult> {
    const existingCount = await this.countKeys(tenantId);
    let newCount = 0;
    for (const item of incoming) {
      const existing = await this.db
        .prepare("SELECT key FROM license_keys WHERE tenant_id = ? AND key = ?")
        .bind(tenantId, item.key)
        .first();
      if (!existing) newCount += 1;
    }
    if (existingCount + newCount > keyLimit) {
      const error = new Error("KEY_LIMIT");
      throw error;
    }

    let imported = 0;
    let updated = 0;
    for (const item of incoming) {
      const existing = await this.db
        .prepare("SELECT * FROM license_keys WHERE tenant_id = ? AND key = ?")
        .bind(tenantId, item.key)
        .first<KeyRow>();
      const id = existing?.id ?? item.id ?? (await this.nextKeyId(tenantId));
      if (existing) {
        await this.db
          .prepare(
            `UPDATE license_keys SET status = ?, activation_limit = ?, expires_at = ?, disabled = ?, subscription_active = ?,
             store_id = COALESCE(?, store_id), order_id = COALESCE(?, order_id), order_item_id = COALESCE(?, order_item_id),
             product_id = COALESCE(?, product_id), product_name = COALESCE(?, product_name), variant_id = COALESCE(?, variant_id),
             variant_name = COALESCE(?, variant_name), customer_id = COALESCE(?, customer_id),
             customer_name = COALESCE(?, customer_name), customer_email = COALESCE(?, customer_email)
             WHERE tenant_id = ? AND key = ?`,
          )
          .bind(
            item.status,
            item.activation_limit,
            item.expires_at,
            item.disabled ? 1 : 0,
            item.subscription_active ? 1 : 0,
            item.store_id,
            item.order_id,
            item.order_item_id,
            item.product_id,
            item.product_name,
            item.variant_id,
            item.variant_name,
            item.customer_id,
            item.customer_name,
            item.customer_email,
            tenantId,
            item.key,
          )
          .run();
        updated += 1;
      } else {
        await this.db
          .prepare(
            `INSERT INTO license_keys (
              id, tenant_id, key, status, activation_limit, expires_at, created_at, disabled, subscription_active,
              store_id, order_id, order_item_id, product_id, product_name, variant_id, variant_name,
              customer_id, customer_name, customer_email
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            id,
            tenantId,
            item.key,
            item.status,
            item.activation_limit,
            item.expires_at,
            item.created_at ?? new Date().toISOString(),
            item.disabled ? 1 : 0,
            item.subscription_active ? 1 : 0,
            item.store_id,
            item.order_id,
            item.order_item_id,
            item.product_id,
            item.product_name,
            item.variant_id,
            item.variant_name,
            item.customer_id,
            item.customer_name,
            item.customer_email,
          )
          .run();
        imported += 1;
      }

      for (const instance of item.instances) {
        await this.db
          .prepare(
            `INSERT INTO instances (id, tenant_id, license_key_id, name, created_at, deactivated_at)
             VALUES (?, ?, ?, ?, ?, NULL)
             ON CONFLICT(tenant_id, id) DO UPDATE SET name = excluded.name, license_key_id = excluded.license_key_id, deactivated_at = NULL`,
          )
          .bind(instance.id, tenantId, id, instance.name, instance.created_at ?? new Date().toISOString())
          .run();
      }
    }

    return { imported, updated, total: await this.countKeys(tenantId) };
  }

  async createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void> {
    const key = await this.db
      .prepare("SELECT id FROM license_keys WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .first<{ id: number }>();
    if (!key) return;
    await this.db
      .prepare(
        `INSERT INTO instances (id, tenant_id, license_key_id, name, created_at, deactivated_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT(tenant_id, id) DO UPDATE SET deactivated_at = NULL, name = excluded.name`,
      )
      .bind(instance.id, tenantId, key.id, instance.name, instance.created_at)
      .run();
    await this.db
      .prepare("UPDATE license_keys SET status = 'active' WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .run();
  }

  async deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void> {
    await this.db
      .prepare("UPDATE instances SET deactivated_at = ? WHERE tenant_id = ? AND id = ?")
      .bind(new Date().toISOString(), tenantId, instanceId)
      .run();
    const remaining = await this.getKey(tenantId, licenseKey);
    const status = remaining && remaining.instances.length > 0 ? "active" : "inactive";
    await this.db
      .prepare("UPDATE license_keys SET status = ? WHERE tenant_id = ? AND key = ?")
      .bind(status, tenantId, licenseKey)
      .run();
  }

  async wasInstanceDeactivated(tenantId: string, licenseKey: string, instanceId: string): Promise<boolean> {
    const key = await this.db
      .prepare("SELECT id FROM license_keys WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .first<{ id: number }>();
    if (!key) return false;
    const row = await this.db
      .prepare(
        "SELECT id FROM instances WHERE tenant_id = ? AND license_key_id = ? AND id = ? AND deactivated_at IS NOT NULL",
      )
      .bind(tenantId, key.id, instanceId)
      .first();
    return Boolean(row);
  }

  private async nextKeyId(tenantId: string): Promise<number> {
    const row = await this.db
      .prepare("SELECT MAX(id) AS max_id FROM license_keys WHERE tenant_id = ?")
      .bind(tenantId)
      .first<{ max_id: number | null }>();
    return Number(row?.max_id ?? 0) + 1;
  }
}

function mapTenant(row: TenantRow): TenantRecord {
  return {
    id: row.id,
    adminTokenHash: row.admin_token_hash,
    plan: row.plan,
    keyLimit: row.key_limit,
    createdAt: row.created_at,
  };
}

function mapKey(row: KeyRow, instances: InstanceRow[]): StoredLicenseKey {
  return {
    id: row.id,
    key: row.key,
    status: row.status,
    activation_limit: row.activation_limit,
    activation_usage: instances.length,
    created_at: row.created_at,
    expires_at: row.expires_at,
    disabled: Boolean(row.disabled),
    subscription_active: row.subscription_active !== 0,
    store_id: row.store_id,
    order_id: row.order_id,
    order_item_id: row.order_item_id,
    product_id: row.product_id,
    product_name: row.product_name,
    variant_id: row.variant_id,
    variant_name: row.variant_name,
    customer_id: row.customer_id,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    instances: instances.map((item) => ({
      id: item.id,
      name: item.name,
      created_at: item.created_at,
    })),
  };
}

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

export interface SqlStatement {
  bind(...values: unknown[]): SqlStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface SqlBatchStatement {
  sql: string;
  params?: unknown[];
}

export interface SqlDatabase {
  prepare(query: string): SqlStatement;
  batch?(statements: SqlBatchStatement[]): Promise<void>;
}

export function wrapD1Database(db: {
  prepare(query: string): SqlStatement;
  batch?(statements: Array<ReturnType<SqlDatabase["prepare"]>>): Promise<unknown>;
}): SqlDatabase {
  return {
    prepare(query: string) {
      return db.prepare(query);
    },
    async batch(statements) {
      if (!db.batch) {
        for (const statement of statements) {
          await db.prepare(statement.sql).bind(...(statement.params ?? [])).run();
        }
        return;
      }
      await db.batch(statements.map((statement) => db.prepare(statement.sql).bind(...(statement.params ?? []))));
    },
  };
}

interface TenantRow {
  id: string;
  admin_token_hash: string;
  plan: "free" | "pro";
  key_limit: number;
  created_at: string;
  buyer_email?: string | null;
  checkout_session_id?: string | null;
  recovery_code_hash?: string | null;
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

interface PendingRow {
  tenant_id: string;
  payload: string;
  key_count: number;
  byte_size: number;
  created_at: string;
  expires_at: string;
}

export class SqlLicenseStore implements LicenseStore {
  constructor(private readonly db: SqlDatabase) {}

  async createTenant(tenant: TenantRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO tenants (id, admin_token_hash, plan, key_limit, created_at, recovery_code_hash)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        tenant.id,
        tenant.adminTokenHash,
        tenant.plan,
        tenant.keyLimit,
        tenant.createdAt,
        tenant.recoveryCodeHash ?? null,
      )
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

  async setBuyerInfo(id: string, buyerEmail: string | null, checkoutSessionId: string | null): Promise<void> {
    await this.db
      .prepare(
        `UPDATE tenants SET
           buyer_email = COALESCE(?, buyer_email),
           checkout_session_id = COALESCE(?, checkout_session_id)
         WHERE id = ?`,
      )
      .bind(buyerEmail, checkoutSessionId, id)
      .run();
  }

  async rotateAdminToken(id: string, adminTokenHash: string): Promise<TenantRecord | null> {
    await this.db.prepare("UPDATE tenants SET admin_token_hash = ? WHERE id = ?").bind(adminTokenHash, id).run();
    return this.getTenant(id);
  }

  async deleteTenant(id: string): Promise<void> {
    await this.runBatch([
      { sql: "DELETE FROM instances WHERE tenant_id = ?", params: [id] },
      { sql: "DELETE FROM license_keys WHERE tenant_id = ?", params: [id] },
      { sql: "DELETE FROM pending_imports WHERE tenant_id = ?", params: [id] },
      { sql: "DELETE FROM tenants WHERE id = ?", params: [id] },
    ]);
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
    const instances = await this.activeInstances(tenantId, row.id);
    return mapKey(row, instances);
  }

  async listKeys(tenantId: string, query: KeyListQuery = {}): Promise<KeyListResult> {
    const needle = query.q?.trim() ?? "";
    const like = `%${needle}%`;
    const offset = Math.max(0, query.offset ?? 0);
    const limit = Math.min(200, Math.max(1, query.limit ?? 50));
    const where = needle
      ? "tenant_id = ? AND (key LIKE ? OR customer_email LIKE ? OR customer_name LIKE ? OR product_name LIKE ?)"
      : "tenant_id = ?";
    const countParams = needle ? [tenantId, like, like, like, like] : [tenantId];
    const countRow = await this.db
      .prepare(`SELECT COUNT(*) AS count FROM license_keys WHERE ${where}`)
      .bind(...countParams)
      .first<{ count: number }>();
    const rows = await this.db
      .prepare(`SELECT * FROM license_keys WHERE ${where} ORDER BY key ASC LIMIT ? OFFSET ?`)
      .bind(...countParams, limit, offset)
      .all<KeyRow>();
    const keys: StoredLicenseKey[] = [];
    for (const row of rows.results) {
      keys.push(mapKey(row, await this.activeInstances(tenantId, row.id)));
    }
    return { keys, total: Number(countRow?.count ?? 0) };
  }

  async createKey(tenantId: string, item: NormalizedLicenseKey, keyLimit: number): Promise<StoredLicenseKey> {
    const existing = await this.getKey(tenantId, item.key);
    if (existing) throw new Error("KEY_EXISTS");
    if ((await this.countKeys(tenantId)) + 1 > keyLimit) throw new Error("KEY_LIMIT");
    const id = item.id ?? (await this.nextKeyId(tenantId));
    const disabled = item.disabled || item.status === "disabled";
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
        disabled ? "disabled" : item.status,
        item.activation_limit,
        item.expires_at,
        item.created_at ?? new Date().toISOString(),
        disabled ? 1 : 0,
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
    const created = await this.getKey(tenantId, item.key);
    if (!created) throw new Error("KEY_CREATE_FAILED");
    return created;
  }

  async setKeyDisabled(tenantId: string, licenseKey: string, disabled: boolean): Promise<StoredLicenseKey | null> {
    const existing = await this.getKey(tenantId, licenseKey);
    if (!existing) return null;
    const status = disabled ? "disabled" : existing.instances.length > 0 ? "active" : "inactive";
    await this.db
      .prepare("UPDATE license_keys SET disabled = ?, status = ? WHERE tenant_id = ? AND key = ?")
      .bind(disabled ? 1 : 0, status, tenantId, licenseKey)
      .run();
    return this.getKey(tenantId, licenseKey);
  }

  async resetKeyDevices(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null> {
    const existing = await this.db
      .prepare("SELECT id, disabled, status FROM license_keys WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .first<{ id: number; disabled: number; status: string }>();
    if (!existing) return null;
    await this.db
      .prepare("UPDATE instances SET deactivated_at = ? WHERE tenant_id = ? AND license_key_id = ? AND deactivated_at IS NULL")
      .bind(new Date().toISOString(), tenantId, existing.id)
      .run();
    if (!existing.disabled && existing.status !== "disabled" && existing.status !== "expired") {
      await this.db
        .prepare("UPDATE license_keys SET status = 'inactive' WHERE tenant_id = ? AND key = ?")
        .bind(tenantId, licenseKey)
        .run();
    }
    return this.getKey(tenantId, licenseKey);
  }

  async upsertKeys(
    tenantId: string,
    incoming: NormalizedLicenseKey[],
    keyLimit: number,
    options: ImportOptions = {},
  ): Promise<ImportResult> {
    const existingRows = await this.db
      .prepare("SELECT * FROM license_keys WHERE tenant_id = ?")
      .bind(tenantId)
      .all<KeyRow>();
    const existingKeys = new Map(existingRows.results.map((row) => [row.key, row]));
    const newCount = incoming.filter((item) => !existingKeys.has(item.key)).length;
    if (existingKeys.size + newCount > keyLimit) {
      throw new Error("KEY_LIMIT");
    }

    const statements: SqlBatchStatement[] = [];
    let imported = 0;
    let updated = 0;
    let skipped = 0;
    let nextId = await this.nextKeyId(tenantId);

    for (const item of incoming) {
      const existing = existingKeys.get(item.key);
      const disabled = item.disabled || item.status === "disabled";
      if (existing) {
        if (!options.refresh) {
          skipped += 1;
          continue;
        }
        statements.push({
          sql: `UPDATE license_keys SET status = ?, activation_limit = ?, expires_at = ?, disabled = ?, subscription_active = ?,
             store_id = COALESCE(?, store_id), order_id = COALESCE(?, order_id), order_item_id = COALESCE(?, order_item_id),
             product_id = COALESCE(?, product_id), product_name = COALESCE(?, product_name), variant_id = COALESCE(?, variant_id),
             variant_name = COALESCE(?, variant_name), customer_id = COALESCE(?, customer_id),
             customer_name = COALESCE(?, customer_name), customer_email = COALESCE(?, customer_email)
             WHERE tenant_id = ? AND key = ?`,
          params: [
            disabled ? "disabled" : item.status,
            item.activation_limit,
            item.expires_at,
            disabled ? 1 : 0,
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
          ],
        });
        for (const instance of item.instances) {
          statements.push({
            sql: `INSERT INTO instances (id, tenant_id, license_key_id, name, created_at, deactivated_at)
                  VALUES (?, ?, ?, ?, ?, NULL)
                  ON CONFLICT(tenant_id, id) DO UPDATE SET
                    name = excluded.name,
                    license_key_id = excluded.license_key_id`,
            params: [instance.id, tenantId, existing.id, instance.name, instance.created_at ?? new Date().toISOString()],
          });
        }
        updated += 1;
        continue;
      }

      const id = item.id ?? nextId++;
      statements.push({
        sql: `INSERT INTO license_keys (
            id, tenant_id, key, status, activation_limit, expires_at, created_at, disabled, subscription_active,
            store_id, order_id, order_item_id, product_id, product_name, variant_id, variant_name,
            customer_id, customer_name, customer_email
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          id,
          tenantId,
          item.key,
          disabled ? "disabled" : item.status,
          item.activation_limit,
          item.expires_at,
          item.created_at ?? new Date().toISOString(),
          disabled ? 1 : 0,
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
        ],
      });
      for (const instance of item.instances) {
        statements.push({
          sql: `INSERT INTO instances (id, tenant_id, license_key_id, name, created_at, deactivated_at)
                VALUES (?, ?, ?, ?, ?, NULL)
                ON CONFLICT(tenant_id, id) DO UPDATE SET
                  name = excluded.name,
                  license_key_id = excluded.license_key_id`,
          params: [instance.id, tenantId, id, instance.name, instance.created_at ?? new Date().toISOString()],
        });
      }
      imported += 1;
    }

    await this.runBatch(statements);
    return { imported, updated, skipped, total: await this.countKeys(tenantId) };
  }

  async createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void> {
    const key = await this.db
      .prepare("SELECT id, disabled, status FROM license_keys WHERE tenant_id = ? AND key = ?")
      .bind(tenantId, licenseKey)
      .first<{ id: number; disabled: number; status: string }>();
    if (!key) return;
    await this.db
      .prepare(
        `INSERT INTO instances (id, tenant_id, license_key_id, name, created_at, deactivated_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT(tenant_id, id) DO UPDATE SET deactivated_at = NULL, name = excluded.name`,
      )
      .bind(instance.id, tenantId, key.id, instance.name, instance.created_at)
      .run();
    if (!key.disabled && key.status !== "disabled" && key.status !== "expired") {
      await this.db
        .prepare("UPDATE license_keys SET status = 'active' WHERE tenant_id = ? AND key = ?")
        .bind(tenantId, licenseKey)
        .run();
    }
  }

  async deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void> {
    await this.db
      .prepare("UPDATE instances SET deactivated_at = ? WHERE tenant_id = ? AND id = ?")
      .bind(new Date().toISOString(), tenantId, instanceId)
      .run();
    const remaining = await this.getKey(tenantId, licenseKey);
    if (!remaining) return;
    if (remaining.disabled || remaining.status === "disabled") {
      await this.db
        .prepare("UPDATE license_keys SET status = 'disabled', disabled = 1 WHERE tenant_id = ? AND key = ?")
        .bind(tenantId, licenseKey)
        .run();
      return;
    }
    if (remaining.status === "expired") return;
    const status = remaining.instances.length > 0 ? "active" : "inactive";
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

  async savePendingImport(record: PendingImportRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO pending_imports (tenant_id, payload, key_count, byte_size, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(tenant_id) DO UPDATE SET
           payload = excluded.payload,
           key_count = excluded.key_count,
           byte_size = excluded.byte_size,
           created_at = excluded.created_at,
           expires_at = excluded.expires_at`,
      )
      .bind(record.tenantId, record.payload, record.keyCount, record.byteSize, record.createdAt, record.expiresAt)
      .run();
  }

  async getPendingImport(tenantId: string): Promise<PendingImportRecord | null> {
    const row = await this.db
      .prepare("SELECT * FROM pending_imports WHERE tenant_id = ?")
      .bind(tenantId)
      .first<PendingRow>();
    if (!row) return null;
    if (Date.parse(row.expires_at) <= Date.now()) {
      await this.clearPendingImport(tenantId);
      return null;
    }
    return {
      tenantId: row.tenant_id,
      payload: row.payload,
      keyCount: Number(row.key_count),
      byteSize: Number(row.byte_size),
      createdAt: row.created_at,
      expiresAt: row.expires_at,
    };
  }

  async clearPendingImport(tenantId: string): Promise<void> {
    await this.db.prepare("DELETE FROM pending_imports WHERE tenant_id = ?").bind(tenantId).run();
  }

  private async activeInstances(tenantId: string, keyId: number): Promise<InstanceRow[]> {
    const instances = await this.db
      .prepare(
        "SELECT id, name, created_at, deactivated_at FROM instances WHERE tenant_id = ? AND license_key_id = ? AND deactivated_at IS NULL",
      )
      .bind(tenantId, keyId)
      .all<InstanceRow>();
    return instances.results;
  }

  private async nextKeyId(tenantId: string): Promise<number> {
    const row = await this.db
      .prepare("SELECT MAX(id) AS max_id FROM license_keys WHERE tenant_id = ?")
      .bind(tenantId)
      .first<{ max_id: number | null }>();
    return Number(row?.max_id ?? 0) + 1;
  }

  private async runBatch(statements: SqlBatchStatement[]): Promise<void> {
    if (statements.length === 0) return;
    if (this.db.batch) {
      await this.db.batch(statements);
      return;
    }
    for (const statement of statements) {
      await this.db.prepare(statement.sql).bind(...(statement.params ?? [])).run();
    }
  }
}

function mapTenant(row: TenantRow): TenantRecord {
  return {
    id: row.id,
    adminTokenHash: row.admin_token_hash,
    plan: row.plan,
    keyLimit: row.key_limit,
    createdAt: row.created_at,
    buyerEmail: row.buyer_email ?? null,
    checkoutSessionId: row.checkout_session_id ?? null,
    recoveryCodeHash: row.recovery_code_hash ?? null,
  };
}

function mapKey(row: KeyRow, instances: InstanceRow[]): StoredLicenseKey {
  const disabled = Boolean(row.disabled) || row.status === "disabled";
  return {
    id: row.id,
    key: row.key,
    status: disabled ? "disabled" : row.status,
    activation_limit: row.activation_limit,
    activation_usage: instances.length,
    created_at: row.created_at,
    expires_at: row.expires_at,
    disabled,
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

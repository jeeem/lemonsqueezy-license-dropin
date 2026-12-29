import type { NormalizedLicenseKey, StoredInstance, StoredLicenseKey } from "@lemonsqueezy-license-dropin/core";

export type TenantPlan = "free" | "pro";

export interface TenantRecord {
  id: string;
  adminTokenHash: string;
  plan: TenantPlan;
  keyLimit: number;
  createdAt: string;
  buyerEmail?: string | null;
  checkoutSessionId?: string | null;
  recoveryCodeHash?: string | null;
}

export interface ImportResult {
  imported: number;
  updated: number;
  skipped: number;
  total: number;
}

export interface ImportOptions {
  refresh?: boolean;
}

export interface PendingImportRecord {
  tenantId: string;
  payload: string;
  keyCount: number;
  byteSize: number;
  createdAt: string;
  expiresAt: string;
}

export interface KeyListQuery {
  q?: string;
  limit?: number;
  offset?: number;
}

export interface KeyListResult {
  keys: StoredLicenseKey[];
  total: number;
}

export interface LicenseStore {
  createTenant(tenant: TenantRecord): Promise<void>;
  getTenant(id: string): Promise<TenantRecord | null>;
  upgradeTenant(id: string, keyLimit: number): Promise<TenantRecord | null>;
  setBuyerInfo(id: string, buyerEmail: string | null, checkoutSessionId: string | null): Promise<void>;
  rotateAdminToken(id: string, adminTokenHash: string): Promise<TenantRecord | null>;
  deleteTenant(id: string): Promise<void>;
  countKeys(tenantId: string): Promise<number>;
  getKey(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null>;
  listKeys(tenantId: string, query?: KeyListQuery): Promise<KeyListResult>;
  createKey(tenantId: string, key: NormalizedLicenseKey, keyLimit: number): Promise<StoredLicenseKey>;
  setKeyDisabled(tenantId: string, licenseKey: string, disabled: boolean): Promise<StoredLicenseKey | null>;
  resetKeyDevices(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null>;
  upsertKeys(
    tenantId: string,
    keys: NormalizedLicenseKey[],
    keyLimit: number,
    options?: ImportOptions,
  ): Promise<ImportResult>;
  createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void>;
  deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void>;
  wasInstanceDeactivated(tenantId: string, licenseKey: string, instanceId: string): Promise<boolean>;
  savePendingImport(record: PendingImportRecord): Promise<void>;
  getPendingImport(tenantId: string): Promise<PendingImportRecord | null>;
  clearPendingImport(tenantId: string): Promise<void>;
}

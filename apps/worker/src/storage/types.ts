import type { NormalizedLicenseKey, StoredInstance, StoredLicenseKey } from "@lemonsqueezy-license-dropin/core";

export type TenantPlan = "free" | "pro";

export interface TenantRecord {
  id: string;
  adminTokenHash: string;
  plan: TenantPlan;
  keyLimit: number;
  createdAt: string;
}

export interface ImportResult {
  imported: number;
  updated: number;
  total: number;
}

export interface LicenseStore {
  createTenant(tenant: TenantRecord): Promise<void>;
  getTenant(id: string): Promise<TenantRecord | null>;
  upgradeTenant(id: string, keyLimit: number): Promise<TenantRecord | null>;
  countKeys(tenantId: string): Promise<number>;
  getKey(tenantId: string, licenseKey: string): Promise<StoredLicenseKey | null>;
  upsertKeys(tenantId: string, keys: NormalizedLicenseKey[], keyLimit: number): Promise<ImportResult>;
  createInstance(tenantId: string, licenseKey: string, instance: StoredInstance): Promise<void>;
  deleteInstance(tenantId: string, licenseKey: string, instanceId: string): Promise<void>;
  wasInstanceDeactivated(tenantId: string, licenseKey: string, instanceId: string): Promise<boolean>;
}

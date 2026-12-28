import type { LicenseKeyPayload, LicenseMetaPayload, LicenseStatus, StoredInstance, StoredLicenseKey } from "./types.js";
export declare function computeStatus(key: StoredLicenseKey, now?: Date): LicenseStatus;
export declare function toLicenseKeyPayload(key: StoredLicenseKey, now?: Date): LicenseKeyPayload;
export declare function toMetaPayload(key: StoredLicenseKey): LicenseMetaPayload;
export declare function toInstancePayload(instance: StoredInstance): {
    id: string;
    name: string;
    created_at: string;
};
export declare function isUnlimited(limit: number | null | undefined): boolean;

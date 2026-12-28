import { type LicenseRequestFields } from "./body.js";
import { type ActivateResponse, type DeactivateResponse, type EngineResult, type StoredInstance, type StoredLicenseKey, type ValidateResponse } from "./types.js";
export interface ActivateMutation {
    type: "create_instance";
    instance: StoredInstance;
}
export interface DeactivateMutation {
    type: "delete_instance";
    instanceId: string;
}
export interface ActivateEngineResult extends EngineResult<ActivateResponse> {
    mutation?: ActivateMutation;
}
export interface DeactivateEngineResult extends EngineResult<DeactivateResponse> {
    mutation?: DeactivateMutation;
}
export declare function activateLicense(key: StoredLicenseKey | null, fields: LicenseRequestFields, options?: {
    now?: Date;
    instanceId?: string;
}): ActivateEngineResult;
export declare function validateLicense(key: StoredLicenseKey | null, fields: LicenseRequestFields, options?: {
    now?: Date;
}): EngineResult<ValidateResponse>;
export declare function deactivateLicense(key: StoredLicenseKey | null, fields: LicenseRequestFields, options?: {
    now?: Date;
    previouslyDeactivated?: boolean;
}): DeactivateEngineResult;

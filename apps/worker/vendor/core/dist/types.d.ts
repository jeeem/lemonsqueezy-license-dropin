export type LicenseStatus = "inactive" | "active" | "expired" | "disabled";
export interface LicenseKeyPayload {
    id: number;
    status: LicenseStatus;
    key: string;
    activation_limit: number | null;
    activation_usage: number;
    created_at: string;
    expires_at: string | null;
}
export interface LicenseInstancePayload {
    id: string;
    name: string;
    created_at: string;
}
export interface LicenseMetaPayload {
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
export interface ActivateResponse {
    activated: boolean;
    error: string | null;
    license_key?: LicenseKeyPayload | null;
    instance?: LicenseInstancePayload | null;
    meta?: LicenseMetaPayload | null;
}
export interface ValidateResponse {
    valid: boolean;
    error: string | null;
    license_key?: LicenseKeyPayload | null;
    instance?: LicenseInstancePayload | null;
    meta?: LicenseMetaPayload | null;
}
export interface DeactivateResponse {
    deactivated: boolean;
    error: string | null;
    license_key?: LicenseKeyPayload | null;
    meta?: LicenseMetaPayload | null;
}
export interface ValidationErrorResponse {
    message: string;
    errors: Record<string, string[]>;
}
export interface StoredInstance {
    id: string;
    name: string;
    created_at: string;
}
export interface StoredLicenseKey {
    id: number;
    key: string;
    status: LicenseStatus;
    activation_limit: number | null;
    activation_usage: number;
    created_at: string;
    expires_at: string | null;
    disabled: boolean;
    subscription_active: boolean;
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
    instances: StoredInstance[];
}
export interface NormalizedInstance {
    id: string;
    name: string;
    created_at: string | null;
}
export interface NormalizedLicenseKey {
    id: number | null;
    key: string;
    status: LicenseStatus;
    activation_limit: number | null;
    expires_at: string | null;
    created_at: string | null;
    customer_email: string | null;
    customer_name: string | null;
    product_name: string | null;
    variant_name: string | null;
    store_id: number | null;
    order_id: number | null;
    order_item_id: number | null;
    product_id: number | null;
    variant_id: number | null;
    customer_id: number | null;
    disabled: boolean;
    subscription_active: boolean;
    instances: NormalizedInstance[];
}
export interface PortableExport {
    format: "lemonsqueezy-license-dropin";
    version: 1;
    exported_at: string;
    keys: NormalizedLicenseKey[];
}
export interface EngineResult<T> {
    status: number;
    body: T | ValidationErrorResponse;
}
export declare const FREE_KEY_LIMIT = 25;
export declare const PRO_KEY_LIMIT = 5000;
export declare const SELF_HOST_KEY_LIMIT = 1000000;
export declare const LS_ERRORS: {
    readonly notFound: "license_key not found.";
    readonly instanceNotFound: "instance_id not found.";
    readonly disabled: "This license key is disabled.";
    readonly expired: "This license key is expired.";
    readonly subscriptionInactive: "This license key's subscription is not active.";
    readonly activationLimit: "This license key has reached the activation limit.";
};

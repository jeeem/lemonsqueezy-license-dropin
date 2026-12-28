export type LicenseRequestFields = {
    license_key?: string;
    instance_name?: string;
    instance_id?: string;
};
export declare function parseLicenseRequestBody(contentType: string | null | undefined, rawBody: string): Promise<LicenseRequestFields>;
export declare function parseLicenseRequestBodySync(contentType: string | null | undefined, rawBody: string): LicenseRequestFields;
export declare function missingFieldError(fields: string[]): {
    message: string;
    errors: Record<string, string[]>;
};

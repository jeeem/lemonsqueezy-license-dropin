import type { NormalizedLicenseKey, PortableExport } from "./types.js";
export declare function parseImportPayload(input: string): NormalizedLicenseKey[];
export declare function parseJsonImport(value: unknown): NormalizedLicenseKey[];
export declare function parseCsvImport(text: string): NormalizedLicenseKey[];
export declare function toPortableExport(keys: NormalizedLicenseKey[], exportedAt?: Date): PortableExport;
export declare function toCsvExport(keys: NormalizedLicenseKey[]): string;

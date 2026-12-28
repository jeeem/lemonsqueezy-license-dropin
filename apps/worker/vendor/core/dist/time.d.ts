export declare function formatLsTimestamp(value: Date | string | null | undefined): string | null;
export declare function nowLsTimestamp(now?: Date): string;
export declare function parseFlexibleDate(value: string): Date | null;
export declare function isExpired(expiresAt: string | null | undefined, now?: Date): boolean;

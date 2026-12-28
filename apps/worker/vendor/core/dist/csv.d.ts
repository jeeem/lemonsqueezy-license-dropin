export declare function parseCsv(text: string): string[][];
export declare function stringifyCsv(rows: Array<Array<string | number | null | undefined>>): string;
export declare function headerIndex(headers: string[]): Map<string, number>;
export declare function normalizeHeader(header: string): string;
export declare function cell(row: string[], index: Map<string, number>, names: string[]): string;

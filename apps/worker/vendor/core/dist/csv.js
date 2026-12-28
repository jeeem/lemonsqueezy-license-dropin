export function parseCsv(text) {
    const input = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    for (let i = 0; i < input.length; i += 1) {
        const char = input[i];
        const next = input[i + 1];
        if (inQuotes) {
            if (char === '"' && next === '"') {
                field += '"';
                i += 1;
            }
            else if (char === '"') {
                inQuotes = false;
            }
            else {
                field += char;
            }
            continue;
        }
        if (char === '"') {
            inQuotes = true;
            continue;
        }
        if (char === ",") {
            row.push(field);
            field = "";
            continue;
        }
        if (char === "\n") {
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
            continue;
        }
        if (char === "\r") {
            continue;
        }
        field += char;
    }
    if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
    }
    return rows.filter((item) => item.some((cell) => cell.trim() !== ""));
}
export function stringifyCsv(rows) {
    return rows
        .map((row) => row
        .map((cell) => {
        const value = cell == null ? "" : String(cell);
        if (/[",\n\r]/.test(value)) {
            return `"${value.replaceAll('"', '""')}"`;
        }
        return value;
    })
        .join(","))
        .join("\n")
        .concat("\n");
}
export function headerIndex(headers) {
    const map = new Map();
    headers.forEach((header, index) => {
        map.set(normalizeHeader(header), index);
    });
    return map;
}
export function normalizeHeader(header) {
    return header.trim().toLowerCase().replace(/[\s-]+/g, "_");
}
export function cell(row, index, names) {
    for (const name of names) {
        const idx = index.get(normalizeHeader(name));
        if (idx != null && row[idx] != null) {
            return row[idx].trim();
        }
    }
    return "";
}

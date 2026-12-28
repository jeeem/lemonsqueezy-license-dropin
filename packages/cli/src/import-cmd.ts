import { readFile, writeFile } from "node:fs/promises";
import { parseImportPayload } from "@lemonsqueezy-license-dropin/core";
import { generateD1SeedSql } from "./sql.js";

export const HOSTED_ENDPOINT = "https://license-dropin.apps.grok.bot";

export interface ImportOptions {
  file: string;
  endpoint?: string;
  tenant?: string;
  token?: string;
  sqlOut?: string;
  tenantIdForSql?: string;
  fetchImpl?: typeof fetch;
}

export async function importLicenseKeys(options: ImportOptions): Promise<{
  imported: number;
  sqlPath?: string;
  response?: unknown;
}> {
  const raw = await readFile(options.file, "utf8");
  const keys = parseImportPayload(raw);

  if (options.sqlOut) {
    const sql = generateD1SeedSql(keys, { tenantId: options.tenantIdForSql ?? options.tenant ?? "selfhost" });
    await writeFile(options.sqlOut, sql, "utf8");
    if (!options.endpoint) {
      return { imported: keys.length, sqlPath: options.sqlOut };
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const endpoint = (options.endpoint ?? HOSTED_ENDPOINT).replace(/\/$/, "");
  const payload = JSON.stringify({ keys });

  if (options.tenant && options.token) {
    const response = await fetchImpl(`${endpoint}/api/tenants/${options.tenant}/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${options.token}`,
      },
      body: payload,
    });
    const body = (await response.json()) as { imported?: number; total?: number; error?: string };
    if (!response.ok) {
      throw new Error(`Import failed (${response.status}): ${JSON.stringify(body)}`);
    }
    return { imported: body.imported ?? body.total ?? keys.length, response: body, sqlPath: options.sqlOut };
  }

  const response = await fetchImpl(`${endpoint}/api/tenants`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
  });
  const body = (await response.json()) as {
    imported?: number;
    pendingImport?: boolean;
    upgrade?: boolean;
    tenantId?: string;
    adminToken?: string;
    message?: string;
  };
  if (!response.ok) {
    throw new Error(`Import failed (${response.status}): ${JSON.stringify(body)}`);
  }
  if (body.pendingImport || body.upgrade) {
    throw new Error(
      [
        body.message || "The export is over the free key limit.",
        body.tenantId ? `tenantId: ${body.tenantId}` : "",
        body.adminToken ? `adminToken: ${body.adminToken}` : "",
        "Upgrade that tenant to Pro, then import again with --tenant and --token.",
      ]
        .filter(Boolean)
        .join(" "),
    );
  }
  return { imported: body.imported ?? keys.length, response: body, sqlPath: options.sqlOut };
}

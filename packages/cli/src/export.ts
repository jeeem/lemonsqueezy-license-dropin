import { writeFile } from "node:fs/promises";
import {
  parseJsonImport,
  toCsvExport,
  toPortableExport,
  type NormalizedLicenseKey,
} from "@lemonsqueezy-license-dropin/core";
import { paginateJsonApi, withPageSize, type JsonApiPage } from "./paginate.js";

const LS_API = "https://api.lemonsqueezy.com/v1";

export interface ExportOptions {
  apiKey: string;
  out: string;
  fetchImpl?: typeof fetch;
  apiBase?: string;
}

export async function exportLicenseKeys(options: ExportOptions): Promise<{
  keys: NormalizedLicenseKey[];
  jsonPath: string;
  csvPath: string;
}> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiBase = options.apiBase ?? LS_API;
  const headers = {
    Accept: "application/vnd.api+json",
    "Content-Type": "application/vnd.api+json",
    Authorization: `Bearer ${options.apiKey}`,
  };

  const fetchPage = async (url: string) => {
    const response = await fetchImpl(url, { headers });
    if (!response.ok) {
      throw new Error(`Lemon Squeezy API request failed (${response.status}) for ${url}`);
    }
    return (await response.json()) as JsonApiPage<unknown>;
  };

  const keyRows = await paginateJsonApi(withPageSize(`${apiBase}/license-keys`), fetchPage);
  const instanceRows = await paginateJsonApi(withPageSize(`${apiBase}/license-key-instances`), fetchPage);
  const keys = parseJsonImport({ data: keyRows, instances: instanceRows });
  const portable = toPortableExport(keys);

  const jsonPath = options.out.endsWith(".json")
    ? options.out
    : options.out.endsWith(".csv")
      ? options.out.replace(/\.csv$/i, ".json")
      : `${options.out}.json`;
  const csvPath = jsonPath.replace(/\.json$/i, ".csv");

  await writeFile(jsonPath, `${JSON.stringify(portable, null, 2)}\n`, "utf8");
  await writeFile(csvPath, toCsvExport(keys), "utf8");
  return { keys, jsonPath, csvPath };
}

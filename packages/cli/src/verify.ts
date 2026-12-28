export interface VerifyOptions {
  endpoint: string;
  key: string;
  fetchImpl?: typeof fetch;
}

export interface VerifyResult {
  ok: boolean;
  status: number;
  body: unknown;
  problems: string[];
}

export async function verifyEndpoint(options: VerifyOptions): Promise<VerifyResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const base = options.endpoint.replace(/\/$/, "");
  const url = base.endsWith("/v1/licenses/validate") ? base : `${base}/v1/licenses/validate`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ license_key: options.key }).toString(),
  });
  const body = (await response.json()) as Record<string, unknown>;
  const problems = compatibilityProblems(body);
  return {
    ok: problems.length === 0 && typeof body.valid === "boolean",
    status: response.status,
    body,
    problems,
  };
}

export function compatibilityProblems(body: Record<string, unknown>): string[] {
  const problems: string[] = [];
  if (typeof body.valid !== "boolean") {
    problems.push("Response is missing boolean field valid");
  }
  if (!("error" in body)) {
    problems.push("Response is missing field error");
  }
  if (body.valid === true) {
    const licenseKey = body.license_key;
    if (!licenseKey || typeof licenseKey !== "object") {
      problems.push("Successful validate responses must include license_key");
    } else {
      for (const field of ["id", "status", "key", "activation_limit", "activation_usage", "created_at", "expires_at"]) {
        if (!(field in (licenseKey as Record<string, unknown>))) {
          problems.push(`license_key is missing ${field}`);
        }
      }
    }
    if (!("instance" in body)) {
      problems.push("Validate responses must include instance (object or null)");
    }
    const meta = body.meta;
    if (!meta || typeof meta !== "object") {
      problems.push("Successful validate responses must include meta");
    }
  }
  return problems;
}

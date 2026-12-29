export function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(),
      ...extraHeaders,
    },
  });
}

export function text(body: string, status = 200, contentType = "text/plain; charset=utf-8"): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": contentType,
      ...corsHeaders(),
    },
  });
}

export function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Accept,Authorization,Content-Type",
  };
}

export function emptyCors(): Response {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function readRawBody(request: Request, maxBytes = 2_000_000): Promise<string> {
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    throw new Error("PAYLOAD_TOO_LARGE");
  }
  return new TextDecoder().decode(buffer);
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export function requestOrigin(request: Request, publicBaseUrl?: string): string {
  if (publicBaseUrl) {
    return publicBaseUrl.replace(/\/$/, "");
  }
  const url = new URL(request.url);
  return url.origin;
}

import { handleRequest } from "./app.js";
import type { WorkerEnv } from "./env.js";
import { SqlLicenseStore, wrapD1Database } from "./storage/sql.js";

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    if (!env.DB) {
      return new Response(JSON.stringify({ error: "D1 binding DB is missing." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    const store = new SqlLicenseStore(wrapD1Database(env.DB));
    return handleRequest(request, { ...env, STORAGE: "d1" }, store);
  },
};

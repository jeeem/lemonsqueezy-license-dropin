import { Hono } from "hono";
import { handleRequest } from "./app.js";
import { getRuntime } from "./runtime.js";

const app = new Hono();

app.all("*", async (c) => {
  const { env, store } = await getRuntime();
  return handleRequest(c.req.raw, env, store);
});

export default app;

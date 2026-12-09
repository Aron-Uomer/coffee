import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

/*
 * The connection, server side only.
 *
 * `DATABASE_URL` is deliberately NOT prefixed `VITE_`. Vite only exposes
 * `VITE_*` to the browser bundle, so the prefix is the whole safety
 * mechanism: name it `VITE_DATABASE_URL` and the credentials for the entire
 * database ship to every visitor. Nothing in `src/lib/shop/neon/` may be
 * imported from a component — only from a server function.
 *
 * The HTTP driver rather than a pooled TCP connection, so the same code runs
 * on Cloudflare Workers (no sockets), Node and Vercel without a change. It
 * costs a little latency per query and buys portability while the deployment
 * target is still open.
 */

let cached: ReturnType<typeof drizzle<typeof schema>> | null = null;

/** True when this process has a database to talk to. */
export function hasDatabase(): boolean {
  return Boolean(process.env["DATABASE_URL"]);
}

export function db() {
  if (cached) return cached;
  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and paste the Neon " +
        "connection string. Note it is not VITE_ prefixed: it must never reach the browser.",
    );
  }
  cached = drizzle(neon(url), { schema });
  return cached;
}

export { schema };

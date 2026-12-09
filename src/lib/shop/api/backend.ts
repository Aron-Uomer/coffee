/*
 * Which backend this build talks to.
 *
 * Decided once at build time, never at runtime: a half-migrated app reading
 * customers from one store and orders from another would be worse than
 * either alone.
 *
 * Neon cannot be detected the way a client-SDK backend could. Its connection
 * string is `DATABASE_URL` with no `VITE_` prefix precisely so it never
 * reaches the browser — which also means the browser cannot see whether it
 * exists. So the choice is declared with `VITE_BACKEND=neon`, and the server
 * functions fail loudly if there is no database behind it.
 *
 * Without that, the shop runs on the browser-storage implementation it was
 * built with. That is what the test suite exercises, and it means a checkout
 * of this repo with no .env still has a working site.
 */

type Backend = "neon" | "local";

const declared = import.meta.env.VITE_BACKEND;

export const backend: Backend = declared === "neon" ? "neon" : "local";

export const usingNeon = backend === "neon";
export const backendName = backend;

/**
 * Whether two people see each other's changes.
 *
 * Note it does NOT mean live: Postgres over HTTP does not push, so the desk
 * re-reads after it acts rather than being told. A few screens word
 * themselves on this.
 */
export const syncsAcrossDevices = usingNeon;

/** Browser storage fires storage events between tabs; Neon does not. */
export const hasPushUpdates = !usingNeon;

/// <reference types="vite/client" />

/*
 * The environment this build was given.
 *
 * Typed so a misspelt key is a compile error rather than `undefined` at
 * runtime — which would mean silently falling back to browser storage and
 * wondering why nothing reaches the database.
 *
 * DATABASE_URL is deliberately absent: it has no VITE_ prefix precisely so it
 * never reaches the browser, and only server code reads it.
 */
interface ImportMetaEnv {
  /** Which backend to use. Absent or anything else means browser storage. */
  readonly VITE_BACKEND?: "neon" | "local";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

import { z } from "zod";

/*
 * Persistence for the shop.
 *
 * Ambra runs without a hosted backend: accounts, orders and messages live in
 * the browser under versioned keys. Everything is validated on read, so a
 * stale or hand-edited record degrades to the fallback instead of crashing a
 * page. Writes notify this tab's subscribers and, through the `storage`
 * event, any other tab showing the site.
 */

const VERSION = 1;
const PREFIX = `ambra:v${VERSION}:`;

export const KEY = {
  cart: `${PREFIX}cart`,
  accounts: `${PREFIX}accounts`,
  session: `${PREFIX}session`,
  recovery: `${PREFIX}recovery`,
  orders: `${PREFIX}orders`,
  messages: `${PREFIX}messages`,
  subscribers: `${PREFIX}subscribers`,
  /* The roastery's own side. Kept on separate keys from the customer ones so
     signing out of the shop does not sign the roastery out, and vice versa. */
  admins: `${PREFIX}admins`,
  adminSession: `${PREFIX}admin-session`,
  catalogue: `${PREFIX}catalogue`,
} as const;

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();
let tabSyncAttached = false;

function attachTabSync() {
  if (tabSyncAttached || typeof window === "undefined") return;
  tabSyncAttached = true;
  window.addEventListener("storage", (event) => {
    if (event.key === null) {
      listeners.forEach((set) => set.forEach((fn) => fn()));
      return;
    }
    if (event.key.startsWith(PREFIX)) notify(event.key);
  });
}

function notify(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

/** Subscribe to changes of one key, from this tab or another one. */
export function subscribe(key: string, listener: Listener): () => void {
  attachTabSync();
  const set = listeners.get(key) ?? new Set<Listener>();
  listeners.set(key, set);
  set.add(listener);
  return () => set.delete(listener);
}

export function read<T>(key: string, schema: z.ZodType<T>, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(key);
  if (raw === null) return fallback;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
  notify(key);
}

export function remove(key: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
  notify(key);
}

/* ------------------------------------------------------------------ crypto */

function webCrypto(): Crypto {
  const impl = globalThis.crypto;
  if (!impl?.subtle) {
    throw new Error("This browser cannot hash passwords (crypto.subtle needs https or localhost).");
  }
  return impl;
}

export function randomId(): string {
  const impl = globalThis.crypto;
  if (impl?.randomUUID) return impl.randomUUID();
  // Fall back to a random hex string of the same shape.
  const bytes = new Uint8Array(16);
  impl?.getRandomValues?.(bytes);
  return toHex(bytes.buffer);
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** PBKDF2-SHA256 so a stored record never contains a readable password. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const crypto = webCrypto();
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(salt), iterations: 120_000, hash: "SHA-256" },
    material,
    256,
  );
  return toHex(bits);
}

export function newSalt(): string {
  const bytes = new Uint8Array(16);
  webCrypto().getRandomValues(bytes);
  return toHex(bytes.buffer);
}

/** Constant-time-ish compare so a wrong password leaks no timing signal. */
export function sameHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

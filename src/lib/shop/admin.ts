import { z } from "zod";

import {
  KEY,
  hashPassword,
  newSalt,
  randomId,
  read,
  remove,
  sameHash,
  subscribe,
  write,
} from "./db";

/*
 * The roastery's own accounts and session.
 *
 * Deliberately separate from the customer side in `auth.ts`: different storage
 * keys, a different session, a different sign-in page. A customer signing in
 * is not an admin and cannot become one from the shop, and signing out of one
 * side leaves the other alone.
 *
 * WHAT THIS IS NOT
 * ----------------
 * This is not a security boundary. Ambra has no server: the records, the
 * password digests and the session all live in the visitor's own browser, and
 * the gate on /admin is client-side JavaScript. Anyone who opens devtools can
 * read every order and write an admin session for themselves. It is an
 * operator interface and the seam a real backend would plug into — the check
 * belongs on the server the day there is one, and `currentAdmin()` is the one
 * function that would then ask it.
 *
 * What it does do honestly: no password is stored, only a per-account salt and
 * its PBKDF2 digest, and there is no credential baked into the bundle. The
 * first person to reach /admin on a fresh browser claims the account.
 */

const adminSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(3),
  displayName: z.string(),
  salt: z.string().min(1),
  hash: z.string().min(1),
  createdAt: z.string(),
  lastSignIn: z.string().nullable(),
});
const adminsSchema = z.array(adminSchema);
const sessionSchema = z.object({ adminId: z.string().min(1), since: z.string() });

type AdminAccount = z.infer<typeof adminSchema>;
type AdminSession = z.infer<typeof sessionSchema>;

export type Admin = { id: string; email: string; displayName: string; lastSignIn: string | null };

const MIN_PASSWORD = 8;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const publicAdmin = (account: AdminAccount): Admin => ({
  id: account.id,
  email: account.email,
  displayName: account.displayName,
  lastSignIn: account.lastSignIn,
});

const loadAdmins = () => read(KEY.admins, adminsSchema, [] as AdminAccount[]);
const saveAdmins = (admins: AdminAccount[]) => write(KEY.admins, admins);

/** A longer minimum than the shop's: this account can read every order. */
function requirePassword(password: string) {
  if (password.length < MIN_PASSWORD) {
    throw new Error(`Please use at least ${MIN_PASSWORD} characters for an admin password.`);
  }
}

/* --------------------------------------------------------------- setup */

/** False on a browser that has never set the roastery account up. */
export function hasAdmin(): boolean {
  return loadAdmins().length > 0;
}

/**
 * Claims the roastery account. Only works while there is none, so this cannot
 * be used to add a second admin behind the first one's back.
 */
export async function createFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
}): Promise<Admin> {
  if (hasAdmin()) {
    throw new Error("This roastery already has an admin account. Sign in instead.");
  }
  const email = normalizeEmail(input.email);
  if (!email.includes("@")) throw new Error("Please check the email address.");
  const name = input.name.trim();
  if (!name) throw new Error("Please add a name.");
  requirePassword(input.password);

  const salt = newSalt();
  const account: AdminAccount = {
    id: randomId(),
    email,
    displayName: name,
    salt,
    hash: await hashPassword(input.password, salt),
    createdAt: new Date().toISOString(),
    lastSignIn: null,
  };
  saveAdmins([account]);
  return startSession(account);
}

/* ------------------------------------------------------------- session */

function startSession(account: AdminAccount): Admin {
  const now = new Date().toISOString();
  saveAdmins(loadAdmins().map((a) => (a.id === account.id ? { ...a, lastSignIn: now } : a)));
  write(KEY.adminSession, { adminId: account.id, since: now } satisfies AdminSession);
  return publicAdmin({ ...account, lastSignIn: now });
}

export function currentAdmin(): Admin | null {
  const session = read(KEY.adminSession, sessionSchema, null as AdminSession | null);
  if (!session) return null;
  const account = loadAdmins().find((a) => a.id === session.adminId);
  if (!account) {
    // The account was removed under us; do not leave a session pointing at it.
    remove(KEY.adminSession);
    return null;
  }
  return publicAdmin(account);
}

export function adminSignOut(): void {
  remove(KEY.adminSession);
}

export async function adminSignIn(input: { email: string; password: string }): Promise<Admin> {
  const email = normalizeEmail(input.email);
  const account = loadAdmins().find((a) => a.email === email);
  // One message either way, so the form never confirms which address is real.
  const wrong = new Error("That email and password don't match the roastery account.");
  if (!account) throw wrong;
  if (!sameHash(await hashPassword(input.password, account.salt), account.hash)) throw wrong;
  return startSession(account);
}

export async function changeAdminPassword(current: string, next: string): Promise<void> {
  const admin = currentAdmin();
  if (!admin) throw new Error("Please sign in.");
  requirePassword(next);
  const admins = loadAdmins();
  const account = admins.find((a) => a.id === admin.id);
  if (!account) throw new Error("Please sign in.");
  if (!sameHash(await hashPassword(current, account.salt), account.hash)) {
    throw new Error("Your current password isn't right.");
  }
  const salt = newSalt();
  const hash = await hashPassword(next, salt);
  saveAdmins(admins.map((a) => (a.id === account.id ? { ...a, salt, hash } : a)));
}

/** Fires when the roastery session changes, in this tab or another. */
export function onAdminChange(listener: (admin: Admin | null) => void): () => void {
  const emit = () => listener(currentAdmin());
  const stopSession = subscribe(KEY.adminSession, emit);
  const stopAdmins = subscribe(KEY.admins, emit);
  return () => {
    stopSession();
    stopAdmins();
  };
}

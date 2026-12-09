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
 * Accounts and sessions.
 *
 * Passwords are never stored — only a per-account salt and its PBKDF2 digest.
 * A session is just the signed-in account id, so signing out cannot leave a
 * usable credential behind.
 */

const accountSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(3),
  displayName: z.string(),
  phone: z.string(),
  address: z.string(),
  salt: z.string().min(1),
  hash: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
const accountsSchema = z.array(accountSchema);
const sessionSchema = z.object({ userId: z.string().min(1), since: z.string() });
const recoverySchema = z.object({
  token: z.string().min(1),
  userId: z.string().min(1),
  expiresAt: z.number(),
});

type Account = z.infer<typeof accountSchema>;

export type ShopUser = { id: string; email: string; displayName: string };
export type Profile = { displayName: string; phone: string; address: string };

const RECOVERY_MINUTES = 30;
const MIN_PASSWORD = 6;

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const publicUser = (account: Account): ShopUser => ({
  id: account.id,
  email: account.email,
  displayName: account.displayName,
});

const loadAccounts = () => read(KEY.accounts, accountsSchema, [] as Account[]);
const saveAccounts = (accounts: Account[]) => write(KEY.accounts, accounts);

function requirePassword(password: string) {
  if (password.length < MIN_PASSWORD) {
    throw new Error(`Please use at least ${MIN_PASSWORD} characters for your password.`);
  }
}

/* -------------------------------------------------------------- session */

export function currentUser(): ShopUser | null {
  const session = read(KEY.session, sessionSchema, null as z.infer<typeof sessionSchema> | null);
  if (!session) return null;
  const account = loadAccounts().find((a) => a.id === session.userId);
  if (!account) {
    remove(KEY.session);
    return null;
  }
  return publicUser(account);
}

/** Fires whenever the signed-in account changes, in this tab or another. */
export function onAuthChange(listener: (user: ShopUser | null) => void): () => void {
  const emit = () => listener(currentUser());
  const stopSession = subscribe(KEY.session, emit);
  const stopAccounts = subscribe(KEY.accounts, emit);
  return () => {
    stopSession();
    stopAccounts();
  };
}

function startSession(account: Account): ShopUser {
  write(KEY.session, { userId: account.id, since: new Date().toISOString() });
  return publicUser(account);
}

export function signOut(): void {
  remove(KEY.session);
}

/* ------------------------------------------------------------ sign up/in */

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<ShopUser> {
  const email = normalizeEmail(input.email);
  requirePassword(input.password);
  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === email)) {
    throw new Error("That email already has an account. Try signing in instead.");
  }
  const salt = newSalt();
  const now = new Date().toISOString();
  const account: Account = {
    id: randomId(),
    email,
    displayName: input.name.trim(),
    phone: "",
    address: "",
    salt,
    hash: await hashPassword(input.password, salt),
    createdAt: now,
    updatedAt: now,
  };
  saveAccounts([...accounts, account]);
  return startSession(account);
}

export async function signIn(input: { email: string; password: string }): Promise<ShopUser> {
  const email = normalizeEmail(input.email);
  const account = loadAccounts().find((a) => a.email === email);
  // Same message either way, so the form never confirms which emails exist.
  const wrong = new Error("That email and password don't match an account.");
  if (!account) throw wrong;
  if (!sameHash(await hashPassword(input.password, account.salt), account.hash)) throw wrong;
  return startSession(account);
}

/* ------------------------------------------------------------ the roster */

export type Customer = {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  address: string;
  createdAt: string;
};

/**
 * Every account, for the roastery desk. Returns what a shop owner needs to
 * recognise a customer and nothing that could be replayed — the salt and the
 * password digest never leave this module.
 */
export function listCustomers(): Customer[] {
  return loadAccounts()
    .map(({ id, email, displayName, phone, address, createdAt }) => ({
      id,
      email,
      displayName,
      phone,
      address,
      createdAt,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Fires when an account is added or edited, in this tab or another. */
export const watchCustomers = (listener: () => void) => subscribe(KEY.accounts, listener);

/* --------------------------------------------------------------- profile */

export function readProfile(): (Profile & { email: string; id: string }) | null {
  const session = read(KEY.session, sessionSchema, null as z.infer<typeof sessionSchema> | null);
  if (!session) return null;
  const account = loadAccounts().find((a) => a.id === session.userId);
  if (!account) return null;
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    phone: account.phone,
    address: account.address,
  };
}

export function saveProfile(patch: Profile): void {
  const user = currentUser();
  if (!user) throw new Error("Please sign in.");
  saveAccounts(
    loadAccounts().map((account) =>
      account.id === user.id
        ? {
            ...account,
            displayName: patch.displayName.trim(),
            phone: patch.phone.trim(),
            address: patch.address.trim(),
            updatedAt: new Date().toISOString(),
          }
        : account,
    ),
  );
}

/* -------------------------------------------------------------- recovery */

/*
 * A hosted site emails a reset link. With no mail server, the same token is
 * handed straight back to the page, which shows the link it would have sent.
 * The token is single-use and expires, exactly like the emailed one would.
 */
export function requestPasswordReset(email: string): { token: string; expiresAt: number } {
  const target = normalizeEmail(email);
  const account = loadAccounts().find((a) => a.email === target);
  if (!account) throw new Error("We don't have an account with that email.");
  const grant = {
    token: randomId(),
    userId: account.id,
    expiresAt: Date.now() + RECOVERY_MINUTES * 60_000,
  };
  write(KEY.recovery, grant);
  return { token: grant.token, expiresAt: grant.expiresAt };
}

export function recoveryIsOpen(token: string): boolean {
  const grant = read(KEY.recovery, recoverySchema, null as z.infer<typeof recoverySchema> | null);
  return Boolean(grant && grant.token === token && grant.expiresAt > Date.now());
}

export async function completePasswordReset(token: string, password: string): Promise<ShopUser> {
  const grant = read(KEY.recovery, recoverySchema, null as z.infer<typeof recoverySchema> | null);
  if (!grant || grant.token !== token || grant.expiresAt <= Date.now()) {
    throw new Error("That reset link has expired. Please request a new one.");
  }
  requirePassword(password);
  const accounts = loadAccounts();
  const account = accounts.find((a) => a.id === grant.userId);
  if (!account) throw new Error("That account no longer exists.");
  const salt = newSalt();
  const updated: Account = {
    ...account,
    salt,
    hash: await hashPassword(password, salt),
    updatedAt: new Date().toISOString(),
  };
  saveAccounts(accounts.map((a) => (a.id === updated.id ? updated : a)));
  remove(KEY.recovery);
  return startSession(updated);
}

export async function changePassword(current: string, next: string): Promise<void> {
  const user = currentUser();
  if (!user) throw new Error("Please sign in.");
  requirePassword(next);
  const accounts = loadAccounts();
  const account = accounts.find((a) => a.id === user.id);
  if (!account) throw new Error("Please sign in.");
  if (!sameHash(await hashPassword(current, account.salt), account.hash)) {
    throw new Error("Your current password isn't right.");
  }
  const salt = newSalt();
  const hash = await hashPassword(next, salt);
  saveAccounts(
    accounts.map((a) =>
      a.id === account.id ? { ...a, salt, hash, updatedAt: new Date().toISOString() } : a,
    ),
  );
}

import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { and, eq, gt, lt } from "drizzle-orm";
import { pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import { db } from "./db";
import { sessions, users, type UserRow } from "./schema";

/*
 * Who is asking, on the server.
 *
 * Sessions are rows rather than signed tokens, so signing out is a delete and
 * a leaked cookie can be revoked — a JWT cannot be taken back before it
 * expires. The cookie carries nothing but a random id; everything about the
 * person is looked up.
 *
 * The cookie is httpOnly, so no script on the page can read it, and SameSite
 * Lax so it is not sent on cross-site POSTs. Start's CSRF middleware (see
 * src/start.ts) covers server functions on top of that.
 */

const COOKIE = "ambra_session";
const DAYS = 30;
const ITERATIONS = 120_000;

const pbkdf2Async = promisify(pbkdf2);

/* ------------------------------------------------------------- passwords */

export const newSalt = () => randomBytes(16).toString("hex");

/** The same PBKDF2-SHA256 the browser-storage build used, server side. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const derived = await pbkdf2Async(password, salt, ITERATIONS, 32, "sha256");
  return derived.toString("hex");
}

/** Constant-time compare, so a wrong password leaks no timing signal. */
export function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  if (left.length !== right.length || left.length === 0) return false;
  return timingSafeEqual(left, right);
}

/* -------------------------------------------------------------- sessions */

export async function startSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);

  await db().insert(sessions).values({ token, userId, expiresAt });

  setCookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure in production; a plain-http localhost would drop it otherwise.
    secure: process.env["NODE_ENV"] === "production",
    path: "/",
    maxAge: DAYS * 86_400,
  });

  /* Tidy expired rows opportunistically. A sign-in is a natural moment for
     it and it saves running a scheduled job for a table this small. */
  await db().delete(sessions).where(lt(sessions.expiresAt, new Date()));

  return token;
}

/**
 * The signed-in user, or null.
 *
 * One query: the session row joined to its user, with the expiry checked in
 * SQL rather than in JavaScript — an expired session is simply not found.
 */
export async function currentUserRow(): Promise<UserRow | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;

  const rows = await db()
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);

  return rows[0]?.user ?? null;
}

export async function endSession(): Promise<void> {
  const token = getCookie(COOKIE);
  if (token) await db().delete(sessions).where(eq(sessions.token, token));
  deleteCookie(COOKIE, { path: "/" });
}

/** Ends every session for a user — used after a password change. */
export async function endAllSessions(userId: string): Promise<void> {
  await db().delete(sessions).where(eq(sessions.userId, userId));
}

/* --------------------------------------------------------------- guards */

export async function requireUser(): Promise<UserRow> {
  const user = await currentUserRow();
  if (!user) throw new Error("Please sign in.");
  return user;
}

/**
 * The roastery's own guard.
 *
 * `is_admin` is read from the database on every call, not carried in the
 * cookie — revoking an admin takes effect on their next request rather than
 * whenever their session happens to expire.
 */
export async function requireAdmin(): Promise<UserRow> {
  const user = await requireUser();
  if (!user.isAdmin) throw new Error("That account is not a roastery account.");
  return user;
}

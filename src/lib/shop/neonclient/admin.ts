import { amAdmin, onAuthChange, signIn, signOut, changePassword } from "./auth";
import type { Admin } from "../types";

/*
 * The roastery desk, over server functions.
 *
 * An admin is a user row with `is_admin` set — one identity and one sign-in,
 * not the parallel account the browser-storage build kept. A database that
 * joins orders to users could not express two separate identity systems, and
 * `requireAdmin()` on the server reads the flag fresh on every call, so
 * revoking somebody takes effect on their next request.
 *
 * There is no setup form: admins are made by the seed script or by setting
 * the column, because an endpoint that mints admins is an endpoint worth
 * attacking.
 */

export const canCreateFirstAdmin = false;

const asAdmin = (user: { id: string; email: string; displayName: string }): Admin => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  lastSignIn: null,
});

export async function currentAdmin(): Promise<Admin | null> {
  const who = await amAdmin();
  return who?.isAdmin ? asAdmin(who.user) : null;
}

export const hasAdmin = () => Promise.resolve(true);

export function createFirstAdmin(): Promise<never> {
  return Promise.reject(
    new Error(
      "Admin accounts are made with the seed script: " +
        "node scripts/seed-neon.mjs you@example.com your-password",
    ),
  );
}

/**
 * Signs in, then insists on the admin flag.
 *
 * A customer who types their own details here is signed in by the server and
 * then signed straight back out, so the desk's sign-in cannot be used as a
 * side door into a customer session.
 */
export async function adminSignIn(input: { email: string; password: string }): Promise<Admin> {
  await signIn(input);
  const admin = await currentAdmin();
  if (!admin) {
    await signOut();
    throw new Error("That account is not a roastery account.");
  }
  return admin;
}

export async function adminSignOut(): Promise<void> {
  await signOut();
}

export function onAdminChange(listener: (admin: Admin | null) => void): () => void {
  return onAuthChange((user) => {
    if (!user) {
      listener(null);
      return;
    }
    void currentAdmin().then(listener);
  });
}

export { changePassword as changeAdminPassword };

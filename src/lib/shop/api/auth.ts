import * as local from "../auth";
import * as nn from "../neonclient/auth";
import type { Customer, Profile, ShopUser } from "../types";
import { usingNeon } from "./backend";

/*
 * Accounts, whichever backend is behind them.
 *
 * Async throughout even when browser storage answers on the same tick,
 * because a UI written against a sometimes-async API breaks the day the API
 * becomes async.
 */

export type { Customer, Profile, ShopUser };

/* -------------------------------------------------------------- session */

/**
 * Who is signed in *right now*, synchronously.
 *
 * Null for the first moments of a page load on Neon, where the session has
 * not been fetched yet. Anything that must be correct rather than merely
 * fast — a route guard — uses `whenAuthReady`. This is for rendering, where
 * a wrong answer for one frame is corrected by `onAuthChange`.
 */
export const currentUser = (): ShopUser | null =>
  usingNeon ? nn.currentUser() : local.currentUser();

/** Resolves once we genuinely know whether anyone is signed in. */
export const whenAuthReady = (): Promise<ShopUser | null> =>
  usingNeon ? nn.authReady() : Promise.resolve(local.currentUser());

export const onAuthChange = (listener: (user: ShopUser | null) => void): (() => void) =>
  usingNeon ? nn.onAuthChange(listener) : local.onAuthChange(listener);

export async function signOut(): Promise<void> {
  if (usingNeon) await nn.signOut();
  else local.signOut();
}

/* ----------------------------------------------------------- sign up/in */

export const signUp = (input: {
  name: string;
  email: string;
  password: string;
}): Promise<ShopUser> => (usingNeon ? nn.signUp(input) : local.signUp(input));

export const signIn = (input: { email: string; password: string }): Promise<ShopUser> =>
  usingNeon ? nn.signIn(input) : local.signIn(input);

/* -------------------------------------------------------------- profile */

export const readProfile = (): Promise<(Profile & { email: string; id: string }) | null> =>
  usingNeon ? nn.readProfile() : Promise.resolve(local.readProfile());

export async function saveProfile(patch: Profile): Promise<void> {
  if (usingNeon) await nn.saveProfile(patch);
  else local.saveProfile(patch);
}

export async function changePassword(current: string, next: string): Promise<void> {
  if (usingNeon) await nn.changePassword(current, next);
  else await local.changePassword(current, next);
}

/* ------------------------------------------------------------- recovery */

/**
 * Asking for a reset link.
 *
 * Neither backend has a mail server, so the token comes back to the page and
 * `/auth` shows the link it would otherwise have emailed. Null means we have
 * no account with that address — said the same way either way, so the form
 * cannot be used to discover which emails exist.
 */
export const requestPasswordReset = (email: string): Promise<{ token: string } | null> =>
  usingNeon
    ? nn.requestPasswordReset(email)
    : Promise.resolve({ token: local.requestPasswordReset(email).token });

export const completePasswordReset = (token: string, password: string): Promise<ShopUser> =>
  usingNeon
    ? nn.completePasswordReset(token, password)
    : local.completePasswordReset(token, password);

export const recoveryIsOpen = (token: string): boolean =>
  usingNeon ? nn.recoveryIsOpen(token) : local.recoveryIsOpen(token);

/* ------------------------------------------------------------ the roster */

export const listCustomers = (): Promise<Customer[]> =>
  usingNeon ? nn.listCustomers() : Promise.resolve(local.listCustomers());

export const watchCustomers = (listener: () => void): (() => void) =>
  usingNeon ? nn.watchCustomers() : local.watchCustomers(listener);

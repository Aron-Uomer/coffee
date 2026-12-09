import * as local from "../admin";
import * as nn from "../neonclient/admin";
import type { Admin } from "../types";
import { usingNeon } from "./backend";

/*
 * The roastery desk, whichever backend is behind it.
 *
 * Where an admin comes from differs, and the sign-in page asks rather than
 * assuming:
 *
 *   browser storage  the first visitor claims the desk, because there is
 *                    nowhere else an admin could come from
 *   Neon             a user row with is_admin set, made by the seed script —
 *                    an endpoint that mints admins is one worth attacking
 */

export type { Admin };

export const canCreateFirstAdmin = !usingNeon;

export const currentAdmin = (): Promise<Admin | null> =>
  usingNeon ? nn.currentAdmin() : Promise.resolve(local.currentAdmin());

/**
 * Resolves once we genuinely know whether an admin is signed in.
 *
 * The difference between the backends is exactly what a route guard should
 * not have to know, and the first version of that guard got it wrong: it
 * waited for a *customer* session before asking about the admin, which is
 * right on Neon — where an admin is an ordinary account — and wrong on
 * browser storage, where the two sessions are independent. The guard bounced
 * the roastery back to its own sign-in.
 */
export const whenAdminReady = (): Promise<Admin | null> =>
  usingNeon ? nn.currentAdmin() : Promise.resolve(local.currentAdmin());

export const hasAdmin = (): Promise<boolean> =>
  usingNeon ? nn.hasAdmin() : Promise.resolve(local.hasAdmin());

export const createFirstAdmin = (input: {
  name: string;
  email: string;
  password: string;
}): Promise<Admin> => (usingNeon ? nn.createFirstAdmin() : local.createFirstAdmin(input));

export const adminSignIn = (input: { email: string; password: string }): Promise<Admin> =>
  usingNeon ? nn.adminSignIn(input) : local.adminSignIn(input);

export async function adminSignOut(): Promise<void> {
  if (usingNeon) await nn.adminSignOut();
  else local.adminSignOut();
}

export const onAdminChange = (listener: (admin: Admin | null) => void): (() => void) =>
  usingNeon ? nn.onAdminChange(listener) : local.onAdminChange(listener);

export async function changeAdminPassword(current: string, next: string): Promise<void> {
  if (usingNeon) await nn.changeAdminPassword(current, next);
  else await local.changeAdminPassword(current, next);
}

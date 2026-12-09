import {
  fnChangePassword,
  fnCompleteReset,
  fnCustomers,
  fnMe,
  fnProfile,
  fnRequestReset,
  fnSaveProfile,
  fnSignIn,
  fnSignOut,
  fnSignUp,
} from "../neon/server";
import type { Customer, Profile, ShopUser } from "../types";

/*
 * Accounts, over server functions.
 *
 * The browser holds no credential and no database handle — only an httpOnly
 * cookie it cannot read. Every call here is a round trip, which is why the
 * signed-in user is cached: the nav, the route guards and several pages all
 * want to know who this is, and asking the server each time would be a
 * request per component.
 *
 * The cache is invalidated by every call that changes the session, so it can
 * only ever be stale in the direction of "we are about to find out".
 */

let cached: ShopUser | null = null;
let cachedIsAdmin = false;
let known = false;
/* One in-flight request shared by every caller. The route guard, the shell
   and `onAuthChange` all want to know who this is at the same moment, and
   without this they each cost a round trip — the desk was making three
   identical `fnMe` calls before it drew anything. */
let asking: Promise<ShopUser | null> | null = null;
const listeners = new Set<(user: ShopUser | null) => void>();

function announce(user: ShopUser | null, isAdmin = false) {
  cached = user;
  cachedIsAdmin = isAdmin;
  known = true;
  asking = null;
  listeners.forEach((fn) => fn(user));
}

/** Forgets who we are, so the next ask hits the server. */
function forget() {
  known = false;
  asking = null;
  cached = null;
  cachedIsAdmin = false;
}

/** What we last heard. Null before the first answer — see `whenAuthReady`. */
export function currentUser(): ShopUser | null {
  return cached;
}

export function onAuthChange(listener: (user: ShopUser | null) => void): () => void {
  listeners.add(listener);
  if (known) listener(cached);
  else void authReady().then(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Asks the server once, then answers from the cache. */
export async function authReady(): Promise<ShopUser | null> {
  if (known) return cached;
  asking ??= fnMe()
    .then((me) => {
      announce(
        me ? { id: me.id, email: me.email, displayName: me.displayName } : null,
        me?.isAdmin ?? false,
      );
      return cached;
    })
    .catch(() => {
      announce(null);
      return null;
    });
  return asking;
}

/** Whether the signed-in account is a roastery account. One round trip. */
/**
 * Whether the signed-in account is a roastery account.
 *
 * Answers from the same cached identity as `authReady`, so the guard, the
 * shell and the page share one request rather than three.
 */
export async function amAdmin(): Promise<{ user: ShopUser; isAdmin: boolean } | null> {
  const user = await authReady();
  return user ? { user, isAdmin: cachedIsAdmin } : null;
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<ShopUser> {
  const row = await fnSignUp({ data: input });
  const user = { id: row.id, email: row.email, displayName: row.displayName };
  forget();
  announce(user, row.isAdmin);
  return user;
}

export async function signIn(input: { email: string; password: string }): Promise<ShopUser> {
  const row = await fnSignIn({ data: input });
  const user = { id: row.id, email: row.email, displayName: row.displayName };
  forget();
  announce(user, row.isAdmin);
  return user;
}

export async function signOut(): Promise<void> {
  await fnSignOut();
  forget();
  announce(null);
}

export async function readProfile(): Promise<(Profile & { email: string; id: string }) | null> {
  try {
    return await fnProfile();
  } catch {
    return null;
  }
}

export async function saveProfile(patch: Profile): Promise<void> {
  await fnSaveProfile({ data: patch });
}

export async function changePassword(current: string, next: string): Promise<void> {
  await fnChangePassword({ data: { current, next } });
}

/** No mail server, so the token comes back to the page. Null if unknown. */
export async function requestPasswordReset(email: string): Promise<{ token: string } | null> {
  const { token } = await fnRequestReset({ data: { email } });
  return token ? { token } : null;
}

export async function completePasswordReset(token: string, password: string): Promise<ShopUser> {
  const row = await fnCompleteReset({ data: { token, password } });
  const user = { id: row.id, email: row.email, displayName: row.displayName };
  forget();
  announce(user, row.isAdmin);
  return user;
}

export async function listCustomers(): Promise<Customer[]> {
  return fnCustomers();
}

/*
 * There is no push channel here.
 *
 * Firestore streamed changes; Postgres over HTTP does not, and inventing a
 * websocket for a shop this size would be more machinery than it is worth.
 * The desk re-reads when it acts and on an interval instead, so "watch" is a
 * no-op rather than a lie about being live.
 */
export function watchCustomers(): () => void {
  return () => {};
}

/*
 * Whether a reset token is still good.
 *
 * Answered optimistically: checking properly is a round trip, and the page
 * only uses this to decide whether to render the form. The token is verified
 * for real when the new password is submitted, which is the moment that
 * matters — an expired one fails there with the same message either way.
 */
export const recoveryIsOpen = (token: string) => token.length > 0;

/*
 * The shapes both backends agree on.
 *
 * The shop has two implementations of its storage: the browser-storage one it
 * was built with, and the Neon one. Keeping the types here rather than in
 * either implementation means the UI imports a shape, not a backend, and the
 * compiler enforces that the two stay interchangeable.
 */

export type ShopUser = { id: string; email: string; displayName: string };

export type Profile = { displayName: string; phone: string; address: string };

export type Customer = {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  address: string;
  createdAt: string;
};

export type Admin = {
  id: string;
  email: string;
  displayName: string;
  lastSignIn: string | null;
};

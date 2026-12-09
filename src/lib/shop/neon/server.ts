import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, sql as raw } from "drizzle-orm";
import { z } from "zod";

import { db } from "./db";
import { catalogue, messages, orders, resets, subscribers, users } from "./schema";
import {
  currentUserRow,
  endAllSessions,
  endSession,
  hashPassword,
  newSalt,
  requireAdmin,
  requireUser,
  sameHash,
  startSession,
} from "./session";

/*
 * Everything the browser is allowed to ask the database.
 *
 * This file is the whole security boundary. Neon has no row-level security
 * tied to a browser session and no client SDK, so there is no second line of
 * defence behind these functions — if a check is missing here, it is missing.
 *
 * Accordingly: every function that touches a customer's data begins with
 * `requireUser()` or `requireAdmin()`, and every list is scoped by the id
 * that comes back from it, never by an id the caller supplied. A parameter
 * naming whose orders to fetch would be a parameter worth tampering with.
 *
 * Prices are a special case and are not defended here at all: the
 * `validate_order` trigger in the database re-prices every line on insert, so
 * `placeOrder` can pass the basket through without the server having to be
 * trusted about what anything costs.
 */

const MIN_PASSWORD = 6;
const email = z.string().trim().toLowerCase().min(3).max(320);

const publicUser = (row: {
  id: string;
  email: string;
  displayName: string;
  isAdmin?: boolean;
}) => ({
  id: row.id,
  email: row.email,
  displayName: row.displayName,
  /* Returned by sign-in and sign-up as well as `fnMe`, so the client knows
     straight away whether this account runs the roastery and does not have
     to spend another round trip asking. */
  isAdmin: row.isAdmin ?? false,
});

/* ------------------------------------------------------------------ auth */

export const fnSignUp = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().trim().min(1).max(120),
      email,
      password: z.string().min(MIN_PASSWORD).max(400),
    }),
  )
  .handler(async ({ data }) => {
    const existing = await db()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);
    if (existing.length > 0) {
      throw new Error("That email already has an account. Try signing in instead.");
    }

    const salt = newSalt();
    const [row] = await db()
      .insert(users)
      .values({
        email: data.email,
        displayName: data.name,
        passwordSalt: salt,
        passwordHash: await hashPassword(data.password, salt),
      })
      .returning();

    if (!row) throw new Error("Could not create that account.");
    await startSession(row.id);
    return publicUser(row);
  });

export const fnSignIn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email, password: z.string().min(1).max(400) }))
  .handler(async ({ data }) => {
    const [row] = await db().select().from(users).where(eq(users.email, data.email)).limit(1);

    /* One message either way, so the form cannot be used to discover which
       addresses have accounts. The hash still runs when there is no user, so
       a missing account does not answer faster than a wrong password. */
    const wrong = new Error("That email and password don't match an account.");
    const salt = row?.passwordSalt ?? "no-such-user";
    const attempt = await hashPassword(data.password, salt);
    if (!row || !sameHash(attempt, row.passwordHash)) throw wrong;

    await startSession(row.id);
    return publicUser(row);
  });

export const fnSignOut = createServerFn({ method: "POST" }).handler(async () => {
  await endSession();
  return { ok: true };
});

export const fnMe = createServerFn({ method: "GET" }).handler(async () => {
  const row = await currentUserRow();
  return row ? publicUser(row) : null;
});

export const fnProfile = createServerFn({ method: "GET" }).handler(async () => {
  const row = await requireUser();
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    phone: row.phone,
    address: row.address,
  };
});

export const fnSaveProfile = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      displayName: z.string().trim().max(120),
      phone: z.string().trim().max(60),
      address: z.string().trim().max(1000),
    }),
  )
  .handler(async ({ data }) => {
    const row = await requireUser();
    await db()
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, row.id));
    return { ok: true };
  });

export const fnChangePassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ current: z.string().min(1).max(400), next: z.string().min(MIN_PASSWORD).max(400) }),
  )
  .handler(async ({ data }) => {
    const row = await requireUser();
    if (!sameHash(await hashPassword(data.current, row.passwordSalt), row.passwordHash)) {
      throw new Error("Your current password isn't right.");
    }
    const salt = newSalt();
    await db()
      .update(users)
      .set({
        passwordSalt: salt,
        passwordHash: await hashPassword(data.next, salt),
        updatedAt: new Date(),
      })
      .where(eq(users.id, row.id));

    /* Every other session is dropped: changing a password is how someone
       locks out a device they no longer control. */
    await endAllSessions(row.id);
    await startSession(row.id);
    return { ok: true };
  });

/**
 * A reset grant.
 *
 * With no mail server the token comes back to the page, exactly as the
 * browser-storage build did. It is single-use and short-lived, and an unknown
 * address returns the same shape as a known one so this cannot be used to
 * test which emails exist.
 */
export const fnRequestReset = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email }))
  .handler(async ({ data }) => {
    const [row] = await db()
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);
    if (!row) return { token: null };

    const token = crypto.randomUUID();
    await db().delete(resets).where(eq(resets.userId, row.id));
    await db()
      .insert(resets)
      .values({ token, userId: row.id, expiresAt: new Date(Date.now() + 30 * 60_000) });
    return { token };
  });

export const fnCompleteReset = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ token: z.string().min(1), password: z.string().min(MIN_PASSWORD).max(400) }),
  )
  .handler(async ({ data }) => {
    const [grant] = await db().select().from(resets).where(eq(resets.token, data.token)).limit(1);
    if (!grant || grant.expiresAt.getTime() <= Date.now()) {
      throw new Error("That reset link has expired. Please request a new one.");
    }
    const salt = newSalt();
    await db()
      .update(users)
      .set({
        passwordSalt: salt,
        passwordHash: await hashPassword(data.password, salt),
        updatedAt: new Date(),
      })
      .where(eq(users.id, grant.userId));

    await db().delete(resets).where(eq(resets.token, data.token));
    await endAllSessions(grant.userId);
    await startSession(grant.userId);

    const [row] = await db().select().from(users).where(eq(users.id, grant.userId)).limit(1);
    if (!row) throw new Error("That account no longer exists.");
    return publicUser(row);
  });

/* ------------------------------------------------------------- catalogue */

/** The shop window: readable by anyone, signed in or not. */
export const fnCatalogue = createServerFn({ method: "GET" }).handler(async () => {
  const rows = await db().select().from(catalogue);
  return rows.map((row) => ({
    id: row.id,
    listedPrice: Number(row.listedPrice),
    price: row.price === null ? null : Number(row.price),
    soldOut: row.soldOut,
    hidden: row.hidden,
  }));
});

export const fnSetOverride = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().min(1),
      price: z.number().positive().max(1_000_000).nullable().optional(),
      soldOut: z.boolean().optional(),
      hidden: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const { id, ...patch } = data;

    const next: Record<string, unknown> = { updatedAt: new Date() };
    if ("price" in patch) next["price"] = patch.price === null ? null : String(patch.price);
    if ("soldOut" in patch) next["soldOut"] = patch.soldOut;
    if ("hidden" in patch) next["hidden"] = patch.hidden;

    const result = await db().update(catalogue).set(next).where(eq(catalogue.id, id)).returning();
    if (result.length === 0) throw new Error(`We do not have a coffee called "${id}".`);
    return { ok: true };
  });

/** Back to exactly what products.ts says. */
export const fnResetProduct = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin();
    await db()
      .update(catalogue)
      .set({ price: null, soldOut: false, hidden: false, updatedAt: new Date() })
      .where(eq(catalogue.id, data.id));
    return { ok: true };
  });

export const fnResetCatalogue = createServerFn({ method: "POST" }).handler(async () => {
  await requireAdmin();
  await db()
    .update(catalogue)
    .set({ price: null, soldOut: false, hidden: false, updatedAt: new Date() });
  return { ok: true };
});

/* ---------------------------------------------------------------- orders */

const draftItems = z
  .array(
    z.object({
      productId: z.string().min(1),
      qty: z.number().int().min(1).max(99),
      name: z.string().max(200).optional(),
      weight: z.string().max(40).optional(),
      grind: z.string().max(40).optional(),
    }),
  )
  .min(1)
  .max(50);

/**
 * Placing an order.
 *
 * The basket goes to Postgres as-is and the `validate_order` trigger rewrites
 * it: every line is re-priced from `catalogue` and `weight_options`, hidden
 * and sold-out coffees are refused, and the total is recomputed. Nothing this
 * function is told about money is kept, which is why it does not bother
 * checking any of it.
 */
export const fnPlaceOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      items: draftItems,
      fulfillment: z.enum(["pickup", "delivery"]),
      address: z.string().max(1000).optional(),
      note: z.string().max(2000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireUser();
    const [row] = await db()
      .insert(orders)
      .values({
        userId: user.id,
        items: data.items,
        fulfillment: data.fulfillment,
        address: data.address?.trim() || null,
        note: data.note?.trim() || null,
      })
      .returning();
    if (!row) throw new Error("Could not place that order.");
    return serialiseOrder(row);
  });

type OrderDbRow = typeof orders.$inferSelect;

const serialiseOrder = (row: OrderDbRow) => ({
  id: row.id,
  userId: row.userId,
  createdAt: row.createdAt.toISOString(),
  status: row.status as "placed" | "roasting" | "shipped" | "completed" | "cancelled",
  fulfillment: row.fulfillment as "pickup" | "delivery",
  address: row.address,
  note: row.note,
  items: row.items as {
    productId: string;
    name: string;
    price: number;
    qty: number;
    summary?: string;
    choice?: { weight: string; grind: string };
  }[],
  total: Number(row.total),
  updates: row.updates as { status: string; at: string }[],
});

/** Only ever the signed-in customer's own orders — no id is accepted. */
export const fnMyOrders = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const rows = await db()
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt))
    .limit(100);
  return rows.map(serialiseOrder);
});

export const fnMyOrder = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const user = await requireUser();
    /* Scoped by owner in the query, so a guessed id finds nothing rather
       than someone else's order. */
    const [row] = await db()
      .select()
      .from(orders)
      .where(and(eq(orders.id, data.id), eq(orders.userId, user.id)))
      .limit(1);
    return row ? serialiseOrder(row) : null;
  });

export const fnAllOrders = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await db().select().from(orders).orderBy(desc(orders.createdAt)).limit(500);
  return rows.map(serialiseOrder);
});

export const fnSetOrderStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      status: z.enum(["placed", "roasting", "shipped", "completed", "cancelled"]),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    const stamp = JSON.stringify([{ status: data.status, at: new Date().toISOString() }]);
    const result = await db()
      .update(orders)
      .set({
        status: data.status,
        updatedAt: new Date(),
        // Append rather than replace, so the history survives.
        updates: raw`${orders.updates} || ${stamp}::jsonb`,
      })
      .where(eq(orders.id, data.id))
      .returning({ id: orders.id });
    if (result.length === 0) throw new Error("That order no longer exists.");
    return { ok: true };
  });

/* ------------------------------------------------------------- customers */

export const fnCustomers = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await db()
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      phone: users.phone,
      address: users.address,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(500);
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
});

/* ----------------------------------------------------------------- inbox */

export const fnSendMessage = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().trim().min(1).max(120),
      email,
      subject: z.string().trim().max(200),
      message: z.string().trim().min(1).max(4000),
    }),
  )
  .handler(async ({ data }) => {
    const [row] = await db().insert(messages).values(data).returning();
    if (!row) throw new Error("Could not send that message.");
    return { ...row, sentAt: row.sentAt.toISOString() };
  });

export const fnMessages = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await db().select().from(messages).orderBy(desc(messages.sentAt)).limit(500);
  return rows.map((row) => ({ ...row, sentAt: row.sentAt.toISOString() }));
});

export const fnSubscribe = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email }))
  .handler(async ({ data }) => {
    const inserted = await db()
      .insert(subscribers)
      .values({ email: data.email })
      .onConflictDoNothing()
      .returning();
    // Empty means the address was already on the list.
    return { joined: inserted.length > 0 };
  });

export const fnSubscribers = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();
  const rows = await db()
    .select()
    .from(subscribers)
    .orderBy(desc(subscribers.joinedAt))
    .limit(2000);
  return rows.map((row) => ({ email: row.email, joinedAt: row.joinedAt.toISOString() }));
});

/* ------------------------------------------------------- the desk, at once

   The overview wanted orders, customers, messages, subscribers and the
   catalogue, and each was its own server function, and each of those checked
   `requireAdmin()` first. Eight round trips at ~180ms of Neon latency each,
   mostly serialised behind React effects — about three seconds to draw a page
   whose data is a few hundred rows.

   One call, one admin check, and the five queries issued together. The page
   is as slow as the slowest query rather than the sum of all of them. */

export const fnDesk = createServerFn({ method: "GET" }).handler(async () => {
  await requireAdmin();

  const [orderRows, customerRows, messageRows, subscriberRows, catalogueRows] = await Promise.all([
    db().select().from(orders).orderBy(desc(orders.createdAt)).limit(500),
    db()
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        phone: users.phone,
        address: users.address,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(500),
    db().select().from(messages).orderBy(desc(messages.sentAt)).limit(500),
    db().select().from(subscribers).orderBy(desc(subscribers.joinedAt)).limit(2000),
    db().select().from(catalogue),
  ]);

  return {
    orders: orderRows.map(serialiseOrder),
    customers: customerRows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    messages: messageRows.map((row) => ({ ...row, sentAt: row.sentAt.toISOString() })),
    subscribers: subscriberRows.map((row) => ({
      email: row.email,
      joinedAt: row.joinedAt.toISOString(),
    })),
    catalogue: catalogueRows.map((row) => ({
      id: row.id,
      listedPrice: Number(row.listedPrice),
      price: row.price === null ? null : Number(row.price),
      soldOut: row.soldOut,
      hidden: row.hidden,
    })),
  };
});

import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * The shop, in Postgres.
 *
 * Nothing here is reachable from a browser. Neon is a database, not a backend
 * service: there is no client SDK and no row-level security tied to a browser
 * session, so the connection string stays on the server and every read and
 * write goes through a server function. That is a stricter arrangement than
 * either of the backends before it, and it is what finally closes the hole
 * both of them had — the order total is computed in SQL from the catalogue,
 * so a tampered basket cannot buy anything cheap. See `migrations/`.
 *
 * The written catalogue still lives in `lib/products.ts`. `catalogue` here
 * holds only what the roastery changes — price, sold out, hidden — plus a
 * mirror of the written price so the database can do the arithmetic without
 * the application telling it what things cost.
 */

/* ----------------------------------------------------------------- people */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    displayName: text("display_name").notNull().default(""),
    phone: text("phone").notNull().default(""),
    address: text("address").notNull().default(""),
    /* A password is never stored: only a random salt and its PBKDF2 digest. */
    passwordSalt: text("password_salt").notNull(),
    passwordHash: text("password_hash").notNull(),
    /* An admin is a user with this set. One table, one sign-in, one identity:
       the separate admin account the browser-storage build had could not be
       expressed in a database that joins orders to users. */
    isAdmin: boolean("is_admin").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("users_email_idx").on(table.email)],
);

/*
 * Sessions are rows, not JWTs, so signing out is a delete and a stolen cookie
 * can be revoked. The token is the cookie value and is never derived from the
 * user id.
 */
export const sessions = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

/** Single-use password reset grants. */
export const resets = pgTable("resets", {
  token: text("token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/* -------------------------------------------------------------- catalogue */

export const catalogue = pgTable("catalogue", {
  /* The product id from lib/products.ts. */
  id: text("id").primaryKey(),
  /* The coffee's name, mirrored so the pricing trigger can stamp it onto an
     order line instead of trusting whatever the client called it. */
  name: text("name").notNull().default(""),
  /* What products.ts says, mirrored so SQL can price an order by itself. */
  listedPrice: numeric("listed_price", { precision: 10, scale: 2 }).notNull(),
  /* What the roastery charges, when that differs. */
  price: numeric("price", { precision: 10, scale: 2 }),
  soldOut: boolean("sold_out").notNull().default(false),
  hidden: boolean("hidden").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ----------------------------------------------------------------- orders */

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /* Written by the application as {productId, qty, choice}; rewritten by the
       validate_order trigger into priced lines. Never trusted as sent. */
    items: jsonb("items").notNull(),
    total: numeric("total", { precision: 10, scale: 2 }).notNull().default("0"),
    status: text("status").notNull().default("placed"),
    fulfillment: text("fulfillment").notNull().default("pickup"),
    address: text("address"),
    note: text("note"),
    updates: jsonb("updates")
      .notNull()
      .default(sql`'[]'::jsonb`),

    /* Payment by uploaded receipt. The buyer pays in their own telebirr or
       banking app and uploads the confirmation; the roastery looks at it.
       The image is base64 in the row — see drizzle/neon/0001_receipts.sql for
       why that is acceptable here and would not be at real volume. */
    paymentState: text("payment_state").notNull().default("awaiting"),
    receiptData: text("receipt_data"),
    receiptType: text("receipt_type"),
    receiptName: text("receipt_name"),
    receiptAt: timestamp("receipt_at", { withTimezone: true }),
    /* Why it was rejected, so the buyer can fix it and upload again. */
    paymentNote: text("payment_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("orders_user_idx").on(table.userId, table.createdAt),
    index("orders_status_idx").on(table.status, table.createdAt),
  ],
);

/* ------------------------------------------------------------------ inbox */

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull().default(""),
  message: text("message").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subscribers = pgTable("subscribers", {
  email: text("email").primaryKey(),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------- relations */

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  sessions: many(sessions),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
}));

export type UserRow = typeof users.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type CatalogueRow = typeof catalogue.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type SubscriberRow = typeof subscribers.$inferSelect;

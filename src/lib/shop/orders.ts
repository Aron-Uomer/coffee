import { z } from "zod";

import {
  choiceSummary,
  defaultChoice,
  isValidChoice,
  unitPrice,
  type Choice,
} from "@/lib/products";

import { catalogueProduct, isBuyable, refusal } from "./catalogue";
import { KEY, randomId, read, subscribe, write } from "./db";

/*
 * Orders.
 *
 * Every line is re-priced from the catalogue before an order is stored, so a
 * tampered basket cannot buy a 1kg bag at the 250g price. Status is only ever
 * changed from the roastery view — nothing here advances on a timer.
 */

export const orderStatuses = ["placed", "roasting", "shipped", "completed", "cancelled"] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const fulfillments = ["pickup", "delivery"] as const;
export type Fulfillment = (typeof fulfillments)[number];

const choiceSchema = z.object({
  weight: z.string(),
  grind: z.string(),
});

const orderItemSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  qty: z.number().int().min(1).max(99),
  summary: z.string().optional(),
  choice: choiceSchema.optional(),
});

const orderSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  createdAt: z.string(),
  status: z.enum(orderStatuses),
  fulfillment: z.enum(fulfillments),
  address: z.string().nullable(),
  note: z.string().nullable(),
  items: z.array(orderItemSchema).min(1),
  total: z.number().nonnegative(),
  updates: z.array(z.object({ status: z.enum(orderStatuses), at: z.string() })),
  /* Payment by receipt is a Neon feature — there is nowhere worth putting an
     image on browser storage. Optional here, and filled in on read, so an
     order written before this existed still parses. */
  paymentState: z.enum(["awaiting", "submitted", "verified", "rejected"]).optional(),
  hasReceipt: z.boolean().optional(),
  receiptName: z.string().nullable().optional(),
  receiptAt: z.string().nullable().optional(),
  paymentNote: z.string().nullable().optional(),
});

const ordersSchema = z.array(orderSchema);

export type OrderItem = z.infer<typeof orderItemSchema>;

type StoredOrder = z.infer<typeof orderSchema>;

/** What the rest of the app sees: the payment fields are always present. */
export type Order = StoredOrder & {
  paymentState: "awaiting" | "submitted" | "verified" | "rejected";
  hasReceipt: boolean;
  receiptName: string | null;
  receiptAt: string | null;
  paymentNote: string | null;
};

const hydrate = (order: StoredOrder): Order => ({
  ...order,
  paymentState: order.paymentState ?? "awaiting",
  hasReceipt: order.hasReceipt ?? false,
  receiptName: order.receiptName ?? null,
  receiptAt: order.receiptAt ?? null,
  paymentNote: order.paymentNote ?? null,
});

export const ordersKey = KEY.orders;
export const watchOrders = (listener: () => void) => subscribe(KEY.orders, listener);

const loadAll = (): Order[] => read(KEY.orders, ordersSchema, [] as StoredOrder[]).map(hydrate);
const saveAll = (orders: Order[]) => write(KEY.orders, orders);
const round = (value: number) => Math.round(value * 100) / 100;

const newest = (a: Order, b: Order) => b.createdAt.localeCompare(a.createdAt);

/* ------------------------------------------------------------- integrity */

export type DraftItem = {
  productId: string;
  qty: number;
  choice?: Choice;
};

/**
 * The price we are willing to charge for one of this item, from the
 * catalogue as the roastery has it today — so a price changed in /admin is
 * the price charged, and a coffee sold out there cannot be bought at all.
 */
export function officialPrice(draft: DraftItem): number {
  const product = catalogueProduct(draft.productId);
  if (!product) throw new Error(`We no longer sell "${draft.productId}".`);
  if (!isBuyable(product)) throw new Error(refusal(product) ?? `We cannot sell ${product.name}.`);
  const choice = draft.choice ?? defaultChoice;
  if (!isValidChoice(choice)) {
    throw new Error(`We don't bag ${product.name} that way.`);
  }
  return unitPrice(product, choice);
}

/** Re-prices a basket from the catalogue and returns the total we will charge. */
export function priceBasket(drafts: DraftItem[]): { items: OrderItem[]; total: number } {
  if (drafts.length === 0) throw new Error("Your basket is empty.");
  const items = drafts.map((draft) => {
    const product = catalogueProduct(draft.productId);
    if (!product) throw new Error(`We no longer sell "${draft.productId}".`);
    if (!Number.isInteger(draft.qty) || draft.qty < 1 || draft.qty > 99) {
      throw new Error(`Please choose between 1 and 99 bags of ${product.name}.`);
    }
    const price = officialPrice(draft);
    const choice = draft.choice ?? defaultChoice;
    return {
      productId: product.id,
      name: product.name,
      price,
      qty: draft.qty,
      choice,
      summary: choiceSummary(choice),
    } satisfies OrderItem;
  });
  const total = round(items.reduce((sum, item) => sum + item.price * item.qty, 0));
  return { items, total };
}

/* ---------------------------------------------------------------- writing */

export function placeOrder(input: {
  userId: string;
  items: DraftItem[];
  fulfillment: Fulfillment;
  address?: string;
  note?: string;
}): Order {
  const address = input.address?.trim() ?? "";
  if (input.fulfillment === "delivery" && !address) {
    throw new Error("Add a delivery address.");
  }
  const { items, total } = priceBasket(input.items);
  const now = new Date().toISOString();
  const order: Order = {
    id: randomId(),
    userId: input.userId,
    createdAt: now,
    status: "placed",
    fulfillment: input.fulfillment,
    address: input.fulfillment === "delivery" ? address.slice(0, 1000) : null,
    note: input.note?.trim().slice(0, 2000) || null,
    items,
    total,
    updates: [{ status: "placed", at: now }],
    paymentState: "awaiting",
    hasReceipt: false,
    receiptName: null,
    receiptAt: null,
    paymentNote: null,
  };
  saveAll([...loadAll(), order]);
  return order;
}

export function setOrderStatus(id: string, status: OrderStatus): void {
  const orders = loadAll();
  if (!orders.some((order) => order.id === id)) throw new Error("That order no longer exists.");
  saveAll(
    orders.map((order) =>
      order.id === id
        ? {
            ...order,
            status,
            updates: [...order.updates, { status, at: new Date().toISOString() }],
          }
        : order,
    ),
  );
}

/* ---------------------------------------------------------------- reading */

/** Orders belonging to one account, newest first. */
export function listOrders(userId: string): Order[] {
  return loadAll()
    .filter((order) => order.userId === userId)
    .sort(newest);
}

/** Scoped by owner, so a guessed id never exposes someone else's order. */
export function getOrder(userId: string, id: string): Order | null {
  return loadAll().find((order) => order.id === id && order.userId === userId) ?? null;
}

/** Every order there is, newest first. The roastery desk only. */
export function listAllOrders(): Order[] {
  return loadAll().sort(newest);
}

/** The roastery view: every open order, oldest first. */
export function listQueue(): Order[] {
  return loadAll()
    .filter((order) => order.status !== "completed" && order.status !== "cancelled")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function listClosed(): Order[] {
  return loadAll()
    .filter((order) => order.status === "completed" || order.status === "cancelled")
    .sort(newest);
}

export const orderRef = (id: string) => `#${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
export const orderCount = (order: Order) => order.items.reduce((sum, item) => sum + item.qty, 0);

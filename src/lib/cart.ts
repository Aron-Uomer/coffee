import { useSyncExternalStore } from "react";
import { z } from "zod";

import {
  choiceSummary,
  defaultChoice,
  isValidChoice,
  lineId,
  unitPrice,
  type Choice,
} from "./products";
import { catalogueProduct, isBuyable } from "./shop/catalogue";
import { KEY, read, subscribe, write } from "./shop/db";

/*
 * The basket.
 *
 * Only the anonymous basket lives in browser storage; placed orders belong to
 * an account. Names and prices are always taken from the menu rather than the
 * caller, so a stored basket can never carry a price we don't sell at.
 */

const choiceSchema = z.object({
  weight: z.string(),
  grind: z.string(),
});

const cartItemSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  name: z.string().min(1),
  price: z.number().positive(),
  qty: z.number().int().min(1).max(99),
  image: z.string().optional(),
  summary: z.string().optional(),
  choice: choiceSchema.optional(),
});

const cartSchema = z.array(cartItemSchema);

export type CartItem = z.infer<typeof cartItemSchema>;

export function parseCart(raw: string): CartItem[] {
  try {
    const parsed = cartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const empty: CartItem[] = [];
let cache: CartItem[] | null = null;
let watching = false;
const listeners = new Set<() => void>();

function items(): CartItem[] {
  if (!watching && typeof window !== "undefined") {
    watching = true;
    // Another tab changing the basket invalidates ours.
    subscribe(KEY.cart, () => {
      cache = null;
      listeners.forEach((listener) => listener());
    });
  }
  if (cache === null) cache = read(KEY.cart, cartSchema, empty);
  return cache;
}

function save(next: CartItem[]) {
  cache = next;
  write(KEY.cart, next);
  listeners.forEach((listener) => listener());
}

/**
 * Builds a basket line from the catalogue. Returns null for a coffee we do
 * not have, or one the roastery has sold out or unlisted — the basket should
 * not fill up with bags checkout is going to refuse.
 */
export function buildLine(productId: string, choice: Choice = defaultChoice): CartItem | null {
  const product = catalogueProduct(productId);
  if (!product || !isBuyable(product)) return null;
  const picked = isValidChoice(choice) ? choice : defaultChoice;
  const line: CartItem = {
    id: lineId(product.id, picked),
    productId: product.id,
    name: product.name,
    price: unitPrice(product, picked),
    qty: 1,
    summary: choiceSummary(picked),
    choice: picked,
  };
  if (product.image) line.image = product.image;
  return line;
}

export const cart = {
  /** Adds `qty` of a product made to `choice`, merging with a matching line. */
  add(productId: string, choice: Choice = defaultChoice, qty = 1): CartItem | null {
    const line = buildLine(productId, choice);
    if (!line) return null;
    const amount = Math.min(99, Math.max(1, Math.trunc(qty)));
    const current = items();
    const found = current.find((item) => item.id === line.id);
    save(
      found
        ? current.map((item) =>
            item.id === line.id ? { ...item, qty: Math.min(99, item.qty + amount) } : item,
          )
        : [...current, { ...line, qty: amount }],
    );
    return { ...line, qty: amount };
  },

  setQty(id: string, qty: number) {
    if (!Number.isInteger(qty) || qty > 99) return;
    const current = items();
    save(
      qty <= 0
        ? current.filter((item) => item.id !== id)
        : current.map((item) => (item.id === id ? { ...item, qty } : item)),
    );
  },

  remove(id: string) {
    save(items().filter((item) => item.id !== id));
  },

  clear() {
    save([]);
  },
};

export function useCart() {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      items();
      return () => listeners.delete(onChange);
    },
    items,
    () => empty,
  );
}

export const cartTotal = (list: CartItem[]) =>
  Math.round(list.reduce((sum, item) => sum + item.price * item.qty, 0) * 100) / 100;

export const cartCount = (list: CartItem[]) => list.reduce((sum, item) => sum + item.qty, 0);

/** Basket shape the order layer re-prices before storing an order. */
export const cartDrafts = (list: CartItem[]) =>
  list.map((item) =>
    item.choice
      ? { productId: item.productId, qty: item.qty, choice: item.choice }
      : { productId: item.productId, qty: item.qty },
  );

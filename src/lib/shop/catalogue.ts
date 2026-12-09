import { useSyncExternalStore } from "react";
import { z } from "zod";

import { findProduct, menu, type Product } from "@/lib/products";

import { KEY, read, subscribe, write } from "./db";

/*
 * What the roastery has changed about the catalogue.
 *
 * `products.ts` is the written catalogue and stays the source: the names,
 * stories, regions and photographs are the roastery's copy, not data to be
 * edited in a form. What does change week to week is the price, whether a
 * harvest has run out, and whether a coffee is listed at all — so only those
 * three live here, as a sparse patch keyed by product id.
 *
 * Sparse on purpose. A coffee with nothing overridden stores nothing, so the
 * catalogue can be edited in `products.ts` without a stale copy in a
 * visitor's storage shadowing it.
 *
 * Everything that prices or sells a bag reads through `catalogueProduct`,
 * including the order layer's re-pricing. That is what makes an edit here
 * real: a sold-out or unlisted coffee is refused at checkout rather than
 * merely hidden from the grid.
 */

const overrideSchema = z.object({
  /** A 250g price in whole birr. Absent means the written price stands. */
  price: z.number().positive().max(1_000_000).optional(),
  /** Listed, but cannot be bought. */
  soldOut: z.boolean().optional(),
  /** Not listed in the shop at all, and its page 404s. */
  hidden: z.boolean().optional(),
});
const overridesSchema = z.record(z.string(), overrideSchema);

export type Override = z.infer<typeof overrideSchema>;
export type Overrides = Record<string, Override>;

/** A product as the shop should treat it today. */
export type Stocked = Product & {
  soldOut: boolean;
  hidden: boolean;
  /** True when the price shown is not the one written in `products.ts`. */
  repriced: boolean;
  /** The written price, kept so the admin can see what it was. */
  listedPrice: number;
};

const empty: Overrides = {};

export const readOverrides = (): Overrides => read(KEY.catalogue, overridesSchema, empty);

export const watchCatalogue = (listener: () => void) => subscribe(KEY.catalogue, listener);

/** Applies whatever the roastery has changed about one written product. */
export function apply(product: Product, patch: Override | undefined): Stocked {
  return {
    ...product,
    price: patch?.price ?? product.price,
    listedPrice: product.price,
    repriced: patch?.price !== undefined && patch.price !== product.price,
    soldOut: patch?.soldOut ?? false,
    hidden: patch?.hidden ?? false,
  };
}

/** One coffee as it stands today, written or not. Undefined if we never had it. */
export function catalogueProduct(id: string): Stocked | undefined {
  const product = findProduct(id);
  if (!product) return undefined;
  return apply(product, readOverrides()[id]);
}

/** Every coffee, including the unlisted ones. The admin's view. */
export function fullCatalogue(): Stocked[] {
  const patches = readOverrides();
  return menu.map((product) => apply(product, patches[product.id]));
}

/** What the shop lists: everything the roastery has not unlisted. */
export function shopCatalogue(): Stocked[] {
  return fullCatalogue().filter((product) => !product.hidden);
}

/** What the shop may actually take money for. */
export const isBuyable = (product: Stocked) => !product.hidden && !product.soldOut;

/** Why a coffee cannot be bought, as a customer should hear it. */
export function refusal(product: Stocked): string | null {
  if (product.hidden) return `We no longer sell ${product.name}.`;
  if (product.soldOut) return `${product.name} is sold out.`;
  return null;
}

/* ---------------------------------------------------------------- writing */

function saveOverrides(next: Overrides) {
  write(KEY.catalogue, next);
}

/**
 * Merges a change into one coffee's patch. A field set back to its written
 * value — or to undefined — is dropped, and a patch with nothing left in it
 * is removed, so storage only ever holds real differences.
 */
export function setOverride(id: string, patch: Override): void {
  const product = findProduct(id);
  if (!product) throw new Error(`We do not have a coffee called "${id}".`);

  const all = readOverrides();
  const merged: Override = { ...all[id], ...patch };

  if (merged.price === undefined || merged.price === product.price) delete merged.price;
  if (!merged.soldOut) delete merged.soldOut;
  if (!merged.hidden) delete merged.hidden;

  const next = { ...all };
  if (Object.keys(merged).length === 0) delete next[id];
  else next[id] = merged;
  saveOverrides(next);
}

/** Puts one coffee back to exactly what `products.ts` says. */
export function resetProduct(id: string): void {
  const next = { ...readOverrides() };
  delete next[id];
  saveOverrides(next);
}

/** Puts the whole catalogue back. */
export function resetCatalogue(): void {
  saveOverrides({});
}

/** How many coffees the roastery has changed something about. */
export const changedCount = () => Object.keys(readOverrides()).length;

/* ----------------------------------------------------------- React access
   `useSyncExternalStore` needs a snapshot that keeps its identity between
   renders, so the built lists are cached and thrown away when the key
   changes — from a form on this page or from the roastery in another tab.

   The server has no storage, so it renders the written catalogue and React
   swaps in the real one as it hydrates. That is the hook's own contract for
   client-only state, and it is why this is not a hydration mismatch. */

const written: Stocked[] = menu.map((product) => apply(product, undefined));
const writtenListed = written.filter((product) => !product.hidden);

let fullCache: Stocked[] | null = null;
let shopCache: Stocked[] | null = null;
const listeners = new Set<() => void>();
let watching = false;

function subscribeToCatalogue(onChange: () => void) {
  if (!watching && typeof window !== "undefined") {
    watching = true;
    subscribe(KEY.catalogue, () => {
      fullCache = null;
      shopCache = null;
      listeners.forEach((listener) => listener());
    });
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function fullSnapshot(): Stocked[] {
  if (fullCache === null) fullCache = fullCatalogue();
  return fullCache;
}

function shopSnapshot(): Stocked[] {
  if (shopCache === null) shopCache = fullSnapshot().filter((product) => !product.hidden);
  return shopCache;
}

/** The listed coffees, following the roastery's edits as they happen. */
export function useShopCatalogue(): Stocked[] {
  return useSyncExternalStore(subscribeToCatalogue, shopSnapshot, () => writtenListed);
}

/** Every coffee including the unlisted ones. For the roastery's own pages. */
export function useFullCatalogue(): Stocked[] {
  return useSyncExternalStore(subscribeToCatalogue, fullSnapshot, () => written);
}

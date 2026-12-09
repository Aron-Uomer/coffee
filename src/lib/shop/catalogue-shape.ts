import { z } from "zod";

import type { Product } from "@/lib/products";

/*
 * What a coffee looks like once the roastery's edits are applied.
 *
 * Pure: no storage, no Firestore, no React. Both backends build their
 * `Stocked` records through `apply` so the two cannot disagree about what an
 * override means, and `isBuyable` is the single answer to "can this be sold",
 * asked by the shop grid, the basket and the order layer alike.
 */

export const overrideSchema = z.object({
  /** A 250g price in whole birr. Absent means the written price stands. */
  price: z.number().positive().max(1_000_000).optional(),
  /** Listed, but cannot be bought. */
  soldOut: z.boolean().optional(),
  /** Not listed in the shop at all. */
  hidden: z.boolean().optional(),
});

export const overridesSchema = z.record(z.string(), overrideSchema);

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

/** What the shop may actually take money for. */
export const isBuyable = (product: Stocked) => !product.hidden && !product.soldOut;

/** Why a coffee cannot be bought, as a customer should hear it. */
export function refusal(product: Stocked): string | null {
  if (product.hidden) return `We no longer sell ${product.name}.`;
  if (product.soldOut) return `${product.name} is sold out.`;
  return null;
}

/**
 * Drops anything that is not a real difference.
 *
 * A field set back to its written value, or to undefined, is removed, and a
 * patch with nothing left in it is dropped entirely — so storage only ever
 * holds genuine changes and `products.ts` can still be edited without a
 * stale copy shadowing it.
 */
export function tidy(patch: Override, writtenPrice: number): Override | null {
  const next: Override = { ...patch };
  if (next.price === undefined || next.price === writtenPrice) delete next.price;
  if (!next.soldOut) delete next.soldOut;
  if (!next.hidden) delete next.hidden;
  return Object.keys(next).length === 0 ? null : next;
}

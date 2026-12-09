import {
  choiceSummary,
  defaultChoice,
  isValidChoice,
  unitPrice,
  type Choice,
} from "@/lib/products";

import { isBuyable, refusal, type Stocked } from "./catalogue-shape";

/*
 * What we are willing to charge.
 *
 * This is the one piece of the order path that must not be written twice.
 * Both backends re-price a basket before storing it, and if the two drifted,
 * one of them would be the cheap way in. So the rule lives here once and each
 * backend supplies only the lookup — synchronous for browser storage, a
 * database read for Neon.
 *
 * On browser storage this runs in the browser, which makes it a correctness
 * check against a stale basket rather than a defence against a hostile one.
 * On Neon it is belt and braces: the `validate_order` trigger re-prices every
 * line in SQL, so the real guarantee is in the database.
 */

export type DraftItem = {
  productId: string;
  qty: number;
  choice?: Choice;
};

export type PricedItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
  summary: string;
  choice: Choice;
};

/** How a backend finds a coffee as it stands right now. */
export type Lookup = (id: string) => Promise<Stocked | undefined> | Stocked | undefined;

/** The price of one of this item, or a refusal explaining why not. */
export async function officialPrice(draft: DraftItem, lookup: Lookup): Promise<number> {
  const product = await lookup(draft.productId);
  if (!product) throw new Error(`We no longer sell "${draft.productId}".`);
  if (!isBuyable(product)) throw new Error(refusal(product) ?? `We cannot sell ${product.name}.`);
  const choice = draft.choice ?? defaultChoice;
  if (!isValidChoice(choice)) throw new Error(`We don't bag ${product.name} that way.`);
  return unitPrice(product, choice);
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Re-prices a whole basket and returns what we will charge for it. */
export async function priceBasket(
  drafts: DraftItem[],
  lookup: Lookup,
): Promise<{ items: PricedItem[]; total: number }> {
  if (drafts.length === 0) throw new Error("Your basket is empty.");

  const items: PricedItem[] = [];
  for (const draft of drafts) {
    const product = await lookup(draft.productId);
    if (!product) throw new Error(`We no longer sell "${draft.productId}".`);
    if (!Number.isInteger(draft.qty) || draft.qty < 1 || draft.qty > 99) {
      throw new Error(`Please choose between 1 and 99 bags of ${product.name}.`);
    }
    const price = await officialPrice(draft, lookup);
    const choice = draft.choice ?? defaultChoice;
    items.push({
      productId: product.id,
      name: product.name,
      price,
      qty: draft.qty,
      choice,
      summary: choiceSummary(choice),
    });
  }

  return { items, total: round(items.reduce((sum, item) => sum + item.price * item.qty, 0)) };
}

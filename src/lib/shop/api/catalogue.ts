import { useCallback, useEffect, useState } from "react";

import { menu } from "@/lib/products";

import * as local from "../catalogue";
import * as nn from "../neonclient/catalogue";
import { apply, isBuyable, refusal, type Override, type Stocked } from "../catalogue-shape";
import { usingNeon } from "./backend";

/*
 * The catalogue, whichever backend is behind it.
 *
 * The hooks replaced a `useSyncExternalStore` pair, which needs a snapshot
 * available synchronously — a database read is not. Both backends fill a
 * cache and notify; the hook shows the written catalogue until the first
 * answer arrives, which on browser storage is the same tick.
 */

export type { Override, Stocked };
export { apply, isBuyable, refusal };

const written: Stocked[] = menu.map((product) => apply(product, undefined));

export const catalogueProduct = (id: string): Promise<Stocked | undefined> =>
  usingNeon ? nn.catalogueProduct(id) : Promise.resolve(local.catalogueProduct(id));

export const fullCatalogue = (): Promise<Stocked[]> =>
  usingNeon ? nn.fullCatalogue() : Promise.resolve(local.fullCatalogue());

export const shopCatalogue = (): Promise<Stocked[]> =>
  usingNeon ? nn.shopCatalogue() : Promise.resolve(local.shopCatalogue());

export const changedCount = (): Promise<number> =>
  usingNeon ? nn.changedCount() : Promise.resolve(local.changedCount());

export const watchCatalogue = (listener: () => void): (() => void) =>
  usingNeon ? nn.watchCatalogue(listener) : local.watchCatalogue(listener);

export async function setOverride(id: string, patch: Override): Promise<void> {
  if (usingNeon) await nn.setOverride(id, patch);
  else local.setOverride(id, patch);
}

export async function resetProduct(id: string): Promise<void> {
  if (usingNeon) await nn.resetProduct(id);
  else local.resetProduct(id);
}

export async function resetCatalogue(): Promise<void> {
  if (usingNeon) await nn.resetCatalogue();
  else local.resetCatalogue();
}

/* ------------------------------------------------------------ React access */

function useCatalogue(read: () => Promise<Stocked[]>, fallback: Stocked[]): Stocked[] {
  const [list, setList] = useState<Stocked[]>(fallback);

  const refresh = useCallback(() => {
    let cancelled = false;
    void read().then((next) => {
      if (!cancelled) setList(next);
    });
    return () => {
      cancelled = true;
    };
  }, [read]);

  useEffect(() => {
    const cancel = refresh();
    const stop = watchCatalogue(() => refresh());
    return () => {
      cancel();
      stop();
    };
  }, [refresh]);

  return list;
}

const listedFallback = written.filter((product) => !product.hidden);

/** The listed coffees, following the roastery's edits. */
export const useShopCatalogue = (): Stocked[] => useCatalogue(shopCatalogue, listedFallback);

/** Every coffee including the unlisted ones. For the roastery's own pages. */
export const useFullCatalogue = (): Stocked[] => useCatalogue(fullCatalogue, written);

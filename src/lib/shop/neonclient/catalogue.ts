import { findProduct, menu } from "@/lib/products";

import { fnCatalogue, fnResetCatalogue, fnResetProduct, fnSetOverride } from "../neon/server";
import { apply, type Override, type Stocked } from "../catalogue-shape";

/*
 * The catalogue, over server functions.
 *
 * The written catalogue is still products.ts; the database holds only what
 * the roastery changed. The rows are cached because pricing a basket asks for
 * several coffees in a row and each miss would be a round trip.
 *
 * `bump()` after every write: there is no push channel on Postgres-over-HTTP,
 * so a change has to invalidate the cache itself rather than waiting to be
 * told about one.
 */

type Patch = { price: number | null; soldOut: boolean; hidden: boolean };

let cache: Map<string, Patch> | null = null;
let inFlight: Promise<Map<string, Patch>> | null = null;
const listeners = new Set<() => void>();

async function load(): Promise<Map<string, Patch>> {
  if (cache) return cache;
  // Share one request between concurrent callers rather than firing several.
  inFlight ??= fnCatalogue()
    .then((rows) => {
      cache = new Map(
        rows.map((row) => [row.id, { price: row.price, soldOut: row.soldOut, hidden: row.hidden }]),
      );
      inFlight = null;
      return cache;
    })
    .catch((error: Error) => {
      inFlight = null;
      console.warn("[ambra] catalogue read failed:", error.message);
      return new Map<string, Patch>();
    });
  return inFlight;
}

function bump() {
  cache = null;
  listeners.forEach((fn) => fn());
}

const asOverride = (patch: Patch | undefined): Override | undefined => {
  if (!patch) return undefined;
  const out: Override = {};
  if (patch.price !== null) out.price = patch.price;
  if (patch.soldOut) out.soldOut = true;
  if (patch.hidden) out.hidden = true;
  return out;
};

export async function catalogueProduct(id: string): Promise<Stocked | undefined> {
  const product = findProduct(id);
  if (!product) return undefined;
  return apply(product, asOverride((await load()).get(id)));
}

export async function fullCatalogue(): Promise<Stocked[]> {
  const patches = await load();
  return menu.map((product) => apply(product, asOverride(patches.get(product.id))));
}

export async function shopCatalogue(): Promise<Stocked[]> {
  return (await fullCatalogue()).filter((product) => !product.hidden);
}

export async function changedCount(): Promise<number> {
  return (await fullCatalogue()).filter((p) => p.repriced || p.soldOut || p.hidden).length;
}

export function watchCatalogue(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function setOverride(id: string, patch: Override): Promise<void> {
  const payload: Parameters<typeof fnSetOverride>[0]["data"] = { id };
  if ("price" in patch) payload.price = patch.price ?? null;
  if ("soldOut" in patch) payload.soldOut = patch.soldOut ?? false;
  if ("hidden" in patch) payload.hidden = patch.hidden ?? false;
  await fnSetOverride({ data: payload });
  bump();
}

export async function resetProduct(id: string): Promise<void> {
  await fnResetProduct({ data: { id } });
  bump();
}

export async function resetCatalogue(): Promise<void> {
  await fnResetCatalogue();
  bump();
}

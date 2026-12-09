import { beforeEach, describe, expect, it } from "vitest";

import { cart, cartDrafts, parseCart } from "@/lib/cart";
import { findProduct } from "@/lib/products";
import {
  catalogueProduct,
  changedCount,
  fullCatalogue,
  isBuyable,
  readOverrides,
  resetCatalogue,
  resetProduct,
  setOverride,
  shopCatalogue,
} from "@/lib/shop/catalogue";
import { KEY } from "@/lib/shop/db";
import { placeOrder, priceBasket } from "@/lib/shop/orders";

const written = (id: string) => findProduct(id)!;
const basket = () => parseCart(localStorage.getItem(KEY.cart) ?? "[]");

beforeEach(() => {
  localStorage.clear();
  cart.clear();
});

describe("a catalogue nobody has touched", () => {
  it("is exactly what is written", () => {
    expect(changedCount()).toBe(0);
    expect(shopCatalogue()).toHaveLength(fullCatalogue().length);
    expect(catalogueProduct("guji")?.price).toBe(written("guji").price);
  });

  it("has everything on sale", () => expect(fullCatalogue().every(isBuyable)).toBe(true));

  it("does not know a coffee we never had", () =>
    expect(catalogueProduct("kenyan-peaberry")).toBeUndefined());
});

describe("changing a price", () => {
  it("is the price the shop shows", () => {
    setOverride("guji", { price: 700 });
    expect(catalogueProduct("guji")?.price).toBe(700);
    expect(catalogueProduct("guji")?.listedPrice).toBe(written("guji").price);
    expect(catalogueProduct("guji")?.repriced).toBe(true);
  });

  it("is the price the order layer charges", () => {
    setOverride("guji", { price: 700 });
    const { total } = priceBasket([{ productId: "guji", qty: 2 }]);
    expect(total).toBe(1400);
  });

  it("still adds for a bigger bag", () => {
    setOverride("guji", { price: 700 });
    // 700 for the 250g + 810 for the kilo
    const { items } = priceBasket([
      { productId: "guji", qty: 1, choice: { weight: "1kg", grind: "whole" } },
    ]);
    expect(items[0]?.price).toBe(1510);
  });

  it("leaves every other coffee alone", () => {
    setOverride("guji", { price: 700 });
    expect(catalogueProduct("sidamo")?.price).toBe(written("sidamo").price);
    expect(changedCount()).toBe(1);
  });

  it("stores nothing when set back to the written price", () => {
    setOverride("guji", { price: 700 });
    setOverride("guji", { price: written("guji").price });
    expect(changedCount()).toBe(0);
    expect(readOverrides()["guji"]).toBeUndefined();
  });

  it("refuses a coffee we do not have", () =>
    expect(() => setOverride("kenyan-peaberry", { price: 700 })).toThrow(/do not have/i));
});

describe("marking a coffee sold out", () => {
  beforeEach(() => setOverride("guji", { soldOut: true }));

  it("keeps it listed", () => {
    expect(shopCatalogue().some((p) => p.id === "guji")).toBe(true);
    expect(catalogueProduct("guji")?.soldOut).toBe(true);
    expect(isBuyable(catalogueProduct("guji")!)).toBe(false);
  });

  it("keeps it out of the basket", () => {
    expect(cart.add("guji")).toBeNull();
    expect(basket()).toHaveLength(0);
  });

  it("is refused at checkout, not merely hidden", () =>
    expect(() => priceBasket([{ productId: "guji", qty: 1 }])).toThrow(/sold out/i));

  it("cannot be ordered even from a basket stored before it sold out", () => {
    resetProduct("guji");
    cart.add("guji");
    expect(basket()).toHaveLength(1);

    setOverride("guji", { soldOut: true });
    expect(() =>
      placeOrder({ userId: "someone", items: cartDrafts(basket()), fulfillment: "pickup" }),
    ).toThrow(/sold out/i);
  });

  it("leaves the rest of the shop buyable", () => {
    expect(cart.add("sidamo")).not.toBeNull();
  });
});

describe("unlisting a coffee", () => {
  beforeEach(() => setOverride("limu", { hidden: true }));

  it("takes it out of the shop", () => {
    expect(shopCatalogue().some((p) => p.id === "limu")).toBe(false);
    expect(fullCatalogue().some((p) => p.id === "limu")).toBe(true);
  });

  it("is refused at checkout", () =>
    expect(() => priceBasket([{ productId: "limu", qty: 1 }])).toThrow(/no longer sell/i));

  it("keeps it out of the basket", () => expect(cart.add("limu")).toBeNull());
});

describe("putting things back", () => {
  it("resets one coffee", () => {
    setOverride("guji", { price: 700, soldOut: true });
    resetProduct("guji");
    expect(catalogueProduct("guji")?.price).toBe(written("guji").price);
    expect(catalogueProduct("guji")?.soldOut).toBe(false);
    expect(changedCount()).toBe(0);
  });

  it("resets all of them", () => {
    setOverride("guji", { price: 700 });
    setOverride("limu", { hidden: true });
    expect(changedCount()).toBe(2);
    resetCatalogue();
    expect(changedCount()).toBe(0);
    expect(shopCatalogue()).toHaveLength(fullCatalogue().length);
  });

  it("drops a patch once its last change is undone", () => {
    setOverride("guji", { soldOut: true });
    setOverride("guji", { soldOut: false });
    expect(readOverrides()["guji"]).toBeUndefined();
  });
});

describe("a stored catalogue that makes no sense", () => {
  it("is ignored rather than crashing the shop", () => {
    localStorage.setItem(KEY.catalogue, '{"guji":{"price":-5}}');
    expect(catalogueProduct("guji")?.price).toBe(written("guji").price);
  });

  it("survives junk", () => {
    localStorage.setItem(KEY.catalogue, "not json at all");
    expect(shopCatalogue()).toHaveLength(fullCatalogue().length);
  });
});

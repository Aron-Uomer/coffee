import { beforeEach, describe, expect, it } from "vitest";

import { cart, cartCount, cartDrafts, cartTotal, parseCart } from "@/lib/cart";
import { KEY } from "@/lib/shop/db";

const kiloFilter = { weight: "1kg", grind: "filter" };
const small = { weight: "250g", grind: "whole" };

/** Reads the basket back out of storage, the way a fresh page load would. */
const cartItems = () => parseCart(localStorage.getItem(KEY.cart) ?? "[]");

beforeEach(() => {
  localStorage.clear();
  cart.clear();
});

describe("adding to the basket", () => {
  it("prices the bag from the catalogue", () => {
    const line = cart.add("yirgacheffe", kiloFilter);
    // 570 for the 250g bag + 810 for the kilo
    expect(line?.price).toBe(1380);
    expect(line?.summary).toBe("1kg · Filter");
  });

  it("merges the same coffee in the same bag and grind", () => {
    cart.add("yirgacheffe", kiloFilter);
    cart.add("yirgacheffe", kiloFilter, 2);
    expect(cartItems()).toHaveLength(1);
    expect(cartItems()[0]?.qty).toBe(3);
  });

  it("keeps two bag sizes of one coffee on their own lines", () => {
    cart.add("yirgacheffe", kiloFilter);
    cart.add("yirgacheffe", small);
    expect(cartItems()).toHaveLength(2);
  });

  it("keeps two grinds of one bag on their own lines", () => {
    cart.add("guji", { weight: "250g", grind: "espresso" });
    cart.add("guji", { weight: "250g", grind: "cafetiere" });
    expect(cartItems()).toHaveLength(2);
  });

  it("ignores a coffee we do not sell", () => {
    expect(cart.add("kenyan-peaberry")).toBeNull();
    expect(cartItems()).toHaveLength(0);
  });

  it("falls back to the default for a bag we do not do", () => {
    const line = cart.add("yirgacheffe", { weight: "5kg", grind: "filter" });
    expect(line?.price).toBe(570);
    expect(line?.summary).toBe("250g · Whole bean");
  });

  it("caps a line at 99 bags", () => {
    cart.add("sidamo", small, 60);
    cart.add("sidamo", small, 60);
    expect(cartItems()[0]?.qty).toBe(99);
  });
});

describe("changing the basket", () => {
  it("removes a line set to zero", () => {
    cart.add("sidamo", small);
    cart.setQty(cartItems()[0]!.id, 0);
    expect(cartItems()).toHaveLength(0);
  });

  it("ignores a quantity over 99", () => {
    cart.add("sidamo", small);
    cart.setQty(cartItems()[0]!.id, 500);
    expect(cartItems()[0]?.qty).toBe(1);
  });

  it("removes one line and leaves the rest", () => {
    cart.add("sidamo", small);
    cart.add("harrar", small);
    cart.remove(cartItems()[0]!.id);
    expect(cartItems()).toHaveLength(1);
  });
});

describe("totals", () => {
  it("sums price times quantity", () =>
    expect(
      cartTotal([
        { id: "a", productId: "a", name: "A", price: 570, qty: 2 },
        { id: "b", productId: "b", name: "B", price: 480, qty: 1 },
      ]),
    ).toBe(1620));

  it("counts every bag, not every line", () =>
    expect(
      cartCount([
        { id: "a", productId: "a", name: "A", price: 570, qty: 2 },
        { id: "b", productId: "b", name: "B", price: 480, qty: 3 },
      ]),
    ).toBe(5));
});

describe("the drafts the order layer re-prices", () => {
  it("carries the bag and the grind", () => {
    cart.add("guji", kiloFilter, 2);
    expect(cartDrafts(cartItems())).toEqual([{ productId: "guji", qty: 2, choice: kiloFilter }]);
  });
});

describe("reading a stored basket", () => {
  it("drops a basket that is not valid", () => {
    expect(parseCart("not json")).toEqual([]);
    expect(parseCart('[{"id":"a"}]')).toEqual([]);
    expect(parseCart('[{"id":"a","productId":"a","name":"A","price":-1,"qty":1}]')).toEqual([]);
  });

  it("keeps a basket that is", () =>
    expect(parseCart('[{"id":"a","productId":"a","name":"A","price":570,"qty":2}]')).toHaveLength(
      1,
    ));
});

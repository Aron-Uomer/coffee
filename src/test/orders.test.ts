import { beforeEach, describe, expect, it } from "vitest";

import {
  getOrder,
  listOrders,
  listQueue,
  orderRef,
  placeOrder,
  priceBasket,
  setOrderStatus,
} from "@/lib/shop/orders";

const ALICE = "alice-id";
const BOB = "bob-id";
const oneBag = [{ productId: "yirgacheffe", qty: 1 }];

beforeEach(() => localStorage.clear());

describe("re-pricing a basket", () => {
  it("prices from the menu, not from the basket", () => {
    const { items, total } = priceBasket([
      { productId: "yirgacheffe", qty: 2, choice: { weight: "1kg", grind: "filter" } },
    ]);
    expect(items[0]?.price).toBe(1380);
    expect(total).toBe(2760);
  });

  it("refuses an item we do not sell", () =>
    expect(() => priceBasket([{ productId: "kenyan-peaberry", qty: 1 }])).toThrow(
      /no longer sell/,
    ));

  it("refuses a choice we cannot make", () =>
    expect(() =>
      priceBasket([
        { productId: "yirgacheffe", qty: 1, choice: { weight: "5kg", grind: "filter" } },
      ]),
    ).toThrow(/don't bag/));

  it("refuses a quantity outside 1 to 99", () =>
    expect(() => priceBasket([{ productId: "yirgacheffe", qty: 0 }])).toThrow(/between 1 and 99/));

  it("refuses an empty basket", () => expect(() => priceBasket([])).toThrow(/empty/));
});

describe("placing an order", () => {
  it("stores it as placed with the menu total", () => {
    const order = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    expect(order.status).toBe("placed");
    expect(order.total).toBe(570);
    expect(order.updates).toEqual([{ status: "placed", at: order.createdAt }]);
  });

  it("needs an address for delivery", () =>
    expect(() => placeOrder({ userId: ALICE, items: oneBag, fulfillment: "delivery" })).toThrow(
      /delivery address/,
    ));

  it("keeps the address for a delivery and drops it for a pickup", () => {
    const delivered = placeOrder({
      userId: ALICE,
      items: oneBag,
      fulfillment: "delivery",
      address: " Ember Lane ",
    });
    const collected = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    expect(delivered.address).toBe("Ember Lane");
    expect(collected.address).toBeNull();
  });

  it("records the bag and the grind so the roastery can fill it", () => {
    const order = placeOrder({
      userId: ALICE,
      items: [{ productId: "guji", qty: 1, choice: { weight: "500g", grind: "espresso" } }],
      fulfillment: "pickup",
    });
    expect(order.items[0]?.summary).toBe("500g · Espresso");
  });
});

describe("who can read an order", () => {
  it("shows an owner their own order", () => {
    const order = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    expect(getOrder(ALICE, order.id)?.id).toBe(order.id);
  });

  it("hides it from everyone else", () => {
    const order = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    expect(getOrder(BOB, order.id)).toBeNull();
  });

  it("lists only the owner's history", () => {
    placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    placeOrder({ userId: BOB, items: oneBag, fulfillment: "pickup" });
    expect(listOrders(ALICE)).toHaveLength(1);
    expect(listOrders(BOB)).toHaveLength(1);
  });
});

describe("the counter moving an order", () => {
  it("stores the new status and when it changed", () => {
    const order = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    setOrderStatus(order.id, "roasting");
    const after = getOrder(ALICE, order.id);
    expect(after?.status).toBe("roasting");
    expect(after?.updates).toHaveLength(2);
  });

  it("drops a finished order out of the queue", () => {
    const order = placeOrder({ userId: ALICE, items: oneBag, fulfillment: "pickup" });
    expect(listQueue()).toHaveLength(1);
    setOrderStatus(order.id, "completed");
    expect(listQueue()).toHaveLength(0);
  });

  it("refuses an order that does not exist", () =>
    expect(() => setOrderStatus("nope", "roasting")).toThrow(/no longer exists/));
});

describe("order reference", () => {
  it("is six readable characters", () =>
    expect(orderRef("8f14e45f-ceea-167a-5a36-dedd4bea2543")).toBe("#8F14E4"));
});

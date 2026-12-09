import { describe, expect, it } from "vitest";

import { isPending, orderStep, statusLabel, stepsFor } from "@/lib/order-status";

describe("order tracking", () => {
  it("shows stored placed status", () => expect(orderStep("placed")).toBe(0));
  it("shows stored roasting status", () => expect(orderStep("roasting")).toBe(1));
  it("shows stored shipped status", () => expect(orderStep("shipped")).toBe(2));
  it("shows stored completed status", () => expect(orderStep("completed")).toBe(3));
  it("falls back to the first step for anything unknown", () =>
    expect(orderStep("sideways")).toBe(0));
});

describe("wording", () => {
  it("says collect for an order being picked up", () =>
    expect(statusLabel("shipped", "pickup")).toBe("Ready to collect"));

  it("says on its way for one in the post", () =>
    expect(statusLabel("shipped", "delivery")).toBe("On its way"));

  it("says cancelled whatever the fulfillment", () =>
    expect(statusLabel("cancelled", "delivery")).toBe("Cancelled"));

  it("uses different wording for post and collection", () =>
    expect(stepsFor("pickup")).not.toEqual(stepsFor("delivery")));
});

describe("what is still pending", () => {
  it("counts an order the roastery still has work on", () => {
    expect(isPending("placed")).toBe(true);
    expect(isPending("roasting")).toBe(true);
    expect(isPending("shipped")).toBe(true);
  });

  it("does not count one that is finished or cancelled", () => {
    expect(isPending("completed")).toBe(false);
    expect(isPending("cancelled")).toBe(false);
  });
});

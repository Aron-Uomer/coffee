/*
 * What a customer is told an order is doing.
 *
 * A roastery roasts to order, so a bag is roasted after it is bought and then
 * either posted or set aside to collect. The roastery sets the status by hand
 * from /admin/orders; nothing here moves on a timer.
 */

export const pickupSteps = ["Order placed", "Roasting", "Ready to collect", "Collected"] as const;
export const deliverySteps = ["Order placed", "Roasting", "On its way", "Delivered"] as const;

export function orderStep(status: string): number {
  return (
    ({ placed: 0, roasting: 1, shipped: 2, completed: 3 } as Record<string, number>)[status] ?? 0
  );
}

export function stepsFor(fulfillment: string) {
  return fulfillment === "delivery" ? deliverySteps : pickupSteps;
}

/** What the customer sees for a stored status. */
export function statusLabel(status: string, fulfillment: string, step = orderStep(status)): string {
  if (status === "cancelled") return "Cancelled";
  return stepsFor(fulfillment)[step] ?? stepsFor(fulfillment)[0];
}

/** Short wording for the roastery's queue. */
export const counterLabel: Record<string, string> = {
  placed: "New",
  roasting: "Roasting",
  shipped: "Sent",
  completed: "Done",
  cancelled: "Cancelled",
};

/** True while the roastery still has something to do with it. */
export const isPending = (status: string) => status !== "completed" && status !== "cancelled";

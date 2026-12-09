import type { Order } from "@/lib/shop/api/orders";

/*
 * Reading figures and dates on the desk.
 *
 * Kept apart from `bits.tsx` because that file exports a component: mixing
 * the two in one module breaks fast refresh, which eslint rightly complains
 * about.
 */

const dayMs = 86_400_000;

/** A date a shop owner can read at a glance: the time today, else the date. */
export function when(iso: string): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "—";
  const today = new Date().setHours(0, 0, 0, 0);
  const that = new Date(iso).setHours(0, 0, 0, 0);
  if (that === today) return at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (today - that === dayMs) return "Yesterday";
  return at.toLocaleDateString([], { day: "numeric", month: "short" });
}

export const isWithinDays = (iso: string, days: number) =>
  Date.now() - new Date(iso).getTime() <= days * dayMs;

/** Money an order is worth to the roastery. A cancellation is worth nothing. */
export const counted = (order: Order) => order.status !== "cancelled";

export const sumTotals = (orders: Order[]) =>
  Math.round(orders.filter(counted).reduce((sum, order) => sum + order.total, 0) * 100) / 100;

import { counterLabel } from "@/lib/order-status";
import type { OrderStatus } from "@/lib/shop/api/orders";

/* How an order's status looks on the desk. The date and money helpers that
   go with it are in `format.ts`, which holds no components. */

/** Open work is loud, finished work is quiet, a cancellation is neither. */
const tones: Record<OrderStatus, string> = {
  placed: "open",
  roasting: "work",
  shipped: "work",
  completed: "done",
  cancelled: "off",
};

export function StatusChip({ status }: { status: OrderStatus }) {
  return (
    <span className="admin-chip" data-tone={tones[status]}>
      {counterLabel[status]}
    </span>
  );
}

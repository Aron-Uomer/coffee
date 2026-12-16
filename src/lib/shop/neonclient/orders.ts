import {
  fnAllOrders,
  fnMyOrder,
  fnMyOrders,
  fnPlaceOrder,
  fnReceipt,
  fnSetOrderStatus,
  fnSetPaymentState,
  fnUploadReceipt,
} from "../neon/server";
import {
  isOpen,
  type Fulfillment,
  type Order,
  type OrderStatus,
  type PaymentState,
} from "../order-shape";
import type { DraftItem } from "../pricing";

/*
 * Orders, over server functions.
 *
 * Note what `placeOrder` does NOT do: it sends no prices. The database
 * re-prices every line in the `validate_order` trigger, so there is nothing
 * to tamper with — this is the one backend where the order total was never
 * the client's to decide.
 *
 * `getOrder` ignores the userId it is handed and lets the server scope the
 * query to whoever owns the cookie. Taking an id from the caller here would
 * be exactly the parameter worth attacking.
 */

export async function placeOrder(input: {
  userId: string;
  items: DraftItem[];
  fulfillment: Fulfillment;
  address?: string;
  note?: string;
}): Promise<Order> {
  const order = await fnPlaceOrder({
    data: {
      items: input.items.map((item) => ({
        productId: item.productId,
        qty: item.qty,
        ...(item.choice ? { weight: item.choice.weight, grind: item.choice.grind } : {}),
      })),
      fulfillment: input.fulfillment,
      ...(input.address ? { address: input.address } : {}),
      ...(input.note ? { note: input.note } : {}),
    },
  });
  return order as Order;
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await fnSetOrderStatus({ data: { id, status } });
}

export async function listOrders(_userId: string): Promise<Order[]> {
  return (await fnMyOrders()) as Order[];
}

export async function getOrder(_userId: string, id: string): Promise<Order | null> {
  return (await fnMyOrder({ data: { id } })) as Order | null;
}

export async function listAllOrders(): Promise<Order[]> {
  return (await fnAllOrders()) as Order[];
}

export async function listQueue(): Promise<Order[]> {
  return (await listAllOrders()).filter(isOpen).reverse();
}

export async function listClosed(): Promise<Order[]> {
  return (await listAllOrders()).filter((order) => !isOpen(order));
}

/* No push channel on Postgres-over-HTTP; the desk re-reads when it acts. */
export function watchOrders(): () => void {
  return () => {};
}

/* ---------------------------------------------------------------- receipts */

export async function uploadReceipt(
  orderId: string,
  dataUrl: string,
  name?: string,
): Promise<void> {
  await fnUploadReceipt({ data: { orderId, dataUrl, ...(name ? { name } : {}) } });
}

export async function getReceipt(
  orderId: string,
): Promise<{ dataUrl: string; type: string | null; name: string | null } | null> {
  return fnReceipt({ data: { orderId } });
}

export async function setPaymentState(
  orderId: string,
  state: PaymentState,
  note?: string,
): Promise<void> {
  await fnSetPaymentState({ data: { orderId, state, ...(note ? { note } : {}) } });
}

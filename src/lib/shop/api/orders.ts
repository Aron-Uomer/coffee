import * as local from "../orders";
import * as nn from "../neonclient/orders";
import {
  isOpen,
  orderCount,
  orderRef,
  type Fulfillment,
  type Order,
  type OrderItem,
  type OrderStatus,
} from "../order-shape";
import type { DraftItem } from "../pricing";
import { usingNeon } from "./backend";

/*
 * Orders, whichever backend is behind them.
 *
 * `watchOrders` is a no-op on Neon: Postgres over HTTP does not push, so the
 * pages that care re-read after they act instead of being told.
 */

export type { DraftItem, Fulfillment, Order, OrderItem, OrderStatus };
export { isOpen, orderCount, orderRef };
export { orderStatuses, fulfillments } from "../order-shape";

type PlaceInput = {
  userId: string;
  items: DraftItem[];
  fulfillment: Fulfillment;
  address?: string;
  note?: string;
};

export const placeOrder = (input: PlaceInput): Promise<Order> =>
  usingNeon ? nn.placeOrder(input) : Promise.resolve(local.placeOrder(input));

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  if (usingNeon) await nn.setOrderStatus(id, status);
  else local.setOrderStatus(id, status);
}

export const listOrders = (userId: string): Promise<Order[]> =>
  usingNeon ? nn.listOrders(userId) : Promise.resolve(local.listOrders(userId));

export const getOrder = (userId: string, id: string): Promise<Order | null> =>
  usingNeon ? nn.getOrder(userId, id) : Promise.resolve(local.getOrder(userId, id));

export const listAllOrders = (): Promise<Order[]> =>
  usingNeon ? nn.listAllOrders() : Promise.resolve(local.listAllOrders());

export const listQueue = (): Promise<Order[]> =>
  usingNeon ? nn.listQueue() : Promise.resolve(local.listQueue());

export const listClosed = (): Promise<Order[]> =>
  usingNeon ? nn.listClosed() : Promise.resolve(local.listClosed());

export const watchOrders = (listener: () => void): (() => void) =>
  usingNeon ? nn.watchOrders() : local.watchOrders(listener);

import { useCallback, useEffect, useState } from "react";

import { menu } from "@/lib/products";
import { listCustomers, type Customer } from "@/lib/shop/api/auth";
import { usingNeon } from "@/lib/shop/api/backend";
import { fullCatalogue, watchCatalogue } from "@/lib/shop/api/catalogue";
import {
  listMessages,
  listSubscribers,
  watchInbox,
  type Message,
  type Subscriber,
} from "@/lib/shop/api/inbox";
import { listAllOrders, watchOrders, type Order } from "@/lib/shop/api/orders";
import { apply, type Stocked } from "@/lib/shop/catalogue-shape";
import { fnDesk } from "@/lib/shop/neon/server";

/*
 * Everything the desk shows, in one read.
 *
 * The pages used to ask for orders, customers, messages, subscribers and the
 * catalogue separately, each behind its own admin check. At ~180ms per Neon
 * query that was roughly three seconds of waiting to draw a page holding a
 * few hundred rows.
 *
 * On Neon this is one server function whose queries run together, so a page
 * costs a single round trip. On the other backends the reads are local or
 * already streamed, so it fans out to the same calls as before — gathered
 * with `Promise.all` rather than one after another.
 *
 * One hook with the choice inside it, rather than two hooks and a branch:
 * `usingNeon` never changes at runtime, but a conditional hook call is a
 * trap for whoever edits this next.
 */

export type Desk = {
  orders: Order[];
  customers: Customer[];
  messages: Message[];
  subscribers: Subscriber[];
  catalogue: Stocked[];
  /** False until the first answer arrives, so a page can say so. */
  ready: boolean;
  /** Re-read, after the desk changes something. */
  refresh: () => void;
};

const written: Stocked[] = menu.map((product) => apply(product, undefined));

type Patch = { price: number | null; soldOut: boolean; hidden: boolean };

const stock = (rows: { id: string; price: number | null; soldOut: boolean; hidden: boolean }[]) => {
  const patches = new Map<string, Patch>(rows.map((row) => [row.id, row]));
  return menu.map((product) => {
    const row = patches.get(product.id);
    return apply(product, {
      ...(row?.price != null ? { price: row.price } : {}),
      ...(row?.soldOut ? { soldOut: true } : {}),
      ...(row?.hidden ? { hidden: true } : {}),
    });
  });
};

export function useDesk(): Desk {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [catalogue, setCatalogue] = useState<Stocked[]>(written);
  const [ready, setReady] = useState(false);

  const read = useCallback(async () => {
    if (usingNeon) {
      const next = await fnDesk();
      return {
        orders: next.orders as Order[],
        customers: next.customers,
        messages: next.messages,
        subscribers: next.subscribers,
        catalogue: stock(next.catalogue),
      };
    }
    const [o, c, m, s, cat] = await Promise.all([
      listAllOrders(),
      listCustomers(),
      listMessages(),
      listSubscribers(),
      fullCatalogue(),
    ]);
    return { orders: o, customers: c, messages: m, subscribers: s, catalogue: cat };
  }, []);

  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    void read().then(
      (next) => {
        if (cancelled) return;
        setOrders(next.orders);
        setCustomers(next.customers);
        setMessages(next.messages);
        setSubscribers(next.subscribers);
        setCatalogue(next.catalogue);
        setReady(true);
      },
      (error: Error) => {
        if (cancelled) return;
        console.warn("[ambra] desk read failed:", error.message);
        setReady(true);
      },
    );

    /* The backends that do push still push; Neon's watchers are no-ops. */
    const stops = [watchOrders(refresh), watchInbox(refresh), watchCatalogue(refresh)];
    return () => {
      cancelled = true;
      stops.forEach((stop) => stop());
    };
  }, [read, refresh, tick]);

  return { orders, customers, messages, subscribers, catalogue, ready, refresh };
}

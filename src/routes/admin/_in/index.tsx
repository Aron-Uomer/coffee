import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { StatusChip } from "@/components/admin/bits";
import { isWithinDays, sumTotals, when } from "@/components/admin/format";
import { useDesk } from "@/components/admin/desk";
import { AdminShell, Empty, Panel, Stat } from "@/components/admin/shell";
import { isPending } from "@/lib/order-status";
import { formatPrice } from "@/lib/products";
import { orderCount, orderRef } from "@/lib/shop/api/orders";

/*
 * The overview.
 *
 * Every figure here is counted from the stored records — there is no sample
 * data and nothing is estimated. On a shop that has taken no orders yet it
 * reads zero, which is the honest answer and also the first thing a new
 * operator should see.
 */

export const Route = createFileRoute("/admin/_in/")({
  head: () => ({
    meta: [{ title: "Overview — Ambra desk" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: Overview,
});

function Overview() {
  const { admin } = Route.useRouteContext();
  // One read for the whole page: five separate ones cost five round trips.
  const { orders, customers, messages, subscribers, catalogue } = useDesk();

  const figures = useMemo(() => {
    const live = orders.filter((order) => order.status !== "cancelled");
    const open = orders.filter((order) => isPending(order.status));
    const week = live.filter((order) => isWithinDays(order.createdAt, 7));

    // Bags per coffee, so "top" means what sold, not what we like.
    const bags = new Map<string, { name: string; qty: number; value: number }>();
    for (const order of live) {
      for (const item of order.items) {
        const row = bags.get(item.productId) ?? { name: item.name, qty: 0, value: 0 };
        row.qty += item.qty;
        row.value += item.price * item.qty;
        bags.set(item.productId, row);
      }
    }

    return {
      open,
      week,
      taken: sumTotals(orders),
      takenWeek: sumTotals(week),
      bagsOut: live.reduce((sum, order) => sum + orderCount(order), 0),
      top: [...bags.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      soldOut: catalogue.filter((p) => p.soldOut),
      unlisted: catalogue.filter((p) => p.hidden),
      repriced: catalogue.filter((p) => p.repriced),
    };
  }, [orders, catalogue]);

  if (!admin) return null;

  const recent = orders.slice(0, 6);

  return (
    <AdminShell
      admin={admin}
      title={`Morning, ${admin.displayName.split(" ")[0]}`}
      lead="Everything on this page is counted from the orders actually stored in this browser."
      actions={
        <Link to="/admin/orders" className="admin-btn" data-kind="primary">
          Go to orders
        </Link>
      }
    >
      <div className="admin-stats">
        <Stat
          label="Open orders"
          value={figures.open.length}
          note={figures.open.length === 0 ? "Nothing to roast" : "Waiting on the roastery"}
        />
        <Stat
          label="Taken, all time"
          value={formatPrice(figures.taken)}
          note="Cancellations excluded"
        />
        <Stat
          label="Last 7 days"
          value={formatPrice(figures.takenWeek)}
          note={`${figures.week.length} order${figures.week.length === 1 ? "" : "s"}`}
        />
        <Stat
          label="Bags sold"
          value={figures.bagsOut}
          note={`${customers.length} account${customers.length === 1 ? "" : "s"}`}
        />
      </div>

      <div className="admin-cols">
        <Panel
          title="Recent orders"
          action={
            <Link to="/admin/orders" className="admin-btn" data-kind="quiet">
              All orders
            </Link>
          }
        >
          {recent.length === 0 ? (
            <Empty>No orders yet. They will appear here the moment one is placed.</Empty>
          ) : (
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Status</th>
                    <th>When</th>
                    <th className="admin-num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <span className="admin-strong">{orderRef(order.id)}</span>
                        <span className="admin-sub">
                          {orderCount(order)} bag{orderCount(order) === 1 ? "" : "s"} ·{" "}
                          {order.fulfillment === "delivery" ? "post" : "collect"}
                        </span>
                      </td>
                      <td>
                        <StatusChip status={order.status} />
                      </td>
                      <td>{when(order.createdAt)}</td>
                      <td className="admin-num">{formatPrice(order.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Best sellers"
          action={
            <Link to="/admin/coffee" className="admin-btn" data-kind="quiet">
              Edit the coffee
            </Link>
          }
        >
          {figures.top.length === 0 ? (
            <Empty>Nothing has sold yet.</Empty>
          ) : (
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Coffee</th>
                    <th className="admin-num">Bags</th>
                    <th className="admin-num">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {figures.top.map((row) => (
                    <tr key={row.name}>
                      <td className="admin-strong">{row.name}</td>
                      <td className="admin-num">{row.qty}</td>
                      <td className="admin-num">{formatPrice(row.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <div className="admin-cols">
        <Panel
          title="The catalogue"
          action={
            <Link to="/admin/coffee" className="admin-btn" data-kind="quiet">
              Open
            </Link>
          }
        >
          <div className="admin-stats" style={{ padding: "16px" }}>
            <Stat label="Listed" value={catalogue.length - figures.unlisted.length} />
            <Stat
              label="Sold out"
              value={figures.soldOut.length}
              note={figures.soldOut.map((p) => p.name).join(", ") || "None"}
            />
            <Stat
              label="Unlisted"
              value={figures.unlisted.length}
              note={figures.unlisted.map((p) => p.name).join(", ") || "None"}
            />
            <Stat
              label="Repriced"
              value={figures.repriced.length}
              note={
                figures.repriced.length === 0
                  ? "All at the written price"
                  : "Changed from products.ts"
              }
            />
          </div>
        </Panel>

        <Panel
          title="Inbox"
          action={
            <Link to="/admin/inbox" className="admin-btn" data-kind="quiet">
              Open
            </Link>
          }
        >
          <div className="admin-stats" style={{ padding: "16px" }}>
            <Stat label="Messages" value={messages.length} note="From the contact form" />
            <Stat label="Email list" value={subscribers.length} note="People who signed up" />
          </div>
        </Panel>
      </div>
    </AdminShell>
  );
}

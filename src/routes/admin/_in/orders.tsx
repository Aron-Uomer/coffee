import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { StatusChip } from "@/components/admin/bits";
import { ReceiptReview } from "@/components/admin/receipt-review";
import { sumTotals, when } from "@/components/admin/format";
import { useDesk } from "@/components/admin/desk";
import { AdminShell, Empty, Panel, Stat } from "@/components/admin/shell";
import { isPending } from "@/lib/order-status";
import { formatPrice } from "@/lib/products";
import {
  canTakeReceipts,
  orderCount,
  orderRef,
  paymentLabel,
  setOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/shop/api/orders";

/*
 * The order book, and the only place an order's status changes.
 *
 * A customer's tracking page shows real progress because of this screen —
 * nothing advances on a timer. The one-step-at-a-time buttons keep the
 * history honest: every move is stamped and kept on the order.
 */

export const Route = createFileRoute("/admin/_in/orders")({
  head: () => ({
    meta: [{ title: "Orders — Ambra desk" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: Orders,
});

/** The one move that makes sense next, so the book cannot skip a step. */
const next: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  placed: { to: "roasting", label: "Start roasting" },
  roasting: { to: "shipped", label: "Mark sent" },
  shipped: { to: "completed", label: "Mark done" },
};

type Show = "open" | "done" | "all";

/* Async on every backend now, so it is awaited and the book re-read — a
   fire-and-forget call left the row showing its old status until a reload. */
async function move(id: string, status: OrderStatus, note: string, after: () => void) {
  try {
    await setOrderStatus(id, status);
    toast.success(note);
    after();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Could not update that order.");
  }
}

/** Payment is its own axis: paid-and-unroasted is a normal state. */
function PaymentCell({ order, onOpen }: { order: Order; onOpen: () => void }) {
  if (!canTakeReceipts) return <span className="admin-sub">—</span>;
  const tone =
    order.paymentState === "verified"
      ? "done"
      : order.paymentState === "submitted"
        ? "open"
        : order.paymentState === "rejected"
          ? "off"
          : "work";
  return (
    <>
      <span className="admin-chip" data-tone={tone}>
        {paymentLabel[order.paymentState]}
      </span>
      {order.hasReceipt && (
        <button type="button" className="admin-btn" data-kind="quiet" onClick={onOpen}>
          See the receipt
        </button>
      )}
      {order.paymentNote && <span className="admin-sub">“{order.paymentNote}”</span>}
    </>
  );
}

function OrderRow({
  order,
  after,
  onReview,
}: {
  order: Order;
  after: () => void;
  onReview: (order: Order) => void;
}) {
  const step = next[order.status];
  const bags = orderCount(order);

  return (
    <tr>
      <td>
        <span className="admin-strong">{orderRef(order.id)}</span>
        <span className="admin-sub">
          {bags} bag{bags === 1 ? "" : "s"} ·{" "}
          {order.fulfillment === "delivery"
            ? `post to ${order.address}`
            : "collect at the roastery"}
        </span>
      </td>

      <td>
        {order.items.map((item, index) => (
          <span key={`${item.productId}-${index}`} style={{ display: "block" }}>
            {item.qty} × {item.name}
            {item.summary && (
              <span className="admin-sub" style={{ display: "inline" }}>
                {" "}
                — {item.summary}
              </span>
            )}
          </span>
        ))}
        {order.note && <span className="admin-sub">Note: {order.note}</span>}
      </td>

      <td>
        <StatusChip status={order.status} />
      </td>
      <td>
        <PaymentCell order={order} onOpen={() => onReview(order)} />
      </td>
      <td>{when(order.createdAt)}</td>
      <td className="admin-num">{formatPrice(order.total)}</td>

      <td>
        <div className="admin-btnrow">
          {step && (
            <button
              type="button"
              className="admin-btn"
              data-kind="primary"
              onClick={() =>
                void move(
                  order.id,
                  step.to,
                  `${orderRef(order.id)}: ${step.label.toLowerCase()}.`,
                  after,
                )
              }
            >
              {step.label}
            </button>
          )}
          {isPending(order.status) && (
            <button
              type="button"
              className="admin-btn"
              onClick={() =>
                void move(order.id, "cancelled", `${orderRef(order.id)} cancelled.`, after)
              }
            >
              Cancel
            </button>
          )}
          {!isPending(order.status) && <span className="admin-sub">Closed</span>}
        </div>
      </td>
    </tr>
  );
}

function Orders() {
  const { admin } = Route.useRouteContext();
  const { orders, refresh } = useDesk();
  const [show, setShow] = useState<Show>("open");
  const [reviewing, setReviewing] = useState<Order | null>(null);

  const open = useMemo(() => orders.filter((order) => isPending(order.status)), [orders]);
  const done = useMemo(() => orders.filter((order) => !isPending(order.status)), [orders]);
  const shown = show === "open" ? open : show === "done" ? done : orders;

  if (!admin) return null;

  const tabs: { id: Show; label: string }[] = [
    { id: "open", label: `Open (${open.length})` },
    { id: "done", label: `Closed (${done.length})` },
    { id: "all", label: `All (${orders.length})` },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Orders"
      lead="Moving an order here is what the customer sees on their tracking page. Nothing advances on its own."
      actions={
        <div className="admin-btnrow">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="admin-btn"
              aria-pressed={show === tab.id}
              data-kind={show === tab.id ? "primary" : undefined}
              onClick={() => setShow(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="admin-stats">
        <Stat label="Open" value={open.length} />
        <Stat label="Closed" value={done.length} />
        <Stat label="Taken" value={formatPrice(sumTotals(orders))} note="Cancellations excluded" />
      </div>

      <Panel
        title={
          show === "open" ? "Waiting on the roastery" : show === "done" ? "Finished" : "Every order"
        }
      >
        {shown.length === 0 ? (
          <Empty>
            {show === "open"
              ? "Nothing waiting. The roaster is cold."
              : show === "done"
                ? "Nothing has been finished yet."
                : "No orders yet."}
          </Empty>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Bags</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Placed</th>
                  <th className="admin-num">Total</th>
                  <th>Move it on</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((order) => (
                  <OrderRow key={order.id} order={order} after={refresh} onReview={setReviewing} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ReceiptReview order={reviewing} onClose={() => setReviewing(null)} onDone={refresh} />
    </AdminShell>
  );
}

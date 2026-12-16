import { AppShell } from "@/components/kit/app-shell";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { orderOptions, useOrdersSync } from "@/lib/account-queries";
import { orderStep, statusLabel } from "@/lib/order-status";
import { orderRef } from "@/lib/shop/api/orders";
import { formatPrice } from "@/lib/products";
import { OrderTracker } from "@/components/site/order-tracker";
import { ReceiptUpload } from "@/components/site/receipt-upload";

export const Route = createFileRoute("/_authenticated/orders/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(orderOptions(params.id)),
  head: () => ({
    meta: [
      { title: "Track your order | Ambra Coffee" },
      {
        name: "description",
        content: "Follow your Ambra Coffee order from the counter to your hands.",
      },
      { property: "og:title", content: "Track your order | Ambra Coffee" },
      { property: "og:description", content: "Follow your coffee order live." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { id } = Route.useParams();
  const { data: order } = useSuspenseQuery(orderOptions(id));
  const queryClient = useQueryClient();
  useOrdersSync();

  if (!order) {
    return (
      <AppShell width="48rem">
        <h1 className="font-display text-3xl text-foreground">We couldn't find that order</h1>
        <p className="mt-3 text-sm text-muted-foreground">It may belong to another account.</p>
        <Link
          to="/account"
          className="mt-6 inline-block font-bold text-terracotta-deep underline underline-offset-4"
        >
          Back to your account
        </Link>
      </AppShell>
    );
  }

  const step = orderStep(order.status);
  const lastUpdate = order.updates.at(-1);

  return (
    <AppShell width="48rem">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
        Order {orderRef(order.id)}
      </p>
      <h1 className="mt-2 font-display text-4xl tracking-tight text-foreground sm:text-5xl">
        {statusLabel(order.status, order.fulfillment, step)}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Placed {new Date(order.createdAt).toLocaleString()} ·{" "}
        {order.fulfillment === "delivery"
          ? `Posting to ${order.address}`
          : "Collect at the roastery"}
      </p>

      {order.status === "cancelled" ? (
        <p className="mt-8 rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground">
          The roastery cancelled this order. Nothing was charged.
        </p>
      ) : (
        <>
          <div className="mt-10 border-y border-border py-8">
            <OrderTracker step={step} fulfillment={order.fulfillment} />
          </div>
          {lastUpdate && (
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Updated {new Date(lastUpdate.at).toLocaleTimeString()} · the roastery sets this, so
              the page keeps itself current
            </p>
          )}
        </>
      )}

      {/* Pay by uploading a receipt. Nothing here takes a payment. */}
      {order.status !== "cancelled" && (
        <div className="mt-6">
          <ReceiptUpload
            order={order}
            onUploaded={() => void queryClient.invalidateQueries({ queryKey: ["order", id] })}
          />
        </div>
      )}

      <ul className="mt-6 divide-y divide-border rounded-4xl border border-border bg-card px-6">
        {order.items.map((item, index) => (
          <li
            key={`${item.productId}-${index}`}
            className="flex items-start justify-between gap-4 py-4 text-sm"
          >
            <span className="min-w-0 text-foreground">
              {item.qty} × {item.name}
              {item.summary && (
                <span className="mt-0.5 block text-xs text-muted-foreground">{item.summary}</span>
              )}
            </span>
            <span className="shrink-0 font-semibold">{formatPrice(item.price * item.qty)}</span>
          </li>
        ))}
        <li className="flex justify-between py-4">
          <span className="font-bold">Total</span>
          <span className="font-display text-lg text-terracotta-deep">
            {formatPrice(order.total)}
          </span>
        </li>
      </ul>

      {order.note && (
        <p className="mt-4 rounded-2xl bg-secondary px-5 py-4 text-sm text-foreground">
          <span className="font-semibold">Your note:</span> {order.note}
        </p>
      )}

      <Link to="/coffee" className="btn btn--primary">
        Buy more coffee
      </Link>
    </AppShell>
  );
}

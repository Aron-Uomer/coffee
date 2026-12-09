import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/kit/app-shell";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cart, cartDrafts, cartTotal, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/products";
import { readProfile } from "@/lib/shop/api/auth";
import { placeOrder, type Fulfillment } from "@/lib/shop/api/orders";
import { useSession } from "@/hooks/use-session";
import { TelebirrDialog } from "@/components/site/telebirr";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your order | Ambra Coffee" },
      {
        name: "description",
        content: "Review your Ambra Coffee order and choose pickup or delivery.",
      },
      { property: "og:title", content: "Your order | Ambra Coffee" },
      { property: "og:description", content: "Review your order and send it to the counter." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const items = useCart();
  const { user } = useSession();
  const navigate = useNavigate();
  const [fulfillment, setFulfillment] = useState<Fulfillment>("pickup");
  /*
   * How they say they will pay. Simulated: see components/site/telebirr.tsx.
   * Nothing is charged and nothing about it is stored — the order is written
   * exactly as it was before this existed.
   */
  const [pay, setPay] = useState<"telebirr" | "collection">("telebirr");
  const [payingNow, setPayingNow] = useState(false);
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const total = cartTotal(items);

  // Save a signed-in customer retyping the address they already gave us.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void readProfile().then((profile) => {
      if (!cancelled && profile?.address) {
        setAddress((current) => current || profile.address);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  /* The button either opens the simulated payment or places the order. */
  async function submit() {
    if (busy || items.length === 0) return;
    if (!user) {
      await navigate({ to: "/auth", search: { redirect: "/cart" } });
      return;
    }
    if (pay === "telebirr") {
      setPayingNow(true);
      return;
    }
    await place();
  }

  async function place(reference?: string) {
    // `submit` has already sent anyone signed out to /auth; this keeps the
    // compiler happy and guards the telebirr callback, which lands later.
    if (!user) return;
    setPayingNow(false);
    setBusy(true);
    try {
      const order = await placeOrder({
        userId: user.id,
        items: cartDrafts(items),
        fulfillment,
        address,
        note,
      });
      cart.clear();
      toast.success(reference ? `Paid with telebirr · ${reference}` : "Order sent to the roastery");
      await navigate({ to: "/orders/$id", params: { id: order.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place your order");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <h1 className="font-display text-5xl tracking-tight text-foreground sm:text-6xl">
        Your order
      </h1>

      {items.length === 0 ? (
        <div className="mt-10 rounded-4xl border border-border bg-card p-10 text-center">
          <ShoppingBag className="mx-auto size-8 text-terracotta" />
          <p className="mt-4 text-muted-foreground">Nothing here yet.</p>
          <Link to="/coffee" className="btn btn--primary">
            Browse the coffee
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
          <ul className="divide-y divide-border rounded-4xl border border-border bg-card px-6">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-5">
                <div className="hidden size-16 shrink-0 place-items-center rounded-2xl bg-secondary sm:grid">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      width={564}
                      height={564}
                      loading="lazy"
                      decoding="async"
                      className="w-12"
                    />
                  ) : (
                    <span className="font-display text-lg text-terracotta-deep">
                      {item.name[0]}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-foreground">{item.name}</p>
                  {item.summary && (
                    <p className="mt-0.5 break-words text-xs text-muted-foreground">
                      {item.summary}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatPrice(item.price)} a bag
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 rounded-full border border-border p-1">
                  <Button
                    variant="bare"
                    size="bare"
                    aria-label={`One fewer ${item.name}`}
                    onClick={() => cart.setQty(item.id, item.qty - 1)}
                    className="grid size-8 place-items-center rounded-full hover:bg-secondary"
                  >
                    <Minus className="size-3.5" />
                  </Button>
                  <span className="w-5 text-center text-sm font-bold">{item.qty}</span>
                  <Button
                    variant="bare"
                    size="bare"
                    aria-label={`One more ${item.name}`}
                    onClick={() => cart.setQty(item.id, item.qty + 1)}
                    className="grid size-8 place-items-center rounded-full hover:bg-secondary"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>
                <Button
                  variant="bare"
                  size="bare"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => cart.remove(item.id)}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>

          <aside className="rounded-4xl bg-primary p-7 text-primary-foreground">
            <h2 className="mb-4 font-display text-xl">How should it reach you?</h2>
            <div className="grid grid-cols-2 rounded-full bg-primary-foreground/10 p-1">
              {(["pickup", "delivery"] as const).map((option) => (
                <Button
                  variant="bare"
                  size="bare"
                  key={option}
                  aria-pressed={fulfillment === option}
                  onClick={() => setFulfillment(option)}
                  className={`rounded-full py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                    fulfillment === option ? "bg-cream text-primary" : "text-primary-foreground/70"
                  }`}
                >
                  {option === "pickup" ? "Collect" : "Post it"}
                </Button>
              ))}
            </div>

            {fulfillment === "delivery" && (
              <>
                <label
                  htmlFor="delivery-address"
                  className="mt-4 block text-[11px] font-bold uppercase tracking-[0.14em] text-primary-foreground/70"
                >
                  Postal address
                </label>
                <input
                  id="delivery-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={1000}
                  placeholder="Where we should post it"
                  className="mt-1.5 w-full rounded-2xl bg-primary-foreground/10 px-4 py-3 text-sm outline-none placeholder:text-primary-foreground/50"
                />
              </>
            )}

            <label
              htmlFor="order-note"
              className="mt-4 block text-[11px] font-bold uppercase tracking-[0.14em] text-primary-foreground/70"
            >
              Anything we should know?
            </label>
            <textarea
              id="order-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
              rows={2}
              placeholder="A gift note, a buzzer code…"
              className="mt-1.5 w-full resize-none rounded-2xl bg-primary-foreground/10 px-4 py-3 text-sm outline-none placeholder:text-primary-foreground/50"
            />

            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-foreground/70">
              How would you like to pay?
            </p>
            <div className="mt-1.5 grid grid-cols-2 rounded-full bg-primary-foreground/10 p-1">
              {(["telebirr", "collection"] as const).map((option) => (
                <Button
                  variant="bare"
                  size="bare"
                  key={option}
                  aria-pressed={pay === option}
                  onClick={() => setPay(option)}
                  className={`rounded-full py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                    pay === option ? "bg-cream text-primary" : "text-primary-foreground/70"
                  }`}
                >
                  {option === "telebirr" ? "telebirr" : "On collection"}
                </Button>
              ))}
            </div>

            <div className="mt-6 flex items-baseline justify-between border-t border-primary-foreground/15 pt-5">
              <span className="text-sm uppercase tracking-widest text-primary-foreground/70">
                Total
              </span>
              <span className="font-display text-3xl">{formatPrice(total)}</span>
            </div>

            <Button
              variant="bare"
              size="bare"
              onClick={submit}
              disabled={busy}
              className="btn btn--primary mt-6 w-full"
            >
              {busy
                ? "Sending"
                : !user
                  ? "Sign in to order"
                  : pay === "telebirr"
                    ? `Pay ${formatPrice(total)} with telebirr`
                    : "Place the order"}
            </Button>
            <p className="mt-3 text-center text-xs leading-relaxed text-primary-foreground/60">
              {pay === "telebirr"
                ? "The telebirr step is a demonstration — nothing is charged and no money moves."
                : "Pay at the roastery when you collect, or when the parcel is invoiced."}
            </p>
          </aside>

          {/* Simulated: nothing is charged, nothing about it is stored. */}
          <TelebirrDialog
            open={payingNow}
            amount={total}
            onCancel={() => setPayingNow(false)}
            onPaid={(reference) => void place(reference)}
          />
        </div>
      )}
    </AppShell>
  );
}

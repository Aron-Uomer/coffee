import { historyOptions, profileOptions, useOrdersSync } from "@/lib/account-queries";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/kit/app-shell";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, LogOut } from "lucide-react";
import { toast } from "sonner";

import { changePassword, saveProfile, signOut } from "@/lib/shop/api/auth";
import { orderCount, orderRef, type Order } from "@/lib/shop/api/orders";
import { isPending, orderStep, statusLabel } from "@/lib/order-status";
import { formatPrice } from "@/lib/products";

export const Route = createFileRoute("/_authenticated/account")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(profileOptions),
      context.queryClient.ensureQueryData(historyOptions),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Your account | Ambra Coffee Roasters" },
      { name: "description", content: "Your Ambra Coffee details and past orders." },
      { property: "og:title", content: "Your account | Ambra Coffee" },
      { property: "og:description", content: "Your details and order history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const field =
  "w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-terracotta";
const fieldLabel = "block text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground";

/** One order in a list: its reference, when it was placed, and where it is up to. */
function OrderRow({ order }: { order: Order }) {
  const count = orderCount(order);
  return (
    <li>
      <Link
        to="/orders/$id"
        params={{ id: order.id }}
        className="group grid grid-cols-[minmax(0,1fr)_auto_16px] items-center gap-3 rounded-2xl border border-border bg-card p-5 transition-transform duration-300 hover:-translate-y-0.5 hover:border-terracotta"
      >
        <div className="min-w-0">
          <p className="font-semibold">
            {orderRef(order.id)} · {count} bag{count === 1 ? "" : "s"}
          </p>
          <p className="text-xs text-muted-foreground">
            {new Date(order.createdAt).toLocaleString()}
          </p>
          <p className="mt-2 text-xs font-semibold text-terracotta-deep">
            {statusLabel(order.status, order.fulfillment, orderStep(order.status))}
          </p>
        </div>
        <span className="font-display text-sm text-terracotta-deep">
          {formatPrice(order.total)}
        </span>
        <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
      </Link>
    </li>
  );
}

function AccountPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useSuspenseQuery(profileOptions);
  const { data: orders } = useSuspenseQuery(historyOptions);
  useOrdersSync();

  const pending = orders.filter((order) => isPending(order.status));
  const past = orders.filter((order) => !isPending(order.status));

  const [form, setForm] = useState({ displayName: "", phone: "", address: "" });
  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ displayName: me.displayName, phone: me.phone, address: me.address });
  }, [me]);

  function saveDetails(e: FormEvent) {
    e.preventDefault();
    try {
      saveProfile(form);
      toast.success("Your details are saved");
      void qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function updatePassword(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await changePassword(passwords.current, passwords.next);
      setPasswords({ current: "", next: "" });
      toast.success("Your password is updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update your password");
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    await qc.cancelQueries();
    signOut();
    qc.clear();
    await navigate({ to: "/", replace: true });
    toast.success("Signed out");
  }

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
            Your account
          </p>
          <h1 className="mt-2 max-w-3xl break-words font-display text-4xl text-foreground sm:text-5xl">
            Hi, {me.displayName || "there"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{me.email}</p>
        </div>
        <Button variant="bare" size="bare" onClick={leave} className="btn btn--secondary">
          <LogOut className="size-4" />
          Sign out
        </Button>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-start">
        <div className="space-y-6">
          <form
            onSubmit={saveDetails}
            className="space-y-3 rounded-4xl border border-border bg-card p-7"
          >
            <h2 className="font-display text-xl">Your details</h2>
            <p className="text-sm text-muted-foreground">
              We put these on the parcel, and use them if we need to ask about an order.
            </p>
            <div className="space-y-1.5">
              <label className={fieldLabel} htmlFor="account-name">
                Name
              </label>
              <input
                id="account-name"
                className={field}
                autoComplete="name"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabel} htmlFor="account-phone">
                Phone
              </label>
              <input
                id="account-phone"
                className={field}
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabel} htmlFor="account-address">
                Delivery address
              </label>
              <input
                id="account-address"
                className={field}
                autoComplete="street-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <Button variant="bare" size="bare" className="btn btn--primary w-full">
              Save details
            </Button>
          </form>

          <form
            onSubmit={updatePassword}
            className="space-y-3 rounded-4xl border border-border bg-card p-7"
          >
            <h2 className="font-display text-xl">Password</h2>
            <div className="space-y-1.5">
              <label className={fieldLabel} htmlFor="current-password">
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                required
                autoComplete="current-password"
                className={field}
                value={passwords.current}
                onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className={fieldLabel} htmlFor="next-password">
                New password
              </label>
              <input
                id="next-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className={field}
                value={passwords.next}
                onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
              />
            </div>
            <Button
              variant="bare"
              size="bare"
              type="submit"
              disabled={busy}
              className="btn btn--secondary w-full"
            >
              {busy ? "Saving" : "Change password"}
            </Button>
          </form>
        </div>

        <section>
          <h2 className="mb-4 font-display text-xl">
            Pending orders{pending.length > 0 ? ` (${pending.length})` : ""}
          </h2>
          {pending.length === 0 ? (
            <p className="mb-10 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              Nothing on the roaster for you right now.
            </p>
          ) : (
            <ul className="mb-10 space-y-3">
              {pending.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}

          <h2 className="mb-4 font-display text-xl">Order history</h2>
          {past.length === 0 ? (
            <div className="rounded-4xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Nothing finished yet.{" "}
              <Link className="link" to="/coffee">
                Browse the coffee
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {past.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}

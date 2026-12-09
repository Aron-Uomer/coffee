import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useMemo, useState } from "react";

import { StatusChip } from "@/components/admin/bits";
import { counted, when } from "@/components/admin/format";
import { useDesk } from "@/components/admin/desk";
import { AdminShell, Empty, Panel, Stat } from "@/components/admin/shell";
import { formatPrice } from "@/lib/products";
import { orderCount, orderRef, type Order } from "@/lib/shop/api/orders";

/*
 * Who has bought something.
 *
 * Accounts joined to their orders, so a name can be looked up when somebody
 * calls about one. No password material reaches this page — `listCustomers`
 * leaves the salt and digest behind in the auth module.
 */

export const Route = createFileRoute("/admin/_in/customers")({
  head: () => ({
    meta: [{ title: "Customers — Ambra desk" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: Customers,
});

function Customers() {
  const { admin } = Route.useRouteContext();
  const { customers, orders } = useDesk();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const byUser = new Map<string, Order[]>();
    for (const order of orders) {
      byUser.set(order.userId, [...(byUser.get(order.userId) ?? []), order]);
    }
    const needle = query.trim().toLowerCase();
    return customers
      .map((customer) => {
        const theirs = byUser.get(customer.id) ?? [];
        const kept = theirs.filter(counted);
        return {
          ...customer,
          orders: theirs,
          spent: Math.round(kept.reduce((sum, o) => sum + o.total, 0) * 100) / 100,
          bags: kept.reduce((sum, o) => sum + orderCount(o), 0),
          last: theirs[0]?.createdAt ?? null,
        };
      })
      .filter(
        (row) =>
          !needle || `${row.displayName} ${row.email} ${row.phone}`.toLowerCase().includes(needle),
      );
  }, [customers, orders, query]);

  if (!admin) return null;

  const spending = rows.filter((row) => row.orders.length > 0);

  return (
    <AdminShell
      admin={admin}
      title="Customers"
      lead="Every account on this browser, with what it has bought. Passwords are not readable here or anywhere else."
    >
      <div className="admin-stats">
        <Stat label="Accounts" value={customers.length} />
        <Stat label="Have ordered" value={spending.length} />
        <Stat
          label="Average order"
          value={
            spending.length === 0
              ? "—"
              : formatPrice(
                  rows.reduce((sum, r) => sum + r.spent, 0) /
                    Math.max(
                      1,
                      rows.reduce((sum, r) => sum + r.orders.filter(counted).length, 0),
                    ),
                )
          }
        />
      </div>

      <Panel
        title="The roster"
        action={
          <>
            <label className="sr-only" htmlFor="customer-search">
              Search customers
            </label>
            <input
              id="customer-search"
              type="search"
              className="admin-input"
              style={{ minHeight: "34px", width: "min(260px, 48vw)" }}
              placeholder="Name, email or phone"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </>
        }
      >
        {rows.length === 0 ? (
          <Empty>
            {customers.length === 0
              ? "Nobody has made an account yet."
              : `Nobody matches “${query.trim()}”.`}
          </Empty>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Joined</th>
                  <th>Last order</th>
                  <th className="admin-num">Orders</th>
                  <th className="admin-num">Bags</th>
                  <th className="admin-num">Spent</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <Fragment key={row.id}>
                    <tr>
                      <td>
                        <span className="admin-strong">{row.displayName || "No name"}</span>
                        <span className="admin-sub">{row.email}</span>
                        {row.phone && <span className="admin-sub">{row.phone}</span>}
                      </td>
                      <td>{when(row.createdAt)}</td>
                      <td>{row.last ? when(row.last) : "—"}</td>
                      <td className="admin-num">{row.orders.length}</td>
                      <td className="admin-num">{row.bags}</td>
                      <td className="admin-num">{formatPrice(row.spent)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-btn"
                          data-kind="quiet"
                          disabled={row.orders.length === 0}
                          aria-expanded={open === row.id}
                          onClick={() => setOpen(open === row.id ? null : row.id)}
                        >
                          {open === row.id ? "Hide" : "Orders"}
                        </button>
                      </td>
                    </tr>

                    {open === row.id &&
                      row.orders.map((order) => (
                        <tr key={order.id}>
                          <td colSpan={7} style={{ background: "var(--bg)" }}>
                            <span className="admin-strong">{orderRef(order.id)}</span>{" "}
                            <StatusChip status={order.status} />
                            <span className="admin-sub">
                              {when(order.createdAt)} · {formatPrice(order.total)} ·{" "}
                              {order.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminShell>
  );
}

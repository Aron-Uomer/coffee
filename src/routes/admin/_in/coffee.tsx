import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useDesk } from "@/components/admin/desk";
import { AdminShell, Panel, Stat } from "@/components/admin/shell";
import { formatPrice } from "@/lib/products";
import { resetCatalogue, resetProduct, setOverride, type Stocked } from "@/lib/shop/api/catalogue";

/*
 * The catalogue.
 *
 * Only the three things that change week to week are editable here: the
 * price, whether a harvest has run out, and whether a coffee is listed. The
 * names, stories and photographs are the roastery's written copy and live in
 * `lib/products.ts`, where they can be read in one piece rather than typed
 * into a form a field at a time.
 *
 * Nothing here is cosmetic. A sold-out coffee is refused by the order layer,
 * not merely hidden: changing it is the same as taking it off the shelf.
 */

export const Route = createFileRoute("/admin/_in/coffee")({
  head: () => ({
    meta: [{ title: "Coffee — Ambra desk" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: CataloguePage,
});

/*
 * The price cell.
 *
 * A real form with a real Save, not a field that writes when you happen to
 * click elsewhere: an edit you can see is pending is an edit you cannot lose
 * by navigating away, and "did that save?" should never be a question. Save
 * only lights up once the number differs from the stored one. Escape puts it
 * back.
 */
function PriceCell({ product, after }: { product: Stocked; after: () => void }) {
  const [draft, setDraft] = useState(String(product.price));

  // Follow the stored price when it changes under us — another tab, or Reset.
  useEffect(() => setDraft(String(product.price)), [product.price]);

  const typed = Number(draft);
  const valid = Number.isFinite(typed) && typed > 0;
  const dirty = draft.trim() !== String(product.price);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!valid) {
      toast.error("A price has to be a number above zero.");
      return;
    }
    const rounded = Math.round(typed);
    try {
      await setOverride(product.id, { price: rounded });
      setDraft(String(rounded));
      toast.success(`${product.name} is now ${formatPrice(rounded)} for 250g.`);
      after();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save that price.");
    }
  }

  return (
    <form
      onSubmit={(event) => void save(event)}
      style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "flex-end" }}
    >
      <span className="admin-sub" style={{ marginTop: 0 }}>
        Br
      </span>
      <input
        className="admin-input"
        data-size="price"
        inputMode="numeric"
        aria-label={`250g price for ${product.name}, in birr`}
        aria-invalid={dirty && !valid}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setDraft(String(product.price));
        }}
      />
      <button
        type="submit"
        className="admin-btn"
        data-kind={dirty && valid ? "primary" : undefined}
        disabled={!dirty || !valid}
        style={{ minHeight: "36px", paddingInline: "10px" }}
      >
        Save
      </button>
    </form>
  );
}

function Row({ product, after }: { product: Stocked; after: () => void }) {
  const changed = product.repriced || product.soldOut || product.hidden;

  async function toggle(field: "soldOut" | "hidden", value: boolean, said: string) {
    try {
      await setOverride(product.id, { [field]: value });
      toast.success(said);
      after();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change that.");
    }
  }

  return (
    <tr>
      <td>
        <span className="admin-strong">{product.name}</span>
        <span className="admin-sub">
          {product.region} · {product.process} · {product.roast.toLowerCase()} roast
        </span>
      </td>

      <td className="admin-num">
        <PriceCell product={product} after={after} />
        {product.repriced && (
          <span className="admin-sub">was {formatPrice(product.listedPrice)}</span>
        )}
      </td>

      <td>
        {product.hidden ? (
          <span className="admin-chip" data-tone="off">
            Unlisted
          </span>
        ) : product.soldOut ? (
          <span className="admin-chip" data-tone="work">
            Sold out
          </span>
        ) : (
          <span className="admin-chip" data-tone="open">
            On sale
          </span>
        )}
      </td>

      <td>
        <div className="admin-btnrow">
          <button
            type="button"
            className="admin-btn"
            aria-pressed={product.soldOut}
            onClick={() =>
              void toggle(
                "soldOut",
                !product.soldOut,
                product.soldOut
                  ? `${product.name} is back on sale.`
                  : `${product.name} is marked sold out.`,
              )
            }
          >
            {product.soldOut ? "Back in stock" : "Sold out"}
          </button>

          <button
            type="button"
            className="admin-btn"
            aria-pressed={product.hidden}
            onClick={() =>
              void toggle(
                "hidden",
                !product.hidden,
                product.hidden
                  ? `${product.name} is listed again.`
                  : `${product.name} is off the shop.`,
              )
            }
          >
            {product.hidden ? "List it" : "Unlist"}
          </button>

          <button
            type="button"
            className="admin-btn"
            data-kind="quiet"
            disabled={!changed}
            onClick={() => {
              void resetProduct(product.id).then(() => {
                toast.success(`${product.name} is back to the written catalogue.`);
                after();
              });
            }}
          >
            Reset
          </button>
        </div>
      </td>
    </tr>
  );
}

function CataloguePage() {
  const { admin } = Route.useRouteContext();
  const { catalogue, refresh } = useDesk();
  if (!admin) return null;

  const soldOut = catalogue.filter((p) => p.soldOut).length;
  const unlisted = catalogue.filter((p) => p.hidden).length;
  // Counted from the list we already have rather than asking the backend
  // again: `useFullCatalogue` has just told us the state of every coffee, and
  // a second read could disagree with what is on screen.
  const changed = catalogue.filter((p) => p.repriced || p.soldOut || p.hidden).length;

  return (
    <AdminShell
      admin={admin}
      title="Coffee"
      lead="Price, stock and whether a coffee is listed. A change here is live in the shop at once, and the order layer honours it — a sold-out bag is refused at checkout, not just hidden."
      actions={
        <button
          type="button"
          className="admin-btn"
          disabled={changed === 0}
          onClick={() => {
            void resetCatalogue().then(() => {
              toast.success("Every coffee is back to the written catalogue.");
              refresh();
            });
          }}
        >
          Reset all {changed > 0 && `(${changed})`}
        </button>
      }
    >
      <div className="admin-stats">
        <Stat label="On sale" value={catalogue.length - unlisted - soldOut} />
        <Stat label="Sold out" value={soldOut} note="Listed, cannot be bought" />
        <Stat label="Unlisted" value={unlisted} note="Off the shop; its page says so" />
        <Stat label="Changed" value={changed} note="Differs from products.ts" />
      </div>

      <Panel title="Every coffee">
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Coffee</th>
                <th className="admin-num">250g price</th>
                <th>State</th>
                <th>Change it</th>
              </tr>
            </thead>
            <tbody>
              {catalogue.map((product) => (
                <Row key={product.id} product={product} after={refresh} />
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="admin-note">
        The 500g and 1kg bags are the 250g price plus a fixed amount, so changing a price here moves
        all three. Names, stories and photographs are written in <code>lib/products.ts</code>.
      </p>
    </AdminShell>
  );
}

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { CoffeeCard } from "@/components/site/product-card";
import { categories, type Category, type Product } from "@/lib/products";
import { useShopCatalogue } from "@/lib/shop/api/catalogue";

/*
 * The shop: every coffee, filtered by kind and searchable by name, region or
 * tasting note — which is how people actually look for a coffee.
 */

type Filter = Category | "all";

const matches = (product: Product, query: string) => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [product.name, product.region, product.process, product.roast, ...product.notes]
    .join(" ")
    .toLowerCase()
    .includes(needle);
};

export function ShopGrid({ initial = "all" }: { initial?: Filter }) {
  const [filter, setFilter] = useState<Filter>(initial);
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const listed = useShopCatalogue();

  const shown = useMemo(
    () =>
      listed.filter(
        (product) => (filter === "all" || product.category === filter) && matches(product, query),
      ),
    [listed, filter, query],
  );

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "All coffee" },
    ...categories.map((c) => ({ id: c.id as Filter, label: c.label })),
  ];

  return (
    <>
      <div className="grid grid--top" style={{ marginBottom: "32px", rowGap: "16px" }}>
        <div className="span-6" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className="shop-tab"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="span-6"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            border: "1px solid var(--line-strong)",
            paddingInline: "12px",
          }}
        >
          <Search className="size-4 shrink-0 opacity-60" aria-hidden="true" />
          <label htmlFor="shop-search" className="sr-only">
            Search the coffee
          </label>
          <input
            id="shop-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Yirgacheffe, natural, blueberry…"
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: "46px",
              background: "transparent",
              border: 0,
              outline: "none",
              font: "400 16px/1.4 var(--font-text)",
              color: "var(--ink)",
            }}
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <p style={{ paddingBlock: "48px" }}>
          Nothing matches “{query.trim()}”.{" "}
          <button
            type="button"
            className="link"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            Show every coffee
          </button>
        </p>
      ) : (
        <div className="grid">
          {shown.map((product) => (
            <CoffeeCard
              key={product.id}
              product={product}
              soldOut={product.soldOut}
              onAdded={setAdded}
            />
          ))}
        </div>
      )}

      <p className="t-small muted" role="status" style={{ marginTop: "16px" }}>
        {added ? `${added} is in your basket.` : ""}
      </p>
    </>
  );
}

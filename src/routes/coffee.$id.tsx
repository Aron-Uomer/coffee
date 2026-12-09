import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { KitPage } from "@/components/kit/page";
import { AddToOrder } from "@/components/site/add-to-order";
import { CoffeeCard } from "@/components/site/product-card";
import { formatPrice, weightOptions } from "@/lib/products";
import { catalogueProduct, useShopCatalogue, type Stocked } from "@/lib/shop/api/catalogue";

/*
 * One coffee's own page: the bag, where it is from, how it was processed and
 * what it tastes of, then the rest of the range.
 */

export const Route = createFileRoute("/coffee/$id")({
  loader: async ({ params }) => {
    // Unlisted is unlisted: a coffee the roastery has taken down has no page,
    // not a page with the button removed.
    const product = await catalogueProduct(params.id);
    if (!product || product.hidden) throw notFound();
    return product;
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.name}: ${loaderData.region} — Ambra Coffee Roasters`
      : "Coffee — Ambra Coffee Roasters";
    const description = loaderData
      ? `${loaderData.desc} ${loaderData.process} ${loaderData.roast.toLowerCase()} roast, ${loaderData.notes.join(", ").toLowerCase()}.`
      : "";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: CoffeePage,
});

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <li>
      <span>{label}</span>
      <span>{value}</span>
    </li>
  );
}

/** A coffee the roastery has taken off the shop since this page was served. */
function Unlisted({
  name,
  others,
  onAdded,
}: {
  name: string;
  others: Stocked[];
  onAdded: (name: string) => void;
}) {
  return (
    <KitPage
      close={{
        heading: "Roasted the week you order it",
        line: "Posted the next working day, or set aside to collect at the roastery.",
      }}
    >
      <section className="section" id="top" aria-labelledby="gone-h">
        <div className="wrap">
          <h1
            id="gone-h"
            style={{
              font: "400 clamp(32px, 2.4vw + 24px, 48px)/1.08 var(--font-display)",
              letterSpacing: "-0.03em",
            }}
          >
            We no longer sell {name}
          </h1>
          <p className="t-lead" style={{ marginTop: "16px", maxWidth: "52ch" }}>
            It has come off the list. Here is the rest of what we are roasting.
          </p>
          <div className="btn-row" style={{ marginTop: "24px" }}>
            <Link className="btn btn--primary" to="/coffee">
              See the coffee
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="more" aria-labelledby="more-h" style={{ "--h": 2 } as never}>
        <div className="wrap">
          <div className="section-head">
            <h2 id="more-h">Still on the shelf</h2>
          </div>
          <div className="grid">
            {others.map((other) => (
              <CoffeeCard
                key={other.id}
                product={other}
                soldOut={other.soldOut}
                onAdded={onAdded}
              />
            ))}
          </div>
        </div>
      </section>
    </KitPage>
  );
}

function CoffeePage() {
  const loaded = Route.useLoaderData();
  const [added, setAdded] = useState<string | null>(null);
  const listed = useShopCatalogue();

  /*
   * The loader's answer came from the server, which has no storage and so
   * cannot know what the roastery has changed. Once the browser has read its
   * own catalogue, that is the one to believe.
   *
   * A coffee the roastery has unlisted is missing from `listed` entirely. The
   * page was already served before we could know that, so rather than a 404
   * after the fact it says plainly that we no longer sell it — and offers the
   * rest of the range, which is what the visitor actually wants.
   */
  const live = listed.find((p) => p.id === loaded.id);
  const others = listed.filter((p) => p.id !== loaded.id).slice(0, 4);

  if (!live) return <Unlisted name={loaded.name} others={others} onAdded={setAdded} />;

  const product = live;

  return (
    <KitPage
      close={{
        heading: "Roasted the week you order it",
        line: "Posted the next working day, or set aside to collect at the roastery.",
      }}
    >
      <section className="section" id="top" aria-labelledby="coffee-h">
        <div className="wrap">
          <p className="t-label muted" style={{ marginBottom: "16px" }}>
            <Link className="link" to="/coffee">
              All coffee
            </Link>
          </p>

          <div className="grid grid--top">
            <div className="span-6">
              {product.image && (
                <img
                  src={product.image}
                  {...(product.imageSrcSet ? { srcSet: product.imageSrcSet } : {})}
                  sizes="(max-width: 1023px) 100vw, 564px"
                  width={564}
                  height={705}
                  alt={product.name}
                  fetchPriority="high"
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              )}
            </div>

            <div className="span-6">
              <h1
                id="coffee-h"
                style={{
                  font: "400 clamp(32px, 2.4vw + 24px, 48px)/1.08 var(--font-display)",
                  letterSpacing: "-0.03em",
                }}
              >
                {product.name}
              </h1>
              <p className="t-lead" style={{ marginTop: "16px" }}>
                {product.desc}
              </p>

              <p style={{ marginTop: "24px", font: "400 20px/1.4 var(--font-display)" }}>
                <span data-assumed>{formatPrice(product.price)}</span>{" "}
                <span className="t-small muted">for 250g</span>
              </p>

              {product.soldOut ? (
                <p className="sold-out-note" style={{ marginTop: "24px" }}>
                  Sold out — the next harvest is on its way
                </p>
              ) : (
                <>
                  <div className="btn-row" style={{ marginTop: "24px" }}>
                    <AddToOrder
                      product={product}
                      className="btn btn--primary"
                      label="Add to basket"
                      onAdded={setAdded}
                    />
                  </div>
                  <p className="t-small muted" role="status" style={{ marginTop: "12px" }}>
                    {added ? `${added} is in your basket.` : "Choose the bag and the grind next."}
                  </p>
                </>
              )}

              <ul className="visit__rows" style={{ marginTop: "24px" }}>
                <Fact label="Region" value={product.region} />
                <Fact label="Process" value={product.process} />
                <Fact label="Roast" value={`${product.roast}`} />
                <Fact label="Altitude" value={product.altitude} />
                <Fact label="Tastes of" value={product.notes.join(", ")} />
                <Fact label="Bags" value={weightOptions.map((w) => w.label).join(", ")} />
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section split-stack" id="about" aria-labelledby="about-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="about-h">About this coffee</h2>
            <p>{product.story}</p>
          </div>
        </div>
      </section>

      <section className="section" id="more" aria-labelledby="more-h" style={{ "--h": 2 } as never}>
        <div className="wrap">
          <div className="section-head section-head--split">
            <div>
              <h2 id="more-h">The rest of the range</h2>
            </div>
            <Link className="link" to="/coffee">
              All coffee
            </Link>
          </div>
          <div className="grid">
            {others.map((other) => (
              <CoffeeCard
                key={other.id}
                product={other}
                soldOut={other.soldOut}
                onAdded={setAdded}
              />
            ))}
          </div>
        </div>
      </section>
    </KitPage>
  );
}

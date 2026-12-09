import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";

import { KitPage, Head, PlaceHero } from "@/components/kit/page";
import { Photo } from "@/components/kit/photo";
import { ShopGrid } from "@/components/site/shop-grid";
import { frames } from "@/lib/site";

/*
 * The shop. Every coffee the roastery has, filterable and searchable, then
 * what the weights and grinds mean, carrying the dealt moment.
 */

const title = "Ethiopian coffee by the bag — Ambra Coffee Roasters";
const description =
  "Single origins from Yirgacheffe, Guji, Sidamo, Harrar, Limu and Jimma, plus three house blends. Roasted to order and posted the next working day.";

export const Route = createFileRoute("/coffee/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  return (
    <KitPage>
      <PlaceHero
        frame={frames.twoStreams}
        title="Ethiopian coffee, by the bag"
        lead={
          <>
            Nine coffees, roasted to order and posted the next working day,{" "}
            <span data-assumed>from Br 450 a 250g bag</span>.
          </>
        }
        action={{ label: "See the coffee", to: "/coffee" }}
      />

      <section
        className="section"
        id="shop"
        aria-labelledby="shop-h"
        style={{ "--h": 2 } as CSSProperties}
      >
        <div className="wrap">
          <Head id="shop-h" title="All our coffee">
            Six single origins and three blends. Everything is bought green from one region, shipped
            to us whole, and roasted the week you order it.
          </Head>
          <ShopGrid />
        </div>
      </section>

      <section className="section split-stack" id="bags" aria-labelledby="bags-h">
        <div className="wrap">
          <div className="grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="bags-h">Bags and grinds</h2>
                <p>
                  Every coffee comes in three bag sizes, ground to order or left whole. Whole bean
                  holds its flavour longest — about a month from roasting — so take it whole if you
                  grind at home.
                </p>
              </div>
              <ul className="visit__rows">
                <li>
                  <span>250g</span>
                  <span data-assumed>The listed price</span>
                </li>
                <li>
                  <span>500g</span>
                  <span data-assumed>+Br 450, cheaper by weight</span>
                </li>
                <li>
                  <span>1kg</span>
                  <span data-assumed>+Br 810, the best value</span>
                </li>
                <li>
                  <span>Grind</span>
                  <span>Whole, espresso, filter, cafetière or moka</span>
                </li>
              </ul>
            </div>
            <Photo
              frame={frames.poured}
              ratio="1:1"
              span="span-6"
              end
              moment="picture-develops"
              sizes="(max-width: 639px) 188vw, (max-width: 1023px) 100vw, 900px"
            />
          </div>
        </div>
      </section>
    </KitPage>
  );
}

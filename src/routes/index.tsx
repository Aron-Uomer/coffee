import { createFileRoute } from "@tanstack/react-router";

import { KitPage, Head, PlaceHero } from "@/components/kit/page";
import { Photo } from "@/components/kit/photo";
import { CoffeeCard } from "@/components/site/product-card";
import { VisitPanel } from "@/components/kit/visit-panel";
import { useShopCatalogue } from "@/lib/shop/api/catalogue";
import { cafe, frames, room } from "@/lib/site";

/*
 * Home: five screens.
 *
 * hero · visit (screen two, as a place always is) · what we pour · the
 * roastery · footer.closing.
 *
 * Each of the middle screens is a taste of a page of its own and links to it;
 * the pages carry the depth. The plan: .taste-skill/plan.md
 */

const title = "Ambra Coffee Roasters: Ethiopian coffee, roasted in Addis Ababa";
const description =
  "A roastery buying green coffee from six Ethiopian regions and roasting it to order. Single origins and blends, posted the next working day from Br 450 a bag.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  // The four the roastery pushes, minus anything it has unlisted since.
  const featured = useShopCatalogue()
    .filter((product) => product.popular)
    .slice(0, 4);

  return (
    <KitPage>
      <PlaceHero
        frame={room}
        title={cafe.h1}
        lead={
          <>
            Six regions, nine coffees, roasted to order and posted the next working day,{" "}
            <span data-assumed>from Br 450 a bag</span>.
          </>
        }
      />

      <section className="section" id="visit" data-place="visit" aria-labelledby="visit-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="visit-h">Visit {cafe.fullName}</h2>
          </div>
          <div className="grid grid--top">
            <VisitPanel link={{ label: "How to find us", to: "/visit" }} />
            <Photo frame={frames.tray} ratio="1:1" span="span-6" end />
          </div>
        </div>
      </section>

      <section className="section" id="coffee" aria-labelledby="coffee-h">
        <div className="wrap">
          <Head
            id="coffee-h"
            title="What we are roasting"
            link={{ label: "All coffee", to: "/coffee" }}
          >
            Three we come back to: a washed Yirgacheffe, a natural Guji and the house blend we built
            for espresso.
          </Head>
          <div className="grid">
            {featured.map((product) => (
              <CoffeeCard key={product.id} product={product} soldOut={product.soldOut} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="roastery" aria-labelledby="roastery-h">
        <div className="wrap">
          <Head
            id="roastery-h"
            title="The roastery"
            link={{ label: "How we roast", to: "/roastery" }}
          >
            We buy green coffee a sack at a time from six Ethiopian regions and roast it in small
            batches, so the bag that reaches you was roasted the same week.
          </Head>
          <div className="grid">
            <Photo frame={frames.green} ratio="4:5" span="span-3" />
            <Photo frame={frames.trierGreen} ratio="4:5" span="span-3" />
            <Photo frame={frames.trierRoasted} ratio="4:5" span="span-3" />
            <Photo frame={frames.cooling} ratio="4:5" span="span-3" end />
          </div>
        </div>
      </section>
    </KitPage>
  );
}

import { createFileRoute } from "@tanstack/react-router";

import { KitPage, Head, PlaceHero } from "@/components/kit/page";
import { Photo } from "@/components/kit/photo";
import { VisitPanel } from "@/components/kit/visit-panel";
import { cafe, frames, room } from "@/lib/site";

/*
 * Visit: four screens.
 *
 * hero · the visit block beside the room, carrying the dealt
 * `picture-develops` moment · what the room is like · footer.closing.
 *
 * The room photograph sits here at half the column, where its 1024px is
 * sharp — it is only the home hero that outruns it.
 */

const title = "Visit: where to find the Ambra roastery in Addis Ababa";
const description =
  "Opening hours, how collecting an online order works, and what the roastery is like. Ambra Coffee Roasters, Addis Ababa.";

export const Route = createFileRoute("/visit")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: VisitPage,
});

function VisitPage() {
  return (
    <KitPage
      close={{
        heading: "Order before you walk over",
        line: "It will be bagged and waiting with your name on it.",
      }}
    >
      <PlaceHero
        frame={frames.tray}
        title={`The roastery in ${cafe.town}`}
        lead={
          <>
            Buy a bag at the door, or collect an online order,{" "}
            <span data-assumed>from 7am on weekdays</span>.
          </>
        }
      />

      <section className="section" id="visit" data-place="visit" aria-labelledby="visit-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="visit-h">Visit</h2>
          </div>
          <div className="grid grid--top">
            <VisitPanel
              rows={[
                ["Collecting", "Order online, pick it up at the door"],
                ["Paying", "Card or cash, when you collect"],
              ]}
              link={{ label: "See the coffee", to: "/coffee" }}
            />
            {/* The dealt moment: the room comes up like a print in the tray. */}
            <Photo
              frame={room}
              ratio="1:1"
              span="span-6"
              end
              moment="picture-develops"
              sizes="(max-width: 1023px) 100vw, 588px"
            />
          </div>
        </div>
      </section>

      <section className="section" id="room" aria-labelledby="room-h">
        <div className="wrap">
          <Head id="room-h" title="The room" link={{ label: "How we roast", to: "/roastery" }}>
            A counter, a wall of bags and the roaster behind it. You can taste what is open before
            you buy, and we will grind it for whatever you brew on.
          </Head>
          <div className="grid">
            <Photo frame={frames.jug} ratio="4:5" span="span-3" />
            <Photo frame={frames.steaming} ratio="4:5" span="span-3" />
            <Photo frame={frames.pulling} ratio="4:5" span="span-3" />
            <Photo frame={frames.poured} ratio="4:5" span="span-3" end />
          </div>
        </div>
      </section>
    </KitPage>
  );
}

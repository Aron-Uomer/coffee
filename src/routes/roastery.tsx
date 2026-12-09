import { createFileRoute } from "@tanstack/react-router";

import { KitPage, Head, PlaceHero } from "@/components/kit/page";
import { Photo } from "@/components/kit/photo";
import { cafe, frames } from "@/lib/site";

/*
 * Roastery: six screens.
 *
 * hero · the beans · the three chapters of a roast, which is the dealt
 * `photo-chapters` moment and holds three screens of its own ·
 * footer.closing.
 *
 * photo-chapters sets its own height (hold + 1 whole screens), so its section
 * carries no `--h`.
 */

const title = "Roastery: how Ambra roasts its coffee";
const description =
  "Green coffee sorted by hand and roasted in small batches at the back of the room, so what you drink was roasted the same week.";

export const Route = createFileRoute("/roastery")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: RoasteryPage,
});

function RoasteryPage() {
  return (
    <KitPage
      close={{
        heading: "Buy it the week it was roasted",
        line: "Posted the next working day, ground how you brew it or left whole.",
      }}
    >
      <PlaceHero
        frame={frames.cooling}
        title="Coffee roasted at the back"
        lead={
          <>
            One drum in {cafe.town}, six Ethiopian regions, and coffee posted{" "}
            <span data-assumed>the next working day</span>.
          </>
        }
      />

      <section className="section split-stack" id="beans" aria-labelledby="beans-h">
        <div className="wrap">
          <div className="grid grid--top">
            <div className="span-6">
              <div className="section-head">
                <h2 id="beans-h">Green coffee</h2>
                <p>
                  Coffee arrives green, in sacks, and is sorted by hand before it goes anywhere near
                  heat: anything broken or underripe comes out, because one bad bean carries through
                  a whole batch. What is left rests a few days after roasting, then goes out front.
                </p>
              </div>
            </div>
            <Photo
              frame={frames.green}
              ratio="4:5"
              span="span-6"
              end
              cap="calc(var(--pl-room) - 24px)"
            />
          </div>
        </div>
      </section>

      {/* The dealt moment: three chapters of one roast, shown in the space of
          one screen. It sets its own height, so no --h here. */}
      <section
        className="section"
        id="roast"
        data-moment="photo-chapters"
        aria-labelledby="roast-h"
      >
        <div className="wrap mo-ph">
          <div className="mo-ph__head">
            <h2 id="roast-h">One coffee roast, start to finish</h2>
            <p>About twelve minutes in the drum, read by colour, smell and sound.</p>
          </div>
          <ol className="mo-ph__list">
            <li className="mo-ph__ch">
              <figure className="mo-ph__pic">
                <img
                  src={frames.trierGreen.src}
                  {...(frames.trierGreen.srcSet ? { srcSet: frames.trierGreen.srcSet } : {})}
                  sizes="(max-width: 1023px) 100vw, 1200px"
                  alt={frames.trierGreen.alt}
                  width={frames.trierGreen.width}
                  height={frames.trierGreen.height}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <h3>Three minutes: the coffee is still green</h3>
              <p>
                The trier comes out pale for the first minutes. Nothing has happened yet beyond
                drying, and pulling it early is how a roast ends up grassy.
              </p>
            </li>
            <li className="mo-ph__ch">
              <figure className="mo-ph__pic">
                <img
                  src={frames.trierRoasted.src}
                  {...(frames.trierRoasted.srcSet ? { srcSet: frames.trierRoasted.srcSet } : {})}
                  sizes="(max-width: 1023px) 100vw, 1200px"
                  alt={frames.trierRoasted.alt}
                  width={frames.trierRoasted.width}
                  height={frames.trierRoasted.height}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <h3>Nine minutes: the coffee cracks</h3>
              <p>
                The beans turn and begin to crack like kindling. From here a roast moves fast, and
                the difference between filter and espresso is about forty seconds.
              </p>
            </li>
            <li className="mo-ph__ch">
              <figure className="mo-ph__pic">
                <img
                  src={frames.pouring.src}
                  {...(frames.pouring.srcSet ? { srcSet: frames.pouring.srcSet } : {})}
                  sizes="(max-width: 1023px) 100vw, 1280px"
                  alt={frames.pouring.alt}
                  width={frames.pouring.width}
                  height={frames.pouring.height}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <h3>Twelve minutes: coffee into the tray</h3>
              <p>
                The drum empties into the cooling tray and the arm turns until the beans are cool
                enough to bag. They rest a few days, then they are weighed, bagged and posted.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section" id="taste" aria-labelledby="taste-h">
        <div className="wrap">
          <Head
            id="taste-h"
            title="Tasting the coffee"
            link={{ label: "See the coffee", to: "/coffee" }}
          >
            Every batch is brewed and tasted before a bag of it is sold. If it is not right it goes
            to staff coffee, not into the post.
          </Head>
          <div className="grid">
            <Photo frame={frames.filter} ratio="4:5" span="span-3" />
            <Photo frame={frames.cupUnderPortafilter} ratio="4:5" span="span-3" />
            <Photo frame={frames.pouredLight} ratio="4:5" span="span-3" />
            <Photo frame={frames.tamping} ratio="4:5" span="span-3" end />
          </div>
        </div>
      </section>
    </KitPage>
  );
}

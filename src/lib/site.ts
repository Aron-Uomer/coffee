/*
 * The café's own facts, written once.
 *
 * The brief gives a town and nothing more, so there is no street, no district,
 * no phone and no published address — and therefore no map link and no
 * directions button anywhere on the site. Hours and prices are assumed for
 * the trade and carry `data-assumed` wherever they are shown, which also
 * means no open-now line: system.js never fills one from assumed hours.
 */

export const cafe = {
  name: "Ambra",
  fullName: "Ambra Coffee Roasters",
  town: "Addis Ababa",
  /** What and where, 40 characters at most. */
  h1: "Ethiopian coffee, roasted in Addis Ababa",
  mainAction: "Shop the coffee",
  mainActionHref: "/coffee",
} as const;

/** Assumed for the trade: every row carries `data-assumed` where it is shown. */
export const hours: { days: string; time: string }[] = [
  { days: "Mon to Fri", time: "7am to 7pm" },
  { days: "Sat", time: "8am to 8pm" },
  { days: "Sun", time: "9am to 4pm" },
];

/** The words on a nav-split bar, one per page. */
export const navWords = [
  { word: "Coffee", to: "/coffee" },
  { word: "Roastery", to: "/roastery" },
  { word: "Visit", to: "/visit" },
] as const;

/*
 * The library photographs, as photos.mjs fetch printed them. Each is a
 * licensed stand-in for a shoot at the café's own bar and roaster; nothing on
 * a page says so, and every footer carries the one credits line.
 */
export type Frame = {
  src: string;
  srcSet?: string;
  /** Pre-cropped 4:5 sources for a span-3 slot, so the browser never pulls a
      1280px landscape file to fill a 282px portrait frame. */
  gridSrc?: string;
  gridSrcSet?: string;
  /** A 4:5 crop, for a hero that fills a phone screen. */
  phone?: string;
  width: number;
  height: number;
  alt: string;
  pos: string;
};

/** The 4:5 crops made for the grid slots (330 for a phone, 564 for 282 at 2x). */
const gridPair = (id: string) => ({
  gridSrc: `/assets/img/photo-${id}-g564.webp`,
  gridSrcSet:
    `/assets/img/photo-${id}-g330.webp 330w, ` +
    `/assets/img/photo-${id}-g564.webp 564w, ` +
    `/assets/img/photo-${id}-g960.webp 960w`,
});

const wide = (id: string, alt: string, pos: string): Frame => ({
  src: `/assets/img/photo-${id}.webp`,
  srcSet:
    `/assets/img/photo-${id}-500.webp 500w, ` +
    `/assets/img/photo-${id}-960.webp 960w, ` +
    `/assets/img/photo-${id}.webp 1280w`,
  width: 1280,
  height: 853,
  alt,
  pos,
});

/** A wide frame that also has a 4:5 phone crop, for a page's hero. */
const heroFrame = (id: string, alt: string, pos: string): Frame => ({
  ...wide(id, alt, pos),
  phone: `/assets/img/photo-${id}-phone.webp`,
});

/** The three files the library shipped at 1200 only; 400 and 700 were made from them. */
const big = (id: string, alt: string, pos: string): Frame => ({
  src: `/assets/img/photo-${id}-1200.webp`,
  srcSet:
    `/assets/img/photo-${id}-400.webp 400w, ` +
    `/assets/img/photo-${id}-700.webp 700w, ` +
    `/assets/img/photo-${id}-1200.webp 1200w`,
  width: 1200,
  height: 800,
  alt,
  pos,
});

export const frames = {
  /* the bar */
  tray: heroFrame(
    "m189498721",
    "A tray of four coffees carried along a wooden bar, the waiter's face out of frame",
    "45% 60%",
  ),
  tamping: {
    ...big(
      "m187311853",
      "A barista's hands tamping ground coffee in a portafilter beside an espresso machine",
      "58% 50%",
    ),
    ...gridPair("m187311853"),
  },
  pulling: {
    ...wide(
      "m61713028",
      "Espresso running from a bottomless portafilter at a chrome machine",
      "60% 50%",
    ),
    ...gridPair("m61713028"),
  },
  twoStreams: heroFrame(
    "m61716670",
    "Two streams of espresso running into a white cup at a dark machine",
    "45% 60%",
  ),
  cupUnderPortafilter: {
    ...big(
      "m28989985",
      "A hand holding a small white cup under a bottomless portafilter as espresso runs",
      "62% 62%",
    ),
    ...gridPair("m28989985"),
  },
  filter: {
    ...wide(
      "m61713103",
      "Filter coffee dripping into a glass server on a scale, kettles behind, warm low light",
      "58% 45%",
    ),
    ...gridPair("m61713103"),
  },
  steaming: {
    src: "/assets/img/photo-m201752739.webp",
    srcSet:
      "/assets/img/photo-m201752739-500.webp 500w, /assets/img/photo-m201752739-960.webp 960w, /assets/img/photo-m201752739.webp 1280w",
    width: 853,
    height: 1280,
    alt: "Milk steamed into a red pitcher at the machine, hands only",
    pos: "40% 55%",
    ...gridPair("m201752739"),
  },
  poured: {
    ...wide(
      "c141",
      "Milk poured from a steel pitcher into a dark cup of latte art held in two hands",
      "35% 55%",
    ),
    ...gridPair("c141"),
  },
  pouredLight: {
    ...wide(
      "m61713362",
      "Milk poured into a latte in a white cup held in one hand, dark background",
      "50% 55%",
    ),
    ...gridPair("m61713362"),
  },
  jug: {
    src: "/assets/img/photo-m61714648-960.webp",
    srcSet: "/assets/img/photo-m61714648-500.webp 500w, /assets/img/photo-m61714648-960.webp 960w",
    width: 640,
    height: 960,
    alt: "Espresso poured from a small jug into a white cup on a worn wooden bar",
    pos: "60% 70%",
    ...gridPair("m61714648"),
  },

  /* the roastery */
  green: {
    ...wide("m62054123", "A hand sorting green coffee beans in a wide basket", "25% 35%"),
    ...gridPair("m62054123"),
  },
  trierGreen: {
    ...big(
      "m147143894",
      "A steel sample trier pulled from a coffee roaster's drum, holding pale green beans mid-roast",
      "50% 50%",
    ),
    ...gridPair("m147143894"),
  },
  trierRoasted: {
    ...big(
      "m147143898",
      "A steel sample trier held out of a roaster holding a few freshly roasted beans",
      "45% 50%",
    ),
    ...gridPair("m147143898"),
  },
  cooling: {
    ...heroFrame(
      "m147143943",
      "The last roasted beans dropping into the cooling tray, the stirring arm turning",
      "42% 55%",
    ),
    ...gridPair("m147143943"),
  },
  pouring: wide(
    "m147143963",
    "Freshly roasted beans pouring from the drum into the cooling tray, steam rising",
    "40% 50%",
  ),
} satisfies Record<string, Frame>;

/** The café's own photograph of its room: the home hero, and the visit frame. */
export const room = {
  src: "/assets/img/photo-room.webp",
  phone: "/assets/img/photo-room-phone.webp",
  width: 1024,
  height: 1024,
  alt: "The café from the door: wooden tables in morning light, the counter and espresso machine at the back",
  pos: "58% 62%",
};

/** One line, as photos.mjs credits prints it, opening the full list. */
export const creditsLine = "Photographs via Wikimedia Commons";

export const credits = [
  "Tray along the bar, tamping, steaming milk: Shixart1985, CC BY 2.0, via Wikimedia Commons.",
  "Espresso from a bottomless portafilter: Blake Richard Verdoorn, CC0, via Wikimedia Commons.",
  "Two streams of espresso, filter brewing, milk poured: Thomas Martinsen and Chevanon Photography, CC0, via Wikimedia Commons.",
  "Cup under the portafilter: Takeaway, CC BY-SA 3.0, via Wikimedia Commons.",
  "Sorting green beans, espresso from a jug: Joshua Newton and Alex Jones, CC0, via Wikimedia Commons.",
  "The roaster, the sample trier and the cooling tray: Jameswasswa, CC BY-SA 4.0, via Wikimedia Commons.",
];

/*
 * What the roastery sells: Ethiopian coffee, by the bag.
 *
 * A bag is priced at 250g; 500g and 1kg add to that. Grind is free and is
 * what the customer brews on, so it is asked for at the basket rather than
 * guessed. Every price is assumed until the roastery confirms it, and carries
 * `data-assumed` wherever it is shown.
 *
 * Prices are Ethiopian Birr, in whole birr: santim do not appear on a retail
 * price in Addis. They sit between Br 450 and Br 630 for 250g — a specialty
 * band, above what a supermarket bag costs — and the bigger bags are cheaper
 * per gram: 500g is about 0.89 of two 250g bags, 1kg about 0.6 of four.
 */

export type Category = "single-origin" | "blend";

export type Roast = "Light" | "Medium" | "Medium-dark";
export type Process = "Washed" | "Natural" | "Honey";

export type Product = {
  id: string;
  name: string;
  /** Where in Ethiopia it comes from, as it would be written on the bag. */
  region: string;
  process: Process;
  roast: Roast;
  /** Metres above sea level, as a range. */
  altitude: string;
  /** Three tasting notes, the way the bag lists them. */
  notes: [string, string, string];
  /** One line for a card. */
  desc: string;
  /** What a longer read gets on the coffee's own page. */
  story: string;
  /** The price of a 250g bag. */
  price: number;
  category: Category;
  image?: string;
  imageSrcSet?: string;
  popular?: boolean;
};

export const categories: { id: Category; label: string; hint: string }[] = [
  { id: "single-origin", label: "Single origin", hint: "One farm, one harvest" },
  { id: "blend", label: "Blends", hint: "Built for a brew method" },
];

const img = (file: string) => ({
  image: `/assets/img/${file}-g564.webp`,
  imageSrcSet: `/assets/img/${file}-g330.webp 330w, /assets/img/${file}-g564.webp 564w, /assets/img/${file}-g960.webp 960w`,
});

export const menu: Product[] = [
  {
    id: "yirgacheffe",
    name: "Yirgacheffe Gedeb",
    region: "Gedeb, Yirgacheffe",
    process: "Washed",
    roast: "Light",
    altitude: "1,900–2,100 m",
    notes: ["Bergamot", "Lemon blossom", "Black tea"],
    desc: "The one people mean when they say Ethiopian coffee: floral, bright, tea-like.",
    story:
      "Gedeb sits at the high end of Yirgacheffe, and the washing station there is careful about what it takes in. Cherries are floated, pulped the same day and dried on raised beds for about twelve days. We roast it light enough to keep the bergamot, and no lighter.",
    price: 570,
    category: "single-origin",
    popular: true,
    ...img("photo-m62054123"),
  },
  {
    id: "guji",
    name: "Guji Hambela",
    region: "Hambela Wamena, Guji",
    process: "Natural",
    roast: "Light",
    altitude: "1,950–2,200 m",
    notes: ["Blueberry", "Strawberry", "Dark chocolate"],
    desc: "A natural so fruit-forward it surprises people who think they dislike fruit in coffee.",
    story:
      "Dried whole on the cherry for three weeks and turned by hand through the hottest part of the day. That is where the blueberry comes from — it is the fruit, not a flavouring. Brew it a little coarser than you think.",
    price: 630,
    category: "single-origin",
    popular: true,
    ...img("photo-m147143898"),
  },
  {
    id: "sidamo",
    name: "Sidamo Bensa",
    region: "Bensa, Sidamo",
    process: "Washed",
    roast: "Light",
    altitude: "1,800–2,000 m",
    notes: ["Peach", "Jasmine", "Honey"],
    desc: "Softer than the Yirgacheffe, with stone fruit where that one has citrus.",
    story:
      "Bensa is cooler and wetter than most of Sidamo, so the cherries ripen slowly and the sugars build. Washed and dried for ten to fourteen days. It is the coffee we give people who find light roasts too sharp.",
    price: 540,
    category: "single-origin",
    ...img("photo-m147143894"),
  },
  {
    id: "harrar",
    name: "Harrar Longberry",
    region: "Eastern highlands, Harrar",
    process: "Natural",
    roast: "Medium",
    altitude: "1,500–2,100 m",
    notes: ["Blackberry", "Cocoa", "Cardamom"],
    desc: "The old-fashioned Ethiopian natural: heavy, winey and a little wild.",
    story:
      "Harrar is dry-processed the way it has been for centuries, on patios rather than beds, and it tastes like it: big-bodied and jammy with a spice edge. We take it a shade darker than our other naturals to settle it down.",
    price: 540,
    category: "single-origin",
    ...img("photo-m147143943"),
  },
  {
    id: "limu",
    name: "Limu Kossa",
    region: "Kossa, Limu",
    process: "Washed",
    roast: "Medium",
    altitude: "1,700–1,900 m",
    notes: ["Apricot", "Almond", "Brown sugar"],
    desc: "Balanced and round. The one to buy if you drink coffee with milk.",
    story:
      "Limu is the quiet corner of Ethiopian coffee: less flashy than Yirgacheffe, and more forgiving. It holds up to milk and to a slightly sloppy brew, which is why it is in our house blend as well.",
    price: 510,
    category: "single-origin",
    ...img("photo-m147143963"),
  },
  {
    id: "jimma",
    name: "Jimma Forest",
    region: "Jimma zone, Oromia",
    process: "Natural",
    roast: "Medium-dark",
    altitude: "1,400–1,800 m",
    notes: ["Cocoa", "Walnut", "Tobacco"],
    desc: "Grown wild under forest shade. Low acidity, heavy body, good for a cafetière.",
    story:
      "Coffee grows wild in the Jimma forests and much of it is still gathered rather than farmed. It is the least acidic coffee we sell and the one that behaves best in a cafetière or a moka pot.",
    price: 480,
    category: "single-origin",
    ...img("photo-m61713103"),
  },
  {
    id: "house-blend",
    name: "Ambra House",
    region: "Yirgacheffe and Limu",
    process: "Washed",
    roast: "Medium",
    altitude: "1,700–2,100 m",
    notes: ["Milk chocolate", "Orange", "Toffee"],
    desc: "Our everyday espresso: two washed Ethiopians, sweet enough to drink black.",
    story:
      "Seventy per cent Limu for body and sweetness, thirty per cent Yirgacheffe for the lift at the end. We built it as an espresso but it makes a good filter too, and it is the bag most people come back for.",
    price: 480,
    category: "blend",
    popular: true,
    ...img("photo-m187311853"),
  },
  {
    id: "morning-blend",
    name: "Morning Blend",
    region: "Sidamo and Jimma",
    process: "Washed",
    roast: "Medium-dark",
    altitude: "1,400–2,000 m",
    notes: ["Dark chocolate", "Hazelnut", "Molasses"],
    desc: "Darker, rounder, built for a big cup with milk first thing.",
    story:
      "Jimma for the body, Sidamo so it does not go flat, roasted past first crack into the start of second. This is the one for a moka pot at seven in the morning.",
    price: 450,
    category: "blend",
    ...img("photo-m61713028"),
  },
  {
    id: "filter-blend",
    name: "Filter Blend",
    region: "Guji and Sidamo",
    process: "Natural",
    roast: "Light",
    altitude: "1,800–2,200 m",
    notes: ["Raspberry", "Nectarine", "Cane sugar"],
    desc: "Two naturals cut together for a clean, fruit-led filter brew.",
    story:
      "Naturals can be a lot on their own. Blending the Guji with a washed-tasting Sidamo keeps the fruit and takes the heaviness out, which makes it the easiest bag to brew well at home.",
    price: 570,
    category: "blend",
    popular: true,
    ...img("photo-c141"),
  },
];

export const productsById = new Map(menu.map((p) => [p.id, p]));
export const findProduct = (id: string) => productsById.get(id);

export const inCategory = (category: Category) => menu.filter((p) => p.category === category);
export const featured = menu.filter((p) => p.popular);
export const singleOrigins = inCategory("single-origin");
export const blends = inCategory("blend");

/* ---------------------------------------------------------------- options */

export type Option = { id: string; label: string; delta: number; note?: string };

/** The bag. 250g is the listed price; the bigger bags are cheaper per gram. */
export const weightOptions: Option[] = [
  { id: "250g", label: "250g", delta: 0 },
  { id: "500g", label: "500g", delta: 450 },
  { id: "1kg", label: "1kg", delta: 810 },
];

/** How it is ground. Free, and whole bean keeps longest. */
export const grindOptions: Option[] = [
  { id: "whole", label: "Whole bean", delta: 0, note: "Keeps longest" },
  { id: "espresso", label: "Espresso", delta: 0, note: "Fine" },
  { id: "filter", label: "Filter", delta: 0, note: "Medium" },
  { id: "cafetiere", label: "Cafetière", delta: 0, note: "Coarse" },
  { id: "moka", label: "Moka pot", delta: 0, note: "Fine-medium" },
];

export type Choice = { weight: string; grind: string };

export const defaultChoice: Choice = { weight: "250g", grind: "whole" };

const option = (group: Option[], id: string) => group.find((o) => o.id === id);

/** A choice is only valid if both ids are ones we actually sell. */
export function isValidChoice(choice: Choice): boolean {
  return (
    Boolean(option(weightOptions, choice.weight)) && Boolean(option(grindOptions, choice.grind))
  );
}

const round = (value: number) => Math.round(value * 100) / 100;

/** What one bag of `product` costs, made up the way `choice` describes. */
export function unitPrice(product: Product, choice: Choice = defaultChoice): number {
  const weight = option(weightOptions, choice.weight)?.delta ?? 0;
  const grind = option(grindOptions, choice.grind)?.delta ?? 0;
  return round(product.price + weight + grind);
}

/** Human summary of a choice, e.g. "500g · Filter". */
export function choiceSummary(choice: Choice = defaultChoice): string {
  return [option(weightOptions, choice.weight)?.label, option(grindOptions, choice.grind)?.label]
    .filter(Boolean)
    .join(" · ");
}

/** Stable basket line key: the same coffee in two bags is two lines. */
export function lineId(productId: string, choice: Choice = defaultChoice): string {
  return [productId, choice.weight, choice.grind].join("|");
}

/*
 * A price, in Ethiopian Birr. Whole birr with a thousands separator — santim
 * are not shown, because nothing here is priced in them and "Br 570.00" reads
 * like a conversion rather than a price. Rounded rather than truncated so a
 * total that has picked up a fraction cannot be shown a birr short.
 */
export const formatPrice = (value: number) => `Br ${Math.round(value).toLocaleString("en-US")}`;

import { describe, expect, it } from "vitest";

import {
  choiceSummary,
  defaultChoice,
  findProduct,
  formatPrice,
  isValidChoice,
  lineId,
  menu,
  unitPrice,
} from "@/lib/products";

const yirg = findProduct("yirgacheffe")!;

describe("the catalogue", () => {
  it("gives every coffee a unique id", () =>
    expect(new Set(menu.map((p) => p.id)).size).toBe(menu.length));

  it("gives every coffee three tasting notes", () =>
    expect(menu.every((p) => p.notes.length === 3)).toBe(true));

  it("is all Ethiopian, with a region on every bag", () =>
    expect(menu.every((p) => p.region.trim().length > 0)).toBe(true));
});

describe("pricing a bag", () => {
  it("charges the listed price for 250g whole bean", () =>
    expect(unitPrice(yirg, defaultChoice)).toBe(570));

  it("adds for the bigger bags", () => {
    expect(unitPrice(yirg, { weight: "500g", grind: "whole" })).toBe(1020);
    expect(unitPrice(yirg, { weight: "1kg", grind: "whole" })).toBe(1380);
  });

  it("never charges for the grind", () =>
    expect(unitPrice(yirg, { weight: "250g", grind: "espresso" })).toBe(
      unitPrice(yirg, { weight: "250g", grind: "whole" }),
    ));

  it("is cheaper by weight in a bigger bag", () => {
    const perGram = (w: string, g: number) => unitPrice(yirg, { weight: w, grind: "whole" }) / g;
    expect(perGram("1kg", 1000)).toBeLessThan(perGram("250g", 250));
  });
});

describe("writing a price", () => {
  it("is birr, with no santim", () => expect(formatPrice(570)).toBe("Br 570"));

  it("groups the thousands", () => expect(formatPrice(1380)).toBe("Br 1,380"));

  it("rounds a fraction rather than dropping it", () => {
    expect(formatPrice(569.5)).toBe("Br 570");
    expect(formatPrice(569.4)).toBe("Br 569");
  });

  it("writes every bag in the catalogue in birr", () =>
    expect(menu.every((p) => /^Br [\d,]+$/.test(formatPrice(p.price)))).toBe(true));
});

describe("choices", () => {
  it("rejects a bag we do not do", () =>
    expect(isValidChoice({ weight: "5kg", grind: "whole" })).toBe(false));

  it("rejects a grind we do not do", () =>
    expect(isValidChoice({ weight: "250g", grind: "powder" })).toBe(false));

  it("accepts one we do", () =>
    expect(isValidChoice({ weight: "1kg", grind: "cafetiere" })).toBe(true));

  it("names the choice for the roastery", () =>
    expect(choiceSummary({ weight: "500g", grind: "moka" })).toBe("500g · Moka pot"));
});

describe("basket line keys", () => {
  it("keeps two bag sizes apart", () =>
    expect(lineId(yirg.id, { weight: "1kg", grind: "whole" })).not.toBe(
      lineId(yirg.id, { weight: "250g", grind: "whole" }),
    ));

  it("keeps two grinds apart", () =>
    expect(lineId(yirg.id, { weight: "250g", grind: "filter" })).not.toBe(
      lineId(yirg.id, { weight: "250g", grind: "espresso" }),
    ));

  it("is the same key for the same bag twice", () =>
    expect(lineId(yirg.id, { weight: "500g", grind: "filter" })).toBe(
      lineId(yirg.id, { weight: "500g", grind: "filter" }),
    ));
});

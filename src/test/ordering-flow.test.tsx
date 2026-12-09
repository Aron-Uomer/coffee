import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";

import { renderWithRouter } from "./router-harness";

import { ShopGrid } from "@/components/site/shop-grid";
import { cart, cartDrafts, parseCart } from "@/lib/cart";
import { KEY } from "@/lib/shop/db";
import { placeOrder } from "@/lib/shop/orders";
import { signUp } from "@/lib/shop/auth";

const basket = () => parseCart(localStorage.getItem(KEY.cart) ?? "[]");
const button = (name: RegExp | string) => screen.getByRole("button", { name });
const click = (name: RegExp | string) => fireEvent.click(button(name));
const search = (value: string) =>
  fireEvent.change(screen.getByLabelText("Search the coffee"), { target: { value } });

beforeEach(() => {
  localStorage.clear();
  cart.clear();
});

describe("buying a bag from the shop", () => {
  it("adds it in the bag and grind the customer chose", async () => {
    await renderWithRouter(<ShopGrid />);

    click(/Choose a bag of Yirgacheffe Gedeb/i);
    const sheet = await screen.findByRole("dialog");

    click(/^1kg/);
    click(/^Filter/);
    click("One more bag");

    // 570 for the 250g bag + 810 for the kilo, twice
    expect(sheet).toHaveTextContent("Br 1,380");
    click(/Add Br 2,760 to basket/);

    await waitFor(() => expect(basket()).toHaveLength(1));
    expect(basket()[0]).toMatchObject({
      productId: "yirgacheffe",
      price: 1380,
      qty: 2,
      summary: "1kg · Filter",
    });
  });

  it("defaults to a 250g bag of whole bean", async () => {
    await renderWithRouter(<ShopGrid />);
    click(/Choose a bag of Ambra House/i);
    await screen.findByRole("dialog");

    click(/Add Br 480 to basket/);
    await waitFor(() => expect(basket()).toHaveLength(1));
    expect(basket()[0]?.summary).toBe("250g · Whole bean");
  });

  it("never drops below one bag", async () => {
    await renderWithRouter(<ShopGrid />);
    click(/Choose a bag of Guji Hambela/i);
    await screen.findByRole("dialog");

    click("One fewer bag");
    click("One fewer bag");
    expect(button(/Add Br 630 to basket/)).toBeInTheDocument();
  });
});

describe("finding a coffee", () => {
  it("filters to the blends", async () => {
    await renderWithRouter(<ShopGrid />);
    click("Blends");
    expect(screen.getByText("Ambra House")).toBeInTheDocument();
    expect(screen.queryByText("Yirgacheffe Gedeb")).toBeNull();
  });

  it("searches by region", async () => {
    await renderWithRouter(<ShopGrid />);
    search("guji");
    expect(screen.getByText("Guji Hambela")).toBeInTheDocument();
    expect(screen.queryByText("Harrar Longberry")).toBeNull();
  });

  it("searches by tasting note", async () => {
    await renderWithRouter(<ShopGrid />);
    search("blueberry");
    expect(screen.getByText("Guji Hambela")).toBeInTheDocument();
    expect(screen.queryByText("Sidamo Bensa")).toBeNull();
  });

  it("says so when nothing matches, and offers the way back", async () => {
    await renderWithRouter(<ShopGrid />);
    search("kenyan");
    expect(screen.getByText(/Nothing matches/)).toBeInTheDocument();
    click("Show every coffee");
    expect(screen.getByText("Yirgacheffe Gedeb")).toBeInTheDocument();
  });
});

describe("the basket reaching an order", () => {
  it("re-prices the stored basket from the catalogue", async () => {
    const customer = await signUp({
      name: "Ada",
      email: "ada@example.com",
      password: "flatwhite",
    });
    cart.add("yirgacheffe", { weight: "1kg", grind: "filter" }, 2);
    cart.add("house-blend", { weight: "250g", grind: "espresso" });

    const order = placeOrder({
      userId: customer.id,
      items: cartDrafts(basket()),
      fulfillment: "delivery",
      address: "12 Example Road",
    });

    // 2 x 1,380 + 480
    expect(order.total).toBe(3240);
    expect(order.status).toBe("placed");
    expect(order.items).toHaveLength(2);
  });
});

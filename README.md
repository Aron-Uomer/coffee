# Ambra Coffee Roasters

The online shop for Ambra Coffee Roasters: nine Ethiopian coffees — six single origins and three
blends — sold by the bag, with a working basket, checkout and order tracking behind it.

Built with TanStack Start and React 19, on the **design kit in `public/assets`**: `system.css` owns
the page's grid, type scale, buttons, nav and footer; `motion.css`/`motion.js` own every hover and
the hero's entrance; the three dealt moments live in `public/assets/moments/`.

The plan, the deal and the build report are in `.taste-skill/`:
[`plan.md`](.taste-skill/plan.md) · [`report.md`](.taste-skill/report.md).

## The pages

Each has its own hero photograph, its own dealt motion moment, and whole screens.

| Page          | Screens    | What it holds                                                                                                          |
| ------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `/`           | 5          | The roastery; how to visit; the coffees people buy most; how it is roasted                                             |
| `/coffee`     | 5          | The shop: all nine bags, filterable by single origin or blend and searchable by region, process, roast or tasting note |
| `/coffee/:id` | 3          | One coffee: the bag, region, process, roast, altitude and notes; how it was grown and dried; the rest of the range     |
| `/roastery`   | 5 (7 live) | Green coffee; one roast in three chapters that scrub past as you scroll; tasting                                       |
| `/visit`      | 4          | Hours, collecting and paying, beside the room; what the room is like                                                   |

Everything else is an ordering screen: `/cart`, `/auth`, `/reset-password`, `/account`,
`/orders/:id`, `/privacy`. They share the shop's bar and palette but not its screen rules — their
height comes from their content.

## The roastery desk

`/admin` is the back office, with its own sign-in at `/admin/login`, its own account and its own
chrome. There is no link to it from the shop, and a customer signing in at `/auth` is not an
admin. `/counter`, the old staff view, redirects here.

| Page               | What it does                                                                        |
| ------------------ | ----------------------------------------------------------------------------------- |
| `/admin`           | Figures counted from the stored orders: open work, takings, bags sold, best sellers |
| `/admin/orders`    | The order book, and the only place a status changes                                 |
| `/admin/coffee`    | Price, sold out and listed, per coffee                                              |
| `/admin/customers` | Accounts joined to their orders                                                     |
| `/admin/inbox`     | Contact messages and the email list                                                 |

**How you become an admin depends on the backend**, and the sign-in page asks rather than assumes:

- **On browser storage**, `/admin/login` offers to make the account on a browser that has none —
  the alternative would be a credential shipped in the bundle, which every visitor could read.
  **This gate is not security, and the page says so**: the records and the session live in the
  visitor's own browser, so anyone with the device can read the same data through devtools.
- **On Neon**, an admin is a user row with `is_admin` set, made by the seed script. There is no
  setup form, because an endpoint that mints admins is an endpoint worth attacking. Here the gate
  **is** real — not because of the check in React, but because `requireAdmin()` on the server
  refuses a non-admin whatever is asking. See [Setting up Neon](#setting-up-neon).

### Editing the catalogue

`/admin/coffee` changes the three things that move week to week: the 250g price, whether a harvest
has run out, and whether a coffee is listed. Names, stories, regions and photographs stay in
`src/lib/products.ts`, where they can be read as a piece rather than typed into a form.

Changes are stored as a **sparse patch** keyed by product id, so a coffee with nothing overridden
stores nothing and the written catalogue can still be edited without a stale copy in someone's
browser shadowing it. Everything that prices or sells a bag reads through
`catalogueProduct()` — including the order layer's re-pricing, which is what makes an edit real:

- a repriced coffee is **charged** at the new price, not merely shown at it;
- a sold-out coffee is **refused at checkout**, keeps its card and its page, and cannot be ordered
  even from a basket filled before it sold out;
- an unlisted coffee leaves the shop, and its page says we no longer sell it.

## How ordering works

1. **Choose.** A bag opens a sheet for weight (250g, 500g, 1kg) and grind (whole bean, espresso,
   filter, cafetière, moka). Weight moves the price; grind is free. The same coffee in two bags, or
   in two grinds, is two basket lines.
2. **Basket.** Kept in browser storage, anonymous until you sign in. Names and prices are always
   read from the catalogue, never from what was stored.
3. **Checkout.** Post or collect, plus a note. Every line is **re-priced before the order is
   written**, so a tampered basket cannot buy a 1kg bag at the 250g price. On Neon that happens in
   SQL, where the client cannot reach it.
4. **Track.** The order starts at _placed_, then _roasting_, then sent or ready, then done. Status
   changes only from `/admin/orders` — nothing advances on a timer.

## Signing in

The bar shows **Sign in** and **Sign up** to a visitor and a single **Profile** button to a
customer; it renders neither until the session has been read, so it never flashes the wrong one.
`/account` puts pending orders above the order history, each with its own tracking link.

## Where the data lives

The shop has **two backends** and picks one at build time:

|                     | When                | What stores the data                                     |
| ------------------- | ------------------- | -------------------------------------------------------- |
| **Neon (Postgres)** | `VITE_BACKEND=neon` | `src/lib/shop/neon/` server functions, via `neonclient/` |
| **Browser storage** | anything else       | `localStorage`, per device, in `src/lib/shop/*.ts`       |

`src/lib/shop/api/*.ts` is the only thing the UI imports. It is async whichever
backend answers, so the app does not change shape when you switch.

The browser-storage build is kept deliberately: it is what the 124 tests
exercise, and it means a checkout with no `.env` still has a working site.

Pricing and the order/catalogue shapes are shared (`pricing.ts`,
`order-shape.ts`, `catalogue-shape.ts`) rather than written twice.

### Setting up Neon

1. Create a project at <https://neon.tech> and copy the connection string.
2. Put it in `.env` as `DATABASE_URL` — **not** `VITE_DATABASE_URL`. Vite ships
   every `VITE_*` variable to the browser, so that prefix would publish your
   database credentials. Add `VITE_BACKEND=neon` on its own line.
3. Create the schema: paste `drizzle/neon/0000_init.sql` into the Neon SQL
   editor, or `psql "$DATABASE_URL" -f drizzle/neon/0000_init.sql`.
4. Seed it and make an admin:
   ```sh
   node scripts/seed-neon.mjs you@example.com your-password
   ```
5. Restart the dev server — `.env` is read at startup.

Re-run the seed after changing prices in `lib/products.ts`: the database
prices orders, so an unseeded change has no effect.

### The security model

Neon is a database, not a backend service — no client SDK, no row-level
security tied to a browser session. So **`src/lib/shop/neon/server.ts` is the
whole boundary**: every function begins with `requireUser()` or
`requireAdmin()`, and every list is scoped by the id that comes back from it
rather than one the caller supplied.

Sessions are rows, not JWTs, behind an httpOnly cookie — so signing out is a
delete and a stolen cookie can be revoked. Passwords are PBKDF2-SHA256 with a
per-account salt; nothing stores a password.

**Order totals are computed in SQL.** The `validate_order` trigger throws away
the prices and total it was sent, looks each line up in `catalogue` and
`weight_options`, and writes back what the shop actually charges — and refuses
hidden or sold-out coffees. The application never gets a say, which is why
this is the first version of the shop where the price is genuinely not the
client's to choose.

An admin is a user row with `is_admin`. There is no sign-up for it: an
endpoint that mints admins is an endpoint worth attacking.

**The limit on browser storage:** data is per device, and the `/admin` gate
there keeps nobody out. Moving to Neon is what fixes both.

## Deploying to Vercel

The build targets Vercel by default (`vite.config.ts` pins the Nitro preset),
producing `.vercel/output` in the Build Output API v3 layout. `vercel.json`
sets `framework: null` so Vercel does not mistake this for a plain Vite app
and look for `dist/`.

**Push to GitHub, then import the repo in Vercel.** Leave the build settings
alone — `npm run build` is correct.

**Set these environment variables** in Project Settings → Environment
Variables, for Production _and_ Preview:

| Variable       | Value                              |
| -------------- | ---------------------------------- |
| `DATABASE_URL` | your Neon pooled connection string |
| `VITE_BACKEND` | `neon`                             |

`DATABASE_URL` has no `VITE_` prefix on purpose: Vite exposes every `VITE_*`
variable to the browser bundle, so that prefix would publish your database
credentials to every visitor. It is read by server functions only, at runtime
— verified by grepping the build output, which contains no connection string.

Node is pinned to 22 via `engines` in `package.json`; Nitro takes the function
runtime from whatever the build machine runs.

**Before the first deploy**, make sure the Neon database has its schema and
seed data — see [Setting up Neon](#setting-up-neon). The app will build
without them but every page that reads the catalogue will come back empty.

Use a **separate Neon branch** for Preview deployments if you do not want pull
requests writing into production data.

## Development

Needs Node.js 22+.

```sh
npm install
npm run dev          # http://localhost:8080
npm test             # 124 tests
npm run lint
npm run build
```

### Checking the design

The checks belong on the **built** page, not the dev server (dev ships 7.8 MB of unbundled
modules):

```sh
NITRO_PRESET=node-server npm run build
PORT=3100 node .output/server/index.mjs

SK=.claude/skills/design-taste-frontend

# Use a FRESH --profile for every run. A reused Chrome profile serves a cached
# page.css, and the checkers then measure the old layout.
for p in / /coffee /coffee/guji /roastery /visit; do
  n=$(echo "$p" | tr -d /); n=${n:-home}
  node $SK/assets/layout/check.mjs --url "http://localhost:3100$p" --profile ".taste-skill/run-l-$n" \
       --sizes 1440x900,1024x768,820x1180,768x1024,390x844
  node $SK/scripts/consistency.mjs "http://localhost:3100$p" --page place --profile ".taste-skill/run-c-$n" \
       --category "Ethiopian coffee by the bag" --primary "Shop the coffee"
  node $SK/scripts/perf.mjs "http://localhost:3100$p" --profile ".taste-skill/run-p-$n"
done
node $SK/scripts/gate.mjs
```

`src/routeTree.gen.ts` is generated by the dev server and the build — don't edit it, and run one of
them after adding a route or `tsc` will not know about it.

## Notes on the content

- Bag prices, the weight surcharges and the opening hours are marked `data-assumed`: they are
  placeholders until the roastery confirms them. So are the farms, altitudes and drying times in
  each coffee's story — they read plausibly for the region, but they are written, not sourced.
- Prices are **Ethiopian Birr**, whole birr, written `Br 570`. The 250g bags run Br 450 to Br 630,
  a specialty band for Addis rather than a converted figure — they were set directly in birr, not
  derived from an exchange rate, so no rate needs maintaining. The bigger bags stay cheaper per
  gram: 500g is 0.89 of two 250g bags, 1kg is 0.6 of four. Changing the currency means
  `formatPrice` in `src/lib/products.ts` and the `price` on each product; nothing else reads a
  currency.
- The brief gives a town only, so there is no street, no phone and no map link anywhere. Those are
  the roastery's to supply.
- Fifteen photographs are licensed stand-ins from the kit's library (Wikimedia Commons); every
  footer carries the one credits line. They are to be replaced by shots of the roastery's own bags
  and roaster — the nine coffees currently share a pool of generic bean and brew photographs rather
  than each having its own bag. Portrait slots are served pre-cropped at 4:5 so the browser never
  pulls a 1280px landscape file to fill a 282px frame.
- The hero is the project's own image of the room. It is 1024px and is upscaled 1.41× at 1440 — the
  one open finding in the build report, kept on purpose because it is the only image that makes the
  page look like Ambra. **A 2400px shot of the room from the door fixes it**: drop it in as
  `src/assets/about-shop.jpg` and regenerate the two derivatives (see `.taste-skill/report.md`).
- There is no payment step anywhere. An order is a request to roast; you pay on collection or when
  the parcel is invoiced. Wiring a real processor means adding a step between `/cart` and
  `placeOrder`, not changing how an order is priced.

Built with [Lovable](https://lovable.dev) · [editor](https://lovable.dev/projects/351c8fab-1595-4001-84fa-61aab90a1a57)

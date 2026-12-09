# Current request

Turn the Ambra Coffee site into a roastery's online shop for Ethiopian coffee, keeping its design
and assets.

- [x] A catalogue of nine Ethiopian coffees — six single origins, three blends — each with its
      region, process, roast, altitude, three tasting notes and its own story.
- [x] Bags made to order — 250g, 500g or 1kg, ground for whole bean, espresso, filter, cafetière
      or moka. Weight moves the price; grind is free.
- [x] Priced in Ethiopian Birr, whole birr, Br 450 to Br 630 for a 250g bag.
- [x] A shop at `/coffee`: filter by single origin or blend, search by name, region, process,
      roast or tasting note, with a count read out to screen readers.
- [x] A page per coffee at `/coffee/:id`, with its facts, its story and the rest of the range.
      An id we do not sell 404s.
- [x] Checkout that re-prices every line from the catalogue before writing the order.
- [x] Order history and live tracking, driven by stored status: placed, roasting, sent, done.
- [x] Pending orders listed above the history on `/account`.
- [x] Sign in and sign up in the bar for a visitor, one Profile button for a customer, and
      neither until the session has been read.
- [x] Footer wordmark no longer covered — the closing links sit 118–128px below it on desktop,
      64px on a phone.
- [x] Button text legible in every selected state: cream on amber, not black on espresso.
- [x] Accounts: sign up, sign in, sign out, change password, working password reset.
- [x] A roastery desk at `/admin` with its own sign-in, separate from the customer one: an
      overview counted from real orders, the order book, a catalogue editor, customers and the
      inbox. `/counter` redirects to it.
- [x] Price, sold-out and unlisted edits that the order layer honours — a sold-out bag is refused
      at checkout, not merely hidden from the grid.
- [x] Contact form and email sign-up that record what is sent and confirm with a reference.
- [x] A Neon/Postgres backend behind TanStack Start server functions: sessions in the database
      with an httpOnly cookie, and order totals computed by a SQL trigger rather than the client.
- [x] Cleaned out everything unused: the Firebase and Supabase integrations, 43 unused shadcn
      components, 36 npm dependencies, the old café photographs and the dead Lovable scaffolding.
- [x] Verified on browser storage: typecheck, lint, 124 tests, production build, every route
      rendering, and the purchase path driven end to end — sign up, add a bag, check out, see it
      pending, then move it along from the desk.

## Open

- Data is per-browser. Accounts and orders do not follow a customer to another device, and
  clearing site data clears them. A hosted backend is the only fix.
- On browser storage the `/admin` gate keeps nobody out, and the sign-in page says as much. On
  Neon `requireAdmin()` in the server functions is the gate; the React check only keeps the UI
  honest.
- The desk does not update live. Postgres over HTTP cannot push, so pages re-read after they act
  and a customer's tracking page falls back to a slow poll.
- No online payment, no postage calculation and no courier integration. An order is a request to
  roast; nothing is charged.
- Stock is a flag, not a count: a coffee is on sale or sold out, with no quantity behind it and
  nothing decremented when an order is placed.
- Prices, weight surcharges and hours are still placeholders (`data-assumed` in the markup), and
  the farms and altitudes in each story read plausibly for the region but are written, not sourced.
  The birr figures were set to a plausible specialty band, not converted at a rate, and want
  checking against what the roastery actually charges.
- The images are stand-ins. The nine coffees share a pool of generic bean and brew photographs
  rather than each having a photograph of its own bag.
- Social accounts are shown as a handle, not links, until the roastery supplies real ones.

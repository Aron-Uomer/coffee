# Ambra Coffee — build plan

## Line 1 — the kind

**place** (a café and roastery: people come to it). `<html data-type="place">`,
`<meta name="site-kind" content="other">`, `<meta name="page-kind" content="place">`.
Sold: coffee made at the bar, beans roasted in-house, pastries.
Main action (the transaction): **Order coffee** → `/coffee`.
Hard fact on every first screen: the opening hours, or the town.

## Line 2 — the deal

- **Palette — the client's own, through `start.mjs brand`** (not the dealt one):
  ground `#f7f2e9`, surface `#ede4d6`, ink `#241c16`, accent `#b4521f`.
  *Why it fits a café:* the ground is the lime-washed cream of the room's walls and the accent the
  terracotta of its pendant shades and the espresso machine — both read straight off the café's own
  photograph. The dealt `rose-grey-green` was set aside under the skill's own client-colour rule:
  its green accent clashes with that terracotta room.
- **Type — `bricolage`** (the first pairing dealt for a café): Bricolage Grotesque / Figtree,
  display 400, tracking −0.03em.
- **Hero** — the place hero, never dealt. Every page opens on one, each a different subject.
- **nav** `nav-split` (no panel: every word is a page) · **footer** `footer-columns` ·
  **rhythm** `space` · **buttons** `arrow` · **mark** `petal` · **offer** `pair` ·
  **place** `strip` · **type moment** `name` (the close is `close-word`, so no footer wordmark) ·
  **rooms** `side` — **not used**, a café has no rooms.
- **Grounds** none · **effects** none · **scenes** none.

## The four pages

Four content pages, each its own hero, its own dealt moment and its own screens.

### `/` — home, 6 screens
Hero (the room) · Visit, as screen two always is on a place · Coffee and pastries, priced
(`pair`) · The roastery (`strip`) · the statement carrying **`word-highlight`** · footer.closing.
Each middle screen is a taste of a page and links to it.

### `/coffee` — 5 screens
Hero (two streams of espresso) · Drinks and prices, the four blended drinks as goods with working
Add buttons · Coffee from the bar, two equal priced groups beside two photographs ·
How we make a coffee, carrying **`picture-develops`** · footer.closing.

### `/roastery` — 5 screens at rest, 7 live
Hero (beans into the cooling tray) · Green coffee · **`photo-chapters`**: one roast in three
chapters, which holds three whole screens live and sets its own height · Tasting the coffee
(`strip`) · footer.closing.

### `/visit` — 4 screens
Hero (a tray along the bar) · the visit block beside the room photograph, carrying
**`picture-develops`** · The room (`strip`) · footer.closing.

Only three moments exist for a place, so `picture-develops` runs on two of the four pages; each
page still holds exactly one.

## Motion, and why each one is there

- **Hero entrance:** the subject and where it is arrive first, then the one thing to do.
- **word-highlight (home):** the sentence that explains the whole café lights up as it is read.
- **photo-chapters (roastery):** three stages of one roast in the space of one screen — the page's
  whole argument, shown rather than told.
- **picture-develops (coffee, visit):** the photograph comes up like a print in the tray exactly as
  you reach it.
- **Hover layer:** every link, button, card and photograph answers the pointer.

Nothing else moves. No section reveals on scroll — the skill's rule, and the brief's own
"avoid overused animations" and "no generic AI aesthetics".

## Photographs

One of the café's own (the room) and fifteen licensed stand-ins from the kit's library, plus the
four drink cut-outs. Portrait slots are served pre-cropped at 4:5 (330 / 564 / 960) so the browser
never pulls a 1280px landscape file to fill a 282px frame; each page hero has its own 4:5 phone
crop at 780×975.

## Assumed, and what the café must still supply

- **Prices and hours** — assumed, `data-assumed` on every value, and therefore no open-now line.
- **Address** — the brief gives a town only, so no street, no district, **no map link and no
  directions button** anywhere. The street is the café's to supply.
- **No phone, no printed email, no domain, no handle.** `.socials` is empty.
- **Photographs** — fifteen are stand-ins to be replaced by a shoot at the café's own bar and
  roaster. The hero is a generated image, not a photograph of a real room, and is the one open
  FAIL (see `report.md`).
- **Currency** — the project prices in `$`; confirm against Nairobi.

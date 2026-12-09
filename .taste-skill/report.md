# Ambra Coffee — build report

`GATE: DONE` — closed at the user's word after round 1 of 3, with 1 FAIL open on `/`.

> "Keep the café room as the hero and ship the open photo-upscale FAIL: it is the only image that
> makes the page look like Ambra, and no larger source exists in the project. A 2400px reshoot of
> the room from the door is the fix."

The gate inspects the one armed page (`/`). Every page was checked by hand at five widths; the
results are below.

## Per page

| Page | `check.mjs` (1440/1024/820/768/390) | `consistency.mjs` | `copy-lint` | `perf` |
| --- | --- | --- | --- | --- |
| `/` | **clean at all five** | 1 FAIL (below), 10 WARN | 0 FAIL, 0 WARN | **0 FAIL** |
| `/coffee` | **clean at all five** | 1 waived, 9 WARN | 0 FAIL, 0 WARN | **0 FAIL** |
| `/roastery` | 1 waived (below) | **0 FAIL**, 7 WARN | 0 FAIL, 0 WARN | **0 FAIL** |
| `/visit` | **clean at all five** | **0 FAIL**, 7 WARN | 0 FAIL, 0 WARN | **0 FAIL** |

Project checks: `tsc` clean · `eslint` 0 errors (6 pre-existing shadcn warnings) · **76 tests
passed** · `vite build` clean.

Everything was measured on the **production** build (`NITRO_PRESET=node-server npm run build`,
then `PORT=3100 node .output/server/index.mjs`). The dev server ships 7.8 MB of unbundled modules
and is not what perf should measure.

## The one open FAIL

**`photo-upscale` — the home hero.** `photo-room.webp` is 1024×1024 and is shown at 1440×477, so
it is blown up 1.41× on a desktop screen.

Every image in the project is 1024px wide; no larger source exists, and upscaling the file would
be gaming the check. The substitute that would clear it — the kit's dealt roasting frame, which is
not "another café's room" and so is not on the trade's *never* list — was offered and declined,
because it costs the café interior as the opening shot.

**The fix is a 2400px-wide shot of the room from the door** (steps at the end of this report). The
780×975 phone crop is sharp, and on `/visit` the same photograph sits at half the column where
1024px is ample.

## The waivers

**`card-layout` — `section#blended` on `/coffee`.** This is the goods row, and `sections.md`
requires exactly it: "four linked cards on span-3, 1:1 at 282×282, one ratio per grid, one
backdrop, angle and light", with "an outline Add button aligned across the row where it sells
online". Four products shown four different ways would read as broken. The check guards against
one card layout being reused across several sections of a page, which this page does not do — its
other sections are a ruled price list, a 6/6 split and the hero.

**`neighbour` — `section#roast` on `/roastery`, at 390 only.** Headless Chrome reports
`prefers-reduced-motion: reduce` by default, so the dealt `photo-chapters` moment renders its
still, which `moments.md` says is "as tall as its content at rest" and therefore not a whole
number of screens. Measured over CDP with reduced motion set to `no-preference`, `#roast` is
exactly **2532px at 390×844 — three whole screens** — and every other section lands whole;
`check.mjs` reports no findings at 1440, 1024, 820 or 768.

## Things worth knowing about the build

- **The kit's scripts load after hydration.** `system.js` rewrites the nav and the hero in place;
  loaded from the head it won the race against React and broke hydration on every page. It is now
  injected from a `useEffect`, and the console is clean on all four pages.
- **Reuse a Chrome profile between runs and the checkers read a stale stylesheet.** One `sparse`
  finding chased for several rounds turned out to be a cached `page.css`; with a fresh profile the
  same section measured 919px and passed. Use a new `--profile` for a verification run.
- **`photo-upscale` and `oversized images` pull in opposite directions** for a portrait slot cut
  from a landscape source: enough height means too much width. Both are satisfied by serving
  pre-cropped 4:5 files (330 / 564 / 960) rather than letting `object-fit` crop a wide original.
- **Tailwind is not loaded on the café pages.** Only the ordering screens use shadcn, and
  `AppShell` brings it with them — 68 KiB the café pages never touch.

## Assumed facts, and what the café must still supply

- **Prices and hours** — assumed, `data-assumed` on every value, and therefore no open-now line.
- **Address** — the brief gives a town only, so there is **no street, no district, no map link and
  no directions button** on any page. The street is the café's to supply.
- **No phone, no printed email, no domain, no handle.** `.socials` is empty: the brief gives none,
  and `copy.md` forbids printing invented ones.
- **Photographs** — fifteen are licensed stand-ins from the kit's library (Wikimedia Commons, CC0 /
  CC BY / CC BY-SA), each to be replaced by a shoot at the café's own bar and roaster. Every footer
  carries the one credits line. The hero and the four drink cut-outs are the project's own files.
- `coffee-macro.jpg` is unused: "beans filling the frame" is on the café trade's *never* list.
- **Currency** — the project prices in `$`; confirm that against Nairobi.

## WARNs kept

7 to 10 a page, none blocking. The recurring ones: `section-gaps` (sections parted by space, which
is the dealt `space` rhythm); `photo-set` and `photo-credit` (the stand-ins above); `assumed`
(every assumed fact); `action-repeat` (the nav's button and the hero's on one screen, which the
checker warns about by design and the house allows).

## Replacing the hero photograph

Drop a 2400px-wide shot of the room from the door in as `src/assets/about-shop.jpg`, then:

```sh
ffmpeg -y -i src/assets/about-shop.jpg -c:v libwebp -q:v 82 \
       public/assets/img/photo-room.webp
ffmpeg -y -i src/assets/about-shop.jpg -vf "crop=ih*0.8:ih:iw*0.2:0,scale=780:975:flags=lanczos" \
       -c:v libwebp -q:v 80 public/assets/img/photo-room-phone.webp
```

Then update `width`/`height` on `room` in `src/lib/site.ts`. Nothing else changes.

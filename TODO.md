# Tomeband — Illustrations Checklist (`TODO.md`)

Nano Banana (`gemini-nano-banana-3`) returned `HTTP 503: No capacity available for model gemini-nano-banana-3 on the server` on `unit-05` after 2 retries (15s and 20s waits).

All `next/image` illustration slots, `sizes`, `alt` text, lazy-loading, and Night-mode `.unit-art` dimming are wired via `src/lib/illustrations.ts`. Missing unit illustrations gracefully keep the clean ProgressRing design until generated.

## Completed & Verified (10 / 36)

- [x] `public/images/hero-desk-day.webp` (`1280×720`, `< 300 KB`) — Master style reference
- [x] `public/images/hero-desk-night.webp` (`1280×720`, `< 300 KB`) — Night desk with lamp glow
- [x] `public/images/og-share.webp` (`1200×630`, `< 100 KB`) — OpenGraph / Twitter share card
- [x] `public/images/empty-journal.webp` (`512×512`, `< 100 KB`) — Journal empty state
- [x] `public/images/empty-review.webp` (`512×512`, `< 100 KB`) — Review empty state
- [x] `public/images/empty-notes.webp` (`512×512`, `< 100 KB`) — Margin notes empty state
- [x] `public/images/units/unit-01.webp` (`512×512`, `< 100 KB`) — U01 Advertising
- [x] `public/images/units/unit-02.webp` (`512×512`, `< 100 KB`) — U02 Ageing Population
- [x] `public/images/units/unit-03.webp` (`512×512`, `< 100 KB`) — U03 Architecture & Housing
- [x] `public/images/units/unit-04.webp` (`512×512`, `< 100 KB`) — U04 Art and the Arts

## Style Reference for Remaining 26 Units

- **Style Reference:** `public/images/hero-desk-day.webp`
- **Style:** 1:1 square hand-painted matte gouache on the sunlit wooden study desk / warm cream cotton paper (`#faf7f2`), walnut wood, charcoal ink, and deep study green (`#1f6b3a`) accent. Strictly zero text, letters, numbers, logos, real people, or copyrighted characters.

## Missing Unit Illustrations (26 remaining — `512×512` WebP, `< 100 KB` each)

- [ ] `public/images/units/unit-05.webp` — U05 Business & Economy (antique brass balance scales, closed study-green cloth ledger, blank matte brass coins)
- [ ] `public/images/units/unit-06.webp` — U06 Character & Leadership (brass pocket compass with green enamel ring — no letters — beside a carved walnut chess king)
- [ ] `public/images/units/unit-07.webp` — U07 Communication (cream envelope sealed with study-green wax beside two ceramic cups linked by green twine)
- [ ] `public/images/units/unit-08.webp` — U08 Crime & Laws (walnut gavel resting on a deep study-green hardcover volume beside an antique brass key)
- [ ] `public/images/units/unit-09.webp` — U09 Culture & Traditions (hand-painted terracotta folk bowl, woven green textile ribbon, small brass lantern)
- [ ] `public/images/units/unit-10.webp` — U10 Education (stack of cream textbooks topped with a small wooden desk globe with abstract green continents and ribbon bookmark)
- [ ] `public/images/units/unit-11.webp` — U11 Entertainment & Leisure (vintage brass binoculars, folded green theatre programme without text, ceramic teacup)
- [ ] `public/images/units/unit-12.webp` — U12 Environment & Animals (small ceramic watering can, sprouted oak seedling in terracotta pot, painted songbird figurine)
- [ ] `public/images/units/unit-13.webp` — U13 Ethics (simple brass plumb bob and smooth river stones balanced neatly beside a green linen notebook)
- [ ] `public/images/units/unit-14.webp` — U14 Family & Upbringing (nested wooden matryoshka silhouettes without faces, warm ceramic teapot, knitted green coaster)
- [ ] `public/images/units/unit-15.webp` — U15 Fashion & Clothes (wooden thread spools in cream and deep green, brass tailor's shears, folded linen cloth swatch)
- [ ] `public/images/units/unit-16.webp` — U16 Food & Nutrition (ceramic mortar and pestle, fresh green herbs, ripe fig and slice of rustic bread on a linen napkin)
- [ ] `public/images/units/unit-17.webp` — U17 Globalisation & Poverty (woven reed basket beside a miniature brass ship's compass and green silk ribbon connecting two ceramic bowls)
- [ ] `public/images/units/unit-18.webp` — U18 Health (ceramic mortar with chamomile blossoms, green glass apothecary bottle without label, fresh green apple)
- [ ] `public/images/units/unit-19.webp` — U19 History (wax-sealed cream parchment scroll tied with green cord beside an antique brass magnifying glass)
- [ ] `public/images/units/unit-20.webp` — U20 Language (brass dip-pen nib, deep green glass inkwell, folded accordion-style blank cream booklet)
- [ ] `public/images/units/unit-21.webp` — U21 Media & Celebrities (vintage brass-and-leather box camera beside a small study-green studio spotlight miniature)
- [ ] `public/images/units/unit-22.webp` — U22 People (Ages) (three graduated wooden stepping blocks with a sapling leaf at one end and a warm brass lantern at the other)
- [ ] `public/images/units/unit-23.webp` — U23 Science & Technology (antique brass-and-green tabletop microscope beside two glass test tubes holding clear botanical sprigs)
- [ ] `public/images/units/unit-24.webp` — U24 Society (interlocking carved wooden geometric puzzle pieces in walnut, cream, and deep study green resting on warm paper)
- [ ] `public/images/units/unit-25.webp` — U25 Space Exploration (brass armillary sphere with a small deep-green glass marble planet resting on a wooden stand)
- [ ] `public/images/units/unit-26.webp` — U26 Sports (vintage stitched leather ball miniature, brass stopwatch without numbers, folded green cotton towel)
- [ ] `public/images/units/unit-27.webp` — U27 State, Gov & Taxes (miniature classical stone column capital paperweight resting beside a study-green folio tied with ribbon)
- [ ] `public/images/units/unit-28.webp` — U28 Success & Failure (small ceramic kintsugi bowl mended with warm gold line beside a sprig of green laurel)
- [ ] `public/images/units/unit-29.webp` — U29 Travel & Transport (folded blank cream road map with green-painted route lines, vintage brass luggage tag without text, miniature train ticket)
- [ ] `public/images/units/unit-30.webp` — U30 Work (leather-bound study-green satchel clasp, brass paperclips in a ceramic dish, neatly stacked cream notebooks)

## How to Activate Remaining Units Once Generated

1. Add the generated image paths under `"units"` in `scripts/image-sources.json`.
2. Run `node scripts/optimize-images.mjs` (resizes to `512×512` WebP `< 100 KB` and regenerates `src/lib/illustrations.ts`).
3. Run `npm run build` — every unit stop on Path and unit header updates automatically.

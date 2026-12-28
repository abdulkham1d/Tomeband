# Tomeband — Illustrations Checklist (`TODO.md`)

Nano Banana (`gemini-nano-banana-3`) reached its hard quota limit (`HTTP 429: RESOURCE_EXHAUSTED`, resets in ~4h55m) on `unit-18` after generating `unit-06` through `unit-17` cleanly.

All `next/image` illustration slots, `sizes`, `alt` text, lazy-loading, and Night-mode `.unit-art` dimming are wired via `src/lib/illustrations.ts`. Missing unit illustrations (`unit-18`..`unit-30`) gracefully keep the clean ProgressRing design until generated.

## Completed & Verified (23 / 36)

- [x] `public/images/hero-desk-day.webp` (`1280×720`, `< 300 KB`) — Master style reference
- [x] `public/images/hero-desk-night.webp` (`1280×720`, `< 300 KB`) — Night desk with lamp glow
- [x] `public/images/og-share.webp` (`1200×630`, `< 100 KB`) — OpenGraph / Twitter share card
- [x] `public/images/empty-journal.webp` (`512×512`, `< 100 KB`) — Journal empty state
- [x] `public/images/empty-review.webp` (`512×512`, `< 100 KB`) — Review empty state
- [x] `public/images/empty-notes.webp` (`512×512`, `< 100 KB`) — Margin notes empty state
- [x] `public/images/units/unit-01.webp` (`512×512`, `< 100 KB`) — U01 Advertising
- [x] `public/images/units/unit-02.webp` (`512×512`, `< 100 KB`) — U02 Ageing Population
- [x] `public/images/units/unit-03.webp` (`512×512`, `< 100 KB`) — U03 Architecture and Housing
- [x] `public/images/units/unit-04.webp` (`512×512`, `< 100 KB`) — U04 Art
- [x] `public/images/units/unit-05.webp` (`512×512`, `< 100 KB`) — U05 Business and Shopping
- [x] `public/images/units/unit-06.webp` (`512×512`, `< 100 KB`) — U06 Character and Leadership
- [x] `public/images/units/unit-07.webp` (`512×512`, `< 100 KB`) — U07 Communication
- [x] `public/images/units/unit-08.webp` (`512×512`, `< 100 KB`) — U08 Crime and Punishment
- [x] `public/images/units/unit-09.webp` (`512×512`, `< 100 KB`) — U09 Culture and Traditions
- [x] `public/images/units/unit-10.webp` (`512×512`, `< 100 KB`) — U10 Education
- [x] `public/images/units/unit-11.webp` (`512×512`, `< 100 KB`) — U11 Entertainment and Leisure
- [x] `public/images/units/unit-12.webp` (`512×512`, `< 100 KB`) — U12 Environment
- [x] `public/images/units/unit-13.webp` (`512×512`, `< 100 KB`) — U13 Ethics
- [x] `public/images/units/unit-14.webp` (`512×512`, `< 100 KB`) — U14 Family and Upbringing
- [x] `public/images/units/unit-15.webp` (`512×512`, `< 100 KB`) — U15 Fashion and Clothes
- [x] `public/images/units/unit-16.webp` (`512×512`, `< 100 KB`) — U16 Food
- [x] `public/images/units/unit-17.webp` (`512×512`, `< 100 KB`) — U17 Globalisation and Poverty

## Style Reference for Remaining 13 Units

- **Style Reference:** `public/images/hero-desk-day.webp`
- **Style:** 1:1 square hand-painted matte gouache on the sunlit wooden study desk / warm cream cotton paper (`#faf7f2`), walnut wood, charcoal ink, and deep study green (`#1f6b3a`) accent. Strictly zero text, letters, numbers, logos, real people, or copyrighted characters.

## Missing Unit Illustrations (13 remaining — `512×512` WebP, `< 100 KB` each)

- [ ] `public/images/units/unit-18.webp` — U18 Health (ceramic mortar with chamomile blossoms, green glass apothecary bottle without label, fresh green apple)
- [ ] `public/images/units/unit-19.webp` — U19 History (wax-sealed cream parchment scroll tied with green cord beside an antique brass magnifying glass)
- [ ] `public/images/units/unit-20.webp` — U20 Language (brass dip-pen nib, deep green glass inkwell, folded accordion-style blank cream booklet)
- [ ] `public/images/units/unit-21.webp` — U21 Media and Fame (vintage brass-and-leather box camera beside a small study-green studio spotlight miniature)
- [ ] `public/images/units/unit-22.webp` — U22 Young and Old (three graduated wooden stepping blocks with a sapling leaf at one end and a warm brass lantern at the other)
- [ ] `public/images/units/unit-23.webp` — U23 Science and Technology (antique brass-and-green tabletop microscope beside two glass test tubes holding clear botanical sprigs)
- [ ] `public/images/units/unit-24.webp` — U24 Society (interlocking carved wooden geometric puzzle pieces in walnut, cream, and deep study green resting on warm paper)
- [ ] `public/images/units/unit-25.webp` — U25 Space Exploration (brass armillary sphere with a small deep-green glass marble planet resting on a wooden stand)
- [ ] `public/images/units/unit-26.webp` — U26 Sports (vintage stitched leather ball miniature, brass stopwatch without numbers, folded green cotton towel)
- [ ] `public/images/units/unit-27.webp` — U27 Government and Taxes (miniature classical stone column capital paperweight resting beside a study-green folio tied with ribbon)
- [ ] `public/images/units/unit-28.webp` — U28 Success and Failure (small ceramic kintsugi bowl mended with warm gold line beside a sprig of green laurel)
- [ ] `public/images/units/unit-29.webp` — U29 Travel and Transport (folded blank cream road map with green-painted route lines, vintage brass luggage tag without text, miniature train ticket)
- [ ] `public/images/units/unit-30.webp` — U30 Work (leather-bound study-green satchel clasp, brass paperclips in a ceramic dish, neatly stacked cream notebooks)

## How to Activate Remaining Units Once Quota Resets

1. Add the generated image paths under `"units"` in `scripts/image-sources.json`.
2. Run `node scripts/optimize-images.mjs` (resizes to `512×512` WebP `< 100 KB` and regenerates `src/lib/illustrations.ts`).
3. Run `npm run build` — every unit stop on Path and unit header updates automatically.

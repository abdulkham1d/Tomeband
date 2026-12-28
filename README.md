# Tomeband — IELTS Topic Book Study Desk

Tomeband is a calm, book-inspired IELTS study platform built around 30 real academic topics (660 target words, 8 interactive steps per unit). It combines iPhone-clean navigation and timers with an open-book desk layout, 3-colour highlighter, margin notes, SM-2 spaced repetition, a streak journal, and a Power BI–style analytics dashboard.

## Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + semantic Light (warm paper desk) & Night (warm dark desk with soft lamp glow) themes
- **Typography:** System UI (`SF Pro` / `Inter` fallback) for controls, `Literata` serif for reading passages & essays, `tabular-nums` for timers and KPIs
- **Motion:** `motion/react` with `MotionConfig reducedMotion="user"`
- **Analytics:** Recharts + TanStack Table (`@tanstack/react-table`)
- **Icons:** `lucide-react`

## Key Features

- **Book-Style Study Desk (`/session` & `/units/[id]`):** Paper page with `Literata` serif reading text, bookmark ribbon on the current step, soft page-turn transitions, right-hand margin notes on desktop, and a slide-up bottom sheet on mobile.
- **3-Colour Highlighter & Send to Review:** Select any text on a unit page to highlight in Amber, Sage, or Sky, attach a margin note, or send the phrase straight into your SM-2 Review queue. Everything persists across reloads and appears in Journal.
- **Full-Screen Focus Session (`/session`):** Count-up or countdown timer (25/45/60 min or custom) calculated from timestamps so it survives page refresh, rolling iPhone-style digits, pause/resume, mute button, and post-session `"What did I learn?"` journal prompt.
- **Ambient Study Sounds:** Off by default. Synthesised Web Audio Rain included out of the box; drop an optional `/public/sounds/library.mp3` file in place to automatically enable the Library ambience option in `/settings`.
- **Winding 30-Unit Path (`/units`):** All 30 units openable with zero locks, grouped by week with SVG progress rings and a `"You are here"` marker.
- **Journal (`/journal`):** 5-week streak calendar (a day counts after finishing one step), working Streak Freeze (bridges 1 rest day per week when enabled), study minutes, saved highlights, margin notes, and reflections.
- **SM-2 Review (`/review`):** Real SM-2 ease/interval scheduling across all 30 units and custom highlighted phrases, with the same due count displayed in Today, Review, and the nav badge.
- **Power BI–Style Dashboard (`/analytics`):** Cross-filter slicers, 5 KPI cards, Weekly Velocity & Band Trajectory, 4-Criterion Radar/Bar toggle, clickable 30-unit mastery heatmap, Mon–Sun study hours, sortable Weak Words table, retention curve, real **mock-test score input**, and an explicit **`Show demo data`** switch (OFF by default).
- **Onboarding & Profile (`/onboarding`, `/account`):** 7 single-question setup steps with an honest 30-unit feasibility calculator before your exam date.

## Data Layer & Privacy

All reads and writes go through a single repository abstraction (`src/lib/storage-repository.ts`), currently backed by `localStorage` and designed to swap cleanly to Supabase with Row Level Security later. Exported JSON backups explicitly exclude any optional API key.

## Local Development

```bash
npm install
npm run dev
```

### Verify All 30 Unit Content Files

```bash
node scripts/verify-units.mjs
```

### Production Build

```bash
npm run build
npm run start
```

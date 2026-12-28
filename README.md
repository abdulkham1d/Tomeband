# Tomeband — IELTS Topic Book Study Desk

Tomeband is a calm, book-inspired IELTS study platform built around 30 academic topics (660 target words, 8 interactive steps per unit). It pairs iPhone-clean navigation and rolling timers with an open-book study desk, full-screen Focus Mode, 3-colour highlighter, margin notes, SM-2 spaced repetition, a streak journal, a Power BI–style analytics dashboard, and optional Google sign-in with Supabase cloud sync.

## Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Light (warm paper desk) & Night (warm dark desk with soft lamp glow) themes
- **Typography:** System UI (`SF Pro` / `Inter` fallback) for controls, `Literata` serif for reading passages & essays, `tabular-nums` for timers and KPIs
- **Motion:** `motion/react` with `MotionConfig reducedMotion="user"`
- **Analytics:** Recharts + TanStack Table (`@tanstack/react-table`)
- **Auth & Cloud Sync (Optional):** `@supabase/supabase-js` + `@supabase/ssr` (Google OAuth + Postgres RLS)

## Key Features

- **Book-Style Study Desk (`/session` & `/units/[id]`):** Paper page with `Literata` serif reading text, bookmark ribbon on the current step, soft page-turn transitions, right-hand margin notes on desktop, and a slide-up bottom sheet on mobile.
- **Reusable Focus Mode:** Optional `"Focus"` button on all 8 steps of every unit, Study Session, and Review. Fills the viewport (`100dvh` with safe-area insets and thumb-zone bottom actions), uses true Fullscreen where supported with a full-page overlay fallback, and preserves position & typed answers on Exit or `Esc`. Flashcards support tap/Space flip plus touch swipe and arrow keys.
- **3-Colour Highlighter & Send to Review:** Select text on any study page to highlight in Amber, Sage, or Sky, attach a margin note, or send a phrase straight into SM-2 Review. Persists across reload and appears in Journal.
- **Ambient Study Sounds:** Off by default. Web Audio synthesised Rain is built in; optionally add `/public/sounds/library.mp3` to enable the Library choice in `/settings`.
- **Winding 30-Unit Path (`/units`):** All 30 units openable with zero locks, grouped by week with SVG progress rings and `"You are here"`.
- **Journal (`/journal`):** 5-week streak calendar (a day counts after finishing one step), working Streak Freeze (1 rest day per week), study minutes, highlights, margin notes, and `"What did I learn?"` reflections.
- **SM-2 Review (`/review`):** Real SM-2 scheduling across all 30 units and custom highlighted phrases, with identical due counts everywhere.
- **Power BI–Style Dashboard (`/analytics`):** Cross-filter slicers, 5 KPI cards, velocity chart, 4-criterion Radar/Bar toggle, study hours, 30-unit heatmap, sortable weak words table, retention chart, real **mock-test score input**, and a `"Show demo data"` switch (OFF by default).
- **Guest Mode + Optional Google Sign-In:** Works offline locally without any environment variables. When signed in with Google via Supabase, local data merges safely on first sign-in without overwriting non-empty or newer cloud data, failed saves stay local with `"Not synced"` retry, signing out syncs first before clearing local data, and Profile includes self-service **Delete account**.

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` if you want to connect Supabase locally (never commit `.env.local`):

```bash
cp .env.example .env.local
```

## Deploying to Vercel with Supabase

### 1. Create a Supabase Project & Run the SQL Migration

1. Create a project in [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor** and run `supabase/migrations/20261228000001_tomeband_init.sql`.
   - Creates `public.profiles` and `public.user_study_state` with `ON DELETE CASCADE` to `auth.users(id)`.
   - Enables Row Level Security on every table, revokes `anon`/`PUBLIC` access, grants `authenticated` only, and restricts every row to `(select auth.uid()) = user_id`.
   - Creates `public.delete_my_account()` so signed-in users can permanently delete only their own account.

### 2. Enable Google Sign-In in Supabase Auth

1. Go to **Authentication → Providers → Google** in Supabase and enable it with your Google Cloud OAuth Client ID and Client Secret.
2. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to your production Vercel URL (e.g. `https://tomeband.vercel.app`).
   - Add Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://your-vercel-domain.vercel.app/auth/callback`

### 3. Deploy on Vercel

1. Import the repository into Vercel (Root Directory: `tomeband` if inside a parent folder).
2. Add these two environment variables in Vercel Project Settings (optional — omitting them deploys Tomeband in local guest mode):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (use the modern publishable key from Supabase API Keys, not the legacy anon key)
3. Deploy!

## Verification Scripts

```bash
# Verify all 30 unit files (structure, 22 unique words, 260-300w essays, 12 drills, no repeats)
node scripts/verify-units.mjs --require30

# Audit case-sensitive imports (for Linux/Vercel builds) and proofread all 30 units
node scripts/audit-content-and-imports.mjs

# Optimize verified illustrations to WebP (< 100 KB / < 300 KB)
node scripts/optimize-images.mjs

# Production build
npm run build
```

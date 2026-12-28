"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { BrandMark } from "@/components/AppShell";
import {
  EightStepExplorer,
  HeroSessionPreview,
  YourDaySection,
} from "@/components/LandingPreviews";
import { ILLUSTRATIONS } from "@/lib/illustrations";
import { ALL_30_UNITS_META } from "@/lib/units-data";
import { useStudy } from "@/lib/study-store";

export default function LandingPage() {
  const prefersReducedMotion = useReducedMotion();
  const { authUser, config, resolvedTheme } = useStudy();
  const startHref = authUser || config.onboardingCompleted ? "/dashboard" : "/onboarding";
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };
  const isNight = resolvedTheme === "dark";
  const deskArtSrc = isNight
    ? (ILLUSTRATIONS.heroDeskNight ?? ILLUSTRATIONS.heroDeskDay)
    : (ILLUSTRATIONS.heroDeskDay ?? ILLUSTRATIONS.heroDeskNight);

  // Honest unit availability derived directly from data
  const readyUnits = ALL_30_UNITS_META.filter((u) => u.hasFullContent);
  const comingUnits = ALL_30_UNITS_META.filter((u) => !u.hasFullContent);

  return (
    <div className="bg-[var(--bg-main)] text-[var(--ink-primary)]">
      {/* SECTION 1 — HERO (one soft entrance on load, large live session preview) */}
      <section className="min-h-[calc(100svh-64px)] flex items-center py-12 sm:py-16">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[1120px] w-full px-5 sm:px-8 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center"
        >
          <div className="lg:col-span-5 grid gap-6">
            <h1 className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.035em] leading-[1.08] text-[var(--ink-primary)]">
              IELTS vocabulary, reading, writing and speaking practice
            </h1>
            <p className="text-[19px] leading-[1.65] text-[var(--ink-muted)] max-w-[38ch]">
              Study the IELTS Topic Book like an open book on your desk — start instantly as a guest, or sign in with Google to sync across devices.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4">
              <motion.div whileTap={tapMotion} className="inline-block">
                <Link
                  href={startHref}
                  className="min-h-[52px] px-8 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
                >
                  <span>{authUser ? "Open Today" : "Start studying"}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </motion.div>
              {!authUser && (
                <Link
                  href="/login"
                  className="min-h-[44px] px-3 inline-flex items-center text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
                >
                  Sign in with Google
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <HeroSessionPreview />
          </div>
        </motion.div>
      </section>

      {/* DESK ILLUSTRATION — Day & Night Gouache Scene (lazy-loaded below first screen) */}
      {deskArtSrc && (
        <section
          aria-label="Study desk atmosphere"
          className="border-t border-[var(--border-subtle)] py-14 sm:py-20"
        >
          <div className="mx-auto max-w-[1120px] px-5 sm:px-8 grid gap-5">
            <figure className="grid gap-3">
              <div className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-card)] bg-[var(--bg-paper)]">
                <Image
                  src={deskArtSrc}
                  alt={
                    isNight
                      ? "Hand-painted gouache study desk at night lit by a brass and green desk lamp over an open book with a green ribbon bookmark"
                      : "Hand-painted gouache sunlit wooden study desk with an open book, green ribbon bookmark, ceramic mug of tea, fountain pen, and potted plant"
                  }
                  fill
                  loading="lazy"
                  sizes="(max-width: 1120px) 100vw, 1120px"
                  className="object-cover"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[15px] text-[var(--ink-muted)]">
                <span>
                  {isNight
                    ? "Night desk mode — warm walnut desk with soft lamp glow for late-evening study."
                    : "Daylight paper mode — switch to Night desk anytime from the top corner."}
                </span>
                <span className="text-[14px]">Hand-painted gouache study desk</span>
              </figcaption>
            </figure>
          </div>
        </section>
      )}

      {/* SECTION 2 — ONE UNIT, 8 STEPS */}
      <section className="border-t border-[var(--border-subtle)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-8 grid gap-10">
          <div className="max-w-[54ch] grid gap-3">
            <h2 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12]">
              One unit, 8 steps
            </h2>
            <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
              Select any step below to try real Unit 01: Advertising content in its own study layout.
            </p>
          </div>

          <EightStepExplorer />
        </div>
      </section>

      {/* SECTION 3 — YOUR DAY */}
      <section className="border-t border-[var(--border-subtle)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-8 grid gap-10">
          <div className="max-w-[54ch] grid gap-3">
            <h2 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12]">
              Your day
            </h2>
            <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
              A quiet daily routine that fits your real schedule, with a full-screen session timer, highlights, journal, and SM-2 review.
            </p>
          </div>

          <YourDaySection />
        </div>
      </section>

      {/* SECTION 4 — HONEST STATUS (derived dynamically from ALL_30_UNITS_META) */}
      <section className="border-t border-[var(--border-subtle)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-8 grid gap-10">
          <div className="max-w-[58ch] grid gap-3">
            <h2 className="text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.12]">
              What is ready now
            </h2>
            <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)] tabular-nums-ios">
              {comingUnits.length === 0
                ? `All ${readyUnits.length} units (660 target words) include all 8 interactive steps — word list, reading, model essay, breakdown, word upgrades, essay studio, 4 drills, and speaking.`
                : `${readyUnits.length} of ${ALL_30_UNITS_META.length} units have all 8 interactive steps ready today. The remaining ${comingUnits.length} units have their word list and reading openable now.`}
            </p>
          </div>

          {comingUnits.length === 0 ? (
            <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 border-t border-[var(--border-subtle)] pt-6 text-[16px]">
              {readyUnits.map((u) => (
                <li key={u.id}>
                  <Link
                    href={`/units/${u.id}`}
                    className="py-2 flex items-center justify-between gap-2.5 group hover:text-[var(--accent-primary)] transition-colors"
                  >
                    <span className="flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[14px] tabular-nums-ios text-[var(--ink-muted)] shrink-0">
                        {u.code}
                      </span>
                      <span className="truncate font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                        {u.title}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent-primary)] shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" /> 8 steps
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <div className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4 grid gap-4">
                <h3 className="text-[16px] font-semibold text-[var(--accent-primary)] tabular-nums-ios">
                  All 8 steps ready ({readyUnits.length})
                </h3>
                <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                  {readyUnits.map((u) => (
                    <li key={u.id} className="py-4 grid gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[19px] font-semibold text-[var(--ink-primary)]">
                          {u.code} · {u.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[14px] font-medium text-[var(--accent-primary)]">
                          <Check className="w-4 h-4" aria-hidden="true" /> 8 steps
                        </span>
                      </div>
                      <p className="text-[16px] leading-[1.6] text-[var(--ink-muted)]">
                        {u.totalWords} words, reading passage, model essay, 4 drills, and speaking cue card.
                      </p>
                      <div className="pt-1">
                        <Link
                          href={`/units/${u.id}`}
                          className="min-h-[44px] inline-flex items-center gap-1.5 text-[16px] font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Open {u.code} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-8 grid gap-4">
                <h3 className="text-[16px] font-semibold text-[var(--ink-muted)] tabular-nums-ios">
                  Words &amp; Reading open ({comingUnits.length})
                </h3>
                <ol className="grid sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-4 text-[16px] text-[var(--ink-muted)]">
                  {comingUnits.map((u) => (
                    <li key={u.id} className="py-1 flex items-baseline gap-2.5 min-w-0">
                      <span className="text-[14px] tabular-nums-ios text-[var(--ink-muted)] shrink-0">
                        {u.code}
                      </span>
                      <Link
                        href={`/units/${u.id}`}
                        className="truncate text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
                      >
                        {u.title}
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5 — FINAL CTA & FOOTER */}
      <section className="border-t border-[var(--border-subtle)] pt-20 pb-12">
        <div className="mx-auto max-w-[1120px] px-5 sm:px-8 grid gap-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="grid gap-2.5 max-w-[46ch]">
              <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.1]">
                Begin Unit 01 today
              </h2>
              <p className="text-[18px] leading-[1.65] text-[var(--ink-muted)]">
                No sign-in required. Answer 7 quick questions to build your plan, or sign in with Google anytime to sync with Supabase.
              </p>
            </div>
            <motion.div whileTap={tapMotion} className="self-start sm:self-auto">
              <Link
                href={startHref}
                className="min-h-[52px] px-8 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
              >
                <span>Start studying</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>

          <footer className="border-t border-[var(--border-subtle)] pt-6 flex flex-wrap items-center justify-between gap-4 text-[16px] text-[var(--ink-muted)]">
            <BrandMark />
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
              <Link href="/about" className="min-h-[44px] inline-flex items-center hover:text-[var(--ink-primary)] transition-colors">
                About
              </Link>
              <Link href="/privacy" className="min-h-[44px] inline-flex items-center hover:text-[var(--ink-primary)] transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="min-h-[44px] inline-flex items-center hover:text-[var(--ink-primary)] transition-colors">
                Terms
              </Link>
            </nav>
            <span className="text-[15px]">Tomeband</span>
          </footer>
        </div>
      </section>
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";

export default function FrontPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-16 sm:py-24 grid gap-12"
    >
      <header className="grid gap-5">
        <p className="text-[16px] font-medium text-[var(--accent-primary)]">
          IELTS Topic Book · 30 units · 660 words
        </p>
        <h1 className="text-[40px] sm:text-[50px] font-semibold tracking-[-0.035em] leading-[1.08]">
          Study one IELTS unit at a time, without clutter.
        </h1>
        <p className="text-[19px] leading-[1.7] text-[var(--ink-muted)]">
          Flashcards, reading passages, model essays, timed drills, and speaking cue cards in one calm study space.
        </p>
        <div className="pt-2 flex flex-wrap items-center gap-4">
          <Link
            href="/dashboard"
            className="min-h-[52px] px-8 rounded-full bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
          >
            <span>Start studying</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/onboarding"
            className="text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            Set up your plan
          </Link>
        </div>
      </header>

      <section className="border-t border-[var(--border-subtle)] pt-8 grid gap-4">
        <h2 className="text-[20px] font-semibold">How it works</h2>
        <ol className="divide-y divide-[var(--border-subtle)] text-[18px] leading-[1.7]">
          <li className="py-3.5">1. Open Today and press Start session.</li>
          <li className="py-3.5">2. Study words, reading, writing, drills, and speaking step by step.</li>
          <li className="py-3.5">3. Review missed words when they come due and track honest progress.</li>
        </ol>
      </section>

      <footer className="border-t border-[var(--border-subtle)] pt-6 flex flex-wrap items-center justify-between gap-4 text-[15px] text-[var(--ink-muted)]">
        <div className="flex flex-wrap gap-5">
          <Link href="/about" className="hover:text-[var(--ink-primary)]">About</Link>
          <Link href="/privacy" className="hover:text-[var(--ink-primary)]">Privacy</Link>
          <Link href="/terms" className="hover:text-[var(--ink-primary)]">Terms</Link>
        </div>
        <span>Tomeband</span>
      </footer>
    </motion.div>
  );
}

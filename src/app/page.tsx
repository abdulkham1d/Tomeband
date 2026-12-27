"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, BarChart3, Layers, Mic, PenLine } from "lucide-react";
import { ALL_30_UNITS_META, UNIT_1_VOCAB } from "@/lib/units-data";
import { BrandMark } from "@/components/AppShell";

const PREVIEW_UNITS = [1, 2, 10, 12, 23, 30];

export default function FrontPage() {
  const [selectedUnitId, setSelectedUnitId] = useState(1);
  const [selectedWord, setSelectedWord] = useState(UNIT_1_VOCAB[0]);

  const activeUnit =
    ALL_30_UNITS_META.find((u) => u.id === selectedUnitId) ?? ALL_30_UNITS_META[0];

  return (
    <div>
      {/* SECTION 1 — SPLIT HERO */}
      <section className="min-h-[calc(100svh-72px)] flex items-center py-12 md:py-16">
        <div className="mx-auto max-w-[1280px] w-full px-6 md:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 grid gap-5"
          >
            <p className="text-[14px] font-medium text-[var(--accent-primary)] inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
              30 IELTS units · 660 target words
            </p>
            <h1 className="font-display text-[44px] sm:text-[56px] leading-[1.05] tracking-[-0.04em] font-normal">
              IELTS Topic Book study app
            </h1>
            <p className="text-[18px] leading-[1.6] text-[var(--ink-muted)] max-w-[44ch]">
              Turn the 488-page IELTS Topic Book into a structured study plan with flashcards, reading passages, timed Task 2 writing, drills, and speaking practice.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/onboarding"
                className="min-h-[46px] px-6 rounded-lg bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-medium text-[15px] inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
              >
                Start Unit 1 <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard"
                className="min-h-[46px] px-6 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-medium text-[15px] inline-flex items-center gap-2 hover:border-[var(--ink-primary)] transition-colors"
              >
                Open Dashboard
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 rounded-2xl bg-[var(--bg-sky-panel)] p-6 md:p-8 grid gap-5"
          >
            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between text-[14px]">
                <span className="font-medium">
                  Unit 01 · <span className="text-[var(--accent-primary)] font-semibold">Advertising</span>
                </span>
                <span className="text-[13px] text-[var(--ink-muted)]">22 target words</span>
              </div>
              <div className="p-3 grid gap-2">
                {UNIT_1_VOCAB.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 rounded-lg bg-[var(--bg-main)] flex items-center justify-between gap-3 text-[14px]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{item.word}</span>
                      <span className="text-[var(--ink-muted)] hidden sm:inline"> — {item.collocation}</span>
                    </div>
                    <span className="text-[13px] text-[var(--ink-muted)] shrink-0">
                      {item.pos}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-5 py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[13px] text-[var(--accent-primary)] font-medium">Available now</p>
                <p className="font-semibold text-[15px]">Unit 01 Advertising (8 interactive parts)</p>
              </div>
              <Link href="/units/1" className="text-[14px] font-semibold text-[var(--accent-primary)] hover:underline shrink-0">
                Open Unit 01 →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2 — INTERACTIVE WORKBOOK PREVIEW */}
      <section id="workspace" className="py-20 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="mx-auto max-w-[1280px] w-full px-6 md:px-10 grid gap-10">
          <div className="max-w-[780px]">
            <h2 className="font-display text-[32px] md:text-[42px] leading-[1.1] tracking-[-0.035em] font-normal">
              One workbook across 30 exam topics.{" "}
              <span className="text-[var(--ink-muted)]">Inspect Unit 01 words or preview upcoming units.</span>
            </h2>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] overflow-hidden grid lg:grid-cols-12">
            <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 grid gap-1.5 content-start">
              <p className="text-[13px] font-medium text-[var(--ink-muted)] px-2 pb-1">Topic book units</p>
              {PREVIEW_UNITS.map((id) => {
                const u = ALL_30_UNITS_META.find((x) => x.id === id)!;
                const active = u.id === selectedUnitId;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUnitId(u.id)}
                    className={`min-h-[44px] px-3 rounded-lg flex items-center justify-between text-[14px] text-left cursor-pointer transition-colors ${
                      active ? "bg-[var(--bg-card)] font-semibold border border-[var(--border-subtle)]" : "hover:bg-black/5"
                    }`}
                  >
                    <span>{u.title}</span>
                    <span className={`text-[13px] ${active ? "text-[var(--accent-primary)]" : "text-[var(--ink-muted)]"}`}>
                      {u.code}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-9 p-6 md:p-8 grid md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-7 grid gap-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <h3 className="font-display text-[20px] font-semibold">
                    Unit {activeUnit.id}: {activeUnit.title}
                  </h3>
                  <Link href={`/units/${activeUnit.id}`} className="text-[14px] text-[var(--accent-primary)] font-medium hover:underline">
                    {activeUnit.hasFullContent ? "Open all 8 parts →" : "Coming soon →"}
                  </Link>
                </div>

                {activeUnit.hasFullContent ? (
                  <>
                    <p className="text-[16px] leading-[1.7]">
                      Select any target word from Unit 01 Advertising to inspect its definition and common exam trap.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {UNIT_1_VOCAB.slice(0, 4).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedWord(v)}
                          className={`min-h-[44px] px-4 rounded-lg border text-[14px] font-medium cursor-pointer transition-colors ${
                            selectedWord.id === v.id
                              ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-inverse)]"
                              : "bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--ink-primary)]"
                          }`}
                        >
                          {v.word}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[16px] leading-[1.7] text-[var(--ink-muted)]">
                      Full 8-part study content for <strong>{activeUnit.title}</strong> is coming soon. Key topic words planned for this unit:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeUnit.sampleWords.map((w) => (
                        <span
                          key={w}
                          className="px-3.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px]"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="md:col-span-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-3">
                {activeUnit.hasFullContent ? (
                  <>
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="font-display text-[20px] font-semibold">{selectedWord.word}</h4>
                      <span className="text-[13px] text-[var(--ink-muted)]">{selectedWord.pos}</span>
                    </div>
                    <p className="text-[15px] text-[var(--ink-muted)]">{selectedWord.definition}</p>
                    <div className="rounded-lg bg-[var(--bg-sand-panel)] border-l-4 border-[var(--accent-primary)] p-3.5 text-[14px]">
                      <p className="text-[13px] font-semibold text-[var(--accent-primary)] mb-1">IELTS note</p>
                      <p>{selectedWord.warning}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <h4 className="font-display text-[18px] font-semibold">{activeUnit.warningTitle}</h4>
                    <p className="text-[15px] text-[var(--ink-muted)]">{activeUnit.warningBody}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — FOUR STUDY MODULES */}
      <section className="py-20 border-t border-[var(--border-subtle)]">
        <div className="mx-auto max-w-[1280px] px-6 md:px-10 grid gap-10">
          <h2 className="font-display text-[32px] md:text-[42px] leading-[1.1] tracking-[-0.035em] font-normal max-w-[760px]">
            Four connected study tools.{" "}
            <span className="text-[var(--ink-muted)]">Every drill mistake feeds your review deck.</span>
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              { icon: Layers, title: "Review cards from real mistakes", desc: "Words you miss in drills or mark 'Again' move into your personal review queue.", href: "/review", bg: "bg-[var(--bg-sand-panel)]" },
              { icon: PenLine, title: "Write Task 2 essays", desc: "Clean writing sheet with live word count, target phrase tracking, and auto-saved drafts.", href: "/units/1", bg: "bg-[var(--bg-sky-panel)]" },
              { icon: Mic, title: "Practice Speaking Parts 1 to 3", desc: "Cue card with 1-minute prep and 2-minute talk timers plus model responses.", href: "/units/1", bg: "bg-[var(--bg-accent-tint)]" },
              { icon: BarChart3, title: "Track real study progress", desc: "Words learned, study time, and graded drill scores computed strictly from your activity.", href: "/analytics", bg: "bg-[var(--bg-surface)]" },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.title}
                  href={m.href}
                  className="group rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-7 grid gap-4 hover:-translate-y-0.5 transition-transform"
                >
                  <span className="w-10 h-10 rounded-xl bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] inline-flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-[20px] font-semibold mb-1.5 group-hover:text-[var(--accent-primary)] transition-colors">{m.title}</h3>
                    <p className="text-[15px] text-[var(--ink-muted)]">{m.desc}</p>
                  </div>
                  <div className={`h-16 rounded-xl ${m.bg} px-4 flex items-center justify-between`}>
                    <span className="text-[14px] font-medium">Open</span>
                    <ArrowRight className="w-4 h-4 text-[var(--accent-primary)]" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4 — FOOTER */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] py-16">
        <div className="mx-auto max-w-[1280px] px-6 md:px-10 grid gap-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-[36px] md:text-[48px] leading-[1.05] tracking-[-0.035em] font-normal">Start Unit 1</h2>
              <p className="text-[17px] text-[var(--ink-muted)] mt-2">Begin with Unit 01 Advertising and track every word, drill, and session honestly.</p>
            </div>
            <Link
              href="/onboarding"
              className="min-h-[48px] px-7 rounded-lg bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-medium inline-flex items-center gap-2 self-start md:self-auto"
            >
              Build my study plan <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="pt-8 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4 text-[14px] text-[var(--ink-muted)]">
            <BrandMark />
            <div className="flex flex-wrap gap-6">
              <Link href="/about" className="hover:text-[var(--ink-primary)]">About &amp; Book Credits</Link>
              <Link href="/privacy" className="hover:text-[var(--ink-primary)]">Privacy</Link>
              <Link href="/terms" className="hover:text-[var(--ink-primary)]">Terms</Link>
              <Link href="/dashboard" className="hover:text-[var(--ink-primary)]">Dashboard</Link>
            </div>
            <span className="text-[14px]">© 2026 Tomeband</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

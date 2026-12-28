"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Maximize2, RotateCcw } from "lucide-react";
import { FocusModeShell } from "@/components/FocusModeShell";
import { ILLUSTRATIONS } from "@/lib/illustrations";
import { ALL_30_UNITS_META, getUnitVocab } from "@/lib/units-data";
import { WordReviewRecord } from "@/lib/study-metrics";
import { useStudy } from "@/lib/study-store";

interface ResolvedReviewCard {
  id: string;
  unitId: number;
  unitLabel: string;
  word: string;
  pos: string;
  collocation: string;
  definition: string;
  example: string;
  warning: string;
  review?: WordReviewRecord;
}

function previewSm2Intervals(rec?: WordReviewRecord): {
  again: string;
  hard: string;
  good: string;
  easy: string;
} {
  const prevReps = rec?.reps ?? 0;
  const prevEase = rec?.ease ?? 2.5;
  const prevInterval = rec?.intervalDays ?? 0;

  const hardDays = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
  const goodDays =
    prevReps === 0 ? 1 : prevReps === 1 ? 6 : Math.max(6, Math.round(prevInterval * prevEase));
  const easyEase = prevEase + 0.15;
  const easyDays =
    prevReps === 0
      ? 4
      : prevReps === 1
      ? 10
      : Math.max(10, Math.round(prevInterval * easyEase * 1.3));

  return {
    again: "10m",
    hard: `${hardDays}d`,
    good: `${goodDays}d`,
    easy: `${easyDays}d`,
  };
}

export default function ReviewPage() {
  const prefersReducedMotion = useReducedMotion();
  const { metrics, wordReviews, customReviewCards, recordWordReview } = useStudy();
  const [practiceAllStudied, setPracticeAllStudied] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const resolveCard = useCallback(
    (wordId: string): ResolvedReviewCard | null => {
      const rec = wordReviews[wordId];
      const custom = customReviewCards[wordId];
      const unitId = rec?.unitId ?? custom?.unitId ?? 1;
      const unitMeta = ALL_30_UNITS_META.find((u) => u.id === unitId) ?? ALL_30_UNITS_META[0];
      const unitLabel = `${unitMeta.code} · ${unitMeta.title}`;

      if (custom) {
        return {
          id: custom.id,
          unitId,
          unitLabel,
          word: custom.word,
          pos: "saved phrase",
          collocation: unitMeta.title,
          definition: custom.context,
          example: custom.context,
          warning: unitMeta.warningBody,
          review: rec,
        };
      }

      const unitVocab = getUnitVocab(unitId);
      const found = unitVocab.find((v) => v.id === wordId);
      if (!found) return null;
      return {
        id: found.id,
        unitId,
        unitLabel,
        word: found.word,
        pos: found.pos,
        collocation: found.collocation,
        definition: found.definition,
        example: found.example,
        warning: found.warning,
        review: rec,
      };
    },
    [wordReviews, customReviewCards]
  );

  const studiedIds = useMemo(() => Object.keys(wordReviews), [wordReviews]);

  const deck = useMemo(() => {
    const ids = practiceAllStudied ? studiedIds : metrics.dueWordIds;
    return ids
      .map((id) => resolveCard(id))
      .filter((item): item is ResolvedReviewCard => Boolean(item));
  }, [practiceAllStudied, studiedIds, metrics.dueWordIds, resolveCard]);

  const done = deck.length > 0 && index >= deck.length;
  const current = deck[index];
  const intervals = useMemo(() => previewSm2Intervals(current?.review), [current]);

  const rate = useCallback(
    (quality: 1 | 2 | 3 | 4) => {
      if (!current) return;
      recordWordReview(current.unitId, current.id, quality);
      setFlipped(false);
      setSessionReviewed((n) => n + 1);
      if (practiceAllStudied) {
        setIndex((i) => i + 1);
      } else {
        setIndex(0);
      }
    },
    [current, recordWordReview, practiceAllStudied]
  );

  const moveCard = useCallback(
    (delta: 1 | -1) => {
      if (deck.length <= 1) return;
      setFlipped(false);
      setIndex((i) => (i + delta + deck.length) % deck.length);
    },
    [deck.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" && current && !done) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight" && current && !done) {
        e.preventDefault();
        moveCard(1);
      } else if (e.key === "ArrowLeft" && current && !done) {
        e.preventDefault();
        moveCard(-1);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key) && current && !done) {
        rate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, current, done, rate, moveCard]);

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="grid gap-1">
          <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
            Review
          </h1>
          <p className="text-[17px] text-[var(--ink-muted)] tabular-nums-ios">
            {metrics.dueCardsToday} review card{metrics.dueCardsToday === 1 ? "" : "s"} due ·{" "}
            {metrics.reviewedToday} done today
          </p>
        </div>

        <div className="flex items-center gap-2">
          {deck.length > 0 && !done && (
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => setFocusMode(true)}
              aria-label="Enter focus mode"
              className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Focus</span>
            </motion.button>
          )}
          {studiedIds.length > 0 && metrics.dueCardsToday === 0 && !practiceAllStudied && (
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => {
                setPracticeAllStudied(true);
                setIndex(0);
                setFlipped(false);
              }}
              className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] cursor-pointer"
            >
              Practice {studiedIds.length} studied word{studiedIds.length === 1 ? "" : "s"}
            </motion.button>
          )}
        </div>
      </header>

      {deck.length === 0 ? (
        <div className="grid gap-6">
          {ILLUSTRATIONS.emptyReview && (
            <div className="relative w-36 h-36 rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-paper)]">
              <Image
                src={ILLUSTRATIONS.emptyReview}
                alt="Hand-painted gouache illustration of cream paper flashcards tied with a deep green ribbon"
                fill
                loading="lazy"
                sizes="144px"
                className="object-cover unit-art"
              />
            </div>
          )}
          <h2 className="text-[24px] font-semibold tracking-[-0.02em]">
            {studiedIds.length === 0 ? "No cards due yet" : "You are all caught up"}
          </h2>
          <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
            {studiedIds.length === 0
              ? "Study words in any unit, grade a drill, or highlight a phrase and click Send to Review to build your SM-2 queue."
              : "Every card you studied is scheduled for later using SM-2 intervals. Come back when new cards are due."}
          </p>
          <div>
            <Link
              href={`/units/${metrics.activeUnit.id}`}
              className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
            >
              <span>Study {metrics.activeUnit.code}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : done ? (
        <div className="grid gap-6">
          <CheckCircle2 className="w-8 h-8 text-[var(--accent-primary)]" />
          <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
            Review finished
          </h2>
          <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)] tabular-nums-ios">
            You reviewed {sessionReviewed} card{sessionReviewed === 1 ? "" : "s"}.
          </p>
          <div className="flex flex-wrap gap-3">
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => {
                setIndex(0);
                setFlipped(false);
                setSessionReviewed(0);
              }}
              className="min-h-[46px] px-5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[16px] font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Practice again
            </motion.button>
            <Link
              href="/dashboard"
              className="min-h-[46px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2"
            >
              Back to Today <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : current ? (
        <FocusModeShell
          active={focusMode}
          onExit={() => setFocusMode(false)}
          progressLabel={`Card ${index + 1} of ${deck.length} · ${current.unitLabel}`}
          bottomBar={
            <div className="grid gap-2">
              {!flipped ? (
                <div className="flex items-center justify-between gap-2">
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    disabled={deck.length <= 1}
                    onClick={() => moveCard(-1)}
                    aria-label="Previous card"
                    className="min-h-[48px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={() => setFlipped(true)}
                    className="min-h-[48px] flex-1 max-w-[240px] rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold cursor-pointer"
                  >
                    Reveal answer
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    disabled={deck.length <= 1}
                    onClick={() => moveCard(1)}
                    aria-label="Next card"
                    className="min-h-[48px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </motion.button>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      [1, "Again", intervals.again],
                      [2, "Hard", intervals.hard],
                      [3, "Good", intervals.good],
                      [4, "Easy", intervals.easy],
                    ] as const
                  ).map(([q, label, interval]) => (
                    <motion.button
                      key={label}
                      type="button"
                      whileTap={tapMotion}
                      onClick={() => rate(q)}
                      className={`min-h-[52px] rounded-2xl border px-2 py-1.5 flex flex-col items-center justify-center cursor-pointer ${
                        label === "Good"
                          ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)] border-[var(--accent-primary)]"
                          : "bg-[var(--bg-card)] text-[var(--ink-primary)] border-[var(--border-subtle)]"
                      }`}
                    >
                      <span className="text-[14px] font-semibold">{label}</span>
                      <span className="text-[12px] tabular-nums-ios opacity-80">{interval}</span>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>
          }
        >
        <div className="grid gap-6">
          <div className="flex items-center justify-between text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
            <span>
              Card {index + 1} of {deck.length} ·{" "}
              <strong className="font-medium text-[var(--ink-primary)]">{current.unitLabel}</strong>
            </span>
            <span className="hidden sm:inline">Space to flip · ←/→ or swipe · 1–4 to answer</span>
          </div>

          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                touchStartXRef.current = null;
                if (startX === null) return;
                const endX = e.changedTouches[0]?.clientX ?? startX;
                const delta = endX - startX;
                if (Math.abs(delta) >= 48) {
                  moveCard(delta < 0 ? 1 : -1);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className="cursor-pointer outline-none select-none"
            >
              <AnimatePresence mode="wait" initial={false}>
                {!flipped ? (
                  <motion.div
                    key={`front-${current.id}`}
                    initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="min-h-[280px] rounded-3xl bg-[var(--bg-paper)] px-5 sm:px-8 py-8 sm:py-10 shadow-[var(--shadow-card)] border border-[var(--border-subtle)] flex flex-col justify-between text-center"
                  >
                    <div className="text-[15px] text-[var(--ink-muted)]">
                      {current.pos} · ease {(current.review?.ease ?? 2.5).toFixed(2)}
                    </div>
                    <div className="grid gap-3 py-4">
                      <h2 className="text-[30px] sm:text-[40px] font-semibold tracking-[-0.03em] break-words">
                        {current.word}
                      </h2>
                      <p className="font-reading text-[17px] leading-[1.7] text-[var(--ink-muted)]">
                        &ldquo;
                        {current.example.replace(
                          new RegExp(current.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
                          "________"
                        )}
                        &rdquo;
                      </p>
                    </div>
                    <div className="text-[16px] text-[var(--accent-primary)] font-medium">
                      Tap to reveal answer
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`back-${current.id}`}
                    initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="min-h-[280px] rounded-3xl bg-[var(--bg-paper)] px-5 sm:px-8 py-6 sm:py-8 shadow-[var(--shadow-card)] border border-[var(--border-subtle)] flex flex-col justify-between gap-4"
                  >
                    <div className="grid gap-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-[24px] font-semibold">{current.word}</h3>
                        <span className="text-[15px] text-[var(--accent-primary)] font-medium">
                          {current.collocation}
                        </span>
                      </div>
                      <p className="font-reading text-[18px] leading-[1.7]">{current.definition}</p>
                      {current.example !== current.definition && (
                        <p className="font-reading text-[16px] leading-[1.7] text-[var(--ink-muted)] italic">
                          &ldquo;{current.example}&rdquo;
                        </p>
                      )}
                    </div>
                    <p className="text-[15px] leading-[1.6] text-[var(--ink-muted)] border-t border-[var(--border-subtle)] pt-3">
                      <strong className="text-[var(--accent-primary)]">Note:</strong> {current.warning}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {!focusMode && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                [1, "Again", intervals.again],
                [2, "Hard", intervals.hard],
                [3, "Good", intervals.good],
                [4, "Easy", intervals.easy],
              ] as const
            ).map(([q, label, interval]) => (
              <motion.button
                key={label}
                type="button"
                whileTap={tapMotion}
                disabled={!flipped}
                onClick={() => rate(q)}
                className={`min-h-[56px] rounded-2xl border px-3 py-2 flex flex-col items-center justify-center cursor-pointer transition-opacity disabled:opacity-40 ${
                  label === "Good"
                    ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)] border-[var(--accent-primary)]"
                    : "bg-[var(--bg-card)] text-[var(--ink-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
                }`}
              >
                <span className="text-[16px] font-semibold">{label}</span>
                <span
                  className={`text-[14px] tabular-nums-ios ${
                    label === "Good" ? "opacity-85" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {interval}
                </span>
              </motion.button>
            ))}
          </div>
          )}
        </div>
        </FocusModeShell>
      ) : null}
    </motion.div>
  );
}

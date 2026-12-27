"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { UNIT_1_VOCAB } from "@/lib/units-data";
import { useStudy } from "@/lib/study-store";

export default function ReviewPage() {
  const prefersReducedMotion = useReducedMotion();
  const { metrics, wordReviews, recordWordReview } = useStudy();
  const [practiceAllStudied, setPracticeAllStudied] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  const vocabById = useMemo(
    () => new Map(UNIT_1_VOCAB.map((v) => [v.id, v])),
    []
  );

  const studiedIds = useMemo(() => Object.keys(wordReviews), [wordReviews]);

  const deck = useMemo(() => {
    const ids = practiceAllStudied ? studiedIds : metrics.dueWordIds;
    return ids
      .map((id) => vocabById.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [practiceAllStudied, studiedIds, metrics.dueWordIds, vocabById]);

  const done = deck.length > 0 && index >= deck.length;
  const current = deck[index];

  const rate = useCallback(
    (quality: 1 | 2 | 3 | 4) => {
      if (!current) return;
      recordWordReview(1, current.id, quality);
      setFlipped(false);
      setSessionReviewed((n) => n + 1);
      if (practiceAllStudied) {
        setIndex((i) => i + 1);
      } else {
        // Due deck shrinks automatically as cards get rescheduled into the future
        setIndex(0);
      }
    },
    [current, recordWordReview, practiceAllStudied]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" && current && !done) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key) && current && !done) {
        rate(Number(e.key) as 1 | 2 | 3 | 4);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, current, done, rate]);

  return (
    <div className="session-book-font min-h-[calc(100vh-56px)] bg-[#faf7f2] text-[#1a1917] px-5 sm:px-8 py-10 sm:py-14">
      <div className="mx-auto max-w-[65ch] grid gap-8">
        <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#e6dfd4] pb-5">
          <div>
            <h1 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em]">
              Review Cards
            </h1>
            <p className="text-[16px] text-[#5c5852] mt-1 tabular-nums-ios">
              {metrics.dueCardsToday} cards due · {metrics.reviewedToday} reviewed today
            </p>
          </div>

          {studiedIds.length > 0 && metrics.dueCardsToday === 0 && !practiceAllStudied && (
            <button
              type="button"
              onClick={() => {
                setPracticeAllStudied(true);
                setIndex(0);
                setFlipped(false);
              }}
              className="min-h-[40px] px-4 rounded-full bg-[#ede8df] text-[14px] font-medium text-[#1a1917] hover:bg-[#e4ded3] cursor-pointer"
            >
              Practice {studiedIds.length} studied word{studiedIds.length === 1 ? "" : "s"}
            </button>
          )}
        </header>

        {deck.length === 0 ? (
          <div className="py-6 grid gap-5">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">
              {studiedIds.length === 0 ? "No review cards yet" : "You are caught up for now"}
            </h2>
            <p className="text-[18px] leading-[1.7] text-[#5c5852]">
              {studiedIds.length === 0
                ? "Rate words in Unit 01 or grade a drill to add cards to your review queue."
                : `You have reviewed ${metrics.reviewedToday} card${metrics.reviewedToday === 1 ? "" : "s"} today and have 0 cards due right now.`}
            </p>
            <div>
              <Link
                href="/units/1"
                className="min-h-[48px] px-6 rounded-full bg-[#1f6b3a] text-white text-[15px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
              >
                <span>Study Unit 01 words</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : done ? (
          <div className="py-6 grid gap-5">
            <CheckCircle2 className="w-8 h-8 text-[#1f6b3a]" />
            <h2 className="text-[26px] font-semibold tracking-[-0.02em]">
              Review complete
            </h2>
            <p className="text-[18px] leading-[1.7] text-[#5c5852] tabular-nums-ios">
              You reviewed {sessionReviewed} card{sessionReviewed === 1 ? "" : "s"} in this session.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setIndex(0);
                  setFlipped(false);
                  setSessionReviewed(0);
                }}
                className="min-h-[44px] px-5 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Review again
              </button>
              <Link
                href="/dashboard"
                className="min-h-[44px] px-6 rounded-full bg-[#1f6b3a] text-white text-[15px] font-semibold inline-flex items-center gap-2"
              >
                Back to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : current ? (
          <div className="grid gap-6">
            <div className="flex items-center justify-between text-[15px] text-[#5c5852] tabular-nums-ios">
              <span>
                Card {index + 1} of {deck.length}
              </span>
              <span>Space to flip · 1–4 to answer</span>
            </div>

            <div className="perspective-1000">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <motion.div
                  animate={{ rotateY: flipped && !prefersReducedMotion ? 180 : 0 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.01 }
                      : { type: "spring", stiffness: 260, damping: 24 }
                  }
                  className="relative min-h-[340px] preserve-3d"
                >
                  <div
                    className={`absolute inset-0 backface-hidden rounded-3xl bg-white px-8 py-10 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between text-center ${
                      flipped && prefersReducedMotion ? "opacity-0 pointer-events-none" : ""
                    }`}
                  >
                    <div className="text-[15px] text-[#5c5852]">{current.pos}</div>
                    <div className="grid gap-3">
                      <h2 className="text-[36px] sm:text-[42px] font-semibold tracking-[-0.03em]">
                        {current.word}
                      </h2>
                      <p className="text-[17px] leading-[1.65] text-[#5c5852]">
                        &ldquo;{current.example.replace(new RegExp(current.word, "gi"), "________")}&rdquo;
                      </p>
                    </div>
                    <div className="text-[15px] text-[#1f6b3a] font-medium">Tap to reveal answer</div>
                  </div>

                  <div
                    className={`absolute inset-0 backface-hidden rounded-3xl bg-white px-8 py-8 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between gap-4 ${
                      prefersReducedMotion
                        ? flipped
                          ? "opacity-100"
                          : "opacity-0 pointer-events-none"
                        : "rotate-y-180"
                    }`}
                  >
                    <div className="grid gap-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[24px] font-semibold">{current.word}</h3>
                        <span className="text-[15px] text-[#1f6b3a] font-medium">
                          {current.collocation}
                        </span>
                      </div>
                      <p className="text-[19px] leading-[1.65]">{current.definition}</p>
                      <p className="text-[17px] leading-[1.65] text-[#5c5852] italic">
                        &ldquo;{current.example}&rdquo;
                      </p>
                    </div>
                    <p className="text-[15px] leading-[1.6] text-[#5c5852] border-t border-[#ece6dd] pt-3">
                      <strong className="text-[#1f6b3a]">Note:</strong> {current.warning}
                    </p>
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  [1, "Again", "10m"],
                  [2, "Hard", "1d"],
                  [3, "Good", "6d"],
                  [4, "Easy", "14d"],
                ] as const
              ).map(([q, label, interval]) => (
                <button
                  key={label}
                  type="button"
                  disabled={!flipped}
                  onClick={() => rate(q)}
                  className={`min-h-[54px] rounded-2xl border px-3 py-2 flex flex-col items-center justify-center cursor-pointer transition-opacity disabled:opacity-40 ${
                    label === "Good"
                      ? "bg-[#1f6b3a] text-white border-[#1f6b3a]"
                      : "bg-white text-[#1a1917] border-[#e2dcd2] hover:border-[#1f6b3a]"
                  }`}
                >
                  <span className="text-[15px] font-semibold">{label}</span>
                  <span
                    className={`text-[13px] tabular-nums-ios ${
                      label === "Good" ? "text-white/85" : "text-[#5c5852]"
                    }`}
                  >
                    {interval}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";
import {
  ALL_30_UNITS_META,
  COMMON_ESSAY_TRAPS,
  getUnitReadingPassage,
  getUnitVocab,
  VocabItem,
} from "@/lib/units-data";
import { getUnitFullContent } from "@/lib/units";
import { UnitPartId } from "@/lib/unit-parts-data";
import { createEmptyUnitProgress } from "@/lib/study-metrics";
import { useStudy } from "@/lib/study-store";

export interface PartActivityStatus {
  ready: boolean;
  hint: string;
}

interface SessionPartRendererProps {
  unitId: number;
  partId: UnitPartId;
  onStatusChange: (partId: UnitPartId, status: PartActivityStatus) => void;
}

function fmtMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function SessionPartRenderer({
  unitId,
  partId,
  onStatusChange,
}: SessionPartRendererProps) {
  const prefersReducedMotion = useReducedMotion();
  const {
    config,
    unitsProgress,
    wordReviews,
    highlights,
    togglePrioritizeWord,
    updateDrillAnswers,
    updateSummaryDraft,
    updateEssayDraft,
    markSpeakingPracticed,
    recordWordReview,
  } = useStudy();

  const stepHighlights = useMemo(
    () => highlights.filter((h) => h.unitId === unitId && h.partId === partId),
    [highlights, unitId, partId]
  );

  const renderHighlightedText = (text: string, keyPrefix: string) => {
    if (stepHighlights.length === 0) return text;
    let nodes: React.ReactNode[] = [text];
    stepHighlights.forEach((hl, hIdx) => {
      const q = hl.quote.trim();
      if (q.length < 3) return;
      const markClass =
        hl.color === "sage"
          ? "bg-[#60b67d]/30 text-inherit rounded px-0.5"
          : hl.color === "sky"
          ? "bg-[#6ba8d6]/30 text-inherit rounded px-0.5"
          : "bg-[#ecc456]/35 text-inherit rounded px-0.5";
      nodes = nodes.flatMap<React.ReactNode>((node, nIdx) => {
        if (typeof node !== "string") return [node];
        const idx = node.toLowerCase().indexOf(q.toLowerCase());
        if (idx === -1) return [node];
        const before = node.slice(0, idx);
        const match = node.slice(idx, idx + q.length);
        const after = node.slice(idx + q.length);
        return [
          before,
          <mark key={`${keyPrefix}-hl-${hIdx}-${nIdx}`} className={markClass}>
            {match}
          </mark>,
          after,
        ].filter((part) => part !== "");
      });
    });
    return nodes;
  };

  const unitMeta = ALL_30_UNITS_META.find((u) => u.id === unitId) ?? ALL_30_UNITS_META[0];
  const fullContent = useMemo(() => getUnitFullContent(unitId), [unitId]);
  const unitProg = unitsProgress[unitId] ?? createEmptyUnitProgress();
  const vocabList = useMemo(() => getUnitVocab(unitId), [unitId]);
  const vocabById = useMemo(
    () => new Map(vocabList.map((item) => [item.id, item])),
    [vocabList]
  );
  const readingPassage = useMemo(() => getUnitReadingPassage(unitId), [unitId]);

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  // P1 local UI state (ratings persist in wordReviews)
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const touchStartXRef = React.useRef<number | null>(null);

  // Keyboard navigation for P1 flashcards (ArrowLeft/ArrowRight to move, Space to flip)
  useEffect(() => {
    if (partId !== "p1") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setFlipped(false);
        setCardIdx((i) => (i + 1) % vocabList.length);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setFlipped(false);
        setCardIdx((i) => (i === 0 ? vocabList.length - 1 : i - 1));
      } else if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [partId, vocabList.length]);

  // P2 local UI state (summaryDraft persists in unitsProgress)
  const [contextGuess, setContextGuess] = useState(false);
  const [revealedGuessIds, setRevealedGuessIds] = useState<Record<string, boolean>>({});
  const [inspectedWord, setInspectedWord] = useState<VocabItem | null>(null);
  const [inspectedWordIds, setInspectedWordIds] = useState<string[]>([]);
  const [showModelSummary, setShowModelSummary] = useState(false);

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
    setInspectedWord(null);
    setInspectedWordIds([]);
    setRevealedGuessIds({});
    setShowModelSummary(false);
    setReadParaIds([]);
    setRevealedBreakIds([]);
    setMatrixTab("usage");
    setVisitedMatrixTabs(["usage"]);
    setShowEssayPlan(false);
    setDrillTab("A");
    setSpkTab(2);
    setVisitedSpkTabs([2]);
    setShowSpkModel(false);
  }, [unitId]);

  // P3 local UI state
  const [readParaIds, setReadParaIds] = useState<string[]>([]);

  // P4 local UI state
  const [revealedBreakIds, setRevealedBreakIds] = useState<string[]>([]);

  // P5 local UI state
  const [matrixTab, setMatrixTab] = useState<"collocations" | "usage" | "linkers">("usage");
  const [visitedMatrixTabs, setVisitedMatrixTabs] = useState<string[]>(["usage"]);

  // P6 local UI state (essayDraft persists in unitsProgress)
  const [showEssayPlan, setShowEssayPlan] = useState(false);

  // P7 local tab state (answers & score persist in unitsProgress.drillAnswers)
  const [drillTab, setDrillTab] = useState<"A" | "B" | "C" | "D">("A");

  // P8 Speaking cue-card timer state (speakingPracticed persists in unitsProgress)
  const [spkTab, setSpkTab] = useState<1 | 2 | 3>(2);
  const [visitedSpkTabs, setVisitedSpkTabs] = useState<number[]>([2]);
  const [showSpkModel, setShowSpkModel] = useState(false);
  const [spkMode, setSpkMode] = useState<"prep" | "talk">("prep");
  const [spkRunning, setSpkRunning] = useState(false);
  const [spkStartedAt, setSpkStartedAt] = useState<number | null>(null);
  const [spkAccumMs, setSpkAccumMs] = useState(0);
  const [spkNow, setSpkNow] = useState<number>(0);

  useEffect(() => {
    if (!spkRunning) return;
    setSpkNow(Date.now());
    const id = window.setInterval(() => setSpkNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [spkRunning]);

  const spkDurationMs = spkMode === "prep" ? 60_000 : 120_000;
  const spkElapsedMs =
    spkAccumMs + (spkRunning && spkStartedAt ? Math.max(0, spkNow - spkStartedAt) : 0);
  const spkRemainingSec = Math.max(0, Math.ceil((spkDurationMs - spkElapsedMs) / 1000));

  useEffect(() => {
    if (spkRunning && spkRemainingSec === 0) {
      setSpkRunning(false);
      setSpkAccumMs(spkDurationMs);
      setSpkStartedAt(null);
    }
  }, [spkRunning, spkRemainingSec, spkDurationMs]);

  const ratedUnitWordCount = useMemo(
    () => Object.values(wordReviews).filter((r) => r.unitId === unitId).length,
    [wordReviews, unitId]
  );

  const summaryText = unitProg.summaryDraft;
  const essayDraft = unitProg.essayDraft;
  const { exA, exB, exC, exD, graded: drillsGraded } = unitProg.drillAnswers;

  const summaryWords = useMemo(
    () => summaryText.trim().split(/\s+/).filter(Boolean).length,
    [summaryText]
  );

  const essayWords = useMemo(
    () => essayDraft.trim().split(/\s+/).filter(Boolean).length,
    [essayDraft]
  );

  const targetPhrases = useMemo(
    () => fullContent?.essayStudio.targetPhrases ?? [],
    [fullContent]
  );

  const detectedPhrases = useMemo(() => {
    const lower = essayDraft.toLowerCase();
    return targetPhrases.filter((p) => lower.includes(p.toLowerCase()));
  }, [essayDraft, targetPhrases]);

  const essayTraps = useMemo(
    () => COMMON_ESSAY_TRAPS.filter((t) => t.pattern.test(essayDraft)),
    [essayDraft]
  );

  const savedUpgradeCount = useMemo(
    () => config.prioritizedWordIds.filter((id) => id.startsWith(`p5-u${unitId}-`) || id.startsWith("p5-")).length,
    [config.prioritizedWordIds, unitId]
  );

  const drillStats = useMemo(() => {
    const drills = fullContent?.drills;
    if (!drills) {
      return {
        aAnswered: 0,
        bAnswered: 0,
        cAnswered: 0,
        dAnswered: 0,
        aTotal: 0,
        bTotal: 0,
        cTotal: 0,
        dTotal: 0,
        total: 0,
        answered: 0,
        correct: 0,
      };
    }
    const aTotal = drills.exA.length;
    const bTotal = drills.exB.length;
    const cTotal = drills.exC.length;
    const dTotal = drills.exD.length;
    const total = aTotal + bTotal + cTotal + dTotal;

    const aAnswered = drills.exA.filter((q) => Boolean(exA[q.id])).length;
    const bAnswered = drills.exB.filter((q) => Boolean(exB[q.id])).length;
    const cAnswered = drills.exC.filter((q) => Boolean(exC[q.id])).length;
    const dAnswered = drills.exD.filter((q) => (exD[q.id] ?? "").trim().length > 0).length;
    const answered = aAnswered + bAnswered + cAnswered + dAnswered;

    const aCorrect = drills.exA.filter((q) => {
      const expected = q.answerLetter ?? q.answer;
      return exA[q.id] === expected || exA[q.id] === q.answer;
    }).length;
    const bCorrect = drills.exB.filter((q) => exB[q.id] === q.answer).length;
    const cCorrect = drills.exC.filter((q) => exC[q.id] === q.answer).length;
    const dCorrect = drills.exD.filter(
      (q) => (exD[q.id] ?? "").trim().toLowerCase() === q.answer.toLowerCase()
    ).length;

    return {
      aAnswered,
      bAnswered,
      cAnswered,
      dAnswered,
      aTotal,
      bTotal,
      cTotal,
      dTotal,
      total,
      answered,
      correct: aCorrect + bCorrect + cCorrect + dCorrect,
    };
  }, [fullContent, exA, exB, exC, exD]);

  // Report honest activity completion status (Steps 1–2 work on all 30 units; Steps 3–8 require full unit content)
  useEffect(() => {
    const isStep1Or2 = partId === "p1" || partId === "p2";
    if (!fullContent && !isStep1Or2) {
      onStatusChange(partId, { ready: false, hint: "Content not written yet for this step" });
      return;
    }

    if (partId === "p1") {
      const ready = ratedUnitWordCount >= 3;
      onStatusChange("p1", {
        ready,
        hint: ready
          ? `${ratedUnitWordCount} words reviewed — ready to mark done`
          : `Flip and rate ${Math.max(0, 3 - ratedUnitWordCount)} more word${3 - ratedUnitWordCount === 1 ? "" : "s"} (${ratedUnitWordCount}/3)`,
      });
    } else if (partId === "p2") {
      const ready = inspectedWordIds.length >= 2 && summaryWords >= 60;
      onStatusChange("p2", {
        ready,
        hint: ready
          ? "Reading & 60+ word summary complete"
          : `Inspect ${Math.min(2, inspectedWordIds.length)}/2 highlighted words and write ${summaryWords}/60 words`,
      });
    } else if (partId === "p3" && fullContent) {
      const totalParas = fullContent.modelEssay.paragraphs.length;
      const ready = readParaIds.length >= totalParas;
      onStatusChange("p3", {
        ready,
        hint: ready
          ? `All ${totalParas} essay paragraphs read`
          : `Read and check off ${readParaIds.length}/${totalParas} paragraphs`,
      });
    } else if (partId === "p4" && fullContent) {
      const totalRows =
        fullContent.bodySections && fullContent.bodySections.length > 0
          ? fullContent.bodySections.length
          : fullContent.breakdown.length;
      const ready = revealedBreakIds.length >= totalRows;
      onStatusChange("p4", {
        ready,
        hint: ready
          ? `All ${totalRows} body paragraph breakdowns reviewed`
          : `Open all ${totalRows} breakdown sections (${revealedBreakIds.length}/${totalRows})`,
      });
    } else if (partId === "p5") {
      const ready = savedUpgradeCount >= 2 || visitedMatrixTabs.length >= 3;
      onStatusChange("p5", {
        ready,
        hint: ready
          ? "Vocabulary breakdown reviewed"
          : `Browse all 3 tabs (${visitedMatrixTabs.length}/3) or save 2 expressions (${savedUpgradeCount}/2)`,
      });
    } else if (partId === "p6") {
      const ready = essayWords >= 250 && essayTraps.length === 0;
      onStatusChange("p6", {
        ready,
        hint: ready
          ? "250+ word draft with zero traps"
          : essayTraps.length > 0
          ? `Fix ${essayTraps.length} IELTS trap${essayTraps.length > 1 ? "s" : ""} and reach 250 words (${essayWords}/250)`
          : `Write at least 250 words (${essayWords}/250)`,
      });
    } else if (partId === "p7") {
      const total = Math.max(1, drillStats.total);
      const ready = drillsGraded && drillStats.answered === total;
      onStatusChange("p7", {
        ready,
        hint: ready
          ? `Graded ${drillStats.correct}/${total} — ready to mark done`
          : drillStats.answered < total
          ? `Answer all 4 drills (${drillStats.answered}/${total}) then grade`
          : "Click Grade Drills to finish",
      });
    } else if (partId === "p8") {
      const ready = unitProg.speakingPracticed || visitedSpkTabs.length >= 3;
      onStatusChange("p8", {
        ready,
        hint: ready
          ? "Speaking practice logged — ready to mark done"
          : "Start the Cue Card timer or review Parts 1, 2 and 3",
      });
    }
  }, [
    fullContent,
    partId,
    ratedUnitWordCount,
    inspectedWordIds.length,
    summaryWords,
    readParaIds.length,
    revealedBreakIds.length,
    savedUpgradeCount,
    visitedMatrixTabs.length,
    essayWords,
    essayTraps.length,
    drillsGraded,
    drillStats.answered,
    drillStats.correct,
    drillStats.total,
    unitProg.speakingPracticed,
    visitedSpkTabs.length,
    onStatusChange,
  ]);

  // Never copy Unit 1's content into Steps 3–8 of units without full content!
  if (!fullContent && partId !== "p1" && partId !== "p2") {
    return (
      <div className="grid gap-5 py-6">
        <p className="text-[15px] font-medium text-[#5c5852]">
          {unitMeta.code} · {unitMeta.title}
        </p>
        <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917]">
          Content not written yet
        </h2>
        <p className="text-[18px] leading-[1.7] text-[#5c5852]">
          This step has not been written for {unitMeta.title} yet. You can study the Word List (Step 1) and Reading &amp; Summary (Step 2) for this unit now, or open Unit 01 for all 8 steps.
        </p>
        <div className="pt-1">
          <Link
            href="/units/1"
            className="min-h-[46px] px-6 rounded-full bg-[#1f6b3a] text-white text-[15px] font-semibold inline-flex items-center hover:opacity-92 transition-opacity"
          >
            Open Unit 01 (all 8 steps)
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================================
  // P1 — WORDS AS TACTILE FLASHCARDS (3D FLIP + PERSISTENT REVIEWS)
  // =========================================================================
  if (partId === "p1") {
    const card = vocabList[cardIdx] ?? vocabList[0];
    const existingReview = wordReviews[card.id];
    const handleRate = (quality: 1 | 2 | 3 | 4) => {
      recordWordReview(unitId, card.id, quality);
      setFlipped(false);
      setCardIdx((prev) => (prev + 1) % vocabList.length);
    };

    return (
      <div className="grid gap-8">
        <header className="flex items-baseline justify-between gap-4 border-b border-[#e6dfd4] pb-4">
          <div>
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              Word List
            </h2>
            <p className="text-[16px] text-[#5c5852] mt-1">
              Tap a card to reveal its meaning and collocation, then rate your recall.
            </p>
          </div>
          <div className="text-[15px] font-medium text-[#5c5852] shrink-0">
            <RollingCounter value={`${cardIdx + 1}/${vocabList.length}`} />
          </div>
        </header>

        <div className="perspective-1000">
          <div
            role="button"
            tabIndex={0}
            aria-label={flipped ? `Showing definition for ${card.word}` : `Flip card for ${card.word}`}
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
                setFlipped(false);
                if (delta < 0) {
                  setCardIdx((i) => (i + 1) % vocabList.length);
                } else {
                  setCardIdx((i) => (i === 0 ? vocabList.length - 1 : i - 1));
                }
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
                  key={`front-${card.id}`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-[280px] rounded-3xl bg-white px-5 sm:px-8 py-8 sm:py-10 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[15px] text-[#5c5852]">
                    <span>{card.pos}</span>
                    <span>{existingReview ? existingReview.status : "Tap to flip"}</span>
                  </div>
                  <div className="py-6 text-center">
                    <div className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#1a1917] break-words">
                      {card.word}
                    </div>
                  </div>
                  <div className="text-center text-[15px] text-[#5c5852]">
                    Collocation hint available on back
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`back-${card.id}`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-[280px] rounded-3xl bg-white px-5 sm:px-8 py-6 sm:py-8 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between gap-5"
                >
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[24px] font-semibold text-[#1a1917]">{card.word}</h3>
                      <span className="text-[15px] text-[#1f6b3a] font-medium">
                        {card.collocation}
                      </span>
                    </div>
                    <p className="text-[19px] leading-[1.65] text-[#1a1917]">{card.definition}</p>
                    <p className="text-[17px] leading-[1.65] text-[#5c5852] italic">
                      &ldquo;{card.example}&rdquo;
                    </p>
                  </div>

                  <p className="text-[15px] leading-[1.6] text-[#5c5852] border-t border-[#ece6dd] pt-3">
                    <strong className="font-semibold text-[#1f6b3a]">Note:</strong> {card.warning}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="grid gap-4">
          {flipped ? (
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
              {(
                [
                  [1, "Again", "10m"],
                  [2, "Hard", "1d"],
                  [3, "Good", "6d"],
                  [4, "Easy", "14d"],
                ] as const
              ).map(([quality, label, interval]) => (
                <motion.button
                  key={label}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => handleRate(quality)}
                  className={`min-h-[54px] rounded-2xl border px-1.5 sm:px-3 py-2 flex flex-col items-center justify-center cursor-pointer transition-colors ${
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
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={() => {
                  setFlipped(false);
                  setCardIdx((i) => (i === 0 ? vocabList.length - 1 : i - 1));
                }}
                className="min-h-[44px] px-4 rounded-xl text-[15px] font-medium text-[#5c5852] hover:text-[#1a1917] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Previous word
              </motion.button>
              <span className="text-[15px] text-[#5c5852]">
                Reviewed <RollingCounter value={`${ratedUnitWordCount}`} className="font-semibold text-[#1a1917]" /> of {vocabList.length}
              </span>
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={() => {
                  setFlipped(false);
                  setCardIdx((i) => (i + 1) % vocabList.length);
                }}
                className="min-h-[44px] px-4 rounded-xl text-[15px] font-medium text-[#5c5852] hover:text-[#1a1917] inline-flex items-center gap-1 cursor-pointer"
              >
                Next word <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // P2 — READING AS AN OPEN BOOK PAGE + PERSISTED SUMMARY DRAFT
  // =========================================================================
  if (partId === "p2" && readingPassage) {
    let guessCounter = 0;

    return (
      <article className="grid gap-8">
        <header className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#e6dfd4] pb-4">
          <div>
            <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              {readingPassage.title}
            </h2>
            <p className="text-[16px] text-[#5c5852] mt-1">
              Tap highlighted words to read their meaning in context.
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => {
              setContextGuess((v) => !v);
              setRevealedGuessIds({});
            }}
            className={`min-h-[44px] px-4 rounded-full text-[14px] font-medium cursor-pointer transition-colors ${
              contextGuess
                ? "bg-[#1f6b3a] text-white"
                : "bg-[#ede8df] text-[#1a1917] hover:bg-[#e5dfd4]"
            }`}
          >
            Context guess: {contextGuess ? "On" : "Off"}
          </motion.button>
        </header>

        <div className="font-reading grid gap-6 text-[19px] leading-[1.8] text-[var(--ink-primary)]">
          {readingPassage.paragraphs.map((segments, pIdx) => (
            <p key={`${readingPassage.unitId}-p-${pIdx}`}>
              {segments.map((seg, sIdx) => {
                if (seg.type === "text") {
                  return (
                    <React.Fragment key={`t-${pIdx}-${sIdx}`}>
                      {renderHighlightedText(seg.text, `r-${pIdx}-${sIdx}`)}
                    </React.Fragment>
                  );
                }
                const matched = vocabById.get(seg.wordId);
                if (!matched) return null;
                guessCounter += 1;
                const gNum = guessCounter;
                const masked = contextGuess && !revealedGuessIds[matched.id];
                const isSelected = inspectedWord?.id === matched.id;
                return (
                  <button
                    key={`w-${pIdx}-${sIdx}-${matched.id}`}
                    type="button"
                    onClick={() => {
                      setInspectedWord(matched);
                      setInspectedWordIds((prev) =>
                        prev.includes(matched.id) ? prev : [...prev, matched.id]
                      );
                      if (masked) {
                        setRevealedGuessIds((prev) => ({ ...prev, [matched.id]: true }));
                      }
                    }}
                    className={`mx-0.5 px-1.5 py-0.5 rounded-md font-medium cursor-pointer transition-colors ${
                      masked
                        ? "bg-[#1a1917] text-[#faf7f2] text-[16px]"
                        : isSelected
                        ? "bg-[#1f6b3a] text-white"
                        : "bg-[#e3efe7] text-[#1f6b3a] hover:bg-[#1f6b3a] hover:text-white"
                    }`}
                  >
                    {masked ? `Guess ${gNum}` : (seg.displayText ?? matched.word)}
                  </button>
                );
              })}
            </p>
          ))}
        </div>

        {inspectedWord && (
          <div className="border-t border-b border-[#e2dcd2] py-5 grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[19px] font-semibold text-[#1a1917]">
                {inspectedWord.word}{" "}
                <span className="text-[15px] font-normal text-[#5c5852]">
                  ({inspectedWord.pos})
                </span>
              </span>
              <span className="text-[15px] font-medium text-[#1f6b3a]">
                {inspectedWord.collocation}
              </span>
            </div>
            <p className="text-[17px] leading-[1.65] text-[#1a1917]">{inspectedWord.definition}</p>
            <p className="text-[15px] leading-[1.6] text-[#5c5852]">
              IELTS note: {inspectedWord.warning}
            </p>
          </div>
        )}

        <section className="grid gap-3 pt-2 border-t border-[#e6dfd4]">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[20px] font-semibold text-[#1a1917]">Your Summary</h3>
            <span
              className={`text-[15px] font-medium ${
                summaryWords >= 60 ? "text-[#1f6b3a]" : "text-[#5c5852]"
              }`}
            >
              <RollingCounter value={`${summaryWords}`} /> / 60 words
            </span>
          </div>
          <textarea
            rows={5}
            value={summaryText}
            onChange={(e) => updateSummaryDraft(unitId, e.target.value)}
            placeholder="Paraphrase the main ideas of the passage in at least 60 words..."
            className="w-full rounded-2xl bg-white border border-[#e6dfd4] px-5 py-4 text-[18px] leading-[1.7] text-[#1a1917] placeholder:text-[#86817a] outline-none focus:border-[#1f6b3a]"
          />
          <div className="flex items-center justify-between gap-3">
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={() => setShowModelSummary((s) => !s)}
                className="min-h-[44px] inline-flex items-center text-[15px] font-medium text-[#1f6b3a] hover:underline cursor-pointer"
              >
                {showModelSummary ? "Hide model summary" : "Compare with model summary"}
              </motion.button>
            <span className="text-[14px] text-[#5c5852]">Saved automatically</span>
          </div>
          {showModelSummary && (
            <p className="text-[17px] leading-[1.7] text-[#5c5852] pl-4 border-l-2 border-[#1f6b3a]">
              {readingPassage.modelSummary}
            </p>
          )}
        </section>
      </article>
    );
  }

  // =========================================================================
  // P3 — MODEL ESSAY
  // =========================================================================
  if (partId === "p3" && fullContent) {
    const modelEssay = fullContent.modelEssay;
    return (
      <article className="grid gap-8">
        <header className="border-b border-[#e6dfd4] pb-5 grid gap-1.5">
          <p className="text-[15px] text-[var(--accent-primary)] font-medium">
            {modelEssay.band} · {modelEssay.wordCount} words
          </p>
          <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-[#1a1917] leading-snug">
            {modelEssay.prompt}
          </h2>
        </header>

        <div className="grid gap-7">
          {modelEssay.paragraphs.map((para) => {
            const isRead = readParaIds.includes(para.id);
            return (
              <div key={para.id} className="grid gap-2.5 pb-6 border-b border-[#ece6dd] last:border-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium text-[#5c5852]">
                    {para.label} · {para.role}
                  </span>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={() =>
                      setReadParaIds((prev) =>
                        prev.includes(para.id)
                          ? prev.filter((x) => x !== para.id)
                          : [...prev, para.id]
                      )
                    }
                    className={`min-h-[44px] px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isRead
                        ? "bg-[#e3efe7] text-[#1f6b3a]"
                        : "bg-[#ede8df] text-[#5c5852] hover:text-[#1a1917]"
                    }`}
                  >
                    {isRead && <Check className="w-3.5 h-3.5" />}
                    {isRead ? "Read" : "Mark read"}
                  </motion.button>
                </div>
                <p className="font-reading text-[19px] leading-[1.8] text-[var(--ink-primary)]">
                  {renderHighlightedText(para.text, `e-${para.id}`)}
                </p>
              </div>
            );
          })}
        </div>

        {modelEssay.tip && (
          <p className="text-[16px] leading-[1.65] text-[#5c5852] pl-4 border-l-2 border-[#1f6b3a]">
            <strong className="font-semibold text-[#1a1917]">Tip:</strong> {modelEssay.tip}
          </p>
        )}
      </article>
    );
  }

  // =========================================================================
  // P4 — PARAGRAPH BREAKDOWN
  // =========================================================================
  if (partId === "p4" && fullContent) {
    const bodySections = fullContent.bodySections;
    if (bodySections && bodySections.length > 0) {
      return (
        <div className="grid gap-7">
          <header className="border-b border-[#e6dfd4] pb-4">
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              What Does Each Body Paragraph Include?
            </h2>
            <p className="text-[16px] text-[#5c5852] mt-1">
              Think of each body paragraph&apos;s main idea and supporting points, then open the model breakdown.
            </p>
          </header>

          <div className="divide-y divide-[#e6dfd4]">
            {bodySections.map((sec, idx) => {
              const secId = `body-sec-${idx + 1}`;
              const open = revealedBreakIds.includes(secId);
              return (
                <div key={secId} className="py-5 grid gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedBreakIds((prev) =>
                        prev.includes(secId) ? prev : [...prev, secId]
                      )
                    }
                    className="w-full text-left flex items-center justify-between gap-4 cursor-pointer min-h-[44px]"
                  >
                    <span className="text-[19px] font-semibold text-[#1a1917] leading-snug">
                      {sec.heading}
                    </span>
                    <span className="text-[14px] font-medium text-[#1f6b3a] shrink-0">
                      {open ? "Reviewed" : "Reveal model notes"}
                    </span>
                  </button>
                  {open && (
                    <dl className="grid gap-3 pt-1 pl-4 border-l-2 border-[#1f6b3a]/40 text-[17px] leading-[1.65]">
                      {sec.rows.map((r) => (
                        <div key={`${secId}-${r.label}`} className="grid gap-0.5">
                          <dt className="text-[14px] font-semibold text-[#1f6b3a]">{r.label}</dt>
                          <dd className="text-[#1a1917]">{r.answer}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="grid gap-7">
        <header className="border-b border-[#e6dfd4] pb-4">
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
            Paragraph Breakdown
          </h2>
          <p className="text-[16px] text-[#5c5852] mt-1">
            Tap each structural layer to compare how Body 1 and Body 2 develop the argument.
          </p>
        </header>

        <div className="divide-y divide-[#e6dfd4]">
          {fullContent.breakdown.map((row) => {
            const open = revealedBreakIds.includes(row.id);
            return (
              <div key={row.id} className="py-5 grid gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedBreakIds((prev) =>
                      prev.includes(row.id) ? prev : [...prev, row.id]
                    )
                  }
                  className="w-full text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-[19px] font-semibold text-[#1a1917]">{row.slot}</span>
                  <span className="text-[14px] font-medium text-[#1f6b3a]">
                    {open ? "Reviewed" : "Reveal comparison"}
                  </span>
                </button>
                {open && (
                  <div className="grid sm:grid-cols-2 gap-5 pt-1 text-[17px] leading-[1.7]">
                    <div>
                      <div className="text-[14px] font-medium text-[#5c5852] mb-1">Body 1</div>
                      <p className="text-[#1a1917]">{row.body1}</p>
                    </div>
                    <div>
                      <div className="text-[14px] font-medium text-[#5c5852] mb-1">Body 2</div>
                      <p className="text-[#1a1917]">{row.body2}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // P5 — VOCABULARY BREAKDOWN OF THE ESSAY
  // =========================================================================
  if (partId === "p5" && fullContent) {
    const rows = fullContent.vocabMatrix[matrixTab];
    return (
      <div className="grid gap-7">
        <header className="border-b border-[#e6dfd4] pb-4 grid gap-4">
          <div>
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              Vocabulary Breakdown of the Essay
            </h2>
            <p className="text-[16px] text-[#5c5852] mt-1">
              Study how the sample essay uses topic words, collocations, and linkers, and save expressions to review.
            </p>
          </div>
          <div className="flex flex-wrap bg-[#ede8df] p-1 rounded-xl self-start gap-1">
            {(
              [
                ["usage", "A. Word-list usage"],
                ["collocations", "B. Collocations & paraphrases"],
                ["linkers", "C. Linking & position"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMatrixTab(key);
                  setVisitedMatrixTabs((prev) => (prev.includes(key) ? prev : [...prev, key]));
                }}
                className={`min-h-[44px] px-3.5 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
                  matrixTab === key
                    ? "bg-white text-[#1a1917] shadow-xs"
                    : "text-[#5c5852] hover:text-[#1a1917]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <div className="divide-y divide-[#e6dfd4]">
          {rows.map((item, idx) => {
            const qId = `p5-u${unitId}-${item.band8}`;
            const saved = config.prioritizedWordIds.includes(qId);
            return (
              <div
                key={`${matrixTab}-${idx}-${item.band8}`}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="grid gap-1">
                  {item.band6 && (
                    <span className="text-[15px] line-through text-[#78736c]">{item.band6}</span>
                  )}
                  <span className="text-[19px] font-semibold text-[#1a1917] leading-snug">
                    {item.band8}
                  </span>
                  <span className="text-[15px] leading-[1.6] text-[#5c5852]">{item.note}</span>
                </div>
                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => togglePrioritizeWord(qId)}
                  className={`min-h-[44px] px-4 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer transition-colors ${
                    saved
                      ? "bg-[#e3efe7] text-[#1f6b3a]"
                      : "bg-[#ede8df] text-[#1a1917] hover:bg-[#e4ded3]"
                  }`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {saved ? "Saved" : "Save"}
                </motion.button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // P6 — ESSAY WRITING SHEET (PERSISTS ACROSS REFRESH)
  // =========================================================================
  if (partId === "p6" && fullContent) {
    const studio = fullContent.essayStudio;
    return (
      <div className="grid gap-6">
        <header className="grid gap-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              Essay Writing Sheet
            </h2>
            <div className="flex items-center gap-4 text-[15px]">
              <span className={essayWords >= 250 ? "text-[var(--accent-primary)] font-semibold" : "text-[#5c5852]"}>
                <RollingCounter value={`${essayWords}`} /> / 250 words
              </span>
              <button
                type="button"
                onClick={() => setShowEssayPlan((p) => !p)}
                className="min-h-[44px] inline-flex items-center text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
              >
                {showEssayPlan ? "Hide model plan" : "Model plan"}
              </button>
            </div>
          </div>
          <p className="text-[18px] leading-[1.65] text-[#1a1917] font-medium">
            {studio.prompt}
          </p>
          {studio.reuseTip && (
            <p className="text-[15px] leading-[1.65] text-[#5c5852] pl-3.5 border-l-2 border-[#e2dcd2]">
              <strong className="text-[#1a1917]">How to reuse this unit:</strong> {studio.reuseTip}
            </p>
          )}
        </header>

        {showEssayPlan && (
          <div className="border-t border-b border-[#e6dfd4] py-4 grid sm:grid-cols-2 gap-4 text-[15px] leading-[1.6]">
            {studio.plan.map((item) => (
              <div key={item.step}>
                <div className="font-semibold text-[#1f6b3a]">{item.step}</div>
                <div className="text-[#1a1917] mt-0.5">{item.detail}</div>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-3xl bg-white shadow-[0_2px_20px_rgba(26,25,23,0.05)] border border-[#ebe5dc] px-6 sm:px-8 py-6">
          <textarea
            rows={12}
            value={essayDraft}
            onChange={(e) => updateEssayDraft(unitId, e.target.value)}
            placeholder="Begin your Task 2 response here... (saved automatically)"
            className="w-full bg-transparent text-[18px] leading-[1.75] text-[#1a1917] placeholder:text-[#8d8880] outline-none resize-y"
          />
        </div>

        {essayTraps.length > 0 && (
          <div className="pl-4 border-l-2 border-[#8a4f0e] text-[15px] leading-[1.6] text-[#1a1917] grid gap-1">
            {essayTraps.map((t) => (
              <p key={t.bad}>
                Replace <strong>&ldquo;{t.bad}&rdquo;</strong> with{" "}
                <strong className="text-[#1f6b3a]">&ldquo;{t.fix}&rdquo;</strong> — {t.rule}
              </p>
            ))}
          </div>
        )}

        <div className="grid gap-2.5 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#5c5852]">
            <span>
              Phrases used (aim for at least 8):{" "}
              <RollingCounter
                value={`${detectedPhrases.length}/${targetPhrases.length}`}
                className="font-semibold text-[#1a1917]"
              />
            </span>
            <span>Draft saved automatically</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {targetPhrases.map((phrase) => {
              const hit = detectedPhrases.includes(phrase);
              return (
                <span
                  key={phrase}
                  className={`px-3 py-1 rounded-full text-[14px] transition-colors ${
                    hit
                      ? "bg-[#e3efe7] text-[#1f6b3a] font-medium"
                      : "bg-[#ede8df] text-[#5c5852]"
                  }`}
                >
                  {phrase}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // P7 — 4 AUTO-GRADABLE VOCABULARY DRILLS (ALL 33 PDF QUESTIONS)
  // =========================================================================
  if (partId === "p7" && fullContent) {
    const unitDrills = fullContent.drills;
    const totalDrills = drillStats.total;
    const tabs = [
      { id: "A" as const, label: "Ex A · Matching", count: drillStats.aAnswered, total: drillStats.aTotal },
      { id: "B" as const, label: "Ex B · Gap Fill", count: drillStats.bAnswered, total: drillStats.bTotal },
      { id: "C" as const, label: "Ex C · Word Choice", count: drillStats.cAnswered, total: drillStats.cTotal },
      { id: "D" as const, label: "Ex D · Word Form", count: drillStats.dAnswered, total: drillStats.dTotal },
    ];

    const handleGrade = () => {
      updateDrillAnswers(unitId, { graded: true, score: drillStats.correct, total: totalDrills });
      const missedIds: string[] = [];
      unitDrills.exA.forEach((q) => {
        const expected = q.answerLetter ?? q.answer;
        if (exA[q.id] && exA[q.id] !== expected && exA[q.id] !== q.answer && q.wordId) {
          missedIds.push(q.wordId);
        }
      });
      unitDrills.exB.forEach((q) => {
        if (exB[q.id] && exB[q.id] !== q.answer && q.wordId) missedIds.push(q.wordId);
      });
      unitDrills.exC.forEach((q) => {
        if (exC[q.id] && exC[q.id] !== q.answer && q.wordId) missedIds.push(q.wordId);
      });
      unitDrills.exD.forEach((q) => {
        if (
          (exD[q.id] ?? "").trim().length > 0 &&
          (exD[q.id] ?? "").trim().toLowerCase() !== q.answer.toLowerCase() &&
          q.wordId
        ) {
          missedIds.push(q.wordId);
        }
      });
      Array.from(new Set(missedIds)).forEach((wid) => recordWordReview(unitId, wid, 1));
    };

    const usedExALetters = new Set(Object.values(exA).filter(Boolean));
    const usedExBWords = new Set(Object.values(exB).filter(Boolean));
    const defByLetter = new Map(
      (unitDrills.exADefinitions ?? []).map((d) => [d.letter, d.text])
    );

    return (
      <div className="grid gap-7">
        <header className="border-b border-[#e6dfd4] pb-4 grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
                Vocabulary Exercises
              </h2>
              <p className="text-[16px] text-[#5c5852] mt-1">
                Complete all four workbook exercises, then check your answers. Missed words automatically enter Review.
              </p>
            </div>
            <span className="text-[15px] font-medium text-[#5c5852]">
              Answered{" "}
              <RollingCounter
                value={`${drillStats.answered}/${totalDrills}`}
                className="text-[#1a1917] font-semibold"
              />
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <motion.button
                key={t.id}
                type="button"
                whileTap={tapMotion}
                onClick={() => setDrillTab(t.id)}
                className={`min-h-[44px] px-3.5 rounded-full text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  drillTab === t.id
                    ? "bg-[#1a1917] text-[#faf7f2]"
                    : "bg-[#ede8df] text-[#5c5852] hover:text-[#1a1917]"
                }`}
              >
                <span>{t.label}</span>
                <span className="tabular-nums-ios opacity-80">
                  {t.count}/{t.total}
                </span>
              </motion.button>
            ))}
          </div>
        </header>

        {drillTab === "A" && (
          <div className="grid gap-6">
            {unitDrills.exADefinitions && unitDrills.exADefinitions.length > 0 ? (
              <>
                <div className="rounded-2xl bg-[#faf7f2] border border-[#e6dfd4] p-5 grid gap-3">
                  <div className="text-[14px] font-semibold text-[#1f6b3a]">
                    Definitions Bank (A–J)
                  </div>
                  <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-[15px] leading-[1.55]">
                    {unitDrills.exADefinitions.map((d) => {
                      const used = usedExALetters.has(d.letter);
                      return (
                        <div
                          key={d.letter}
                          className={`flex gap-2 transition-opacity ${
                            used ? "opacity-55" : "opacity-100"
                          }`}
                        >
                          <dt className="font-semibold text-[#1f6b3a] shrink-0">{d.letter}.</dt>
                          <dd className="text-[#1a1917]">{d.text}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>

                <div className="divide-y divide-[#e6dfd4]">
                  {unitDrills.exA.map((q, idx) => {
                    const chosen = exA[q.id];
                    const expected = q.answerLetter ?? q.answer;
                    const isCorrect = drillsGraded && (chosen === expected || chosen === q.answer);
                    const isWrong = drillsGraded && chosen && !isCorrect;
                    const selectedDefText = chosen ? defByLetter.get(chosen) : undefined;
                    return (
                      <div key={q.id} className="py-4 grid gap-2.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-[18px] font-semibold text-[#1a1917]">
                            {idx + 1}. {q.prompt}
                          </span>
                          {drillsGraded && chosen && (
                            <span
                              className={`text-[14px] font-medium ${
                                isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"
                              }`}
                            >
                              {isCorrect ? `Correct (${expected})` : `Answer: ${expected}`}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {unitDrills.exADefinitions!.map((d) => {
                            const active = chosen === d.letter;
                            const takenElsewhere = !active && usedExALetters.has(d.letter);
                            return (
                              <motion.button
                                key={d.letter}
                                type="button"
                                whileTap={tapMotion}
                                aria-label={`Match ${q.prompt} to definition ${d.letter}`}
                                onClick={() =>
                                  updateDrillAnswers(unitId, {
                                    exA: { ...exA, [q.id]: d.letter },
                                    graded: false,
                                  })
                                }
                                className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-[15px] font-semibold border cursor-pointer transition-colors ${
                                  active
                                    ? isWrong
                                      ? "bg-[#f5e7d8] border-[#8a4f0e] text-[#1a1917]"
                                      : "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                                    : takenElsewhere
                                    ? "bg-[#f4efe7] border-[#e6dfd4] text-[#8b857c] hover:border-[#1f6b3a]"
                                    : "bg-white border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                                }`}
                              >
                                {d.letter}
                              </motion.button>
                            );
                          })}
                        </div>
                        {selectedDefText && (
                          <p className="text-[14px] text-[#5c5852]">
                            <strong className="text-[#1a1917]">{chosen}.</strong> {selectedDefText}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="divide-y divide-[#e6dfd4]">
                {unitDrills.exA.map((q, idx) => {
                  const chosen = exA[q.id];
                  const isCorrect = drillsGraded && chosen === q.answer;
                  const isWrong = drillsGraded && chosen && chosen !== q.answer;
                  return (
                    <div key={q.id} className="py-5 grid gap-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[19px] font-semibold text-[#1a1917]">
                          {idx + 1}. {q.prompt}
                        </span>
                        {drillsGraded && (
                          <span className={`text-[14px] font-medium ${isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                            {isCorrect ? "Correct" : `Answer: ${q.answer}`}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((opt) => (
                          <motion.button
                            key={opt}
                            type="button"
                            whileTap={tapMotion}
                            onClick={() =>
                              updateDrillAnswers(unitId, {
                                exA: { ...exA, [q.id]: opt },
                                graded: false,
                              })
                            }
                            className={`min-h-[42px] px-4 rounded-xl text-[16px] font-medium border cursor-pointer transition-colors ${
                              chosen === opt
                                ? isWrong
                                  ? "bg-[#f5e7d8] border-[#8a4f0e] text-[#1a1917]"
                                  : "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                                : "bg-white border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                            }`}
                          >
                            {opt}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {drillTab === "B" && (
          <div className="grid gap-5">
            <div className="rounded-2xl bg-[#faf7f2] border border-[#e6dfd4] p-5 grid gap-2.5">
              <div className="text-[14px] font-semibold text-[#1f6b3a]">Word Box</div>
              <div className="flex flex-wrap gap-2">
                {unitDrills.exBWordBox.map((word) => {
                  const used = usedExBWords.has(word);
                  return (
                    <span
                      key={word}
                      className={`px-3 py-1 rounded-full text-[14px] font-medium transition-colors ${
                        used
                          ? "bg-[#e3efe7] text-[#1f6b3a] line-through opacity-75"
                          : "bg-white border border-[#e2dcd2] text-[#1a1917]"
                      }`}
                    >
                      {word}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-[#e6dfd4]">
              {unitDrills.exB.map((q, idx) => {
                const chosen = exB[q.id] ?? "";
                const isCorrect = drillsGraded && chosen === q.answer;
                const isWrong = drillsGraded && Boolean(chosen) && chosen !== q.answer;
                return (
                  <div key={q.id} className="py-4 grid gap-2.5">
                    <p className="text-[18px] leading-[1.7] text-[#1a1917]">
                      {idx + 1}. {q.sentence}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={chosen}
                        aria-label={`Word box choice for sentence ${idx + 1}`}
                        onChange={(e) =>
                          updateDrillAnswers(unitId, {
                            exB: { ...exB, [q.id]: e.target.value },
                            graded: false,
                          })
                        }
                        className={`min-h-[44px] w-full sm:w-[320px] rounded-xl border px-3.5 text-[16px] outline-none cursor-pointer transition-colors ${
                          isWrong
                            ? "bg-[#f5e7d8] border-[#8a4f0e] text-[#1a1917]"
                            : isCorrect
                            ? "bg-[#e3efe7] border-[#1f6b3a] text-[#1a1917]"
                            : "bg-white border-[#e2dcd2] text-[#1a1917] focus:border-[#1f6b3a]"
                        }`}
                      >
                        <option value="">Choose from Word Box...</option>
                        {unitDrills.exBWordBox.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      {drillsGraded && chosen && (
                        <span
                          className={`text-[14px] font-medium shrink-0 ${
                            isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"
                          }`}
                        >
                          {isCorrect ? "Correct" : `Answer: ${q.answer}`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {drillTab === "C" && (
          <div className="divide-y divide-[#e6dfd4]">
            {unitDrills.exC.map((q, idx) => {
              const chosen = exC[q.id];
              const isCorrect = drillsGraded && chosen === q.answer;
              const isWrong = drillsGraded && chosen && chosen !== q.answer;
              return (
                <div key={q.id} className="py-5 grid gap-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[18px] leading-[1.7] text-[#1a1917]">
                      {idx + 1}. {q.sentence}
                    </p>
                    {drillsGraded && chosen && (
                      <span className={`text-[14px] font-medium shrink-0 ${isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                        {isCorrect ? "Correct" : `Answer: ${q.answer}`}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <motion.button
                        key={opt}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() =>
                          updateDrillAnswers(unitId, {
                            exC: { ...exC, [q.id]: opt },
                            graded: false,
                          })
                        }
                        className={`min-h-[44px] px-4 rounded-xl text-[16px] font-medium border cursor-pointer transition-colors ${
                          chosen === opt
                            ? isWrong
                              ? "bg-[#f5e7d8] border-[#8a4f0e] text-[#1a1917]"
                              : "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                            : "bg-white border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                        }`}
                      >
                        {opt}
                      </motion.button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {drillTab === "D" && (
          <div className="divide-y divide-[#e6dfd4]">
            {unitDrills.exD.map((q, idx) => {
              const val = exD[q.id] ?? "";
              const isCorrect = drillsGraded && val.trim().toLowerCase() === q.answer.toLowerCase();
              return (
                <div key={q.id} className="py-5 grid gap-2.5">
                  <p className="text-[18px] leading-[1.7] text-[#1a1917]">
                    {idx + 1}. {q.sentence}{" "}
                    <span className="text-[15px] font-medium text-[#5c5852]">({q.root})</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      value={val}
                      onChange={(e) =>
                        updateDrillAnswers(unitId, {
                          exD: { ...exD, [q.id]: e.target.value },
                          graded: false,
                        })
                      }
                      placeholder="Type word form..."
                      aria-label={`Word form for ${q.root}`}
                      className="min-h-[44px] w-full sm:w-[260px] rounded-xl bg-white border border-[#e2dcd2] px-4 text-[17px] text-[#1a1917] outline-none focus:border-[#1f6b3a]"
                    />
                    {drillsGraded && val.trim().length > 0 && (
                      <span className={`text-[15px] font-medium ${isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                        {isCorrect ? "Correct" : `Expected: ${q.answer}`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#e6dfd4]">
          {drillsGraded ? (
            <div className="text-[18px] font-semibold text-[#1a1917]">
              Score:{" "}
              <RollingCounter value={`${drillStats.correct}/${totalDrills}`} className="text-[#1f6b3a]" />{" "}
              <span className="text-[15px] font-normal text-[#5c5852]">
                ({Math.round((drillStats.correct / Math.max(1, totalDrills)) * 100)}%)
              </span>
            </div>
          ) : (
            <span className="text-[15px] text-[#5c5852]">
              {drillStats.answered < totalDrills
                ? `Answered ${drillStats.answered}/${totalDrills} — you can check now or finish all 4 exercises.`
                : `All ${totalDrills} answers ready.`}
            </span>
          )}

          <motion.button
            type="button"
            whileTap={tapMotion}
            disabled={drillStats.answered === 0}
            onClick={handleGrade}
            className="min-h-[44px] px-5 rounded-xl bg-[#1f6b3a] text-white text-[15px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-opacity"
          >
            {drillsGraded ? "Re-check Answers" : "Check Answers"}
          </motion.button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // P8 — SPEAKING PARTS 1, 2 & 3 (AUTHENTIC PDF QUESTIONS & MODEL ANSWERS)
  // =========================================================================
  if (!fullContent) return null;
  const speaking = fullContent.speaking;
  const part2Paragraphs = (speaking.part2Model || speaking.modelExcerpt)
    .split(/\n\n+/)
    .filter(Boolean);

  return (
    <div className="grid gap-7">
      <header className="border-b border-[#e6dfd4] pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
            Speaking Practice
          </h2>
          <p className="text-[16px] text-[#5c5852] mt-1">
            {spkTab === 1 && speaking.part1Topic
              ? `Part 1 interview · Topic: ${speaking.part1Topic}`
              : "Practise aloud, then inspect how word-list phrases are used in the model answers."}
          </p>
        </div>
        <div className="inline-flex bg-[#ede8df] p-1 rounded-xl">
          {([1, 2, 3] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setSpkTab(p);
                setVisitedSpkTabs((prev) => (prev.includes(p) ? prev : [...prev, p]));
              }}
              className={`min-h-[44px] px-3.5 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
                spkTab === p
                  ? "bg-white text-[#1a1917] shadow-xs"
                  : "text-[#5c5852] hover:text-[#1a1917]"
              }`}
            >
              Part {p}
            </button>
          ))}
        </div>
      </header>

      {spkTab === 1 && (
        <ol className="divide-y divide-[#e6dfd4] text-[19px] leading-[1.7] text-[#1a1917]">
          {speaking.part1.map((q, idx) => (
            <li key={q} className="py-4">
              <span className="text-[#5c5852] mr-2 tabular-nums-ios">{idx + 1}.</span>
              {q}
            </li>
          ))}
        </ol>
      )}

      {spkTab === 2 && (
        <div className="grid gap-6">
          <div className="rounded-3xl bg-white shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] overflow-hidden">
            <div className="h-1.5 bg-[#1f6b3a]" />
            <div className="px-8 py-8 grid gap-5">
              <div className="text-[15px] font-medium text-[#1f6b3a]">Part 2 Cue Card</div>
              <h3 className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a1917] leading-snug">
                {speaking.part2.title}
              </h3>
              <ul className="grid gap-2.5 text-[18px] leading-[1.7] text-[#49453f] list-disc pl-5">
                {speaking.part2.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-b border-[#e6dfd4] py-4">
            <div className="flex items-baseline gap-3">
              <RollingCounter
                value={fmtMmSs(spkRemainingSec)}
                className="text-[32px] font-semibold tracking-[-0.02em] text-[#1a1917]"
              />
              <span className="text-[15px] text-[#5c5852]">
                {spkMode === "prep" ? "1-minute note prep" : "2-minute continuous talk"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={() => {
                  setSpkMode("prep");
                  setSpkAccumMs(0);
                  setSpkStartedAt(Date.now());
                  setSpkRunning(true);
                  markSpeakingPracticed(unitId);
                }}
                className={`min-h-[44px] px-4 rounded-full text-[14px] font-medium cursor-pointer transition-colors ${
                  spkMode === "prep" && spkRunning
                    ? "bg-[#1f6b3a] text-white"
                    : "bg-[#ede8df] text-[#1a1917] hover:bg-[#e4ded3]"
                }`}
              >
                01:00 Prep
              </motion.button>

              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={() => {
                  setSpkMode("talk");
                  setSpkAccumMs(0);
                  setSpkStartedAt(Date.now());
                  setSpkRunning(true);
                  markSpeakingPracticed(unitId);
                }}
                className="min-h-[44px] px-4 rounded-full bg-[#1f6b3a] text-white text-[14px] font-medium inline-flex items-center gap-1.5 hover:opacity-92 cursor-pointer transition-opacity"
              >
                <Mic className="w-4 h-4" /> 02:00 Talk
              </motion.button>

              {(spkRunning || spkAccumMs > 0) && (
                <>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={() => {
                      if (spkRunning) {
                        setSpkAccumMs(spkElapsedMs);
                        setSpkStartedAt(null);
                        setSpkRunning(false);
                      } else {
                        setSpkStartedAt(Date.now());
                        setSpkRunning(true);
                      }
                    }}
                    aria-label={spkRunning ? "Pause cue timer" : "Resume cue timer"}
                    className="h-11 w-11 rounded-full bg-white border border-[#e2dcd2] inline-flex items-center justify-center cursor-pointer"
                  >
                    {spkRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={() => {
                      setSpkRunning(false);
                      setSpkAccumMs(0);
                      setSpkStartedAt(null);
                    }}
                    aria-label="Reset cue timer"
                    className="h-11 w-11 rounded-full bg-white border border-[#e2dcd2] inline-flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </motion.button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {spkTab === 3 && (
        <div className="grid gap-5">
          {speaking.part3Tip && (
            <p className="text-[15px] leading-[1.6] text-[#5c5852] pl-3.5 border-l-2 border-[#1f6b3a]">
              <strong className="text-[#1a1917]">Tip:</strong> {speaking.part3Tip}
            </p>
          )}
          <ol className="divide-y divide-[#e6dfd4] text-[19px] leading-[1.7] text-[#1a1917]">
            {speaking.part3.map((q, idx) => (
              <li key={q} className="py-4">
                <span className="text-[#5c5852] mr-2 tabular-nums-ios">{idx + 1}.</span>
                {q}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid gap-4 pt-1">
        <button
          type="button"
          onClick={() => setShowSpkModel((m) => !m)}
          className="min-h-[44px] inline-flex items-center text-[15px] font-medium text-[var(--accent-primary)] hover:underline justify-self-start cursor-pointer"
        >
          {showSpkModel
            ? `Hide Part ${spkTab} model answer${spkTab === 2 ? "" : "s"}`
            : `Show Part ${spkTab} model answer${spkTab === 2 ? "" : "s"}`}
        </button>

        {showSpkModel && spkTab === 1 && (
          <div className="grid gap-5 pl-4 border-l-2 border-[var(--accent-primary)]">
            {(speaking.part1Models ?? []).map((m) => (
              <div key={`p1m-${m.questionNum}`} className="grid gap-1">
                <div className="text-[14px] font-semibold text-[var(--accent-primary)]">
                  Q{m.questionNum} · {m.question}
                </div>
                <p className="font-reading text-[17px] leading-[1.7] text-[var(--ink-primary)]">
                  {m.answer}
                </p>
              </div>
            ))}
          </div>
        )}

        {showSpkModel && spkTab === 2 && (
          <div className="grid gap-4 pl-4 border-l-2 border-[var(--accent-primary)]">
            {part2Paragraphs.map((para, i) => (
              <p
                key={`p2m-${i}`}
                className="font-reading text-[17px] leading-[1.75] text-[var(--ink-primary)]"
              >
                {para}
              </p>
            ))}
          </div>
        )}

        {showSpkModel && spkTab === 3 && (
          <div className="grid gap-5 pl-4 border-l-2 border-[var(--accent-primary)]">
            {(speaking.part3Models ?? []).map((m) => (
              <div key={`p3m-${m.questionNum}`} className="grid gap-1">
                <div className="text-[14px] font-semibold text-[var(--accent-primary)]">
                  Q{m.questionNum} · {m.question}
                </div>
                <p className="font-reading text-[17px] leading-[1.7] text-[var(--ink-primary)]">
                  {m.answer}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

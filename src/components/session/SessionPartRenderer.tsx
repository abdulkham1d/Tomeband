"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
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
    setMatrixTab("collocations");
    setVisitedMatrixTabs(["collocations"]);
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
  const [matrixTab, setMatrixTab] = useState<"collocations" | "usage" | "linkers">("collocations");
  const [visitedMatrixTabs, setVisitedMatrixTabs] = useState<string[]>(["collocations"]);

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
  const [spkNow, setSpkNow] = useState<number>(() => Date.now());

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
      return { aAnswered: 0, bAnswered: 0, cAnswered: 0, dAnswered: 0, answered: 0, correct: 0 };
    }
    const aAnswered = drills.exA.filter((q) => Boolean(exA[q.id])).length;
    const bAnswered = drills.exB.filter((q) => Boolean(exB[q.id])).length;
    const cAnswered = drills.exC.filter((q) => Boolean(exC[q.id])).length;
    const dAnswered = drills.exD.filter((q) => (exD[q.id] ?? "").trim().length > 0).length;
    const answered = aAnswered + bAnswered + cAnswered + dAnswered;

    const aCorrect = drills.exA.filter((q) => exA[q.id] === q.answer).length;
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
      const totalRows = fullContent.breakdown.length;
      const ready = revealedBreakIds.length >= totalRows;
      onStatusChange("p4", {
        ready,
        hint: ready
          ? `All ${totalRows} paragraph mechanisms reviewed`
          : `Open all ${totalRows} breakdown notes (${revealedBreakIds.length}/${totalRows})`,
      });
    } else if (partId === "p5") {
      const ready = savedUpgradeCount >= 2 || visitedMatrixTabs.length >= 3;
      onStatusChange("p5", {
        ready,
        hint: ready
          ? "Vocabulary upgrades reviewed"
          : `Browse all 3 tabs (${visitedMatrixTabs.length}/3) or save 2 upgrades (${savedUpgradeCount}/2)`,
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
      const ready = drillsGraded && drillStats.answered === 12;
      onStatusChange("p7", {
        ready,
        hint: ready
          ? `Graded ${drillStats.correct}/12 — ready to mark done`
          : drillStats.answered < 12
          ? `Answer all 4 drills (${drillStats.answered}/12) then grade`
          : "Click Grade All 4 Drills to finish",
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
                className={`absolute inset-0 backface-hidden rounded-3xl bg-white px-8 py-10 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between ${
                  flipped && prefersReducedMotion ? "opacity-0 pointer-events-none" : ""
                }`}
              >
                <div className="flex items-center justify-between text-[15px] text-[#5c5852]">
                  <span>{card.pos}</span>
                  <span>{existingReview ? existingReview.status : "Tap to flip"}</span>
                </div>
                <div className="py-6 text-center">
                  <div className="text-[34px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#1a1917]">
                    {card.word}
                  </div>
                </div>
                <div className="text-center text-[15px] text-[#5c5852]">
                  Collocation hint available on back
                </div>
              </div>

              <div
                className={`absolute inset-0 backface-hidden rounded-3xl bg-white px-8 py-8 shadow-[0_2px_24px_rgba(26,25,23,0.06)] border border-[#ebe5dc] flex flex-col justify-between gap-5 ${
                  prefersReducedMotion
                    ? flipped
                      ? "opacity-100"
                      : "opacity-0 pointer-events-none"
                    : "rotate-y-180"
                }`}
              >
                <div className="grid gap-3">
                  <div className="flex items-baseline justify-between gap-3">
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
              </div>
            </motion.div>
          </div>
        </div>

        <div className="grid gap-4">
          {flipped ? (
            <div className="grid grid-cols-4 gap-2.5">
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
                  className={`min-h-[54px] rounded-2xl border px-3 py-2 flex flex-col items-center justify-center cursor-pointer transition-colors ${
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
            className={`min-h-[38px] px-3.5 rounded-full text-[14px] font-medium cursor-pointer transition-colors ${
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
              className="text-[15px] font-medium text-[#1f6b3a] hover:underline cursor-pointer"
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
                    className={`min-h-[34px] px-3 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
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
      </article>
    );
  }

  // =========================================================================
  // P4 — PARAGRAPH BREAKDOWN
  // =========================================================================
  if (partId === "p4" && fullContent) {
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
  // P5 — VOCAB UPGRADES
  // =========================================================================
  if (partId === "p5" && fullContent) {
    const rows = fullContent.vocabMatrix[matrixTab];
    return (
      <div className="grid gap-7">
        <header className="border-b border-[#e6dfd4] pb-4 grid gap-4">
          <div>
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
              Vocabulary Upgrades
            </h2>
            <p className="text-[16px] text-[#5c5852] mt-1">
              Replace Band 6 phrasing with precise Band 8 expressions and save any you want to review.
            </p>
          </div>
          <div className="inline-flex bg-[#ede8df] p-1 rounded-xl self-start">
            {(
              [
                ["collocations", "Collocations"],
                ["usage", "Word-list usage"],
                ["linkers", "Linkers"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMatrixTab(key);
                  setVisitedMatrixTabs((prev) => (prev.includes(key) ? prev : [...prev, key]));
                }}
                className={`min-h-[36px] px-4 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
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
          {rows.map((item) => {
            const qId = `p5-${item.band8}`;
            const saved = config.prioritizedWordIds.includes(qId);
            return (
              <div
                key={item.band8}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="grid gap-1">
                  <span className="text-[15px] line-through text-[#78736c]">{item.band6}</span>
                  <span className="text-[19px] font-medium text-[#1a1917] leading-snug">
                    {item.band8}
                  </span>
                  <span className="text-[14px] text-[#5c5852]">{item.note}</span>
                </div>
                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => togglePrioritizeWord(qId)}
                  className={`min-h-[38px] px-3.5 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer transition-colors ${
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
        <header className="grid gap-2">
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
                className="text-[var(--accent-primary)] font-medium hover:underline cursor-pointer"
              >
                {showEssayPlan ? "Hide outline" : "4-step outline"}
              </button>
            </div>
          </div>
          <p className="text-[18px] leading-[1.65] text-[#5c5852]">
            {studio.prompt}
          </p>
        </header>

        {showEssayPlan && (
          <div className="border-t border-b border-[#e6dfd4] py-4 grid sm:grid-cols-2 gap-4 text-[15px] leading-[1.6]">
            {studio.plan.map((item) => (
              <div key={item.step}>
                <div className="font-semibold text-[#1a1917]">{item.step}</div>
                <div className="text-[#5c5852]">{item.detail}</div>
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
          <div className="flex items-center justify-between text-[14px] text-[#5c5852]">
            <span>
              Target phrases used:{" "}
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
  // P7 — 4 AUTO-GRADABLE VOCABULARY DRILLS (PERSIST ACROSS REFRESH)
  // =========================================================================
  if (partId === "p7" && fullContent) {
    const unitDrills = fullContent.drills;
    const tabs = [
      { id: "A" as const, label: "Ex A · Matching", count: drillStats.aAnswered },
      { id: "B" as const, label: "Ex B · Gap Fill", count: drillStats.bAnswered },
      { id: "C" as const, label: "Ex C · Collocation", count: drillStats.cAnswered },
      { id: "D" as const, label: "Ex D · Word Form", count: drillStats.dAnswered },
    ];

    const handleGrade = () => {
      updateDrillAnswers(unitId, { graded: true, score: drillStats.correct, total: 12 });
      const missedIds: string[] = [];
      unitDrills.exA.forEach((q) => {
        if (exA[q.id] !== q.answer && q.wordId) missedIds.push(q.wordId);
      });
      unitDrills.exB.forEach((q) => {
        if (exB[q.id] !== q.answer && q.wordId) missedIds.push(q.wordId);
      });
      unitDrills.exC.forEach((q) => {
        if (exC[q.id] !== q.answer && q.wordId) missedIds.push(q.wordId);
      });
      unitDrills.exD.forEach((q) => {
        if ((exD[q.id] ?? "").trim().toLowerCase() !== q.answer.toLowerCase() && q.wordId) {
          missedIds.push(q.wordId);
        }
      });
      Array.from(new Set(missedIds)).forEach((wid) => recordWordReview(unitId, wid, 1));
    };

    return (
      <div className="grid gap-7">
        <header className="border-b border-[#e6dfd4] pb-4 grid gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
                Vocabulary Drills
              </h2>
              <p className="text-[16px] text-[#5c5852] mt-1">
                Complete all four short exercises, then grade your answers. Your answers save automatically.
              </p>
            </div>
            <span className="text-[15px] font-medium text-[#5c5852]">
              Answered <RollingCounter value={`${drillStats.answered}/12`} className="text-[#1a1917] font-semibold" />
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <motion.button
                key={t.id}
                type="button"
                whileTap={tapMotion}
                onClick={() => setDrillTab(t.id)}
                className={`min-h-[38px] px-3.5 rounded-full text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  drillTab === t.id
                    ? "bg-[#1a1917] text-[#faf7f2]"
                    : "bg-[#ede8df] text-[#5c5852] hover:text-[#1a1917]"
                }`}
              >
                <span>{t.label}</span>
                <span className="tabular-nums-ios opacity-80">{t.count}/3</span>
              </motion.button>
            ))}
          </div>
        </header>

        {drillTab === "A" && (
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

        {drillTab === "B" && (
          <div className="divide-y divide-[#e6dfd4]">
            {unitDrills.exB.map((q, idx) => {
              const chosen = exB[q.id];
              const isCorrect = drillsGraded && chosen === q.answer;
              const isWrong = drillsGraded && chosen && chosen !== q.answer;
              return (
                <div key={q.id} className="py-5 grid gap-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[18px] leading-[1.7] text-[#1a1917]">
                      {idx + 1}. {q.sentence}
                    </p>
                    {drillsGraded && (
                      <span className={`text-[14px] font-medium shrink-0 ${isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                        {isCorrect ? "Correct" : q.answer}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unitDrills.exBWordBox.map((opt) => (
                      <motion.button
                        key={opt}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() =>
                          updateDrillAnswers(unitId, {
                            exB: { ...exB, [q.id]: opt },
                            graded: false,
                          })
                        }
                        className={`min-h-[42px] px-4 rounded-xl text-[15px] font-medium border cursor-pointer transition-colors ${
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
                    {drillsGraded && (
                      <span className={`text-[14px] font-medium shrink-0 ${isCorrect ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                        {isCorrect ? "Correct" : q.answer}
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
                      placeholder="Type academic form..."
                      aria-label={`Word form for ${q.root}`}
                      className="min-h-[44px] w-full sm:w-[260px] rounded-xl bg-white border border-[#e2dcd2] px-4 text-[17px] text-[#1a1917] outline-none focus:border-[#1f6b3a]"
                    />
                    {drillsGraded && (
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
              <RollingCounter value={`${drillStats.correct}/12`} className="text-[#1f6b3a]" />{" "}
              <span className="text-[15px] font-normal text-[#5c5852]">
                ({Math.round((drillStats.correct / 12) * 100)}%)
              </span>
            </div>
          ) : (
            <span className="text-[15px] text-[#5c5852]">
              {drillStats.answered < 12
                ? `Finish all 4 exercises (${drillStats.answered}/12) to grade.`
                : "All 12 answers ready."}
            </span>
          )}

          <motion.button
            type="button"
            whileTap={tapMotion}
            disabled={drillStats.answered < 12}
            onClick={handleGrade}
            className="min-h-[44px] px-5 rounded-xl bg-[#1f6b3a] text-white text-[15px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-opacity"
          >
            {drillsGraded ? "Re-grade Drills" : "Grade All 4 Drills"}
          </motion.button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // P8 — SPEAKING AS AN AUTHENTIC PHYSICAL CUE CARD
  // =========================================================================
  if (!fullContent) return null;
  const speaking = fullContent.speaking;
  return (
    <div className="grid gap-7">
      <header className="border-b border-[#e6dfd4] pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#1a1917]">
            Speaking Practice
          </h2>
          <p className="text-[16px] text-[#5c5852] mt-1">
            Work through the cue card aloud with natural pacing.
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
              className={`min-h-[36px] px-3.5 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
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
                className={`min-h-[40px] px-4 rounded-full text-[14px] font-medium cursor-pointer transition-colors ${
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
                className="min-h-[40px] px-4 rounded-full bg-[#1f6b3a] text-white text-[14px] font-medium inline-flex items-center gap-1.5 hover:opacity-92 cursor-pointer transition-opacity"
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
                    className="h-10 w-10 rounded-full bg-white border border-[#e2dcd2] inline-flex items-center justify-center cursor-pointer"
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
                    className="h-10 w-10 rounded-full bg-white border border-[#e2dcd2] inline-flex items-center justify-center cursor-pointer"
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
        <ol className="divide-y divide-[#e6dfd4] text-[19px] leading-[1.7] text-[#1a1917]">
          {speaking.part3.map((q, idx) => (
            <li key={q} className="py-4">
              <span className="text-[#5c5852] mr-2 tabular-nums-ios">{idx + 1}.</span>
              {q}
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-3 pt-1">
        <button
          type="button"
          onClick={() => setShowSpkModel((m) => !m)}
          className="text-[15px] font-medium text-[var(--accent-primary)] hover:underline justify-self-start cursor-pointer"
        >
          {showSpkModel ? "Hide Band 8 model response" : "Show Band 8 model response"}
        </button>
        {showSpkModel && (
          <p className="font-reading text-[17px] leading-[1.7] text-[var(--ink-muted)] pl-4 border-l-2 border-[var(--accent-primary)]">
            &ldquo;{speaking.modelExcerpt}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}

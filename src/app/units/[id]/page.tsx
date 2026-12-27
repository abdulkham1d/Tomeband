"use client";

import React, { use, useCallback, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import {
  PartActivityStatus,
  SessionPartRenderer,
} from "@/components/session/SessionPartRenderer";
import { RollingCounter } from "@/components/RollingCounter";
import { UNIT_PARTS, UnitPartId } from "@/lib/unit-parts-data";
import { useStudy } from "@/lib/study-store";

export default function UnitWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const unitId = Math.min(30, Math.max(1, Number(id) || 1));
  const prefersReducedMotion = useReducedMotion();
  const { metrics, markPartComplete } = useStudy();
  const unit = metrics.units.find((u) => u.id === unitId) ?? metrics.units[0];

  const [activePartId, setActivePartId] = useState<UnitPartId>("p1");
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [activityMap, setActivityMap] = useState<Partial<Record<UnitPartId, PartActivityStatus>>>({});

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const handleStatusChange = useCallback((partId: UnitPartId, status: PartActivityStatus) => {
    setActivityMap((prev) => {
      const existing = prev[partId];
      if (existing && existing.ready === status.ready && existing.hint === status.hint) {
        return prev;
      }
      return { ...prev, [partId]: status };
    });
  }, []);

  // Honest "Coming soon" screen for units without full content — never leak U01 content!
  if (!unit.hasFullContent) {
    return (
      <div className="session-book-font min-h-[calc(100vh-56px)] bg-[#faf7f2] text-[#1a1917] px-5 sm:px-8 py-12 sm:py-16">
        <div className="mx-auto max-w-[65ch] grid gap-8">
          <Link
            href="/units"
            className="text-[15px] font-medium text-[#5c5852] hover:text-[#1a1917] inline-flex items-center gap-1.5 justify-self-start"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Units
          </Link>

          <header className="grid gap-3 border-b border-[#e6dfd4] pb-6">
            <span className="text-[15px] font-medium text-[#1f6b3a]">
              {unit.code} · Coming soon
            </span>
            <h1 className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
              Unit {unit.id}: {unit.title}
            </h1>
            <p className="text-[18px] leading-[1.7] text-[#5c5852]">
              The full 8-part study pack for {unit.title} is coming soon. Unit 01 (Advertising) is ready to study now.
            </p>
          </header>

          <section className="grid gap-3">
            <h2 className="text-[18px] font-semibold text-[#1a1917]">Topic note</h2>
            <p className="text-[17px] leading-[1.7] text-[#5c5852]">
              <strong className="text-[#1a1917]">{unit.warningTitle}.</strong> {unit.warningBody}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {unit.sampleWords.map((word) => (
                <span
                  key={word}
                  className="px-3 py-1 rounded-full bg-[#ede8df] text-[15px] text-[#1a1917]"
                >
                  {word}
                </span>
              ))}
            </div>
          </section>

          <div className="pt-2">
            <Link
              href="/units/1"
              className="min-h-[48px] px-6 rounded-full bg-[#1f6b3a] text-white text-[15px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
            >
              <span>Study Unit 01: Advertising</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activePartIdx = UNIT_PARTS.findIndex((p) => p.id === activePartId);
  const activePartMeta = UNIT_PARTS[activePartIdx] ?? UNIT_PARTS[0];
  const isPartDone = unit.completedParts.includes(activePartMeta.id);
  const currentActivity = activityMap[activePartMeta.id] ?? { ready: false, hint: "" };

  const selectPart = (nextPartId: UnitPartId) => {
    const nextIdx = UNIT_PARTS.findIndex((p) => p.id === nextPartId);
    setSlideDir(nextIdx >= activePartIdx ? 1 : -1);
    setActivePartId(nextPartId);
  };

  return (
    <div className="session-book-font min-h-[calc(100vh-56px)] bg-[#faf7f2] text-[#1a1917] px-5 sm:px-8 py-8 sm:py-12">
      <div className="mx-auto max-w-[65ch] grid gap-8">
        {/* Unit Header */}
        <header className="grid gap-4 border-b border-[#e6dfd4] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/units"
              className="text-[15px] font-medium text-[#5c5852] hover:text-[#1a1917] inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> All units
            </Link>
            <div className="flex items-center gap-4 text-[15px] text-[#5c5852]">
              <span>
                <RollingCounter value={`${unit.partsDone}/8`} className="font-semibold text-[#1a1917]" /> parts
              </span>
              <span>
                <RollingCounter value={`${unit.wordsMastered}/22`} className="font-semibold text-[#1a1917]" /> words
              </span>
              {unit.drillAccuracy !== null && (
                <span>
                  <RollingCounter value={`${unit.drillAccuracy}%`} className="font-semibold text-[#1f6b3a]" /> drills
                </span>
              )}
            </div>
          </div>

          <h1 className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
            Unit {unit.id}: {unit.title}
          </h1>

          {/* 8-Step Selector */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {UNIT_PARTS.map((part) => {
              const active = activePartId === part.id;
              const done = unit.completedParts.includes(part.id);
              return (
                <motion.button
                  key={part.id}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => selectPart(part.id)}
                  className={`min-h-[36px] px-3 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? "bg-[#1f6b3a] text-white"
                      : done
                      ? "bg-[#e3efe7] text-[#1f6b3a]"
                      : "bg-[#ede8df] text-[#5c5852] hover:text-[#1a1917]"
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5" />}
                  <span>
                    {part.shortLabel} {part.title}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </header>

        {/* Shared Real Part Activity (identical state with /session) */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePartId}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: slideDir * 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: slideDir * -18 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <SessionPartRenderer
              unitId={unit.id}
              partId={activePartId}
              onStatusChange={handleStatusChange}
            />
          </motion.div>
        </AnimatePresence>

        {/* Bottom Navigation & Activity-Gated Completion */}
        <footer className="border-t border-[#e6dfd4] pt-6 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#5c5852]">
            <span>
              Step <RollingCounter value={`${activePartIdx + 1}/${UNIT_PARTS.length}`} className="font-semibold text-[#1a1917]" />
            </span>
            <span>{currentActivity.hint}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <motion.button
              type="button"
              whileTap={tapMotion}
              disabled={activePartIdx <= 0}
              onClick={() => selectPart(UNIT_PARTS[Math.max(0, activePartIdx - 1)].id)}
              className="min-h-[44px] px-4 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium text-[#1a1917] inline-flex items-center gap-1 hover:border-[#1a1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </motion.button>

            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={tapMotion}
                disabled={!isPartDone && !currentActivity.ready}
                onClick={() => markPartComplete(unit.id, activePartMeta.id, !isPartDone)}
                className={`min-h-[44px] px-5 rounded-full text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isPartDone
                    ? "bg-[#e3efe7] text-[#1f6b3a]"
                    : "bg-[#1f6b3a] text-white hover:opacity-92"
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{isPartDone ? "Completed" : "Mark done"}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={tapMotion}
                disabled={activePartIdx >= UNIT_PARTS.length - 1}
                onClick={() =>
                  selectPart(UNIT_PARTS[Math.min(UNIT_PARTS.length - 1, activePartIdx + 1)].id)
                }
                className="min-h-[44px] px-4 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium text-[#1a1917] inline-flex items-center gap-1 hover:border-[#1a1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

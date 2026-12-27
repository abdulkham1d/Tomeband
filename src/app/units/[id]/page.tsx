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

export default function UnitDetailPage({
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

  if (!unit.hasFullContent) {
    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-8"
      >
        <Link
          href="/units"
          className="text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 justify-self-start"
        >
          <ArrowLeft className="w-4 h-4" /> Units
        </Link>

        <header className="grid gap-3 border-b border-[var(--border-subtle)] pb-6">
          <p className="text-[16px] font-medium text-[var(--accent-primary)]">
            {unit.code} · Coming soon
          </p>
          <h1 className="text-[34px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-tight">
            {unit.title}
          </h1>
          <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
            The 8 study steps for {unit.title} are coming soon. You can study Unit 01 (Advertising) right now.
          </p>
        </header>

        {/* Unit warning lives right inside its unit */}
        <section className="grid gap-2.5">
          <h2 className="text-[18px] font-semibold">Common mistake to avoid</h2>
          <p className="text-[17px] leading-[1.7] text-[var(--ink-muted)]">
            <strong className="text-[var(--ink-primary)]">{unit.warningTitle}.</strong> {unit.warningBody}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {unit.sampleWords.map((word) => (
              <span
                key={word}
                className="px-3 py-1 rounded-full bg-[var(--bg-surface)] text-[15px] text-[var(--ink-primary)]"
              >
                {word}
              </span>
            ))}
          </div>
        </section>

        <div>
          <Link
            href="/units/1"
            className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
          >
            <span>Open Unit 01: Advertising</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.div>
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
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-14 grid gap-8"
    >
      <header className="grid gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/units"
            className="text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Units
          </Link>
          <span className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
            <RollingCounter value={`${unit.partsDone}/8`} className="font-semibold text-[var(--ink-primary)]" /> steps ·{" "}
            <RollingCounter value={`${unit.wordsMastered}/22`} className="font-semibold text-[var(--ink-primary)]" /> words
          </span>
        </div>

        <h1 className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
          {unit.code}: {unit.title}
        </h1>

        {/* Unit warning lives directly inside the unit */}
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)] pl-3.5 border-l-2 border-[var(--accent-primary)]">
          <strong className="text-[var(--ink-primary)]">Watch out:</strong> {unit.warningTitle}. {unit.warningBody}
        </p>

        {/* 8 Steps */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {UNIT_PARTS.map((part, idx) => {
            const active = activePartId === part.id;
            const done = unit.completedParts.includes(part.id);
            return (
              <motion.button
                key={part.id}
                type="button"
                whileTap={tapMotion}
                onClick={() => selectPart(part.id)}
                className={`min-h-[38px] px-3.5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--accent-primary)] text-white"
                    : done
                    ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                    : "bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {done && <Check className="w-3.5 h-3.5" />}
                <span>
                  {idx + 1}. {part.title}
                </span>
              </motion.button>
            );
          })}
        </div>
      </header>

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

      <footer className="border-t border-[var(--border-subtle)] pt-6 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[15px] text-[var(--ink-muted)]">
          <span>
            Step <RollingCounter value={`${activePartIdx + 1}/${UNIT_PARTS.length}`} className="font-semibold text-[var(--ink-primary)]" />
          </span>
          <span>{currentActivity.hint}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <motion.button
            type="button"
            whileTap={tapMotion}
            disabled={activePartIdx <= 0}
            onClick={() => selectPart(UNIT_PARTS[Math.max(0, activePartIdx - 1)].id)}
            className="min-h-[44px] px-4 rounded-full bg-white border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 hover:border-[var(--ink-primary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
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
                  ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                  : "bg-[var(--accent-primary)] text-white hover:opacity-92"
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
              className="min-h-[44px] px-4 rounded-full bg-white border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 hover:border-[var(--ink-primary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}

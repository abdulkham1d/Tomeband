"use client";

import React, { use, useCallback, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { FocusModeShell } from "@/components/FocusModeShell";
import {
  PartActivityStatus,
  SessionPartRenderer,
} from "@/components/session/SessionPartRenderer";
import { StudyDeskLayout } from "@/components/study/StudyDeskLayout";
import { RollingCounter } from "@/components/RollingCounter";
import { getUnitIllustrationSrc } from "@/lib/illustrations";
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
  const [focusMode, setFocusMode] = useState(false);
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
      className="mx-auto max-w-[1040px] px-4 sm:px-6 py-8 sm:py-12 grid gap-8"
    >
      <header className="grid gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/units"
            className="text-[16px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Path
          </Link>
          <span className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
            <RollingCounter value={`${unit.partsDone}/8`} className="font-semibold text-[var(--ink-primary)]" /> steps ·{" "}
            <RollingCounter value={`${unit.wordsMastered}/22`} className="font-semibold text-[var(--ink-primary)]" /> words
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {(() => {
              const unitArtSrc = getUnitIllustrationSrc(unit.id);
              if (!unitArtSrc) return null;
              return (
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-paper)] shrink-0">
                  <Image
                    src={unitArtSrc}
                    alt={`Hand-painted gouache illustration for ${unit.title}`}
                    fill
                    sizes="80px"
                    className="object-cover unit-art"
                  />
                </div>
              );
            })()}
            <h1 className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight">
              {unit.code}: {unit.title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => setFocusMode(true)}
              aria-label="Enter focus mode"
              className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[14px] font-medium inline-flex items-center gap-1.5 hover:opacity-85 cursor-pointer transition-opacity"
            >
              <Maximize2 className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Focus</span>
            </motion.button>
            <Link
              href={`/units/${Math.max(1, unit.id - 1)}`}
              aria-label="Previous unit"
              className="h-11 w-11 rounded-full bg-[var(--bg-surface)] inline-flex items-center justify-center hover:opacity-85 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </Link>
            <Link
              href={`/units/${Math.min(30, unit.id + 1)}`}
              aria-label="Next unit"
              className="h-11 w-11 rounded-full bg-[var(--bg-surface)] inline-flex items-center justify-center hover:opacity-85 transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Unit exam warning note */}
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)] pl-3.5 border-l-2 border-[var(--accent-primary)]">
          <strong className="text-[var(--ink-primary)]">Watch out:</strong> {unit.warningTitle}. {unit.warningBody}
        </p>

        {/* All 8 Steps */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {UNIT_PARTS.map((part, idx) => {
            const active = activePartId === part.id;
            const done = unit.completedParts.includes(part.id);
            const written = unit.hasFullContent || idx < 2;
            return (
              <motion.button
                key={part.id}
                type="button"
                whileTap={tapMotion}
                onClick={() => selectPart(part.id)}
                className={`min-h-[38px] px-3.5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                    : done
                    ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                    : written
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:opacity-85"
                    : "bg-[var(--bg-surface)]/65 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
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

      <FocusModeShell
        active={focusMode}
        onExit={() => setFocusMode(false)}
        progressLabel={`${unit.code} · Step ${activePartIdx + 1} of ${UNIT_PARTS.length} · ${activePartMeta.title}`}
        bottomBar={
          <div className="flex items-center justify-between gap-2">
            <motion.button
              type="button"
              whileTap={tapMotion}
              disabled={activePartIdx <= 0}
              onClick={() => selectPart(UNIT_PARTS[Math.max(0, activePartIdx - 1)].id)}
              className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={tapMotion}
              disabled={!isPartDone && !currentActivity.ready}
              onClick={() => markPartComplete(unit.id, activePartMeta.id, !isPartDone)}
              className={`min-h-[44px] px-5 rounded-full text-[15px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                isPartDone
                  ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                  : "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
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
              className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        }
      >
        <StudyDeskLayout
          unitId={unit.id}
          partId={activePartId}
          stepNumber={activePartIdx + 1}
          totalSteps={UNIT_PARTS.length}
          stepTitle={activePartMeta.title}
          slideDir={slideDir}
          compact={focusMode}
        >
          <SessionPartRenderer
            unitId={unit.id}
            partId={activePartId}
            onStatusChange={handleStatusChange}
          />
        </StudyDeskLayout>
      </FocusModeShell>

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
                  : "bg-[var(--accent-primary)] text-[var(--ink-on-accent)] hover:opacity-92"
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

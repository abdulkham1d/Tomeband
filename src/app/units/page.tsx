"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, MapPin } from "lucide-react";
import { getUnitIllustrationSrc } from "@/lib/illustrations";
import { useStudy } from "@/lib/study-store";
import { UnitComputedRecord } from "@/lib/study-metrics";

function ProgressRing({
  pct,
  active,
  done,
  code,
}: {
  pct: number;
  active: boolean;
  done: boolean;
  code: string;
}) {
  const size = 68;
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  return (
    <div className="relative w-[68px] h-[68px] shrink-0 flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div
        className={`absolute inset-[8px] rounded-full flex items-center justify-center text-[14px] font-semibold tabular-nums-ios transition-colors ${
          done
            ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
            : active
            ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]"
            : "bg-[var(--bg-card)] text-[var(--ink-primary)] border border-[var(--border-subtle)]"
        }`}
      >
        {done ? <Check className="w-5 h-5" /> : code}
      </div>
    </div>
  );
}

export default function PathPage() {
  const prefersReducedMotion = useReducedMotion();
  const { config, metrics } = useStudy();
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.98 };

  const unitsPerWeek = config.unitsPerWeek === 1 ? 1 : 2;

  const weekGroups = useMemo(() => {
    const groups: { weekNumber: number; units: UnitComputedRecord[] }[] = [];
    for (let i = 0; i < metrics.units.length; i += unitsPerWeek) {
      groups.push({
        weekNumber: Math.floor(i / unitsPerWeek) + 1,
        units: metrics.units.slice(i, i + unitsPerWeek),
      });
    }
    return groups;
  }, [metrics.units, unitsPerWeek]);

  // Sinusoidal horizontal offsets along the winding path (gentle on mobile, fuller S-curve on desktop)
  const getWindingAlignClass = (globalIdx: number) => {
    const slot = globalIdx % 4;
    if (slot === 0) return "sm:ml-[6%] ml-0";
    if (slot === 1) return "sm:ml-[26%] ml-1.5";
    if (slot === 2) return "sm:ml-[14%] ml-1";
    return "sm:ml-[2%] ml-0";
  };

  let runningIndex = 0;

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[780px] px-4 sm:px-6 py-10 sm:py-14 grid gap-10"
    >
      <header className="grid gap-2">
        <p className="text-[15px] font-medium text-[var(--accent-primary)]">
          All 30 units open · No locks · {unitsPerWeek} unit{unitsPerWeek === 1 ? "" : "s"}/week pace
        </p>
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Path
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] tabular-nums-ios">
          {metrics.completedUnits} of {metrics.totalUnits} units finished ·{" "}
          {metrics.masteredWords} of {metrics.totalBookWords} words mastered
        </p>
      </header>

      <div className="grid gap-10">
        {weekGroups.map((group) => {
          const weekDone = group.units.every((u) => u.partsDone >= 8);
          const hasActive = group.units.some((u) => u.id === metrics.activeUnit.id);
          return (
            <section
              key={group.weekNumber}
              aria-label={`Week ${group.weekNumber}`}
              className="grid gap-4"
            >
              {/* Week Divider */}
              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full text-[13px] font-semibold tabular-nums-ios ${
                    hasActive
                      ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : weekDone
                      ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                      : "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                  }`}
                >
                  Week {group.weekNumber}
                </span>
                <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span className="text-[13px] text-[var(--ink-muted)] tabular-nums-ios">
                  {group.units.map((u) => u.code).join(" – ")}
                </span>
              </div>

              {/* Winding Path Nodes */}
              <div className="relative grid gap-4 pl-0">
                {group.units.map((unit, idxInGroup) => {
                  const globalIdx = runningIndex++;
                  const isDone = unit.partsDone >= 8;
                  const isHere = unit.id === metrics.activeUnit.id && !isDone;
                  const alignClass = getWindingAlignClass(globalIdx);
                  const showTrailLine = idxInGroup < group.units.length - 1;

                  return (
                    <div key={unit.id} className={`relative ${alignClass}`}>
                      {/* Winding SVG connector to next node */}
                      {showTrailLine && (
                        <svg
                          aria-hidden="true"
                          width="80"
                          height="32"
                          viewBox="0 0 80 32"
                          className="hidden sm:block absolute left-[24px] -bottom-[26px] text-[var(--border-strong)] pointer-events-none"
                        >
                          <path
                            d={
                              globalIdx % 2 === 0
                                ? "M 10 0 C 10 18, 65 14, 65 32"
                                : "M 55 0 C 55 18, 12 14, 12 32"
                            }
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeDasharray="5 5"
                          />
                        </svg>
                      )}

                      <motion.div whileTap={tapMotion}>
                        <Link
                          href={`/units/${unit.id}`}
                          className={`group flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-3xl border transition-all max-w-[520px] min-w-0 ${
                            isHere
                              ? "bg-[var(--bg-card)] border-[var(--accent-primary)] shadow-[var(--shadow-card)]"
                              : "bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
                          }`}
                        >
                          <ProgressRing
                            pct={unit.masteryPct}
                            active={isHere}
                            done={isDone}
                            code={unit.code}
                          />

                          {(() => {
                            const artSrc = getUnitIllustrationSrc(unit.id);
                            if (!artSrc) return null;
                            return (
                              <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-paper)] shrink-0">
                                <Image
                                  src={artSrc}
                                  alt={`Hand-painted gouache illustration for ${unit.title}`}
                                  fill
                                  loading="lazy"
                                  sizes="56px"
                                  className="object-cover unit-art"
                                />
                              </div>
                            );
                          })()}

                          <div className="min-w-0 flex-1 grid gap-1">
                            {isHere && (
                              <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[12px] font-semibold">
                                <MapPin className="w-3 h-3" /> You are here
                              </span>
                            )}
                            <div className="text-[18px] font-semibold text-[var(--ink-primary)] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                              {unit.title}
                            </div>
                            <div className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
                              {unit.partsDone}/8 steps · {unit.wordsMastered}/{unit.totalWords} words
                              {unit.hasFullContent ? "" : " · Steps 1–2 ready"}
                            </div>
                          </div>

                          <div className="text-[14px] font-semibold tabular-nums-ios text-[var(--accent-primary)] shrink-0 pr-1">
                            {unit.masteryPct}%
                          </div>
                        </Link>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </motion.div>
  );
}

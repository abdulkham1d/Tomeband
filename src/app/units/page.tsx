"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export default function UnitsPage() {
  const prefersReducedMotion = useReducedMotion();
  const { metrics } = useStudy();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      <header className="grid gap-2">
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Path
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] tabular-nums-ios">
          All 30 units openable · {metrics.completedUnits} of {metrics.totalUnits} completed · {metrics.masteredWords} of {metrics.totalBookWords} words learned
        </p>
      </header>

      <ol className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
        {metrics.units.map((unit) => {
          const isDone = unit.partsDone >= 8;
          const isCurrent = unit.id === metrics.activeUnit.id && !isDone;

          return (
            <li key={unit.id}>
              <Link
                href={`/units/${unit.id}`}
                className="py-4 flex items-center justify-between gap-4 hover:opacity-80 transition-opacity"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`text-[15px] font-medium tabular-nums-ios w-9 shrink-0 ${
                      isCurrent || isDone ? "text-[var(--accent-primary)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {unit.code}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-[18px] leading-snug truncate ${
                        isCurrent ? "font-semibold text-[var(--ink-primary)]" : "font-medium text-[var(--ink-primary)]"
                      }`}
                    >
                      {unit.title}
                    </div>
                    <div className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios mt-0.5">
                      {unit.hasFullContent
                        ? `${unit.partsDone} of 8 steps done · ${unit.wordsMastered}/22 words`
                        : `Words & Reading ready · ${unit.wordsMastered}/22 words`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 text-[15px] font-medium text-[var(--accent-primary)]">
                      <Check className="w-4 h-4" /> Done
                    </span>
                  ) : isCurrent ? (
                    <span className="px-3 py-1 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] text-[14px] font-medium">
                      All 8 steps
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[var(--bg-surface)] text-[var(--ink-muted)] text-[14px] font-medium">
                      Steps 1–2
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </motion.div>
  );
}

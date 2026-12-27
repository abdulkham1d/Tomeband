"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";
import { useStudy } from "@/lib/study-store";

function formatStudyTime(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0m";
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${totalSeconds}s`;
}

export default function ProgressPage() {
  const prefersReducedMotion = useReducedMotion();
  const { metrics, sessionLogs } = useStudy();
  const gradedUnits = metrics.units.filter((u) => u.drillAccuracy !== null);
  const essayUnits = metrics.units.filter((u) => u.essayWordCount > 0);
  const hasAnyProgress =
    metrics.masteredWords > 0 ||
    metrics.totalStudySeconds > 0 ||
    gradedUnits.length > 0 ||
    essayUnits.length > 0;

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      <header className="grid gap-2">
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Progress
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] tabular-nums-ios">
          {metrics.completedUnits} of {metrics.totalUnits} units completed · {metrics.streakDays}-day streak
        </p>
      </header>

      {/* 3 Simple Totals */}
      <section aria-label="Totals" className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-b border-[var(--border-subtle)] py-6">
        <div>
          <div className="text-[15px] text-[var(--ink-muted)]">Words learned</div>
          <div className="text-[28px] font-semibold mt-1">
            <RollingCounter value={`${metrics.masteredWords}`} />{" "}
            <span className="text-[16px] font-normal text-[var(--ink-muted)] tabular-nums-ios">
              / {metrics.totalBookWords}
            </span>
          </div>
        </div>

        <div>
          <div className="text-[15px] text-[var(--ink-muted)]">Study time</div>
          <div className="text-[28px] font-semibold mt-1 tabular-nums-ios">
            {formatStudyTime(metrics.totalStudySeconds)}
          </div>
        </div>

        <div>
          <div className="text-[15px] text-[var(--ink-muted)]">Drill score</div>
          <div className="text-[28px] font-semibold mt-1 text-[var(--accent-primary)] tabular-nums-ios">
            {metrics.drillAvg !== null ? `${metrics.drillAvg}%` : "—"}
          </div>
        </div>
      </section>

      {!hasAnyProgress ? (
        <section className="grid gap-5">
          <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
            You have not recorded any study time or scores yet. Complete your first session and your real words learned, study time, and scores will appear here.
          </p>
          <div>
            <Link
              href="/session"
              className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
            >
              <span>Start session</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid gap-10">
          {/* Scores Section */}
          <section className="grid gap-3">
            <h2 className="text-[20px] font-semibold">Scores</h2>
            {gradedUnits.length === 0 && essayUnits.length === 0 ? (
              <p className="text-[17px] text-[var(--ink-muted)]">
                No graded drills or essays yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {gradedUnits.map((u) => (
                  <li key={`drill-${u.id}`} className="py-3.5 flex items-center justify-between text-[17px]">
                    <span>
                      {u.code} {u.title} — Drills
                    </span>
                    <strong className="tabular-nums-ios text-[var(--accent-primary)]">
                      {u.drillAccuracy}%
                    </strong>
                  </li>
                ))}
                {essayUnits.map((u) => (
                  <li key={`essay-${u.id}`} className="py-3.5 flex items-center justify-between text-[17px]">
                    <span>
                      {u.code} {u.title} — Essay draft
                    </span>
                    <strong className="tabular-nums-ios">{u.essayWordCount} words</strong>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Study Time History */}
          <section className="grid gap-3">
            <h2 className="text-[20px] font-semibold">Recent sessions</h2>
            {sessionLogs.length === 0 ? (
              <p className="text-[17px] text-[var(--ink-muted)]">
                No timed sessions saved yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {sessionLogs.slice(0, 8).map((log) => (
                  <li key={log.id} className="py-3.5 flex items-center justify-between gap-4 text-[17px]">
                    <div>
                      <div className="font-medium">
                        {log.unitCode} {log.unitTitle}
                      </div>
                      <div className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
                        {log.date} · {log.completedTaskIds.length} step{log.completedTaskIds.length === 1 ? "" : "s"} done
                      </div>
                    </div>
                    <span className="tabular-nums-ios font-medium text-[var(--accent-primary)] shrink-0">
                      {formatStudyTime(log.durationSec)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
}

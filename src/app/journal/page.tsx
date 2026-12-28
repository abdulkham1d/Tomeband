"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookMarked, Clock, Flame, Highlighter } from "lucide-react";
import { useStudy } from "@/lib/study-store";

function formatMinutes(sec: number): string {
  const mins = Math.round(sec / 60);
  if (mins <= 0 && sec > 0) return "<1 min";
  return `${mins} min`;
}

export default function JournalPage() {
  const prefersReducedMotion = useReducedMotion();
  const { metrics, sessionLogs, highlights, marginNotes, journalEntries } = useStudy();

  const totalMinutes = Math.round(metrics.totalStudySeconds / 60);
  const hasAnyActivity =
    sessionLogs.length > 0 ||
    highlights.length > 0 ||
    marginNotes.length > 0 ||
    journalEntries.length > 0;

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      <header className="grid gap-2">
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Journal
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)]">
          Your real study streak, logged minutes, highlights, margin notes, and session reflections.
        </p>
      </header>

      {/* Honest real-data summary strip */}
      <section
        aria-label="Journal summary"
        className="grid grid-cols-3 gap-3 border-t border-b border-[var(--border-subtle)] py-5"
      >
        <div className="grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[var(--accent-primary)]" /> Streak
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {metrics.streakDays} {metrics.streakDays === 1 ? "day" : "days"}
          </span>
        </div>
        <div className="grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[var(--accent-primary)]" /> Study time
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {totalMinutes} min
          </span>
        </div>
        <div className="grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Highlighter className="w-4 h-4 text-[var(--accent-primary)]" /> Notes &amp; marks
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {highlights.length + marginNotes.length}
          </span>
        </div>
      </section>

      {!hasAnyActivity ? (
        <section className="grid gap-5 py-2">
          <BookMarked className="w-7 h-7 text-[var(--accent-primary)]" />
          <div className="grid gap-2">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">
              Your study journal is empty
            </h2>
            <p className="text-[17px] leading-[1.7] text-[var(--ink-muted)]">
              Finish one step in a study session and your streak, time, and reflections will appear here automatically.
            </p>
          </div>
          <div>
            <Link
              href="/session"
              className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
            >
              <span>Start a session</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      ) : (
        <section className="grid gap-6">
          <h2 className="text-[20px] font-semibold">Recent sessions</h2>
          {sessionLogs.length === 0 ? (
            <p className="text-[16px] text-[var(--ink-muted)]">
              No timed sessions saved yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {sessionLogs.slice(0, 15).map((log) => (
                <li key={log.id} className="py-4 flex items-baseline justify-between gap-4">
                  <div className="grid gap-0.5 min-w-0">
                    <span className="text-[17px] font-medium truncate">
                      {log.unitCode}: {log.unitTitle}
                    </span>
                    <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
                      {log.date} · {log.completedTaskIds.length} step
                      {log.completedTaskIds.length === 1 ? "" : "s"} done
                    </span>
                  </div>
                  <span className="text-[15px] font-medium text-[var(--accent-primary)] tabular-nums-ios shrink-0">
                    {formatMinutes(log.durationSec)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </motion.div>
  );
}

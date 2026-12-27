"use client";

import React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export default function AnalyticsPage() {
  const { config, metrics, sessionLogs } = useStudy();
  const hasStudyTime = metrics.totalStudySeconds > 0;
  const hasScores = metrics.drillAvg !== null || metrics.masteredWords > 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 md:px-8 py-6 grid gap-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[14px] font-medium text-[var(--accent-primary)] mb-1">
            Honest progress from your real sessions
          </p>
          <h1 className="font-display text-[28px] md:text-[34px] leading-[1.1] tracking-[-0.03em] font-semibold">
            Progress &amp; Analytics
          </h1>
        </div>
        <Link
          href="/session"
          className="min-h-[42px] px-5 rounded-lg bg-[var(--accent-primary)] text-white text-[14px] font-semibold inline-flex items-center gap-2 self-start md:self-auto hover:opacity-92 transition-opacity"
        >
          Start Study Session <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Real Zero-Start KPI Row */}
      <section aria-label="Progress summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">Words Learned</span>
          <span className="font-display tabular-nums-ios text-[26px] font-semibold">
            {metrics.masteredWords}/{metrics.totalBookWords}
          </span>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {metrics.masteredWordsPct}% of 30 units
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">Units Completed</span>
          <span className="font-display tabular-nums-ios text-[26px] font-semibold">
            {metrics.completedUnits}/{metrics.totalUnits}
          </span>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            Week {metrics.currentWeek}: {metrics.weeklyUnitsDoneFormatted}/{metrics.weeklyTargetUnits}.0 units
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">Drill Accuracy</span>
          <span className="font-display tabular-nums-ios text-[26px] font-semibold">
            {metrics.drillAvg !== null ? `${metrics.drillAvg}%` : "—"}
          </span>
          <span className="text-[14px] text-[var(--ink-muted)]">
            {metrics.drillAvg !== null ? "From graded drills" : "No drills graded yet"}
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">Study Time</span>
          <span className="font-display tabular-nums-ios text-[26px] font-semibold">
            {metrics.totalStudyHoursFormatted}h
          </span>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {sessionLogs.length} session{sessionLogs.length === 1 ? "" : "s"} · {metrics.streakDays}d streak
          </span>
        </div>
      </section>

      {/* Real Study Time Chart (or Empty State) + Real Session History */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[18px] font-semibold">
                This Week&apos;s Study Hours (Mon–Sun)
              </h2>
              <p className="text-[14px] text-[var(--ink-muted)]">
                Daily goal: {config.hoursPerDay}h · Built from saved study sessions
              </p>
            </div>
          </div>

          {!hasStudyTime ? (
            <div className="rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] p-6 grid gap-3">
              <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
                No study sessions recorded yet. Start a session and your real study hours will appear here day by day.
              </p>
              <div>
                <Link
                  href="/session"
                  className="text-[14px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:underline"
                >
                  Start your first session <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.dailyStudyRows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#555555" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#555555" }} />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#dddddd", fontSize: 14 }} />
                  <ReferenceLine y={config.hoursPerDay} stroke="#0a0a0a" strokeDasharray="3 3" />
                  <Bar dataKey="hours" name="Hours studied" fill="#1f6b3a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4">
          <h2 className="font-display text-[18px] font-semibold">Recent Sessions &amp; Scores</h2>

          {sessionLogs.length === 0 && !hasScores ? (
            <div className="rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] p-5 grid gap-3">
              <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed">
                No sessions or graded drills yet. Finish a study session or grade Unit 01 drills to track your history here.
              </p>
              <Link
                href="/units/1"
                className="text-[14px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:underline"
              >
                Open Unit 01 <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {sessionLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between gap-3 text-[14px]">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {log.unitCode} · {log.unitTitle}
                    </div>
                    <div className="text-[13px] text-[var(--ink-muted)]">
                      {log.date} · {log.completedTaskIds.length} part{log.completedTaskIds.length === 1 ? "" : "s"} done
                    </div>
                  </div>
                  <span className="tabular-nums-ios font-semibold text-[var(--accent-primary)] shrink-0">
                    {log.durationSec >= 60
                      ? `${Math.floor(log.durationSec / 60)}m ${log.durationSec % 60}s`
                      : `${log.durationSec}s`}
                  </span>
                </div>
              ))}
              {sessionLogs.length === 0 && (
                <p className="py-2 text-[14px] text-[var(--ink-muted)]">
                  No completed timer sessions yet. Drill accuracy: {metrics.drillAvg !== null ? `${metrics.drillAvg}%` : "—"}.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Real Weak Words */}
      <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] font-semibold">
            Words Needing Review ({metrics.weakWords.length})
          </h2>
          <Link
            href="/review"
            className="text-[14px] font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Open Review ({metrics.dueCardsToday} due)
          </Link>
        </div>

        {metrics.weakWords.length === 0 ? (
          <p className="text-[15px] text-[var(--ink-muted)]">
            No missed words yet. Any word you miss in a drill or mark &ldquo;Again&rdquo; while studying will appear here.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {metrics.weakWords.map((row) => (
              <div key={row.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-[14px]">
                <div>
                  <span className="font-semibold">{row.word}</span>{" "}
                  <span className="text-[var(--ink-muted)]">({row.unitCode})</span>
                  <div className="text-[14px] text-[var(--ink-muted)]">{row.warning}</div>
                </div>
                <span className="tabular-nums-ios font-semibold text-[var(--accent-primary)]">
                  {row.errorCount}× missed
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  Check,
  Clock,
  Lock,
} from "lucide-react";
import { useStudy } from "@/lib/study-store";
import { UNIT_PARTS } from "@/lib/unit-parts-data";

const DAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export default function DashboardPage() {
  const router = useRouter();
  const { config, metrics, sessionLogs } = useStudy();
  const [selectedDayIdx, setSelectedDayIdx] = useState(metrics.todayIndex);

  const unitA = metrics.activeUnit;
  const unitB = metrics.nextUnit;
  const { todayTasks } = metrics;
  const remainingU01Parts = Math.max(0, 8 - unitA.partsDone);
  const queueMinutes = Math.round(config.hoursPerDay * 60);
  const doneTaskCount = todayTasks.filter((t) => t.done).length;

  const handleStartSession = () => {
    try {
      const savedRaw = localStorage.getItem("tomeband_active_session_v2");
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed?.phase === "summary") {
          localStorage.removeItem("tomeband_active_session_v2");
        }
      }
    } catch {
      // ignore storage errors
    }

    try {
      const rootEl = document.documentElement;
      if (!document.fullscreenElement && typeof rootEl.requestFullscreen === "function") {
        const maybePromise = rootEl.requestFullscreen();
        if (maybePromise && typeof maybePromise.catch === "function") {
          maybePromise.catch(() => {});
        }
      }
    } catch {
      // ignore
    }

    router.push("/session");
  };

  const daySchedule = useMemo(() => {
    return DAY_LABELS.map((day, idx) => {
      const row = metrics.dailyStudyRows[idx];
      const hasLoggedStudy = (row?.hours ?? 0) > 0;
      const isToday = idx === metrics.todayIndex;
      const isRest = idx >= config.daysPerWeek;
      if (isRest) {
        return {
          day,
          hasLoggedStudy,
          isToday,
          isRest,
          comingSoon: false,
          unitCode: "REST",
          unitTitle: "Rest day",
          parts: "Rest day · Optional review",
          unitId: unitA.id,
        };
      }
      if (config.unitsPerWeek === 2) {
        const half = Math.ceil(config.daysPerWeek / 2);
        const first = idx < half;
        return {
          day,
          hasLoggedStudy,
          isToday,
          isRest,
          comingSoon: !first && !unitB.hasFullContent,
          unitCode: first ? unitA.code : unitB.code,
          unitTitle: first ? unitA.title : unitB.title,
          parts:
            !first && !unitB.hasFullContent
              ? "Coming soon"
              : `${unitA.partsDone}/8 parts completed`,
          unitId: first ? unitA.id : unitB.id,
        };
      }
      return {
        day,
        hasLoggedStudy,
        isToday,
        isRest,
        comingSoon: false,
        unitCode: unitA.code,
        unitTitle: unitA.title,
        parts: `${unitA.partsDone}/8 parts completed`,
        unitId: unitA.id,
      };
    });
  }, [config.daysPerWeek, config.unitsPerWeek, metrics.dailyStudyRows, metrics.todayIndex, unitA, unitB]);

  const activeDay = daySchedule[selectedDayIdx] ?? daySchedule[metrics.todayIndex];
  const ringCircumference = 2 * Math.PI * 18;

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 md:px-8 py-6 grid gap-5">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-num text-[12px] font-semibold px-2.5 py-0.5 rounded bg-[var(--bg-dark)] text-[var(--ink-inverse)]">
              Week {metrics.currentWeek} of {metrics.totalWeeks} · {metrics.todayName}
            </span>
            <span className="font-mono-num text-[12px] font-semibold px-2.5 py-0.5 rounded bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]">
              {metrics.streakDays}-day streak
            </span>
            <span className="font-mono-num text-[12px] text-[var(--ink-muted)]">
              {metrics.daysToExam} days to exam ({metrics.examDate})
            </span>
          </div>
          <h1 className="font-display text-[28px] md:text-[32px] font-semibold tracking-[-0.03em] leading-tight">
            Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/onboarding"
            className="min-h-[40px] px-3.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 hover:border-[var(--ink-primary)] transition-colors"
          >
            <CalendarRange className="w-4 h-4 text-[var(--accent-primary)]" />
            Adjust {metrics.weeklyTargetUnits}u/wk Pace
          </Link>
          <Link
            href="/analytics"
            className="min-h-[40px] px-3.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 hover:border-[var(--ink-primary)] transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-[var(--accent-primary)]" />
            Progress
          </Link>
        </div>
      </div>

      {/* MAIN BLOCK #1: TODAY'S QUEUE WITH ONE PRIMARY BUTTON */}
      <motion.section
        aria-label="Today's study queue"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl bg-[var(--bg-card)] border-2 border-[var(--accent-primary)] p-5 md:p-6 grid gap-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--accent-primary)]">
                <Clock className="w-4 h-4" />
                {metrics.todayName} Focus · {unitA.code} {unitA.title}
              </span>
              <span className="text-[13px] px-2.5 py-0.5 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold tabular-nums-ios">
                {doneTaskCount}/{todayTasks.length} completed · {metrics.dueCardsToday} cards due
              </span>
            </div>
            <h2 className="font-display text-[22px] md:text-[24px] font-semibold tracking-[-0.025em]">
              Today&apos;s {queueMinutes}m Queue
            </h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              {remainingU01Parts > 0
                ? `${unitA.partsDone} of 8 parts completed in ${unitA.code} ${unitA.title}. Finish a part in your session to update progress.`
                : `You completed all 8 parts of ${unitA.code} ${unitA.title}.`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartSession}
            className="min-h-[46px] px-5 rounded-xl bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[15px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-92 transition-opacity shrink-0 cursor-pointer"
          >
            Start Today&apos;s Session <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{
              width: `${todayTasks.length > 0 ? (doneTaskCount / todayTasks.length) * 100 : 0}%`,
            }}
          />
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {todayTasks.map((task) => (
            <Link
              key={task.id}
              href={task.href}
              className={`rounded-xl p-3.5 border flex items-start gap-3 transition-colors ${
                task.done
                  ? "bg-[var(--bg-accent-tint)]/75 border-[var(--accent-primary)]/30"
                  : "bg-[var(--bg-main)] border-[var(--border-subtle)] hover:border-[var(--ink-primary)]"
              }`}
            >
              <span
                className={`mt-0.5 h-6 w-6 rounded-md border flex items-center justify-center shrink-0 ${
                  task.done
                    ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white"
                    : "bg-[var(--bg-card)] border-[var(--border-subtle)]"
                }`}
              >
                {task.done && <Check className="w-3.5 h-3.5" />}
              </span>
              <div className="flex-1 min-w-0 grid gap-1">
                <div
                  className={`text-[15px] font-medium leading-snug ${
                    task.done ? "line-through text-[var(--ink-muted)]" : "text-[var(--ink-primary)]"
                  }`}
                >
                  {task.title}
                </div>
                <div className="flex items-center gap-2 text-[13px] text-[var(--ink-muted)] tabular-nums-ios">
                  <span className="font-medium text-[var(--ink-primary)]">{task.tag}</span>
                  <span>·</span>
                  <span>{task.time}</span>
                  {task.done && (
                    <>
                      <span>·</span>
                      <span className="text-[var(--accent-primary)] font-semibold">Done</span>
                    </>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* BLOCK #2: 4 HONEST COMPACT STAT CARDS (START AT ZERO) */}
      <section aria-label="Study summary stats" className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3">
          <div className="grid gap-0.5 min-w-0">
            <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
              Weekly Progress
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display tabular-nums-ios text-[22px] font-semibold tracking-[-0.02em]">
                {metrics.weeklyUnitsDoneFormatted}/{metrics.weeklyTargetUnits}.0
              </span>
              <span className="text-[14px] text-[var(--ink-muted)]">units</span>
            </div>
            <span className="text-[14px] text-[var(--ink-muted)] truncate">
              Week {metrics.currentWeek} of {metrics.totalWeeks}
            </span>
          </div>
          <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="18" fill="none" stroke="#eeeeee" strokeWidth="4" />
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#1f6b3a"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - metrics.weeklyProgressPct / 100)}
              />
            </svg>
            <span className="absolute tabular-nums-ios text-[12px] font-semibold">
              {metrics.weeklyProgressPct}%
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 grid gap-0.5">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
            Review Cards
          </span>
          <div className="font-display tabular-nums-ios text-[22px] font-semibold tracking-[-0.02em]">
            {metrics.dueCardsToday} cards due
          </div>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {metrics.reviewedToday} reviewed today
          </span>
        </div>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 grid gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
              Mastered Words
            </span>
            <span className="tabular-nums-ios text-[13px] font-semibold text-[var(--accent-primary)]">
              {metrics.masteredWordsPct}%
            </span>
          </div>
          <div className="font-display tabular-nums-ios text-[22px] font-semibold tracking-[-0.02em]">
            {metrics.masteredWords}/{metrics.totalBookWords}
          </div>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {metrics.completedUnits}/{metrics.totalUnits} units completed
          </span>
        </div>

        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 grid gap-0.5">
          <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
            Study Time
          </span>
          <div className="font-display tabular-nums-ios text-[22px] font-semibold tracking-[-0.02em]">
            {metrics.totalStudyHoursFormatted}h
          </div>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {sessionLogs.length} session{sessionLogs.length === 1 ? "" : "s"} logged
          </span>
        </div>
      </section>

      {/* BLOCK #3: MON–SUN SCHEDULE + DUAL UNIT CARDS | YOUR SCORES */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 grid gap-5">
          <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-[var(--accent-primary)]">
                  Week {metrics.currentWeek} Schedule
                </p>
                <h2 className="font-display text-[18px] font-semibold">
                  Mon–Sun Pacing ({config.daysPerWeek} study days × {config.hoursPerDay}h)
                </h2>
              </div>
              {!activeDay.comingSoon && (
                <Link
                  href={`/units/${activeDay.unitId}`}
                  className="text-[13px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:underline"
                >
                  Open {activeDay.unitCode === "REST" ? unitA.code : activeDay.unitCode}{" "}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {daySchedule.map((d, idx) => {
                const selected = selectedDayIdx === idx;
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`rounded-xl p-2.5 text-left border transition-all cursor-pointer grid gap-1 ${
                      d.isToday
                        ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                        : d.hasLoggedStudy
                        ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)]/25 text-[var(--ink-primary)]"
                        : d.isRest || d.comingSoon
                        ? "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--ink-primary)]"
                    } ${selected ? "ring-2 ring-[var(--ink-primary)] ring-offset-1" : ""}`}
                  >
                    <div className="flex items-center justify-between text-[12px] font-semibold">
                      <span>{d.day}</span>
                      <span className="inline-flex items-center">
                        {d.hasLoggedStudy ? (
                          <Check className="w-3.5 h-3.5" aria-label="Studied" />
                        ) : d.isToday ? (
                          "Today"
                        ) : d.comingSoon ? (
                          <Lock className="w-3.5 h-3.5" aria-label="Coming soon" />
                        ) : (
                          ""
                        )}
                      </span>
                    </div>
                    <div className="font-semibold text-[14px] truncate">{d.unitCode}</div>
                    <div
                      className={`text-[12px] tabular-nums-ios ${
                        d.isToday ? "text-white/95" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {d.isRest ? "Rest" : d.comingSoon ? "Soon" : `${config.hoursPerDay}h`}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[14px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-dark)] text-white">
                  {activeDay.day}
                </span>
                <span className="font-semibold">
                  {activeDay.unitCode} · {activeDay.unitTitle}:
                </span>
                <span className="text-[var(--ink-muted)]">{activeDay.parts}</span>
              </div>
              <span className="text-[13px] text-[var(--accent-primary)] font-semibold">
                {activeDay.isRest
                  ? "Rest day"
                  : activeDay.comingSoon
                  ? "Coming soon"
                  : `${queueMinutes} min target`}
              </span>
            </div>
          </section>

          {/* Dual Unit Cards: U01 Active + U02 Coming Soon */}
          <section aria-label="This week's units" className="grid md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-primary)]/50 p-5 grid gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--accent-primary)]">
                  Current unit
                </span>
                <span className="text-[13px] font-semibold px-2.5 py-0.5 rounded bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] tabular-nums-ios">
                  {unitA.partsDone}/8 parts
                </span>
              </div>

              <div>
                <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
                  {unitA.code} · {unitA.title}
                </h3>
                <p className="text-[14px] text-[var(--ink-muted)] mt-1">
                  Note: {unitA.warningTitle}
                </p>
              </div>

              <div className="grid grid-cols-8 gap-1">
                {UNIT_PARTS.map((part) => {
                  const done = unitA.completedParts.includes(part.id);
                  return (
                    <Link
                      key={part.id}
                      href={`/units/${unitA.id}`}
                      className={`h-8 rounded-md text-[12px] font-semibold flex items-center justify-center transition-colors ${
                        done
                          ? "bg-[var(--accent-primary)] text-white"
                          : "bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {part.shortLabel}
                    </Link>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                  <div className="text-[12px] text-[var(--ink-muted)]">Words</div>
                  <div className="tabular-nums-ios text-[14px] font-semibold">
                    {unitA.wordsMastered}/{unitA.totalWords}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                  <div className="text-[12px] text-[var(--ink-muted)]">Drills</div>
                  <div className="tabular-nums-ios text-[14px] font-semibold">
                    {unitA.drillAccuracy !== null ? `${unitA.drillAccuracy}%` : "—"}
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                  <div className="text-[12px] text-[var(--ink-muted)]">Essay</div>
                  <div className="tabular-nums-ios text-[14px] font-semibold">
                    {unitA.essayWordCount > 0 ? `${unitA.essayWordCount}w` : "—"}
                  </div>
                </div>
              </div>

              <Link
                href={`/units/${unitA.id}`}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] text-[14px] font-semibold inline-flex items-center justify-between hover:border-[var(--ink-primary)] transition-colors"
              >
                <span>Open {unitA.code}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4 content-between">
              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
                    Next unit
                  </span>
                  <span className="text-[13px] font-semibold px-2.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Coming soon
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em]">
                    {unitB.code} · {unitB.title}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-muted)] mt-1">
                    Full 8-part content for {unitB.title} is coming soon.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                    <div className="text-[12px] text-[var(--ink-muted)]">Words</div>
                    <div className="tabular-nums-ios text-[14px] font-semibold text-[var(--ink-muted)]">
                      0/{unitB.totalWords}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                    <div className="text-[12px] text-[var(--ink-muted)]">Drills</div>
                    <div className="tabular-nums-ios text-[14px] font-semibold text-[var(--ink-muted)]">
                      —
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-main)] px-3 py-2">
                    <div className="text-[12px] text-[var(--ink-muted)]">Essay</div>
                    <div className="tabular-nums-ios text-[14px] font-semibold text-[var(--ink-muted)]">
                      —
                    </div>
                  </div>
                </div>
              </div>

              <Link
                href={`/units/${unitB.id}`}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] text-[var(--ink-muted)] text-[14px] font-medium inline-flex items-center justify-between hover:text-[var(--ink-primary)] transition-colors"
              >
                <span>Preview topic note</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        </div>

        {/* RIGHT 4 COLS: YOUR SCORES (HONEST EMPTY STATE AT ZERO) */}
        <div className="lg:col-span-4 grid gap-5">
          <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[18px] font-semibold">Your Scores</h2>
              <span className="text-[13px] text-[var(--ink-muted)]">
                Goal Band {config.targetBand.toFixed(1)}
              </span>
            </div>

            {metrics.drillAvg === null && unitA.essayWordCount === 0 && metrics.masteredWords === 0 ? (
              <div className="rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] p-4 grid gap-3">
                <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed">
                  No scores yet. Complete drills, review words, or write an essay draft in Unit 01 to see your real results here.
                </p>
                <Link
                  href="/units/1"
                  className="text-[14px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:underline"
                >
                  Start Unit 01 <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                <div className="rounded-xl bg-[var(--bg-main)] px-4 py-3 flex items-center justify-between text-[15px]">
                  <span className="text-[var(--ink-muted)]">Drill accuracy</span>
                  <strong className="tabular-nums-ios text-[var(--accent-primary)]">
                    {metrics.drillAvg !== null ? `${metrics.drillAvg}%` : "Not graded yet"}
                  </strong>
                </div>
                <div className="rounded-xl bg-[var(--bg-main)] px-4 py-3 flex items-center justify-between text-[15px]">
                  <span className="text-[var(--ink-muted)]">Words learned</span>
                  <strong className="tabular-nums-ios">
                    {metrics.masteredWords} / {metrics.totalBookWords}
                  </strong>
                </div>
                <div className="rounded-xl bg-[var(--bg-main)] px-4 py-3 flex items-center justify-between text-[15px]">
                  <span className="text-[var(--ink-muted)]">U01 essay draft</span>
                  <strong className="tabular-nums-ios">
                    {unitA.essayWordCount > 0 ? `${unitA.essayWordCount} words` : "Not started"}
                  </strong>
                </div>
              </div>
            )}
          </section>

          {/* Weak Words (honest empty state at zero) */}
          <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <h2 className="font-display text-[18px] font-semibold">Words to Review</h2>
              </div>
              <Link
                href="/review"
                className="text-[13px] font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Review ({metrics.dueCardsToday})
              </Link>
            </div>

            {metrics.weakWords.length === 0 ? (
              <p className="text-[15px] text-[var(--ink-muted)] leading-relaxed">
                No weak words yet. Words you miss in drills or rate &ldquo;Again&rdquo; while studying appear here automatically.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {metrics.weakWords.slice(0, 5).map((w) => (
                  <div key={w.id} className="py-2.5 flex items-center justify-between gap-3 text-[14px]">
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{w.word}</div>
                      <div className="text-[13px] text-[var(--ink-muted)] truncate">{w.warning}</div>
                    </div>
                    <span className="text-[13px] font-semibold text-[var(--accent-primary)] tabular-nums-ios shrink-0">
                      {w.errorCount}×
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

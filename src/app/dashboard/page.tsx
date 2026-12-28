"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";
import { useStudy } from "@/lib/study-store";

export default function TodayPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { hydrated, authResolved, config, metrics, readActiveSession, clearActiveSession } = useStudy();
  const activeUnit = metrics.activeUnit;
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  useEffect(() => {
    if (hydrated && authResolved && !config.onboardingCompleted) {
      router.replace("/onboarding");
    }
  }, [hydrated, authResolved, config.onboardingCompleted, router]);

  const handleStartSession = () => {
    const saved = readActiveSession();
    if (saved?.phase === "summary") {
      clearActiveSession();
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

  if (!hydrated || !authResolved) {
    return (
      <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-16 text-[16px] text-[var(--ink-muted)]">
        Loading your study desk…
      </div>
    );
  }

  if (!config.onboardingCompleted) {
    return null;
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      {/* Heading + Single Line of Weekly Progress */}
      <header className="grid gap-3">
        <p className="text-[16px] text-[var(--accent-primary)] font-medium">
          {metrics.todayName} · {activeUnit.code} {activeUnit.title}
          {config.weakestSkill ? ` · Focus: ${config.weakestSkill}` : ""}
        </p>
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          {config.name ? `Today, ${config.name}` : "Today"}
        </h1>
        <p className="text-[17px] leading-[1.65] text-[var(--ink-muted)] tabular-nums-ios">
          Week {metrics.currentWeek} of {metrics.totalWeeks} ·{" "}
          <RollingCounter
            value={`${metrics.weeklyUnitsDoneFormatted}/${metrics.weeklyTargetUnitsFormatted}`}
            className="font-semibold text-[var(--ink-primary)]"
          />{" "}
          units this week ·{" "}
          <Link href="/review" className="underline decoration-[var(--border-subtle)] hover:text-[var(--accent-primary)]">
            {metrics.dueCardsToday} review card{metrics.dueCardsToday === 1 ? "" : "s"} due
          </Link>
        </p>
        {!metrics.plan.all30Fit && (
          <p className="text-[15px] text-[var(--ink-warning)]">
            Note: About {metrics.plan.unitsThatFit} of 30 units fit before {config.examDate}.{" "}
            <Link href="/account" className="underline font-medium">
              Adjust in Profile
            </Link>
          </p>
        )}
      </header>

      {/* Today's Tasks — Exact Daily Study Time */}
      <section aria-label="Today's tasks" className="grid gap-3">
        <div className="flex items-baseline justify-between text-[16px] text-[var(--ink-muted)]">
          <h2 className="font-medium">Today&apos;s plan</h2>
          <span className="tabular-nums-ios">{metrics.dailyStudyMinutes} min total</span>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
          {metrics.todayTasks.map((task) => (
            <div key={task.id} className="py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    task.done
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "border-[var(--border-strong)]"
                  }`}
                >
                  {task.done && <Check className="w-3.5 h-3.5" />}
                </span>
                <span
                  className={`text-[18px] leading-[1.5] ${
                    task.done
                      ? "line-through text-[var(--ink-muted)]"
                      : "font-medium text-[var(--ink-primary)]"
                  }`}
                >
                  {task.title}
                </span>
              </div>
              <span className="text-[16px] text-[var(--ink-muted)] tabular-nums-ios shrink-0">
                {task.time}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* One Primary Button */}
      <div className="pt-1">
        <motion.button
          type="button"
          whileTap={tapMotion}
          onClick={handleStartSession}
          className="min-h-[52px] px-8 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
        >
          <span>Start session</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </div>
    </motion.div>
  );
}

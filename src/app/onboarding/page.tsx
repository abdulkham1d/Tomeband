"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, Calendar, CheckCircle2, Clock } from "lucide-react";
import { useStudy } from "@/lib/study-store";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export default function OnboardingPage() {
  const router = useRouter();
  const { config, updateConfig } = useStudy();

  const totalWeeklyHours = Number((config.daysPerWeek * config.hoursPerDay).toFixed(1));
  const totalWeeks = Math.ceil(30 / config.unitsPerWeek);

  const schedulePreview = DAYS.map((day, i) => {
    const active = i < config.daysPerWeek;
    if (!active) {
      return { day, hours: "Rest", unit: "Optional 10m SM-2", tasks: "Weak Words deck only · Streak protected", active: false };
    }
    if (config.unitsPerWeek === 2) {
      const half = Math.ceil(config.daysPerWeek / 2);
      const isFirstUnit = i < half;
      const unitLabel = isFirstUnit ? "Unit 01 Advertising" : "Unit 02 Ageing Pop.";
      const dayInUnit = isFirstUnit ? i : i - half;
      const taskMap = [
        "Part 1 Word List (22w) + Part 2 Reading",
        "Parts 3–5 Model Essay + Part 6 Essay Studio",
        "Part 7 (4 Drills) + Part 8 Speaking Cue Card",
      ];
      return { day, hours: `${config.hoursPerDay}h`, unit: unitLabel, tasks: taskMap[dayInUnit % 3], active: true };
    }
    return {
      day,
      hours: `${config.hoursPerDay}h`,
      unit: "Unit 01 Advertising",
      tasks: `Part ${Math.min(8, i + 1)} + Daily SM-2 Queue`,
      active: true,
    };
  });

  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-10 py-10 md:py-14 grid gap-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <p className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)] mb-2">
          POST-AUTH PERSONALIZED STUDY PLANNER
        </p>
        <h1 className="font-display text-[32px] md:text-[42px] leading-[1.08] tracking-[-0.035em] font-normal">
          Build your {config.unitsPerWeek}-unit{config.unitsPerWeek > 1 ? "s" : ""}-per-week IELTS routine
        </h1>
      </motion.div>

      <div className="grid lg:grid-cols-12 gap-7 items-start">
        {/* Left: Personal Questions */}
        <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 md:p-8 grid gap-7">
          {/* Step 1: Target Band & Exam Date */}
          <div className="grid gap-3">
            <h2 className="font-display text-[17px] font-semibold">1. Target IELTS Band &amp; exam date</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[6.5, 7.0, 7.5, 8.0].map((band) => {
                const selected = config.targetBand === band;
                return (
                  <button
                    key={band}
                    type="button"
                    onClick={() => updateConfig({ targetBand: band })}
                    className={`min-h-[52px] rounded-xl border text-left px-4 py-2.5 cursor-pointer transition-colors ${
                      selected
                        ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="font-display text-[17px] font-semibold">Band {band.toFixed(1)}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label htmlFor="exam-date" className="text-[14px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> Target exam date:
              </label>
              <input
                id="exam-date"
                type="date"
                value={config.examDate}
                onChange={(e) => updateConfig({ examDate: e.target.value })}
                className="min-h-[44px] px-3.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-subtle)] font-mono-num text-[14px]"
              />
            </div>
          </div>

          {/* Step 2: Days per week */}
          <div className="grid gap-3">
            <h2 className="font-display text-[17px] font-semibold">2. How many days per week can you study?</h2>
            <div className="flex flex-wrap gap-2.5">
              {[3, 4, 5, 6, 7].map((d) => {
                const selected = config.daysPerWeek === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateConfig({ daysPerWeek: d })}
                    className={`min-h-[44px] px-5 rounded-xl border font-semibold text-[14px] cursor-pointer transition-colors ${
                      selected
                        ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-inverse)]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)]"
                    }`}
                  >
                    {d} days
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Hours per day */}
          <div className="grid gap-3">
            <h2 className="font-display text-[17px] font-semibold inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--accent-primary)]" /> 3. How much time per study day?
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {[
                { val: 0.5, label: "30 min" },
                { val: 1, label: "1 hour" },
                { val: 1.5, label: "1.5 hours" },
                { val: 2, label: "2 hours" },
              ].map((h) => {
                const selected = config.hoursPerDay === h.val;
                return (
                  <button
                    key={h.val}
                    type="button"
                    onClick={() => updateConfig({ hoursPerDay: h.val })}
                    className={`min-h-[44px] px-5 rounded-xl border font-semibold text-[14px] cursor-pointer transition-colors ${
                      selected
                        ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)]"
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Weekly Unit Pace */}
          <div className="grid gap-3">
            <h2 className="font-display text-[17px] font-semibold">4. Weekly unit pace</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { pace: 2 as const, title: "2 Units / Week (Recommended)", sub: "Finish all 30 units (660 words) in 15 weeks." },
                { pace: 1 as const, title: "1 Unit / Week (Steady)", sub: "Deep pace across 30 weeks · ideal for 30 min/day." },
              ].map((opt) => {
                const selected = config.unitsPerWeek === opt.pace;
                return (
                  <button
                    key={opt.pace}
                    type="button"
                    onClick={() => updateConfig({ unitsPerWeek: opt.pace })}
                    className={`p-4 rounded-xl border text-left grid gap-1 cursor-pointer transition-colors ${
                      selected
                        ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)]"
                        : "bg-[var(--bg-main)] border-[var(--border-subtle)]"
                    }`}
                  >
                    <span className={`font-semibold text-[15px] ${selected ? "text-[var(--accent-primary)]" : ""}`}>
                      {opt.title}
                    </span>
                    <span className="text-[13px] text-[var(--ink-muted)]">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Auto-Generated Week 1 Schedule Preview */}
        <div className="lg:col-span-5 rounded-2xl bg-[var(--bg-dark)] text-[var(--ink-inverse)] p-6 md:p-7 grid gap-5">
          <div>
            <p className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)] mb-1">
              AUTO-GENERATED WEEK 1 · {totalWeeklyHours} HRS / WEEK · {totalWeeks}-WEEK PLAN
            </p>
            <h2 className="font-display text-[22px] font-semibold">
              {config.unitsPerWeek === 2 ? "Unit 01 Advertising + Unit 02 Ageing Pop." : "Unit 01 Advertising (Deep Pace)"}
            </h2>
          </div>

          <div className="grid gap-2">
            {schedulePreview.map((row) => (
              <div
                key={row.day}
                className="rounded-xl bg-[var(--bg-card)] text-[var(--ink-primary)] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)]">
                    {row.day} · {row.hours} · {row.unit}
                  </div>
                  <div className="text-[13px] text-[var(--ink-muted)] truncate">{row.tasks}</div>
                </div>
                {row.active && <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="min-h-[48px] w-full rounded-xl bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-medium text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-92 transition-opacity"
          >
            Confirm {config.unitsPerWeek}-Unit/Week Plan &amp; Open Dashboard <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

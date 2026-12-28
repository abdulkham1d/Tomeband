"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { CurrentLevelOption, WeakestSkillOption } from "@/lib/study-metrics";
import { useStudy } from "@/lib/study-store";

const BAND_OPTIONS = [6.5, 7.0, 7.5, 8.0, 8.5];
const LEVEL_OPTIONS: CurrentLevelOption[] = [
  "Band 5.0 or below",
  "Band 5.5",
  "Band 6.0",
  "Band 6.5",
  "Band 7.0+",
];
const SKILL_OPTIONS: WeakestSkillOption[] = [
  "Vocabulary",
  "Reading",
  "Writing",
  "Speaking",
];
const DAY_OPTIONS = [2, 3, 4, 5, 6, 7];
const MINUTE_OPTIONS = [20, 30, 45, 60, 90, 120];

export default function ProfilePage() {
  const prefersReducedMotion = useReducedMotion();
  const { config, metrics, updateConfig, getSafeExportData } = useStudy();
  const [nameInput, setNameInput] = useState(config.name);
  const [keyInput, setKeyInput] = useState(config.geminiKey);
  const [savedNotice, setSavedNotice] = useState("");
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  useEffect(() => {
    setNameInput(config.name);
  }, [config.name]);

  useEffect(() => {
    setKeyInput(config.geminiKey);
  }, [config.geminiKey]);

  const exportJson = () => {
    const safePayload = getSafeExportData();
    const blob = new Blob([JSON.stringify(safePayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tomeband-progress-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-10"
    >
      <header className="grid gap-2">
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Profile
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)]">
          Every change here updates your plan, daily tasks, and progress across Tomeband immediately. Adjust theme and sounds in{" "}
          <Link href="/settings" className="text-[var(--accent-primary)] font-medium hover:underline">
            Settings
          </Link>
          .
        </p>
      </header>

      {/* Honest Plan Feasibility Strip */}
      <section
        aria-label="Plan summary"
        className={`pl-4 border-l-2 py-1 grid gap-1 text-[16px] leading-[1.65] ${
          metrics.plan.all30Fit ? "border-[var(--accent-primary)]" : "border-[var(--ink-warning)]"
        }`}
      >
        <p className="font-medium text-[var(--ink-primary)]">
          {metrics.plan.honestSummary}
        </p>
        {metrics.plan.warningMessage && (
          <p className="text-[var(--ink-muted)]">{metrics.plan.warningMessage}</p>
        )}
      </section>

      {/* Editable Study Profile Fields */}
      <section className="grid gap-7 border-t border-[var(--border-subtle)] pt-7">
        {/* Name */}
        <div className="grid gap-2">
          <label htmlFor="profile-name" className="text-[16px] font-semibold">
            Name
          </label>
          <input
            id="profile-name"
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              updateConfig({ name: e.target.value });
            }}
            placeholder="Your first name"
            className="min-h-[48px] px-4 rounded-2xl bg-white border border-[var(--border-subtle)] text-[17px] outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Goal Band */}
        <div className="grid gap-2.5">
          <span className="text-[16px] font-semibold">Goal band</span>
          <div className="flex flex-wrap gap-2">
            {BAND_OPTIONS.map((band) => {
              const selected = config.targetBand === band;
              return (
                <motion.button
                  key={band}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => updateConfig({ targetBand: band })}
                  className={`min-h-[42px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  Band {band.toFixed(1)}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Exam Date */}
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="profile-exam-date" className="text-[16px] font-semibold">
              Exam date
            </label>
            <span className="text-[15px] text-[var(--ink-muted)] tabular-nums-ios">
              {metrics.daysToExam} days away
            </span>
          </div>
          <input
            id="profile-exam-date"
            type="date"
            value={config.examDate}
            onChange={(e) => updateConfig({ examDate: e.target.value })}
            className="min-h-[48px] px-4 rounded-2xl bg-white border border-[var(--border-subtle)] text-[16px] tabular-nums-ios outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Current Level */}
        <div className="grid gap-2.5">
          <span className="text-[16px] font-semibold">Current level</span>
          <div className="flex flex-wrap gap-2">
            {LEVEL_OPTIONS.map((level) => {
              const selected = config.currentLevel === level;
              return (
                <motion.button
                  key={level}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => updateConfig({ currentLevel: level })}
                  className={`min-h-[42px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  {level}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Weakest Skill */}
        <div className="grid gap-2.5">
          <span className="text-[16px] font-semibold">Weakest skill</span>
          <div className="flex flex-wrap gap-2">
            {SKILL_OPTIONS.map((skill) => {
              const selected = config.weakestSkill === skill;
              return (
                <motion.button
                  key={skill}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => updateConfig({ weakestSkill: skill })}
                  className={`min-h-[42px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  {skill}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Study Days per Week */}
        <div className="grid gap-2.5">
          <span className="text-[16px] font-semibold">Study days per week</span>
          <div className="flex flex-wrap gap-2">
            {DAY_OPTIONS.map((days) => {
              const selected = config.daysPerWeek === days;
              return (
                <motion.button
                  key={days}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => updateConfig({ daysPerWeek: days })}
                  className={`min-h-[42px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  {days} days
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Minutes per Day */}
        <div className="grid gap-2.5">
          <span className="text-[16px] font-semibold">Minutes per day</span>
          <div className="flex flex-wrap gap-2">
            {MINUTE_OPTIONS.map((mins) => {
              const selected = config.minutesPerDay === mins;
              return (
                <motion.button
                  key={mins}
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => updateConfig({ minutesPerDay: mins })}
                  className={`min-h-[42px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  }`}
                >
                  {mins} min
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Streak Freeze + Wizard Re-run */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => updateConfig({ streakFreeze: !config.streakFreeze })}
            className="min-h-[42px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] cursor-pointer"
          >
            Streak freeze: {config.streakFreeze ? "On" : "Off"}
          </motion.button>
          <Link
            href="/onboarding"
            className="text-[15px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            Run setup questions again
          </Link>
        </div>
      </section>

      {/* Optional Gemini API Key */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-7">
        <div className="grid gap-1">
          <h2 className="text-[20px] font-semibold">API key (optional)</h2>
          <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
            Tomeband works offline without a key. Any key you save stays only in this browser and is never included in exported files.
          </p>
        </div>
        <input
          type="password"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          placeholder="Paste your Gemini API key"
          aria-label="Gemini API key"
          className="min-h-[48px] px-4 rounded-2xl bg-white border border-[var(--border-subtle)] text-[16px]"
        />
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => {
              updateConfig({ geminiKey: keyInput.trim() });
              setSavedNotice(keyInput.trim() ? "API key saved locally." : "API key cleared.");
            }}
            className="min-h-[44px] px-5 rounded-full bg-[var(--accent-primary)] text-white text-[15px] font-semibold hover:opacity-92 cursor-pointer transition-opacity"
          >
            Save API key
          </motion.button>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => {
              setKeyInput("");
              updateConfig({ geminiKey: "" });
              setSavedNotice("API key cleared.");
            }}
            className="min-h-[44px] px-4 rounded-full text-[15px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            Clear
          </motion.button>
          {savedNotice && (
            <span className="text-[15px] font-medium text-[var(--accent-primary)]">
              {savedNotice}
            </span>
          )}
        </div>
      </section>

      {/* Safe JSON Export */}
      <section className="grid gap-3 border-t border-[var(--border-subtle)] pt-7">
        <h2 className="text-[20px] font-semibold">Backup your data</h2>
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
          Download your profile, study progress, drafts, and sessions as JSON. Your API key is excluded.
        </p>
        <div>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={exportJson}
            className="min-h-[46px] px-5 rounded-full bg-white border border-[var(--border-subtle)] text-[16px] font-medium inline-flex items-center gap-2 hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </motion.button>
        </div>
      </section>
    </motion.div>
  );
}

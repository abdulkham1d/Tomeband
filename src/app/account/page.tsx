"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Download } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export default function ProfilePage() {
  const prefersReducedMotion = useReducedMotion();
  const { config, updateConfig, getSafeExportData } = useStudy();
  const [keyInput, setKeyInput] = useState(config.geminiKey);
  const [savedNotice, setSavedNotice] = useState("");
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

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
          Manage your study plan, optional API key, and local backup.
        </p>
      </header>

      {/* Study Plan */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-6">
        <h2 className="text-[20px] font-semibold">Study plan</h2>
        <p className="text-[17px] leading-[1.7] text-[var(--ink-muted)] tabular-nums-ios">
          Goal Band {config.targetBand.toFixed(1)} · Exam {config.examDate} · {config.daysPerWeek} days/week · {Math.round(config.hoursPerDay * 60)} min/day · {config.unitsPerWeek} unit{config.unitsPerWeek > 1 ? "s" : ""}/week
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/onboarding"
            className="min-h-[46px] px-6 rounded-full bg-[var(--accent-primary)] text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
          >
            <span>Edit plan</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => updateConfig({ streakFreeze: !config.streakFreeze })}
            className="min-h-[46px] px-5 rounded-full bg-[var(--bg-surface)] text-[16px] font-medium text-[var(--ink-primary)] cursor-pointer"
          >
            Streak freeze: {config.streakFreeze ? "On" : "Off"}
          </motion.button>
        </div>
      </section>

      {/* Optional Gemini API Key */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-6">
        <div className="grid gap-1">
          <h2 className="text-[20px] font-semibold">API key (optional)</h2>
          <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
            Tomeband works offline without a key. If you add a Gemini API key later, it stays only in this browser and is never included in exported files.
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
            className="min-h-[44px] px-5 rounded-full bg-white border border-[var(--border-subtle)] text-[15px] font-semibold hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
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
      <section className="grid gap-3 border-t border-[var(--border-subtle)] pt-6">
        <h2 className="text-[20px] font-semibold">Backup your data</h2>
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
          Download your plan, unit progress, drafts, and session history as JSON. Your API key is excluded.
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

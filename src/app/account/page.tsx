"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, KeyRound } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export default function AccountPage() {
  const { config, updateConfig, getSafeExportData } = useStudy();
  const [keyInput, setKeyInput] = useState(config.geminiKey);
  const [savedNotice, setSavedNotice] = useState("");

  const exportJson = () => {
    // getSafeExportData() explicitly strips geminiKey before serialization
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
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 md:px-8 py-6 grid gap-5">
      <div>
        <p className="text-[14px] font-medium text-[var(--accent-primary)] mb-1">Settings</p>
        <h1 className="font-display text-[32px] tracking-[-0.03em] font-semibold">
          Study plan, API key &amp; export
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 grid gap-5">
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-4">
            <h2 className="font-display text-[18px] font-semibold">Weekly Study Schedule</h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              Current plan: <strong>{config.unitsPerWeek} unit{config.unitsPerWeek > 1 ? "s" : ""}/week</strong> · {config.daysPerWeek} days × {config.hoursPerDay}h · Goal Band {config.targetBand.toFixed(1)} · Exam {config.examDate}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/onboarding"
                className="min-h-[44px] px-4 rounded-lg bg-[var(--accent-primary)] text-white text-[14px] font-medium inline-flex items-center"
              >
                Edit Weekly Schedule →
              </Link>
              <button
                type="button"
                onClick={() => updateConfig({ streakFreeze: !config.streakFreeze })}
                className="min-h-[44px] px-4 rounded-lg bg-[var(--bg-surface)] text-[14px] font-medium cursor-pointer"
              >
                Streak Freeze: {config.streakFreeze ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-3">
            <h2 className="font-display text-[18px] font-semibold">Data Export</h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              Download your study schedule, completed parts, drafts, and session history as JSON. Your API key is never included in the export.
            </p>
            <button
              type="button"
              onClick={exportJson}
              className="min-h-[44px] px-4 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-medium text-[14px] inline-flex items-center gap-2 justify-self-start cursor-pointer hover:border-[var(--ink-primary)] transition-colors"
            >
              <Download className="w-4 h-4" /> Export Study JSON
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-[var(--bg-sand-panel)] border border-[var(--accent-primary)] p-6 grid gap-4">
          <span className="text-[13px] font-semibold px-3 py-1 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] justify-self-start">
            Optional · Works offline without a key
          </span>
          <h2 className="font-display text-[22px] font-semibold inline-flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[var(--accent-primary)]" /> Gemini API Key
          </h2>
          <p className="text-[15px] leading-[1.6]">
            All study parts, drills, drafts, and review cards run locally without an API key. Adding a key here saves it only in this browser and excludes it from JSON exports.
          </p>
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="AIzaSy••••••••••••••••••••••••"
            className="min-h-[46px] px-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                updateConfig({ geminiKey: keyInput.trim() });
                setSavedNotice(keyInput.trim() ? "API key saved locally." : "API key cleared.");
              }}
              className="min-h-[44px] px-5 rounded-lg bg-[var(--accent-primary)] text-white font-medium text-[14px] cursor-pointer"
            >
              Save API Key
            </button>
            <button
              type="button"
              onClick={() => {
                setKeyInput("");
                updateConfig({ geminiKey: "" });
                setSavedNotice("API key cleared.");
              }}
              className="min-h-[44px] px-4 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] font-medium text-[14px] cursor-pointer"
            >
              Clear
            </button>
            {savedNotice && (
              <span className="text-[14px] font-medium text-[var(--accent-primary)]">
                {savedNotice}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

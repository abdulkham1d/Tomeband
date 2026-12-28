"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Cloud, CloudOff, Download, LogOut, RefreshCw, Trash2 } from "lucide-react";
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
  const {
    config,
    metrics,
    supabaseConfigured,
    authUser,
    syncStatus,
    syncError,
    signInWithGoogle,
    signOut,
    deleteAccount,
    retrySyncNow,
    updateConfig,
    getSafeExportData,
  } = useStudy();

  const [nameInput, setNameInput] = useState(config.name);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountMessage, setAccountMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  useEffect(() => {
    setNameInput(config.name);
  }, [config.name]);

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

  const handleSignIn = async () => {
    setAccountMessage(null);
    setAccountBusy(true);
    const res = await signInWithGoogle("/account");
    if (res.error) {
      setAccountMessage(res.error);
      setAccountBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAccountMessage(null);
    setAccountBusy(true);
    const res = await signOut();
    setAccountBusy(false);
    if (res.error) {
      setAccountMessage(res.error);
    } else {
      setAccountMessage("Synced to your account, signed out, and cleared local browser data.");
    }
  };

  const handleDeleteAccount = async () => {
    setAccountMessage(null);
    setAccountBusy(true);
    const res = await deleteAccount();
    setAccountBusy(false);
    setConfirmDelete(false);
    if (res.error) {
      setAccountMessage(res.error);
    } else {
      setAccountMessage("Your account and all synced data have been permanently deleted.");
    }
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

      {/* Account & Cloud Sync (Google Sign-In Only, Optional Guest Mode) */}
      <section
        aria-label="Account and cloud sync"
        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 grid gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid gap-0.5">
            <h2 className="text-[19px] font-semibold">
              {authUser ? "Cloud sync active" : "Guest mode (saved locally)"}
            </h2>
            <p className="text-[15px] text-[var(--ink-muted)]">
              {authUser
                ? authUser.email ?? "Signed in with Google"
                : "No sign-in required. Sign in with Google anytime to merge and sync your study progress."}
            </p>
          </div>
          {authUser && (
            <span
              className={`px-3 py-1 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 ${
                syncStatus === "unsynced"
                  ? "bg-[var(--bg-sand-panel)] text-[var(--ink-warning)]"
                  : "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
              }`}
            >
              {syncStatus === "unsynced" ? (
                <>
                  <CloudOff className="w-3.5 h-3.5" /> Not synced
                </>
              ) : syncStatus === "syncing" ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Syncing…
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5" /> Synced
                </>
              )}
            </span>
          )}
        </div>

        {syncStatus === "unsynced" && (
          <div className="rounded-2xl bg-[var(--bg-sand-panel)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <span className="text-[var(--ink-primary)]">
              Your latest changes are saved locally in this browser. {syncError ? `(${syncError})` : ""}
            </span>
            <button
              type="button"
              onClick={() => void retrySyncNow()}
              className="min-h-[36px] px-3.5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[13px] font-semibold cursor-pointer"
            >
              Retry sync
            </button>
          </div>
        )}

        {accountMessage && (
          <p role="status" className="text-[15px] font-medium text-[var(--accent-primary)]">
            {accountMessage}
          </p>
        )}

        {!authUser ? (
          <div className="flex flex-wrap items-center gap-3">
            {supabaseConfigured ? (
              <motion.button
                type="button"
                whileTap={tapMotion}
                disabled={accountBusy}
                onClick={handleSignIn}
                className="min-h-[46px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center gap-2 hover:opacity-92 disabled:opacity-50 cursor-pointer"
              >
                <Cloud className="w-4 h-4" />
                <span>{accountBusy ? "Redirecting..." : "Sign in with Google"}</span>
              </motion.button>
            ) : (
              <Link
                href="/login"
                className="min-h-[44px] px-5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-medium inline-flex items-center gap-2"
              >
                <Cloud className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Cloud sync setup</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.button
              type="button"
              whileTap={tapMotion}
              disabled={accountBusy}
              onClick={handleSignOut}
              className="min-h-[44px] px-5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-medium inline-flex items-center gap-2 hover:opacity-85 disabled:opacity-40 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </motion.button>

            {!confirmDelete ? (
              <motion.button
                type="button"
                whileTap={tapMotion}
                disabled={accountBusy}
                onClick={() => setConfirmDelete(true)}
                className="min-h-[44px] px-4 rounded-full text-[14px] font-medium text-[var(--ink-muted)] hover:text-[#b9382c] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete account</span>
              </motion.button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={accountBusy}
                  onClick={handleDeleteAccount}
                  className="min-h-[44px] px-4 rounded-full bg-[#b9382c] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-40"
                >
                  Yes, permanently delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] px-3 text-[14px] text-[var(--ink-muted)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </section>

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
            className="min-h-[48px] px-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[17px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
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
                  className={`min-h-[44px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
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
            className="min-h-[48px] px-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[16px] text-[var(--ink-primary)] tabular-nums-ios outline-none focus:border-[var(--accent-primary)]"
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
                  className={`min-h-[44px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition-colors ${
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
                  className={`min-h-[44px] px-4 rounded-full border text-[15px] font-medium cursor-pointer transition-colors ${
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
                  className={`min-h-[44px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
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
                  className={`min-h-[44px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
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
            className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] cursor-pointer"
          >
            Streak freeze: {config.streakFreeze ? "On" : "Off"}
          </motion.button>
          <Link
            href="/onboarding"
            className="min-h-[44px] inline-flex items-center text-[15px] font-medium text-[var(--accent-primary)] hover:underline"
          >
            Run setup questions again
          </Link>
        </div>
      </section>

      {/* Safe JSON Export */}
      <section className="grid gap-3 border-t border-[var(--border-subtle)] pt-7">
        <h2 className="text-[20px] font-semibold">Backup your data</h2>
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
          Download your profile, study progress, drafts, highlights, notes, mock scores, and sessions as JSON.
        </p>
        <div>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={exportJson}
            className="min-h-[46px] px-5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[16px] font-medium inline-flex items-center gap-2 hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </motion.button>
        </div>
      </section>
    </motion.div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Download, MessageSquarePlus, Monitor, Moon, Play, Sun, Trash2, Volume2, VolumeX } from "lucide-react";
import { AmbientSoundChoice, ThemePreference, useStudy } from "@/lib/study-store";
import { AMBIENT_TRACKS, checkLibrarySoundAvailable } from "@/lib/ambient-sound";

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "system", label: "System", desc: "Follow your device", icon: Monitor },
  { value: "light", label: "Light", desc: "Warm paper desk", icon: Sun },
  { value: "dark", label: "Night", desc: "Warm dark desk & lamp", icon: Moon },
];

export default function SettingsPage() {
  const prefersReducedMotion = useReducedMotion();
  const {
    config,
    resolvedTheme,
    soundStatus,
    setTheme,
    updateConfig,
    updateSoundSettings,
    resumeSoundFromGesture,
    getSafeExportData,
    resetAllData,
  } = useStudy();

  const [confirmReset, setConfirmReset] = useState(false);
  const [libraryAvailable, setLibraryAvailable] = useState(false);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  useEffect(() => {
    let active = true;
    checkLibrarySoundAvailable().then((ok) => {
      if (!active) return;
      setLibraryAvailable(ok);
      if (!ok && config.sound.choice === "library") {
        updateSoundSettings({ choice: "gentle-rain" }, { fromUserGesture: false });
      }
    });
    return () => {
      active = false;
    };
  }, [config.sound.choice, updateSoundSettings]);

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
          Settings
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)]">
          Theme, study sounds, backup, and local preferences. Manage sign-in and your study plan in{" "}
          <Link href="/account" className="text-[var(--accent-primary)] font-medium hover:underline">
            Profile
          </Link>
          .
        </p>
      </header>

      {/* Theme Appearance */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-7">
        <div className="grid gap-1">
          <h2 className="text-[20px] font-semibold">Appearance</h2>
          <p className="text-[16px] text-[var(--ink-muted)]">
            Currently using{" "}
            <strong className="text-[var(--ink-primary)]">
              {resolvedTheme === "dark" ? "Night desk" : "Light paper"}
            </strong>
            .
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-2.5">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = config.theme === opt.value;
            return (
              <motion.button
                key={opt.value}
                type="button"
                whileTap={tapMotion}
                onClick={() => setTheme(opt.value)}
                className={`min-h-[76px] p-4 rounded-2xl border text-left grid gap-1 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--ink-primary)]"
                    : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                }`}
              >
                <span className="inline-flex items-center gap-2 text-[16px] font-semibold">
                  <Icon className="w-4 h-4 text-[var(--accent-primary)]" />
                  {opt.label}
                </span>
                <span className="text-[14px] text-[var(--ink-muted)]">{opt.desc}</span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Ambient Study Sounds (Off by default) */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-7">
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-1">
            <h2 className="text-[20px] font-semibold">Study sounds</h2>
            <p className="text-[16px] text-[var(--ink-muted)]">
              Soft desk ambience during sessions. Off by default.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.sound.enabled}
            aria-label="Enable study sounds"
            onClick={() => updateSoundSettings({ enabled: !config.sound.enabled })}
            className="min-h-[44px] min-w-[56px] inline-flex items-center justify-end cursor-pointer shrink-0"
          >
            <span
              className={`relative w-12 h-7 rounded-full transition-colors inline-flex items-center ${
                config.sound.enabled ? "bg-[var(--accent-primary)]" : "bg-[var(--border-strong)]"
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-[var(--bg-card)] shadow-xs transition-transform ${
                  config.sound.enabled ? "translate-x-[24px]" : "translate-x-[4px]"
                }`}
              />
            </span>
          </button>
        </div>

        {config.sound.enabled && soundStatus === "needs-tap" && (
          <div className="rounded-2xl bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[15px] text-[var(--ink-primary)]">
              Sound is paused after reload or screen lock.
            </span>
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={resumeSoundFromGesture}
              className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Tap to play</span>
            </motion.button>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-2.5">
          {(
            [
              "gentle-rain",
              "heavy-rain",
              ...(libraryAvailable ? (["library"] as AmbientSoundChoice[]) : []),
            ] as AmbientSoundChoice[]
          ).map((choice) => {
            const track = AMBIENT_TRACKS[choice];
            const active = config.sound.choice === choice;
            return (
              <motion.button
                key={choice}
                type="button"
                whileTap={tapMotion}
                onClick={() => updateSoundSettings({ choice, enabled: true })}
                className={`min-h-[68px] p-4 rounded-2xl border text-left grid gap-0.5 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--ink-primary)]"
                    : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                }`}
              >
                <span className="text-[16px] font-semibold flex items-center justify-between gap-2">
                  <span>{track.label}</span>
                  {active && config.sound.enabled && (
                    <span className="text-[12px] font-medium text-[var(--accent-primary)]">
                      {soundStatus === "playing" ? "Playing" : "Selected"}
                    </span>
                  )}
                </span>
                <span className="text-[14px] text-[var(--ink-muted)]">{track.description}</span>
              </motion.button>
            );
          })}
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between text-[15px] text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              {config.sound.volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              Volume
            </span>
            <span className="tabular-nums-ios font-medium text-[var(--ink-primary)]">
              {Math.round(config.sound.volume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(config.sound.volume * 100)}
            onChange={(e) => updateSoundSettings({ volume: Number(e.target.value) / 100 })}
            onInput={(e) =>
              updateSoundSettings({ volume: Number((e.target as HTMLInputElement).value) / 100 })
            }
            aria-label="Study sound volume"
            className="w-full min-h-[44px] accent-[var(--accent-primary)] cursor-pointer"
          />
        </div>
      </section>

      {/* Streak Freeze */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-7">
        <div className="grid gap-1">
          <h2 className="text-[20px] font-semibold">Streak freeze</h2>
          <p className="text-[16px] text-[var(--ink-muted)]">
            Protect your streak on a planned rest day (1 per week).
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={tapMotion}
          onClick={() => updateConfig({ streakFreeze: !config.streakFreeze })}
          className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-primary)] cursor-pointer"
        >
          {config.streakFreeze ? "On" : "Off"}
        </motion.button>
      </section>

      {/* Suggestions & Feedback */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-7">
        <div className="grid gap-1 max-w-[46ch]">
          <h2 className="text-[20px] font-semibold">Suggestions &amp; feedback</h2>
          <p className="text-[16px] text-[var(--ink-muted)]">
            Have a feature wish, improvement idea, or spotted a typo? Send it straight to our Telegram.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={tapMotion}
          onClick={() => window.dispatchEvent(new Event("tomeband:open-feedback"))}
          className="min-h-[46px] px-5 rounded-full bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/40 text-[15px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-2 hover:bg-[var(--accent-primary)] hover:text-[var(--ink-on-accent)] cursor-pointer transition-colors"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>Send suggestion</span>
        </motion.button>
      </section>

      {/* Backup & Reset */}
      <section className="grid gap-4 border-t border-[var(--border-subtle)] pt-7">
        <h2 className="text-[20px] font-semibold">Backup &amp; local data</h2>
        <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
          Download your profile, study progress, drafts, highlights, notes, mock scores, and sessions as JSON.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={exportJson}
            className="min-h-[46px] px-5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[16px] font-medium inline-flex items-center gap-2 hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </motion.button>

          {!confirmReset ? (
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => setConfirmReset(true)}
              className="min-h-[46px] px-5 rounded-full bg-[var(--bg-surface)] text-[15px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset local data</span>
            </motion.button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 rounded-full bg-[#b9382c] text-white text-[14px] font-semibold cursor-pointer"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-4 rounded-full text-[14px] text-[var(--ink-muted)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </motion.div>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";
import { FocusModeShell } from "@/components/FocusModeShell";
import {
  PartActivityStatus,
  SessionPartRenderer,
} from "@/components/session/SessionPartRenderer";
import { StudyDeskLayout } from "@/components/study/StudyDeskLayout";
import { UNIT_PARTS, UnitPartId } from "@/lib/unit-parts-data";
import {
  PersistedSessionState,
  persistSessionLogToStorage,
  SessionLogEntry,
  useStudy,
} from "@/lib/study-store";
import { localStudyRepository } from "@/lib/storage-repository";
import { getAmbientTrackLabel } from "@/lib/ambient-sound";

type SessionPhase = PersistedSessionState["phase"];
type TimerMode = PersistedSessionState["timerMode"];
type CountdownPreset = PersistedSessionState["countdownPreset"];

function getDefaultState(initialPartId: UnitPartId, dailyMinutes: number): PersistedSessionState {
  const defaultPreset: CountdownPreset =
    dailyMinutes === 25 || dailyMinutes === 45 || dailyMinutes === 60 ? dailyMinutes : "custom";
  return {
    phase: "intro",
    timerMode: "countup",
    countdownPreset: defaultPreset,
    customMinutes: dailyMinutes,
    durationMs: dailyMinutes * 60_000,
    startedAt: null,
    segmentStartedAt: null,
    accumulatedMs: 0,
    isPaused: false,
    activePartId: initialPartId,
    sessionCompletedPartIds: [],
    savedLog: null,
  };
}

function computeElapsedMs(state: PersistedSessionState, now: number): number {
  if (state.phase === "intro") return 0;
  const activeDelta =
    state.segmentStartedAt !== null && !state.isPaused
      ? Math.max(0, now - state.segmentStartedAt)
      : 0;
  return state.accumulatedMs + activeDelta;
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatReadableDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const remSec = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${remSec}s`;
  if (mins > 0) return `${mins}m ${remSec}s`;
  return `${remSec}s`;
}

function getLocalDateIso(epochMs: number): string {
  const d = new Date(epochMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function StudySessionPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const {
    config,
    metrics,
    sessionLogs,
    soundStatus,
    markPartComplete,
    saveSessionLog,
    updateSoundSettings,
    resumeSoundFromGesture,
    addJournalEntry,
  } = useStudy();
  const activeUnit = metrics.activeUnit;
  const firstScheduledPart: UnitPartId = metrics.scheduledPartIds[0] ?? "p1";

  const [session, setSession] = useState<PersistedSessionState>(() =>
    getDefaultState(firstScheduledPart, metrics.dailyStudyMinutes)
  );
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [partsMenuOpen, setPartsMenuOpen] = useState(false);
  const [focusOverlay, setFocusOverlay] = useState(false);
  const [activityMap, setActivityMap] = useState<Partial<Record<UnitPartId, PartActivityStatus>>>({});
  const [reflectionText, setReflectionText] = useState("");
  const [reflectionSaved, setReflectionSaved] = useState(false);

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const unitRef = useRef(activeUnit);
  unitRef.current = activeUnit;
  const saveSessionLogRef = useRef(saveSessionLog);
  saveSessionLogRef.current = saveSessionLog;

  useEffect(() => {
    const parsed = localStudyRepository.readActiveSession();
    if (parsed) {
      setSession({
        ...getDefaultState(firstScheduledPart, metrics.dailyStudyMinutes),
        ...parsed,
        sessionCompletedPartIds: Array.isArray(parsed.sessionCompletedPartIds)
          ? parsed.sessionCompletedPartIds
          : [],
      });
    }
    setNow(Date.now());
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStudyRepository.writeActiveSession(session);
  }, [session, hydrated]);

  useEffect(() => {
    if (session.phase !== "active" || session.isPaused) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [session.phase, session.isPaused]);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  // Close parts menu on outside click or Escape
  useEffect(() => {
    if (!partsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setPartsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPartsMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [partsMenuOpen]);

  useEffect(() => {
    return () => {
      const current = sessionRef.current;
      if (current.phase === "active" && !current.savedLog) {
        const endedAt = Date.now();
        const elapsedMs = computeElapsedMs(current, endedAt);
        const titles = UNIT_PARTS.filter((p) =>
          current.sessionCompletedPartIds.includes(p.id)
        ).map((p) => `${p.shortLabel} · ${p.title}`);
        const logEntry: SessionLogEntry = {
          id: `sess-${current.startedAt ?? endedAt}`,
          date: getLocalDateIso(endedAt),
          startedAt: current.startedAt ?? endedAt,
          endedAt,
          durationSec: Math.max(0, Math.round(elapsedMs / 1000)),
          unitId: unitRef.current.id,
          unitCode: unitRef.current.code,
          unitTitle: unitRef.current.title,
          timerMode: current.timerMode,
          completedTaskIds: [...current.sessionCompletedPartIds],
          completedTaskTitles: titles,
        };
        persistSessionLogToStorage(logEntry);
        saveSessionLogRef.current(logEntry);
        localStudyRepository.clearActiveSession();
      }
    };
  }, []);

  const requestFullscreenNow = useCallback(() => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && typeof el.requestFullscreen === "function") {
        const res = el.requestFullscreen();
        if (res && typeof res.catch === "function") res.catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  const exitFullscreenIfActive = useCallback(() => {
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        const res = document.exitFullscreen();
        if (res && typeof res.catch === "function") res.catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  const handleStatusChange = useCallback((partId: UnitPartId, status: PartActivityStatus) => {
    setActivityMap((prev) => {
      const existing = prev[partId];
      if (existing && existing.ready === status.ready && existing.hint === status.hint) {
        return prev;
      }
      return { ...prev, [partId]: status };
    });
  }, []);

  const activeCountdownMinutes =
    session.countdownPreset === "custom"
      ? Math.max(1, Math.min(180, Number(session.customMinutes) || 25))
      : session.countdownPreset;

  const handleBegin = () => {
    const startTs = Date.now();
    requestFullscreenNow();
    setNow(startTs);
    setSession((prev) => ({
      ...prev,
      phase: "active",
      durationMs: activeCountdownMinutes * 60_000,
      startedAt: startTs,
      segmentStartedAt: startTs,
      accumulatedMs: 0,
      isPaused: false,
      activePartId: firstScheduledPart,
      sessionCompletedPartIds: [],
      savedLog: null,
    }));
  };

  const handleTogglePause = () => {
    const ts = Date.now();
    setNow(ts);
    setSession((prev) => {
      if (prev.phase !== "active") return prev;
      if (prev.isPaused) {
        return { ...prev, isPaused: false, segmentStartedAt: ts };
      }
      return {
        ...prev,
        isPaused: true,
        accumulatedMs: computeElapsedMs(prev, ts),
        segmentStartedAt: null,
      };
    });
  };

  const handleSelectPart = (nextPartId: UnitPartId) => {
    const curIdx = UNIT_PARTS.findIndex((p) => p.id === session.activePartId);
    const nextIdx = UNIT_PARTS.findIndex((p) => p.id === nextPartId);
    setSlideDir(nextIdx >= curIdx ? 1 : -1);
    setPartsMenuOpen(false);
    setSession((prev) => ({ ...prev, activePartId: nextPartId }));
  };

  const handleToggleMarkPartDone = () => {
    const activeMeta = UNIT_PARTS.find((p) => p.id === session.activePartId);
    if (!activeMeta) return;
    const isAlreadyDone = activeUnit.completedParts.includes(activeMeta.id);
    const status = activityMap[activeMeta.id];
    if (!isAlreadyDone && !status?.ready) return;

    const nextDone = !isAlreadyDone;
    markPartComplete(activeUnit.id, activeMeta.id, nextDone);

    setSession((prev) => ({
      ...prev,
      sessionCompletedPartIds: nextDone
        ? prev.sessionCompletedPartIds.includes(activeMeta.id)
          ? prev.sessionCompletedPartIds
          : [...prev.sessionCompletedPartIds, activeMeta.id]
        : prev.sessionCompletedPartIds.filter((id) => id !== activeMeta.id),
    }));
  };

  const handleEndSession = () => {
    const endedAt = Date.now();
    setNow(endedAt);
    const current = sessionRef.current;
    const elapsedMs = computeElapsedMs(current, endedAt);
    const titles = UNIT_PARTS.filter((p) =>
      current.sessionCompletedPartIds.includes(p.id)
    ).map((p) => `${p.shortLabel} · ${p.title}`);

    const logEntry: SessionLogEntry = {
      id: `sess-${current.startedAt ?? endedAt}`,
      date: getLocalDateIso(endedAt),
      startedAt: current.startedAt ?? endedAt,
      endedAt,
      durationSec: Math.max(0, Math.round(elapsedMs / 1000)),
      unitId: activeUnit.id,
      unitCode: activeUnit.code,
      unitTitle: activeUnit.title,
      timerMode: current.timerMode,
      completedTaskIds: [...current.sessionCompletedPartIds],
      completedTaskTitles: titles,
    };

    saveSessionLog(logEntry);
    exitFullscreenIfActive();

    setSession((prev) => ({
      ...prev,
      phase: "summary",
      accumulatedMs: elapsedMs,
      segmentStartedAt: null,
      isPaused: true,
      savedLog: logEntry,
    }));
  };

  const handleReturnToDashboard = () => {
    exitFullscreenIfActive();
    localStudyRepository.clearActiveSession();
    router.push("/dashboard");
  };

  const handleStartAnother = () => {
    const fresh = getDefaultState(firstScheduledPart, metrics.dailyStudyMinutes);
    setSession(fresh);
    localStudyRepository.writeActiveSession(fresh);
  };

  const elapsedMs = computeElapsedMs(session, now);
  const remainingMs = Math.max(0, session.durationMs - elapsedMs);
  const countdownFinished =
    session.phase === "active" &&
    session.timerMode === "countdown" &&
    elapsedMs >= session.durationMs;

  const displayClock =
    session.timerMode === "countdown" ? formatClock(remainingMs) : formatClock(elapsedMs);

  const activePartIdx = UNIT_PARTS.findIndex((p) => p.id === session.activePartId);
  const activePartMeta = UNIT_PARTS[activePartIdx] ?? UNIT_PARTS[0];
  const isPartDone = activeUnit.completedParts.includes(activePartMeta.id);
  const currentActivity = activityMap[activePartMeta.id] ?? { ready: false, hint: "" };
  const totalTodayMinutes = metrics.todayTasks.reduce((sum, t) => sum + t.minutes, 0);

  return (
    <div
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      className="session-book-font min-h-[100dvh] bg-[var(--bg-main)] text-[var(--ink-primary)] flex flex-col"
    >
      {/* MINIMAL FOCUS TOP BAR — NO SCROLLING TAB BAR */}
      <header
        style={{ paddingTop: "env(safe-area-inset-top)" }}
        className="sticky top-0 z-20 bg-[var(--bg-main)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]"
      >
        <div className="mx-auto max-w-[920px] min-h-[60px] px-3 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
              {activeUnit.code} · {activeUnit.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto max-w-full justify-between sm:justify-end">
            {!isFullscreen && session.phase !== "summary" && (
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={requestFullscreenNow}
                aria-label="Return to full screen"
                className="hidden sm:inline-flex min-h-[44px] min-w-[44px] px-3 rounded-full bg-[var(--bg-surface)] text-[14px] font-medium text-[var(--ink-primary)] items-center justify-center gap-1.5 hover:opacity-85 cursor-pointer transition-opacity"
              >
                <Maximize2 className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Return to full screen</span>
              </motion.button>
            )}

            {session.phase === "active" && (
              <>
                <div
                  className={`min-h-[44px] px-2.5 sm:px-3 rounded-full text-[13px] sm:text-[15px] font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                    countdownFinished
                      ? "bg-[var(--bg-sand-panel)] text-[var(--ink-primary)]"
                      : session.isPaused
                      ? "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                      : "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                  }`}
                >
                  <RollingCounter value={displayClock} />
                  {session.isPaused && <span className="text-[12px] font-medium">Paused</span>}
                </div>

                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => setFocusOverlay(true)}
                  aria-label="Enter focus mode"
                  className="min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5 hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="hidden sm:inline">Focus</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={() => {
                    if (config.sound.enabled && soundStatus === "needs-tap") {
                      resumeSoundFromGesture();
                    } else {
                      updateSoundSettings({ enabled: !config.sound.enabled });
                    }
                  }}
                  aria-label={
                    config.sound.enabled && soundStatus === "needs-tap"
                      ? "Tap to play ambient sound"
                      : config.sound.enabled
                      ? "Mute ambient sound"
                      : "Turn on ambient sound"
                  }
                  title={config.sound.enabled ? "Mute sound" : "Play desk sound"}
                  className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full border text-[14px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    config.sound.enabled
                      ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {config.sound.enabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{config.sound.enabled ? "Sound" : "Muted"}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={handleTogglePause}
                  aria-label={session.isPaused ? "Resume timer" : "Pause timer"}
                  className="min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5 hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
                >
                  {session.isPaused ? (
                    <>
                      <Play className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span className="hidden sm:inline">Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span className="hidden sm:inline">Pause</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={handleEndSession}
                  className="min-h-[44px] px-3 sm:px-3.5 rounded-full bg-[var(--ink-primary)] text-[var(--bg-main)] text-[13px] sm:text-[14px] font-medium whitespace-nowrap hover:opacity-90 cursor-pointer transition-opacity"
                >
                  End session
                </motion.button>
              </>
            )}

            {session.phase === "intro" && (
              <Link
                href="/dashboard"
                onClick={exitFullscreenIfActive}
                className="min-h-[44px] px-3.5 rounded-full bg-[var(--bg-surface)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 hover:opacity-85 transition-opacity"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Today</span>
              </Link>
            )}
          </div>
        </div>

        {/* Dedicated non-crowding "Tap to play" sound recovery strip after reload/lock */}
        {config.sound.enabled && soundStatus === "needs-tap" && session.phase !== "summary" && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-accent-tint)]/70">
            <div className="mx-auto max-w-[920px] px-4 sm:px-8 py-1.5 flex items-center justify-between gap-3">
              <span className="text-[13px] sm:text-[14px] text-[var(--ink-primary)] truncate">
                {getAmbientTrackLabel(config.sound.choice)} paused after reload
              </span>
              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={resumeSoundFromGesture}
                className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Tap to play</span>
              </motion.button>
            </div>
          </div>
        )}

        {/* CLEAN "STEP X OF 8" + DROPDOWN MENU FOR OTHER PARTS (ZERO HORIZONTAL SCROLLBARS) */}
        {session.phase === "active" && (
          <div className="border-t border-[var(--border-subtle)]">
            <div className="mx-auto max-w-[65ch] px-4 sm:px-6 min-h-[52px] py-1 flex items-center justify-between gap-3">
              <div className="text-[15px] font-medium text-[var(--ink-primary)] truncate">
                Step{" "}
                <RollingCounter
                  value={`${activePartIdx + 1}`}
                  className="font-semibold text-[var(--accent-primary)]"
                />{" "}
                of {UNIT_PARTS.length}
                <span className="text-[var(--ink-muted)]"> · {activePartMeta.title}</span>
              </div>

              <div ref={menuContainerRef} className="relative shrink-0">
                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  aria-expanded={partsMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => setPartsMenuOpen((o) => !o)}
                  className="min-h-[44px] px-3.5 rounded-full bg-[var(--bg-surface)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 hover:opacity-85 cursor-pointer transition-opacity"
                >
                  <span>Other parts</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${partsMenuOpen ? "rotate-180" : ""}`}
                  />
                </motion.button>

                <AnimatePresence>
                  {partsMenuOpen && (
                    <motion.div
                      role="menu"
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-[264px] rounded-2xl bg-white border border-[#e6dfd4] shadow-[0_10px_30px_rgba(26,25,23,0.1)] p-1.5 z-30"
                    >
                      {UNIT_PARTS.map((part, idx) => {
                        const isCurrent = session.activePartId === part.id;
                        const isDone = activeUnit.completedParts.includes(part.id);
                        const isToday = metrics.scheduledPartIds.includes(part.id);
                        return (
                          <button
                            key={part.id}
                            type="button"
                            role="menuitem"
                            onClick={() => handleSelectPart(part.id)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl text-[15px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                              isCurrent
                                ? "bg-[#e3efe7] text-[#1f6b3a] font-semibold"
                                : "text-[#1a1917] hover:bg-[#faf7f2]"
                            }`}
                          >
                            <span className="truncate">
                              {idx + 1}. {part.title}
                            </span>
                            <span className="inline-flex items-center gap-1.5 shrink-0">
                              {isToday && !isDone && (
                                <span className="text-[12px] text-[#1f6b3a] font-medium">
                                  Today
                                </span>
                              )}
                              {isDone && <Check className="w-4 h-4 text-[#1f6b3a]" />}
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </header>

      <div
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 ${
          session.phase === "active" ? "max-w-[1040px]" : "max-w-[65ch]"
        }`}
      >
        <AnimatePresence mode="wait">
          {session.phase === "intro" && (
            <motion.section
              key="intro"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid gap-10"
            >
              <header className="grid gap-2.5">
                <p className="text-[16px] font-medium text-[#1f6b3a]">
                  Week {metrics.currentWeek} of {metrics.totalWeeks} · {metrics.todayName}
                </p>
                <h1 className="text-[34px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.15] text-[#1a1917]">
                  Unit 0{activeUnit.id}: {activeUnit.title}
                </h1>
                <p className="text-[18px] leading-[1.7] text-[#5c5852] tabular-nums-ios">
                  {metrics.todayTasks.length} step{metrics.todayTasks.length === 1 ? "" : "s"} planned for today ({totalTodayMinutes} min total, matching your daily study time).
                </p>
              </header>

              <div className="grid gap-3">
                <div className="text-[15px] font-medium text-[#5c5852]">Scheduled for today</div>
                <div className="divide-y divide-[#e6dfd4] border-t border-b border-[#e6dfd4]">
                  {metrics.todayTasks.map((task) => (
                    <div
                      key={task.id}
                      className="py-4 flex items-baseline justify-between gap-4 text-[18px]"
                    >
                      <div className="font-medium text-[#1a1917]">
                        {task.tag} · {task.title}
                      </div>
                      <span className="text-[16px] text-[#5c5852] tabular-nums-ios shrink-0">
                        {task.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-medium text-[#5c5852]">Timer</span>
                  <span className="text-[15px] text-[#5c5852]">Survives page refresh</span>
                </div>

                <div className="inline-flex bg-[#ede8df] p-1 rounded-xl self-start">
                  <button
                    type="button"
                    onClick={() => setSession((prev) => ({ ...prev, timerMode: "countup" }))}
                    className={`min-h-[44px] px-5 rounded-lg text-[15px] font-medium cursor-pointer transition-colors ${
                      session.timerMode === "countup"
                        ? "bg-white text-[#1a1917] shadow-xs"
                        : "text-[#5c5852] hover:text-[#1a1917]"
                    }`}
                  >
                    Count up
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSession((prev) => ({
                        ...prev,
                        timerMode: "countdown",
                        durationMs: activeCountdownMinutes * 60_000,
                      }))
                    }
                    className={`min-h-[44px] px-5 rounded-lg text-[15px] font-medium cursor-pointer transition-colors ${
                      session.timerMode === "countdown"
                        ? "bg-white text-[#1a1917] shadow-xs"
                        : "text-[#5c5852] hover:text-[#1a1917]"
                    }`}
                  >
                    Countdown
                  </button>
                </div>

                {session.timerMode === "countdown" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {([25, 45, 60] as const).map((mins) => (
                      <motion.button
                        key={mins}
                        type="button"
                        whileTap={tapMotion}
                        onClick={() =>
                          setSession((prev) => ({
                            ...prev,
                            countdownPreset: mins,
                            durationMs: mins * 60_000,
                          }))
                        }
                        className={`min-h-[44px] px-4 rounded-full text-[15px] font-medium tabular-nums-ios cursor-pointer transition-colors ${
                          session.countdownPreset === mins
                            ? "bg-[#1f6b3a] text-white"
                            : "bg-white border border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                        }`}
                      >
                        {mins} min
                      </motion.button>
                    ))}
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      onClick={() =>
                        setSession((prev) => ({
                          ...prev,
                          countdownPreset: "custom",
                          durationMs: Math.max(1, prev.customMinutes) * 60_000,
                        }))
                      }
                      className={`min-h-[44px] px-4 rounded-full text-[15px] font-medium cursor-pointer transition-colors ${
                        session.countdownPreset === "custom"
                          ? "bg-[#1f6b3a] text-white"
                          : "bg-white border border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                      }`}
                    >
                      Custom
                    </motion.button>
                    {session.countdownPreset === "custom" && (
                      <label className="inline-flex items-center gap-2 text-[15px] text-[#5c5852] ml-1">
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={session.customMinutes}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                            setSession((prev) => ({
                              ...prev,
                              customMinutes: val,
                              durationMs: val * 60_000,
                            }));
                          }}
                          aria-label="Custom countdown minutes"
                          className="w-20 min-h-[44px] px-3 rounded-xl bg-white border border-[#e2dcd2] text-[16px] font-semibold text-[#1a1917] tabular-nums-ios"
                        />
                        <span>min</span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2">
                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={handleBegin}
                  className="min-h-[52px] px-8 rounded-full bg-[#1f6b3a] text-white text-[17px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                >
                  <span>Begin</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.section>
          )}

          {session.phase === "active" && (
            <motion.section
              key="active-stage"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="grid gap-10"
            >
              {countdownFinished && (
                <div
                  role="status"
                  className="pl-4 border-l-2 border-[#1f6b3a] py-1 flex flex-wrap items-baseline justify-between gap-2 text-[16px]"
                >
                  <div className="flex items-start gap-2">
                    <Bell className="w-4 h-4 text-[#1f6b3a] mt-1 shrink-0" />
                    <p className="text-[#1a1917]">
                      Your {Math.round(session.durationMs / 60_000)}-minute countdown finished. Take a breath or keep going — this session stays open.
                    </p>
                  </div>
                  <span className="text-[15px] text-[#5c5852]">
                    Total <RollingCounter value={formatClock(elapsedMs)} />
                  </span>
                </div>
              )}

              <FocusModeShell
                active={focusOverlay}
                onExit={() => setFocusOverlay(false)}
                progressLabel={`${activeUnit.code} · Step ${activePartIdx + 1} of ${UNIT_PARTS.length} · ${activePartMeta.title}`}
                timerLabel={displayClock}
                bottomBar={
                  <div className="flex items-center justify-between gap-2">
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      disabled={activePartIdx <= 0}
                      onClick={() =>
                        handleSelectPart(UNIT_PARTS[Math.max(0, activePartIdx - 1)].id)
                      }
                      className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Prev</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      disabled={!isPartDone && !currentActivity.ready}
                      onClick={handleToggleMarkPartDone}
                      className={`min-h-[44px] px-5 rounded-full text-[15px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                        isPartDone
                          ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                          : "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{isPartDone ? "Completed" : "Mark done"}</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      disabled={activePartIdx >= UNIT_PARTS.length - 1}
                      onClick={() =>
                        handleSelectPart(
                          UNIT_PARTS[Math.min(UNIT_PARTS.length - 1, activePartIdx + 1)].id
                        )
                      }
                      className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[15px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                }
              >
                <StudyDeskLayout
                  unitId={activeUnit.id}
                  partId={session.activePartId}
                  stepNumber={activePartIdx + 1}
                  totalSteps={UNIT_PARTS.length}
                  stepTitle={activePartMeta.title}
                  slideDir={slideDir}
                  compact={focusOverlay}
                >
                  <SessionPartRenderer
                    unitId={activeUnit.id}
                    partId={session.activePartId}
                    onStatusChange={handleStatusChange}
                  />
                </StudyDeskLayout>
              </FocusModeShell>

              <footer className="border-t border-[#e6dfd4] pt-6 grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[15px] text-[#5c5852]">
                  <span>
                    Step{" "}
                    <RollingCounter
                      value={`${activePartIdx + 1}`}
                      className="font-semibold text-[#1a1917]"
                    />{" "}
                    of {UNIT_PARTS.length} ·{" "}
                    <RollingCounter
                      value={`${activeUnit.partsDone}/8`}
                      className="font-semibold text-[#1f6b3a]"
                    />{" "}
                    done
                  </span>
                  <span>{currentActivity.hint}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    disabled={activePartIdx <= 0}
                    onClick={() =>
                      handleSelectPart(UNIT_PARTS[Math.max(0, activePartIdx - 1)].id)
                    }
                    className="min-h-[44px] px-4 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium text-[#1a1917] inline-flex items-center gap-1 hover:border-[#1a1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </motion.button>

                  <div className="flex items-center gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      disabled={!isPartDone && !currentActivity.ready}
                      onClick={handleToggleMarkPartDone}
                      className={`min-h-[44px] px-5 rounded-full text-[15px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isPartDone
                          ? "bg-[#e3efe7] text-[#1f6b3a]"
                          : "bg-[#1f6b3a] text-white hover:opacity-92"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      <span>{isPartDone ? "Completed" : "Mark done"}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      disabled={activePartIdx >= UNIT_PARTS.length - 1}
                      onClick={() =>
                        handleSelectPart(
                          UNIT_PARTS[Math.min(UNIT_PARTS.length - 1, activePartIdx + 1)].id
                        )
                      }
                      className="min-h-[44px] px-4 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium text-[#1a1917] inline-flex items-center gap-1 hover:border-[#1a1917] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              </footer>
            </motion.section>
          )}

          {session.phase === "summary" && (
            <motion.section
              key="summary"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid gap-10"
            >
              <header className="grid gap-2">
                <p className="text-[16px] font-medium text-[#1f6b3a]">
                  Session saved · {session.savedLog?.date ?? getLocalDateIso(Date.now())}
                </p>
                <h1 className="text-[34px] font-semibold tracking-[-0.03em] text-[#1a1917]">
                  Session complete
                </h1>
                <p className="text-[18px] leading-[1.7] text-[#5c5852]">
                  {activeUnit.code} {activeUnit.title} ·{" "}
                  {formatReadableDuration(
                    session.savedLog?.durationSec ?? Math.round(elapsedMs / 1000)
                  )}{" "}
                  studied ({session.timerMode === "countdown" ? "countdown" : "count up"}).
                </p>
              </header>

              <div className="grid grid-cols-3 gap-6 border-t border-b border-[#e6dfd4] py-6">
                <div>
                  <div className="text-[15px] text-[#5c5852]">Duration</div>
                  <div className="text-[24px] sm:text-[26px] font-semibold text-[#1a1917] mt-1 tabular-nums-ios">
                    {formatReadableDuration(
                      session.savedLog?.durationSec ?? Math.round(elapsedMs / 1000)
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[15px] text-[#5c5852]">Unit steps</div>
                  <div className="text-[24px] sm:text-[26px] font-semibold text-[#1f6b3a] mt-1">
                    <RollingCounter value={`${activeUnit.partsDone}/8`} />
                  </div>
                </div>
                <div>
                  <div className="text-[15px] text-[#5c5852]">Saved sessions</div>
                  <div className="text-[24px] sm:text-[26px] font-semibold text-[#1a1917] mt-1">
                    <RollingCounter value={`${Math.max(1, sessionLogs.length)}`} />
                  </div>
                </div>
              </div>

              {/* Optional "What did I learn?" reflection saved to Journal */}
              <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-6">
                <label htmlFor="session-reflection" className="text-[16px] font-semibold">
                  What did I learn? <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
                </label>
                <textarea
                  id="session-reflection"
                  rows={3}
                  value={reflectionText}
                  onChange={(e) => {
                    setReflectionText(e.target.value);
                    setReflectionSaved(false);
                  }}
                  placeholder="Write one word, collocation, or essay takeaway to keep in your Journal..."
                  className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 text-[16px] leading-[1.6] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
                <div className="flex items-center gap-3">
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    disabled={!reflectionText.trim() || reflectionSaved}
                    onClick={() => {
                      const cleaned = reflectionText.trim();
                      if (!cleaned) return;
                      addJournalEntry({
                        date: session.savedLog?.date ?? getLocalDateIso(Date.now()),
                        sessionLogId: session.savedLog?.id,
                        unitId: activeUnit.id,
                        minutes: Math.max(
                          1,
                          Math.round((session.savedLog?.durationSec ?? Math.round(elapsedMs / 1000)) / 60)
                        ),
                        reflection: cleaned,
                      });
                      setReflectionSaved(true);
                    }}
                    className="min-h-[44px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {reflectionSaved ? "Saved to Journal" : "Save to Journal"}
                  </motion.button>
                  {reflectionSaved && (
                    <Link
                      href="/journal"
                      className="text-[14px] font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      View in Journal
                    </Link>
                  )}
                </div>
              </div>

              <div className="grid gap-3">
                <div className="text-[15px] font-medium text-[#5c5852]">Completed in this session</div>
                {session.sessionCompletedPartIds.length > 0 ? (
                  <ul className="divide-y divide-[#e6dfd4] border-t border-b border-[#e6dfd4]">
                    {UNIT_PARTS.filter((p) => session.sessionCompletedPartIds.includes(p.id)).map(
                      (part) => (
                        <li
                          key={part.id}
                          className="py-3.5 flex items-center justify-between text-[17px]"
                        >
                          <span className="inline-flex items-center gap-2 font-medium text-[#1a1917]">
                            <Check className="w-4 h-4 text-[#1f6b3a]" />
                            {part.title}
                          </span>
                          <span className="text-[15px] text-[#1f6b3a]">Completed</span>
                        </li>
                      )
                    )}
                  </ul>
                ) : (
                  <p className="text-[17px] text-[#5c5852]">
                    No new steps were marked complete in this session. Your study time and drafts were saved.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={handleStartAnother}
                  className="min-h-[46px] px-5 rounded-full bg-white border border-[#e2dcd2] text-[15px] font-medium text-[#1a1917] inline-flex items-center gap-2 hover:border-[#1a1917] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Start another session</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={tapMotion}
                  onClick={handleReturnToDashboard}
                  className="min-h-[46px] px-6 rounded-full bg-[#1f6b3a] text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 cursor-pointer transition-opacity"
                >
                  <span>Back to Today</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

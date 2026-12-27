"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  createEmptyUnitProgress,
  CurrentLevelOption,
  DerivedStudyMetrics,
  deriveStudyMetrics,
  DrillAnswersState,
  getLocalDateIso,
  SessionLogEntry,
  UnitProgressState,
  WeakestSkillOption,
  WordReviewRecord,
} from "./study-metrics";
import { UnitPartId } from "./unit-parts-data";

export type {
  CurrentLevelOption,
  SessionLogEntry,
  UnitProgressState,
  WeakestSkillOption,
  WordReviewRecord,
};

export interface StudyScheduleConfig {
  name: string;
  targetBand: number;
  examDate: string;
  currentLevel: CurrentLevelOption;
  weakestSkill: WeakestSkillOption;
  daysPerWeek: number;
  minutesPerDay: number;
  hoursPerDay: number;
  unitsPerWeek: 1 | 2;
  studyWindow: "Morning (08:00)" | "Evening (20:00)";
  streakFreeze: boolean;
  onboardingCompleted: boolean;
  geminiKey: string;
  prioritizedWordIds: string[];
  cmdkOpen: boolean;
}

export interface PersistedUserData {
  config: Omit<StudyScheduleConfig, "cmdkOpen">;
  unitsProgress: Record<number, UnitProgressState>;
  wordReviews: Record<string, WordReviewRecord>;
  sessionLogs: SessionLogEntry[];
  activityDates: string[];
}

interface StudyContextValue {
  hydrated: boolean;
  config: StudyScheduleConfig;
  metrics: DerivedStudyMetrics;
  unitsProgress: Record<number, UnitProgressState>;
  wordReviews: Record<string, WordReviewRecord>;
  sessionLogs: SessionLogEntry[];
  updateConfig: (patch: Partial<StudyScheduleConfig>) => void;
  togglePrioritizeWord: (id: string) => void;
  markPartComplete: (unitId: number, partId: UnitPartId, done: boolean) => void;
  updateDrillAnswers: (unitId: number, patch: Partial<DrillAnswersState>) => void;
  updateSummaryDraft: (unitId: number, text: string) => void;
  updateEssayDraft: (unitId: number, text: string) => void;
  markSpeakingPracticed: (unitId: number) => void;
  recordWordReview: (unitId: number, wordId: string, quality: 1 | 2 | 3 | 4) => void;
  saveSessionLog: (entry: SessionLogEntry) => void;
  getSafeExportData: () => Record<string, unknown>;
  resetAllData: () => void;
  setCmdkOpen: (open: boolean) => void;
}

export const USER_DATA_STORAGE_KEY = "tomeband_user_data_v1";

const DEFAULT_CONFIG: Omit<StudyScheduleConfig, "cmdkOpen"> = {
  name: "",
  targetBand: 7.5,
  examDate: "2027-04-12",
  currentLevel: "Band 6.0",
  weakestSkill: "Writing",
  daysPerWeek: 5,
  minutesPerDay: 60,
  hoursPerDay: 1,
  unitsPerWeek: 2,
  studyWindow: "Morning (08:00)",
  streakFreeze: true,
  onboardingCompleted: false,
  geminiKey: "",
  prioritizedWordIds: [],
};

function createDefaultUserData(): PersistedUserData {
  return {
    config: { ...DEFAULT_CONFIG },
    unitsProgress: {},
    wordReviews: {},
    sessionLogs: [],
    activityDates: [],
  };
}

function readUserDataFromStorage(): PersistedUserData {
  try {
    const raw = localStorage.getItem(USER_DATA_STORAGE_KEY);
    if (!raw) return createDefaultUserData();
    const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
    const rawCfg = parsed.config ?? ({} as Partial<StudyScheduleConfig>);
    const minutesPerDay =
      typeof rawCfg.minutesPerDay === "number"
        ? rawCfg.minutesPerDay
        : typeof rawCfg.hoursPerDay === "number"
        ? Math.round(rawCfg.hoursPerDay * 60)
        : DEFAULT_CONFIG.minutesPerDay;

    return {
      config: {
        ...DEFAULT_CONFIG,
        ...rawCfg,
        minutesPerDay,
        hoursPerDay: Number((minutesPerDay / 60).toFixed(2)),
        prioritizedWordIds: Array.isArray(rawCfg.prioritizedWordIds)
          ? rawCfg.prioritizedWordIds
          : [],
      },
      unitsProgress: parsed.unitsProgress ?? {},
      wordReviews: parsed.wordReviews ?? {},
      sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : [],
      activityDates: Array.isArray(parsed.activityDates) ? parsed.activityDates : [],
    };
  } catch {
    return createDefaultUserData();
  }
}

function writeUserDataToStorage(data: PersistedUserData) {
  try {
    localStorage.setItem(USER_DATA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function persistSessionLogToStorage(entry: SessionLogEntry): PersistedUserData {
  const current = readUserDataFromStorage();
  const deduped = current.sessionLogs.filter((item) => item.id !== entry.id);
  const nextDates = current.activityDates.includes(entry.date)
    ? current.activityDates
    : [...current.activityDates, entry.date];
  const next: PersistedUserData = {
    ...current,
    sessionLogs: [entry, ...deduped].slice(0, 200),
    activityDates: nextDates,
  };
  writeUserDataToStorage(next);
  return next;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PersistedUserData>(() => createDefaultUserData());
  const [hydrated, setHydrated] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);

  useEffect(() => {
    setData(readUserDataFromStorage());
    setHydrated(true);
  }, []);

  const commit = useCallback((updater: (prev: PersistedUserData) => PersistedUserData) => {
    setData((prev) => {
      const next = updater(prev);
      writeUserDataToStorage(next);
      return next;
    });
  }, []);

  const updateConfig = useCallback(
    (patch: Partial<StudyScheduleConfig>) => {
      const { cmdkOpen: nextCmdk, ...rest } = patch;
      if (typeof nextCmdk === "boolean") setCmdkOpen(nextCmdk);
      if (Object.keys(rest).length === 0) return;

      commit((prev) => {
        const nextMinutes =
          typeof rest.minutesPerDay === "number"
            ? rest.minutesPerDay
            : typeof rest.hoursPerDay === "number"
            ? Math.round(rest.hoursPerDay * 60)
            : prev.config.minutesPerDay;
        const nextHours = Number((nextMinutes / 60).toFixed(2));
        return {
          ...prev,
          config: {
            ...prev.config,
            ...rest,
            minutesPerDay: nextMinutes,
            hoursPerDay: nextHours,
          },
        };
      });
    },
    [commit]
  );

  const togglePrioritizeWord = useCallback(
    (id: string) => {
      commit((prev) => {
        const exists = prev.config.prioritizedWordIds.includes(id);
        const prioritizedWordIds = exists
          ? prev.config.prioritizedWordIds.filter((x) => x !== id)
          : [...prev.config.prioritizedWordIds, id];
        return {
          ...prev,
          config: { ...prev.config, prioritizedWordIds },
        };
      });
    },
    [commit]
  );

  const markPartComplete = useCallback(
    (unitId: number, partId: UnitPartId, done: boolean) => {
      const todayIso = getLocalDateIso();
      commit((prev) => {
        const existing = prev.unitsProgress[unitId] ?? createEmptyUnitProgress();
        const hasPart = existing.completedParts.includes(partId);
        const completedParts = done
          ? hasPart
            ? existing.completedParts
            : [...existing.completedParts, partId]
          : existing.completedParts.filter((p) => p !== partId);
        const activityDates =
          done && !prev.activityDates.includes(todayIso)
            ? [...prev.activityDates, todayIso]
            : prev.activityDates;
        return {
          ...prev,
          unitsProgress: {
            ...prev.unitsProgress,
            [unitId]: { ...existing, completedParts },
          },
          activityDates,
        };
      });
    },
    [commit]
  );

  const updateDrillAnswers = useCallback(
    (unitId: number, patch: Partial<DrillAnswersState>) => {
      const todayIso = getLocalDateIso();
      commit((prev) => {
        const existing = prev.unitsProgress[unitId] ?? createEmptyUnitProgress();
        const nextDrills: DrillAnswersState = {
          ...existing.drillAnswers,
          ...patch,
        };
        const activityDates =
          patch.graded && !prev.activityDates.includes(todayIso)
            ? [...prev.activityDates, todayIso]
            : prev.activityDates;
        return {
          ...prev,
          unitsProgress: {
            ...prev.unitsProgress,
            [unitId]: { ...existing, drillAnswers: nextDrills },
          },
          activityDates,
        };
      });
    },
    [commit]
  );

  const updateSummaryDraft = useCallback(
    (unitId: number, text: string) => {
      commit((prev) => {
        const existing = prev.unitsProgress[unitId] ?? createEmptyUnitProgress();
        return {
          ...prev,
          unitsProgress: {
            ...prev.unitsProgress,
            [unitId]: { ...existing, summaryDraft: text },
          },
        };
      });
    },
    [commit]
  );

  const updateEssayDraft = useCallback(
    (unitId: number, text: string) => {
      commit((prev) => {
        const existing = prev.unitsProgress[unitId] ?? createEmptyUnitProgress();
        return {
          ...prev,
          unitsProgress: {
            ...prev.unitsProgress,
            [unitId]: { ...existing, essayDraft: text },
          },
        };
      });
    },
    [commit]
  );

  const markSpeakingPracticed = useCallback(
    (unitId: number) => {
      const todayIso = getLocalDateIso();
      commit((prev) => {
        const existing = prev.unitsProgress[unitId] ?? createEmptyUnitProgress();
        const activityDates = !prev.activityDates.includes(todayIso)
          ? [...prev.activityDates, todayIso]
          : prev.activityDates;
        return {
          ...prev,
          unitsProgress: {
            ...prev.unitsProgress,
            [unitId]: { ...existing, speakingPracticed: true },
          },
          activityDates,
        };
      });
    },
    [commit]
  );

  const recordWordReview = useCallback(
    (unitId: number, wordId: string, quality: 1 | 2 | 3 | 4) => {
      const nowMs = Date.now();
      const todayIso = getLocalDateIso(new Date(nowMs));
      commit((prev) => {
        const existing = prev.wordReviews[wordId];
        const prevReps = existing?.reps ?? 0;
        const prevEase = existing?.ease ?? 2.5;
        const prevMisses = existing?.misses ?? 0;

        let intervalDays = 1;
        let nextDueAt = nowMs + 86_400_000;
        let status: WordReviewRecord["status"] = "Reviewing";
        let reps = prevReps;
        let misses = prevMisses;
        let ease = prevEase;

        if (quality === 1) {
          intervalDays = 0;
          nextDueAt = nowMs + 10 * 60_000;
          status = "Weak";
          reps = 0;
          misses = prevMisses + 1;
          ease = Math.max(1.3, prevEase - 0.2);
        } else if (quality === 2) {
          intervalDays = 1;
          nextDueAt = nowMs + 86_400_000;
          status = "Reviewing";
          reps = prevReps + 1;
          ease = Math.max(1.3, prevEase - 0.1);
        } else if (quality === 3) {
          intervalDays = Math.max(6, Math.round((existing?.intervalDays || 2) * ease));
          nextDueAt = nowMs + intervalDays * 86_400_000;
          status = "Mastered";
          reps = prevReps + 1;
        } else {
          intervalDays = Math.max(14, Math.round((existing?.intervalDays || 4) * ease * 1.3));
          nextDueAt = nowMs + intervalDays * 86_400_000;
          status = "Mastered";
          reps = prevReps + 1;
          ease = prevEase + 0.15;
        }

        const record: WordReviewRecord = {
          wordId,
          unitId,
          intervalDays,
          ease: Number(ease.toFixed(2)),
          reps,
          lastReviewedAt: nowMs,
          nextDueAt,
          status,
          misses,
        };

        const activityDates = !prev.activityDates.includes(todayIso)
          ? [...prev.activityDates, todayIso]
          : prev.activityDates;

        return {
          ...prev,
          wordReviews: {
            ...prev.wordReviews,
            [wordId]: record,
          },
          activityDates,
        };
      });
    },
    [commit]
  );

  const saveSessionLog = useCallback((entry: SessionLogEntry) => {
    const next = persistSessionLogToStorage(entry);
    setData(next);
  }, []);

  const getSafeExportData = useCallback(() => {
    const { geminiKey: _omittedKey, ...safeConfig } = data.config;
    void _omittedKey;
    return {
      exportedAt: new Date().toISOString(),
      config: safeConfig,
      unitsProgress: data.unitsProgress,
      wordReviews: data.wordReviews,
      sessionLogs: data.sessionLogs,
      activityDates: data.activityDates,
    };
  }, [data]);

  const resetAllData = useCallback(() => {
    const fresh = createDefaultUserData();
    writeUserDataToStorage(fresh);
    setData(fresh);
  }, []);

  const config: StudyScheduleConfig = useMemo(
    () => ({ ...data.config, cmdkOpen }),
    [data.config, cmdkOpen]
  );

  const metrics = useMemo(
    () =>
      deriveStudyMetrics({
        examDate: data.config.examDate,
        daysPerWeek: data.config.daysPerWeek,
        minutesPerDay: data.config.minutesPerDay,
        unitsProgress: data.unitsProgress,
        wordReviews: data.wordReviews,
        sessionLogs: data.sessionLogs,
        activityDates: data.activityDates,
      }),
    [data]
  );

  return (
    <StudyContext.Provider
      value={{
        hydrated,
        config,
        metrics,
        unitsProgress: data.unitsProgress,
        wordReviews: data.wordReviews,
        sessionLogs: data.sessionLogs,
        updateConfig,
        togglePrioritizeWord,
        markPartComplete,
        updateDrillAnswers,
        updateSummaryDraft,
        updateEssayDraft,
        markSpeakingPracticed,
        recordWordReview,
        saveSessionLog,
        getSafeExportData,
        resetAllData,
        setCmdkOpen,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used within StudyProvider");
  return ctx;
}

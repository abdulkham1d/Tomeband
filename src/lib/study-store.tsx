"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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
import {
  AmbientSoundChoice,
  createDefaultUserData,
  createSafeExportPayload,
  CustomReviewCard,
  deleteCloudAccount,
  fetchCloudUserData,
  HighlightColor,
  JournalEntry,
  localStudyRepository,
  MarginNote,
  mergeLocalAndCloudData,
  MockTestScore,
  PersistedSessionState,
  PersistedUserData,
  saveCloudUserData,
  SoundSettings,
  StudyHighlight,
  StudyScheduleConfig,
  SyncStatus,
  ThemePreference,
  USER_DATA_STORAGE_KEY,
} from "./storage-repository";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "./supabase/client";
import { ambientSoundEngine, AmbientSoundStatus } from "./ambient-sound";

export type { AmbientSoundStatus };

export type {
  AmbientSoundChoice,
  CurrentLevelOption,
  CustomReviewCard,
  HighlightColor,
  JournalEntry,
  MarginNote,
  MockTestScore,
  PersistedSessionState,
  PersistedUserData,
  SessionLogEntry,
  SoundSettings,
  StudyHighlight,
  StudyScheduleConfig,
  SyncStatus,
  ThemePreference,
  UnitProgressState,
  WeakestSkillOption,
  WordReviewRecord,
};

export { USER_DATA_STORAGE_KEY };

export type ResolvedTheme = "light" | "dark";

export interface AuthUserSummary {
  id: string;
  email: string | null;
  name: string | null;
}

interface StudyContextValue {
  hydrated: boolean;
  authResolved: boolean;
  config: StudyScheduleConfig;
  resolvedTheme: ResolvedTheme;
  metrics: DerivedStudyMetrics;
  unitsProgress: Record<number, UnitProgressState>;
  wordReviews: Record<string, WordReviewRecord>;
  customReviewCards: Record<string, CustomReviewCard>;
  sessionLogs: SessionLogEntry[];
  highlights: StudyHighlight[];
  marginNotes: MarginNote[];
  journalEntries: JournalEntry[];
  mockTestScores: MockTestScore[];
  // Auth & Sync
  supabaseConfigured: boolean;
  authUser: AuthUserSummary | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  soundStatus: AmbientSoundStatus;
  signInWithGoogle: (nextPath?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<{ error: string | null }>;
  deleteAccount: () => Promise<{ error: string | null }>;
  retrySyncNow: () => Promise<boolean>;
  // Data mutations
  updateConfig: (patch: Partial<StudyScheduleConfig>) => void;
  setTheme: (theme: ThemePreference) => void;
  updateSoundSettings: (patch: Partial<SoundSettings>, opts?: { fromUserGesture?: boolean }) => void;
  resumeSoundFromGesture: () => void;
  togglePrioritizeWord: (id: string) => void;
  markPartComplete: (unitId: number, partId: UnitPartId, done: boolean) => void;
  updateDrillAnswers: (unitId: number, patch: Partial<DrillAnswersState>) => void;
  updateSummaryDraft: (unitId: number, text: string) => void;
  updateEssayDraft: (unitId: number, text: string) => void;
  markSpeakingPracticed: (unitId: number) => void;
  recordWordReview: (unitId: number, wordId: string, quality: 1 | 2 | 3 | 4) => void;
  sendPhraseToReview: (unitId: number, phrase: string, context?: string) => string;
  saveSessionLog: (entry: SessionLogEntry) => void;
  addHighlight: (input: Omit<StudyHighlight, "id" | "createdAt">) => StudyHighlight;
  updateHighlight: (id: string, patch: Partial<Pick<StudyHighlight, "color" | "note">>) => void;
  removeHighlight: (id: string) => void;
  upsertMarginNote: (unitId: number, partId: UnitPartId, text: string, id?: string) => void;
  removeMarginNote: (id: string) => void;
  addJournalEntry: (input: Omit<JournalEntry, "id" | "createdAt">) => JournalEntry;
  addMockTestScore: (input: Omit<MockTestScore, "id" | "createdAt">) => MockTestScore;
  removeMockTestScore: (id: string) => void;
  readActiveSession: () => PersistedSessionState | null;
  writeActiveSession: (state: PersistedSessionState) => void;
  clearActiveSession: () => void;
  getSafeExportData: () => Record<string, unknown>;
  resetAllData: () => void;
  setCmdkOpen: (open: boolean) => void;
}

export function persistSessionLogToStorage(entry: SessionLogEntry): PersistedUserData {
  const current = localStudyRepository.readUserData();
  const deduped = current.sessionLogs.filter((item) => item.id !== entry.id);
  const nextDates = current.activityDates.includes(entry.date)
    ? current.activityDates
    : [...current.activityDates, entry.date];
  const next: PersistedUserData = {
    ...current,
    updatedAt: Date.now(),
    sessionLogs: [entry, ...deduped].slice(0, 200),
    activityDates: nextDates,
  };
  localStudyRepository.writeUserData(next);
  return next;
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyDocumentTheme(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  try {
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch {
    // ignore restricted document environments
  }
}

function hasSavedUserProgress(snapshot: PersistedUserData): boolean {
  return (
    snapshot.config.onboardingCompleted ||
    snapshot.config.name.trim().length > 0 ||
    Object.keys(snapshot.unitsProgress).length > 0 ||
    Object.keys(snapshot.wordReviews).length > 0 ||
    Object.keys(snapshot.customReviewCards).length > 0 ||
    snapshot.sessionLogs.length > 0 ||
    snapshot.activityDates.length > 0 ||
    snapshot.highlights.length > 0 ||
    snapshot.marginNotes.length > 0 ||
    snapshot.journalEntries.length > 0 ||
    snapshot.mockTestScores.length > 0
  );
}

// Deterministic SSR reference date to prevent timezone hydration mismatches across UTC vs local phones
const SSR_REFERENCE_DATE = new Date(Date.UTC(2026, 0, 1, 12, 0, 0));

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PersistedUserData>(() => createDefaultUserData());
  const [hydrated, setHydrated] = useState(false);
  const [clientNow, setClientNow] = useState<Date>(SSR_REFERENCE_DATE);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");

  const supabaseConfigured = isSupabaseConfigured();
  const [authResolved, setAuthResolved] = useState<boolean>(() => !supabaseConfigured);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [soundStatus, setSoundStatus] = useState<AmbientSoundStatus>("off");

  const dataRef = useRef<PersistedUserData>(data);
  dataRef.current = data;
  const authUserRef = useRef<AuthUserSummary | null>(authUser);
  authUserRef.current = authUser;
  const syncTimerRef = useRef<number | null>(null);
  const mergedForUserRef = useRef<string | null>(null);

  // Hydrate local data + system theme listener (safe on older Android WebViews & Safari < 14)
  useEffect(() => {
    const loaded = localStudyRepository.readUserData();
    setData(loaded);
    dataRef.current = loaded;
    setClientNow(new Date());
    const sys = getSystemTheme();
    setSystemTheme(sys);
    applyDocumentTheme(loaded.config.theme === "system" ? sys : loaded.config.theme);
    setHydrated(true);

    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    try {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      const onMediaChange = (e: MediaQueryListEvent) => {
        setSystemTheme(e.matches ? "dark" : "light");
      };
      if (typeof media.addEventListener === "function") {
        media.addEventListener("change", onMediaChange);
        return () => media.removeEventListener("change", onMediaChange);
      }
      if (typeof media.addListener === "function") {
        media.addListener(onMediaChange);
        return () => media.removeListener(onMediaChange);
      }
    } catch {
      // ignore unsupported matchMedia implementations
    }
  }, []);

  const resolvedTheme: ResolvedTheme =
    data.config.theme === "system" ? systemTheme : data.config.theme;

  useEffect(() => {
    if (!hydrated) return;
    applyDocumentTheme(resolvedTheme);
  }, [hydrated, resolvedTheme]);

  useEffect(() => {
    const unsub = ambientSoundEngine.subscribe(setSoundStatus);
    return () => {
      unsub();
      ambientSoundEngine.stopAll();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    // Never auto-play on reload; mark enabled sound as "needs-tap" until user taps
    ambientSoundEngine.hydrateWithoutAutoplay(dataRef.current.config.sound);
  }, [hydrated]);

  // Push latest state to Supabase cloud when authenticated
  const pushToCloud = useCallback(async (userId: string, snapshot: PersistedUserData): Promise<boolean> => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return false;
    setSyncStatus("syncing");
    const res = await saveCloudUserData(supabase, userId, snapshot);
    if (res.ok) {
      setSyncStatus("synced");
      setSyncError(null);
      return true;
    }
    setSyncStatus("unsynced");
    setSyncError(res.error ?? "Cloud save failed");
    return false;
  }, []);

  const scheduleCloudSync = useCallback(
    (snapshot: PersistedUserData) => {
      const user = authUserRef.current;
      if (!user) return;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void pushToCloud(user.id, snapshot);
      }, 650);
    },
    [pushToCloud]
  );

  // Subscribe to Supabase Auth state & run first-sign-in safe merge
  useEffect(() => {
    if (!hydrated) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setAuthResolved(true);
      return;
    }

    let active = true;

    const handleSessionUser = async (
      user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ) => {
      if (!active) return;
      if (!user) {
        setAuthUser(null);
        authUserRef.current = null;
        mergedForUserRef.current = null;
        setSyncStatus("local");
        setSyncError(null);
        setAuthResolved(true);
        return;
      }

      const summary: AuthUserSummary = {
        id: user.id,
        email: user.email ?? null,
        name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null,
      };
      setAuthUser(summary);
      authUserRef.current = summary;

      if (mergedForUserRef.current === user.id) {
        setAuthResolved(true);
        return;
      }
      mergedForUserRef.current = user.id;

      setSyncStatus("syncing");
      const localSnapshot = localStudyRepository.readUserData();
      const cloudRes = await fetchCloudUserData(supabase, user.id);
      if (!active) return;

      if (cloudRes.error) {
        // Keep local data intact and flag as Not synced so user/network can retry
        setSyncStatus("unsynced");
        setSyncError(cloudRes.error);
        setAuthResolved(true);
        return;
      }

      const merged = mergeLocalAndCloudData(localSnapshot, cloudRes.data);
      // Returning authorized users who already saved a name or any study progress should never bounce back to /onboarding
      if (hasSavedUserProgress(merged)) {
        merged.config.onboardingCompleted = true;
      }
      // Pre-fill name from Google profile only if empty
      if (!merged.config.name.trim() && summary.name) {
        merged.config.name = summary.name.split(" ")[0] ?? "";
      }
      localStudyRepository.writeUserData(merged);
      setData(merged);
      dataRef.current = merged;
      setAuthResolved(true);

      await pushToCloud(user.id, merged);
    };

    supabase.auth
      .getUser()
      .then(({ data: res }) => {
        void handleSessionUser(res?.user ?? null);
      })
      .catch(() => {
        if (active) setAuthResolved(true);
      });

    let unsubscribe: (() => void) | null = null;
    try {
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        void handleSessionUser(session?.user ?? null);
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    } catch {
      if (active) setAuthResolved(true);
    }

    return () => {
      active = false;
      unsubscribe?.();
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [hydrated, pushToCloud]);

  // Automatically retry failed sync when browser reconnects
  useEffect(() => {
    if (syncStatus !== "unsynced") return;
    const onOnline = () => {
      const user = authUserRef.current;
      if (user) void pushToCloud(user.id, dataRef.current);
    };
    window.addEventListener("online", onOnline);
    const retryTimer = window.setInterval(() => {
      const user = authUserRef.current;
      if (user && navigator.onLine) {
        void pushToCloud(user.id, dataRef.current);
      }
    }, 30_000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearInterval(retryTimer);
    };
  }, [syncStatus, pushToCloud]);

  const retrySyncNow = useCallback(async (): Promise<boolean> => {
    const user = authUserRef.current;
    if (!user) return false;
    return pushToCloud(user.id, dataRef.current);
  }, [pushToCloud]);

  const signInWithGoogle = useCallback(async (nextPath = "/dashboard"): Promise<{ error: string | null }> => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      return { error: "Supabase is not configured in this deployment." };
    }
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    const supabase = createBrowserSupabaseClient();
    const user = authUserRef.current;
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    // Sync local changes to cloud first before signing out & clearing local user data
    if (supabase && user) {
      const synced = await pushToCloud(user.id, dataRef.current);
      if (!synced) {
        return { error: "Could not sync your latest changes before signing out. Please retry when online." };
      }
      const { error } = await supabase.auth.signOut();
      if (error) return { error: error.message };
    }

    const fresh = createDefaultUserData();
    localStudyRepository.clearUserData();
    localStudyRepository.clearActiveSession();
    setData(fresh);
    dataRef.current = fresh;
    setAuthUser(null);
    authUserRef.current = null;
    mergedForUserRef.current = null;
    setSyncStatus("local");
    setSyncError(null);
    return { error: null };
  }, [pushToCloud]);

  const deleteAccount = useCallback(async (): Promise<{ error: string | null }> => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !authUserRef.current) {
      return { error: "Not signed in." };
    }
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    const res = await deleteCloudAccount(supabase);
    if (!res.ok) {
      return { error: res.error ?? "Could not delete account." };
    }

    await supabase.auth.signOut().catch(() => {});
    const fresh = createDefaultUserData();
    localStudyRepository.clearUserData();
    localStudyRepository.clearActiveSession();
    setData(fresh);
    dataRef.current = fresh;
    setAuthUser(null);
    authUserRef.current = null;
    mergedForUserRef.current = null;
    setSyncStatus("local");
    setSyncError(null);
    return { error: null };
  }, []);

  const commit = useCallback(
    (updater: (prev: PersistedUserData) => PersistedUserData) => {
      setData((prev) => {
        const next: PersistedUserData = {
          ...updater(prev),
          updatedAt: Date.now(),
        };
        localStudyRepository.writeUserData(next);
        dataRef.current = next;
        scheduleCloudSync(next);
        return next;
      });
    },
    [scheduleCloudSync]
  );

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

  const setTheme = useCallback(
    (theme: ThemePreference) => {
      commit((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          theme,
        },
      }));
    },
    [commit]
  );

  const updateSoundSettings = useCallback(
    (patch: Partial<SoundSettings>, opts?: { fromUserGesture?: boolean }) => {
      const nextSound: SoundSettings = {
        ...dataRef.current.config.sound,
        ...patch,
      };
      if (opts?.fromUserGesture === false) {
        ambientSoundEngine.hydrateWithoutAutoplay(nextSound);
      } else if (
        patch.volume !== undefined &&
        patch.enabled === undefined &&
        patch.choice === undefined
      ) {
        ambientSoundEngine.setVolumeFromGesture(nextSound);
      } else {
        ambientSoundEngine.applyFromUserGesture(nextSound);
      }

      commit((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          sound: {
            ...prev.config.sound,
            ...patch,
          },
        },
      }));
    },
    [commit]
  );

  const resumeSoundFromGesture = useCallback(() => {
    ambientSoundEngine.resumeFromUserGesture(dataRef.current.config.sound);
  }, []);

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
        const prevInterval = existing?.intervalDays ?? 0;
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
          reps = prevReps + 1;
          intervalDays = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
          nextDueAt = nowMs + intervalDays * 86_400_000;
          status = "Reviewing";
          ease = Math.max(1.3, prevEase - 0.15);
        } else if (quality === 3) {
          reps = prevReps + 1;
          if (reps === 1) intervalDays = 1;
          else if (reps === 2) intervalDays = 6;
          else intervalDays = Math.max(6, Math.round(prevInterval * ease));
          nextDueAt = nowMs + intervalDays * 86_400_000;
          status = reps >= 2 ? "Mastered" : "Reviewing";
        } else {
          reps = prevReps + 1;
          ease = prevEase + 0.15;
          if (reps === 1) intervalDays = 4;
          else if (reps === 2) intervalDays = 10;
          else intervalDays = Math.max(10, Math.round(prevInterval * ease * 1.3));
          nextDueAt = nowMs + intervalDays * 86_400_000;
          status = "Mastered";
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

  const sendPhraseToReview = useCallback(
    (unitId: number, phrase: string, context?: string): string => {
      const cleaned = phrase.trim().slice(0, 120);
      const slug = cleaned
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const id = `custom-u${unitId}-${slug || Date.now()}`;
      const nowMs = Date.now();
      commit((prev) => {
        const existingCard = prev.customReviewCards[id];
        const nextCard: CustomReviewCard = existingCard ?? {
          id,
          unitId,
          word: cleaned,
          context: context?.trim() || `Highlighted in Unit ${String(unitId).padStart(2, "0")}.`,
          createdAt: nowMs,
        };
        const existingReview = prev.wordReviews[id];
        const nextReview: WordReviewRecord = existingReview
          ? { ...existingReview, nextDueAt: nowMs }
          : {
              wordId: id,
              unitId,
              intervalDays: 0,
              ease: 2.5,
              reps: 0,
              lastReviewedAt: 0,
              nextDueAt: nowMs,
              status: "Reviewing",
              misses: 0,
            };
        return {
          ...prev,
          customReviewCards: {
            ...prev.customReviewCards,
            [id]: nextCard,
          },
          wordReviews: {
            ...prev.wordReviews,
            [id]: nextReview,
          },
        };
      });
      return id;
    },
    [commit]
  );

  const saveSessionLog = useCallback(
    (entry: SessionLogEntry) => {
      const next = persistSessionLogToStorage(entry);
      setData(next);
      dataRef.current = next;
      scheduleCloudSync(next);
    },
    [scheduleCloudSync]
  );

  const addHighlight = useCallback(
    (input: Omit<StudyHighlight, "id" | "createdAt">): StudyHighlight => {
      const created: StudyHighlight = {
        ...input,
        id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        highlights: [created, ...prev.highlights],
      }));
      return created;
    },
    [commit]
  );

  const updateHighlight = useCallback(
    (id: string, patch: Partial<Pick<StudyHighlight, "color" | "note">>) => {
      commit((prev) => ({
        ...prev,
        highlights: prev.highlights.map((h) => (h.id === id ? { ...h, ...patch } : h)),
      }));
    },
    [commit]
  );

  const removeHighlight = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        highlights: prev.highlights.filter((h) => h.id !== id),
      }));
    },
    [commit]
  );

  const upsertMarginNote = useCallback(
    (unitId: number, partId: UnitPartId, text: string, id?: string) => {
      const now = Date.now();
      commit((prev) => {
        if (id) {
          return {
            ...prev,
            marginNotes: prev.marginNotes.map((n) =>
              n.id === id ? { ...n, text, updatedAt: now } : n
            ),
          };
        }
        const created: MarginNote = {
          id: `note-${now}-${Math.random().toString(36).slice(2, 6)}`,
          unitId,
          partId,
          text,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          marginNotes: [created, ...prev.marginNotes],
        };
      });
    },
    [commit]
  );

  const removeMarginNote = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        marginNotes: prev.marginNotes.filter((n) => n.id !== id),
      }));
    },
    [commit]
  );

  const addJournalEntry = useCallback(
    (input: Omit<JournalEntry, "id" | "createdAt">): JournalEntry => {
      const created: JournalEntry = {
        ...input,
        id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        journalEntries: [created, ...prev.journalEntries],
      }));
      return created;
    },
    [commit]
  );

  const addMockTestScore = useCallback(
    (input: Omit<MockTestScore, "id" | "createdAt">): MockTestScore => {
      const created: MockTestScore = {
        ...input,
        id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        mockTestScores: [created, ...prev.mockTestScores],
      }));
      return created;
    },
    [commit]
  );

  const removeMockTestScore = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        mockTestScores: prev.mockTestScores.filter((m) => m.id !== id),
      }));
    },
    [commit]
  );

  const readActiveSession = useCallback(() => localStudyRepository.readActiveSession(), []);
  const writeActiveSession = useCallback(
    (state: PersistedSessionState) => localStudyRepository.writeActiveSession(state),
    []
  );
  const clearActiveSession = useCallback(() => localStudyRepository.clearActiveSession(), []);

  const getSafeExportData = useCallback(() => createSafeExportPayload(data), [data]);

  const resetAllData = useCallback(() => {
    const fresh = createDefaultUserData();
    localStudyRepository.writeUserData(fresh);
    localStudyRepository.clearActiveSession();
    setData(fresh);
    dataRef.current = fresh;
    scheduleCloudSync(fresh);
  }, [scheduleCloudSync]);

  const config: StudyScheduleConfig = useMemo(
    () => ({ ...data.config, cmdkOpen }),
    [data.config, cmdkOpen]
  );

  const metrics = useMemo(
    () =>
      deriveStudyMetrics(
        {
          examDate: data.config.examDate,
          daysPerWeek: data.config.daysPerWeek,
          minutesPerDay: data.config.minutesPerDay,
          streakFreeze: data.config.streakFreeze,
          unitsProgress: data.unitsProgress,
          wordReviews: data.wordReviews,
          sessionLogs: data.sessionLogs,
          activityDates: data.activityDates,
        },
        clientNow
      ),
    [data, clientNow]
  );

  return (
    <StudyContext.Provider
      value={{
        hydrated,
        authResolved,
        config,
        resolvedTheme,
        metrics,
        unitsProgress: data.unitsProgress,
        wordReviews: data.wordReviews,
        customReviewCards: data.customReviewCards,
        sessionLogs: data.sessionLogs,
        highlights: data.highlights,
        marginNotes: data.marginNotes,
        journalEntries: data.journalEntries,
        mockTestScores: data.mockTestScores,
        supabaseConfigured,
        authUser,
        syncStatus,
        syncError,
        soundStatus,
        signInWithGoogle,
        signOut,
        deleteAccount,
        retrySyncNow,
        updateConfig,
        setTheme,
        updateSoundSettings,
        resumeSoundFromGesture,
        togglePrioritizeWord,
        markPartComplete,
        updateDrillAnswers,
        updateSummaryDraft,
        updateEssayDraft,
        markSpeakingPracticed,
        recordWordReview,
        sendPhraseToReview,
        saveSessionLog,
        addHighlight,
        updateHighlight,
        removeHighlight,
        upsertMarginNote,
        removeMarginNote,
        addJournalEntry,
        addMockTestScore,
        removeMockTestScore,
        readActiveSession,
        writeActiveSession,
        clearActiveSession,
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

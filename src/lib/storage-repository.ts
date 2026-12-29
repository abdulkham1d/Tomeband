import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createEmptyUnitProgress,
  CurrentLevelOption,
  SessionLogEntry,
  UnitProgressState,
  WeakestSkillOption,
  WordReviewRecord,
} from "./study-metrics";
import { UnitPartId } from "./unit-parts-data";

export type ThemePreference = "system" | "light" | "dark";
export type HighlightColor = "amber" | "sage" | "sky";
export type AmbientSoundChoice = "endless-rain" | "gentle-rain" | "heavy-rain" | "library";
export type SyncStatus = "local" | "syncing" | "synced" | "unsynced";

export interface SoundSettings {
  enabled: boolean;
  choice: AmbientSoundChoice;
  volume: number; // 0 to 1
}

export interface StudyHighlight {
  id: string;
  unitId: number;
  partId: UnitPartId;
  quote: string;
  color: HighlightColor;
  note?: string;
  createdAt: number;
}

export interface MarginNote {
  id: string;
  unitId: number;
  partId: UnitPartId;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  sessionLogId?: string;
  unitId?: number;
  minutes?: number;
  reflection: string;
  createdAt: number;
}

export interface MockTestScore {
  id: string;
  date: string; // YYYY-MM-DD
  overall: number;
  tr: number;
  cc: number;
  lr: number;
  gra: number;
  note?: string;
  createdAt: number;
}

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
  prioritizedWordIds: string[];
  theme: ThemePreference;
  sound: SoundSettings;
  cmdkOpen: boolean;
}

export interface CustomReviewCard {
  id: string;
  unitId: number;
  word: string;
  context: string;
  createdAt: number;
}

export interface PersistedUserData {
  updatedAt: number;
  config: Omit<StudyScheduleConfig, "cmdkOpen">;
  unitsProgress: Record<number, UnitProgressState>;
  wordReviews: Record<string, WordReviewRecord>;
  customReviewCards: Record<string, CustomReviewCard>;
  sessionLogs: SessionLogEntry[];
  activityDates: string[];
  highlights: StudyHighlight[];
  marginNotes: MarginNote[];
  journalEntries: JournalEntry[];
  mockTestScores: MockTestScore[];
}

export type ActiveSessionPhase = "intro" | "active" | "summary";
export type ActiveSessionTimerMode = "countup" | "countdown";
export type ActiveSessionCountdownPreset = 25 | 45 | 60 | "custom";

export interface PersistedSessionState {
  phase: ActiveSessionPhase;
  timerMode: ActiveSessionTimerMode;
  countdownPreset: ActiveSessionCountdownPreset;
  customMinutes: number;
  durationMs: number;
  startedAt: number | null;
  segmentStartedAt: number | null;
  accumulatedMs: number;
  isPaused: boolean;
  activePartId: UnitPartId;
  sessionCompletedPartIds: UnitPartId[];
  savedLog: SessionLogEntry | null;
}

export interface StudyRepository {
  readUserData: () => PersistedUserData;
  writeUserData: (data: PersistedUserData) => void;
  clearUserData: () => void;
  readActiveSession: () => PersistedSessionState | null;
  writeActiveSession: (state: PersistedSessionState) => void;
  clearActiveSession: () => void;
}

export const USER_DATA_STORAGE_KEY = "tomeband_user_data_v1";
export const ACTIVE_SESSION_STORAGE_KEY = "tomeband_active_session_v2";
export const THEME_PREFERENCE_STORAGE_KEY = "tomeband_theme_v1";

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: false,
  choice: "gentle-rain",
  volume: 0.45,
};

export const DEFAULT_CONFIG: Omit<StudyScheduleConfig, "cmdkOpen"> = {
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
  prioritizedWordIds: [],
  theme: "system",
  sound: { ...DEFAULT_SOUND_SETTINGS },
};

export function createDefaultUserData(): PersistedUserData {
  return {
    updatedAt: 0,
    config: {
      ...DEFAULT_CONFIG,
      sound: { ...DEFAULT_SOUND_SETTINGS },
      prioritizedWordIds: [],
    },
    unitsProgress: {},
    wordReviews: {},
    customReviewCards: {},
    sessionLogs: [],
    activityDates: [],
    highlights: [],
    marginNotes: [],
    journalEntries: [],
    mockTestScores: [],
  };
}

function normalizeTheme(val: unknown): ThemePreference {
  if (val === "light" || val === "dark" || val === "system") return val;
  return "system";
}

function normalizeSound(raw: unknown): SoundSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SOUND_SETTINGS };
  const s = raw as { enabled?: unknown; choice?: unknown; volume?: unknown };
  let choice: AmbientSoundChoice = "gentle-rain";
  if (s.choice === "endless-rain") {
    choice = "endless-rain";
  } else if (s.choice === "heavy-rain") {
    choice = "heavy-rain";
  } else if (s.choice === "library") {
    choice = "library";
  } else if (s.choice === "gentle-rain" || s.choice === "rain") {
    // Seamlessly migrate legacy "rain" choice to "gentle-rain"
    choice = "gentle-rain";
  }
  const volume =
    typeof s.volume === "number" && Number.isFinite(s.volume)
      ? Math.min(1, Math.max(0, s.volume))
      : DEFAULT_SOUND_SETTINGS.volume;
  return {
    enabled: Boolean(s.enabled),
    choice,
    volume,
  };
}

/**
 * Strips any legacy API key properties and normalizes raw persisted JSON safely.
 */
export function sanitizeUserData(rawInput: unknown): PersistedUserData {
  if (!rawInput || typeof rawInput !== "object") return createDefaultUserData();
  const parsed = rawInput as Partial<PersistedUserData> & {
    config?: Partial<StudyScheduleConfig> & { geminiKey?: unknown; apiKey?: unknown };
  };
  const rawCfg: Partial<StudyScheduleConfig> & { geminiKey?: unknown; apiKey?: unknown } =
    parsed.config ?? {};
  // Strip any legacy API keys — never store or sync API keys
  const { geminiKey: _g, apiKey: _a, cmdkOpen: _c, ...cleanCfg } = rawCfg;
  void _g;
  void _a;
  void _c;

  const minutesPerDay =
    typeof cleanCfg.minutesPerDay === "number"
      ? cleanCfg.minutesPerDay
      : typeof cleanCfg.hoursPerDay === "number"
      ? Math.round(cleanCfg.hoursPerDay * 60)
      : DEFAULT_CONFIG.minutesPerDay;

  return {
    updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
    config: {
      ...DEFAULT_CONFIG,
      ...cleanCfg,
      minutesPerDay,
      hoursPerDay: Number((minutesPerDay / 60).toFixed(2)),
      prioritizedWordIds: Array.isArray(cleanCfg.prioritizedWordIds)
        ? cleanCfg.prioritizedWordIds
        : [],
      theme: normalizeTheme(cleanCfg.theme),
      sound: normalizeSound(cleanCfg.sound),
    },
    unitsProgress: parsed.unitsProgress ?? {},
    wordReviews: parsed.wordReviews ?? {},
    customReviewCards: parsed.customReviewCards ?? {},
    sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : [],
    activityDates: Array.isArray(parsed.activityDates) ? parsed.activityDates : [],
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    marginNotes: Array.isArray(parsed.marginNotes) ? parsed.marginNotes : [],
    journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
    mockTestScores: Array.isArray(parsed.mockTestScores) ? parsed.mockTestScores : [],
  };
}

export function isUserDataEmpty(data: PersistedUserData): boolean {
  return (
    !data.config.onboardingCompleted &&
    !data.config.name.trim() &&
    Object.keys(data.unitsProgress).length === 0 &&
    Object.keys(data.wordReviews).length === 0 &&
    Object.keys(data.customReviewCards).length === 0 &&
    data.sessionLogs.length === 0 &&
    data.activityDates.length === 0 &&
    data.highlights.length === 0 &&
    data.marginNotes.length === 0 &&
    data.journalEntries.length === 0 &&
    data.mockTestScores.length === 0
  );
}

function mergeById<T extends { id: string; updatedAt?: number; createdAt?: number }>(
  localItems: T[],
  cloudItems: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of cloudItems) {
    map.set(item.id, item);
  }
  for (const item of localItems) {
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const localTs = item.updatedAt ?? item.createdAt ?? 0;
      const cloudTs = existing.updatedAt ?? existing.createdAt ?? 0;
      if (localTs > cloudTs) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0)
  );
}

function countDrillAnswers(u: UnitProgressState): number {
  const d = u.drillAnswers;
  return (
    Object.keys(d.exA).length +
    Object.keys(d.exB).length +
    Object.keys(d.exC).length +
    Object.values(d.exD).filter((v) => v.trim().length > 0).length
  );
}

/**
 * Safely merges local guest data with cloud account data on first sign-in.
 * Guarantees cloud data is NEVER overwritten by empty or older local data.
 */
export function mergeLocalAndCloudData(
  localRaw: PersistedUserData,
  cloudRaw: PersistedUserData | null
): PersistedUserData {
  const local = sanitizeUserData(localRaw);
  if (!cloudRaw) return local;
  const cloud = sanitizeUserData(cloudRaw);

  if (isUserDataEmpty(local)) return cloud;
  if (isUserDataEmpty(cloud)) return local;

  const localNewer = local.updatedAt > cloud.updatedAt;

  // Config: prefer newer side, never overwrite non-empty cloud profile with empty guest defaults
  const baseCfg = localNewer ? { ...cloud.config, ...local.config } : { ...local.config, ...cloud.config };
  const mergedConfig: Omit<StudyScheduleConfig, "cmdkOpen"> = {
    ...baseCfg,
    name: localNewer ? local.config.name.trim() || cloud.config.name : cloud.config.name.trim() || local.config.name,
    onboardingCompleted: cloud.config.onboardingCompleted || local.config.onboardingCompleted,
    prioritizedWordIds: Array.from(
      new Set([...cloud.config.prioritizedWordIds, ...local.config.prioritizedWordIds])
    ),
  };

  // Units progress: merge per unit without dropping completed steps or non-empty drafts
  const unitIds = new Set<number>([
    ...Object.keys(cloud.unitsProgress).map(Number),
    ...Object.keys(local.unitsProgress).map(Number),
  ]);
  const mergedUnits: Record<number, UnitProgressState> = {};
  for (const uid of unitIds) {
    const c = cloud.unitsProgress[uid] ?? createEmptyUnitProgress();
    const l = local.unitsProgress[uid] ?? createEmptyUnitProgress();
    const preferLocalDrills =
      (l.drillAnswers.graded && !c.drillAnswers.graded) ||
      (l.drillAnswers.graded === c.drillAnswers.graded &&
        countDrillAnswers(l) > countDrillAnswers(c));
    mergedUnits[uid] = {
      completedParts: Array.from(new Set([...c.completedParts, ...l.completedParts])),
      drillAnswers: preferLocalDrills ? l.drillAnswers : c.drillAnswers,
      summaryDraft:
        l.summaryDraft.trim().length > c.summaryDraft.trim().length
          ? l.summaryDraft
          : c.summaryDraft || l.summaryDraft,
      essayDraft:
        l.essayDraft.trim().length > c.essayDraft.trim().length
          ? l.essayDraft
          : c.essayDraft || l.essayDraft,
      speakingPracticed: c.speakingPracticed || l.speakingPracticed,
    };
  }

  // Word reviews: per wordId keep the fresher review timestamp (or higher reps)
  const mergedReviews: Record<string, WordReviewRecord> = { ...cloud.wordReviews };
  for (const [wid, lRec] of Object.entries(local.wordReviews)) {
    const cRec = mergedReviews[wid];
    if (
      !cRec ||
      lRec.lastReviewedAt > cRec.lastReviewedAt ||
      (lRec.lastReviewedAt === cRec.lastReviewedAt && lRec.reps > cRec.reps)
    ) {
      mergedReviews[wid] = lRec;
    }
  }

  // Custom review cards: union by id
  const mergedCustomCards: Record<string, CustomReviewCard> = {
    ...local.customReviewCards,
    ...cloud.customReviewCards,
  };

  // Session logs: union by id, sorted newest first
  const sessionMap = new Map<string, SessionLogEntry>();
  for (const s of cloud.sessionLogs) sessionMap.set(s.id, s);
  for (const s of local.sessionLogs) {
    const existing = sessionMap.get(s.id);
    if (!existing || s.endedAt > existing.endedAt) sessionMap.set(s.id, s);
  }
  const mergedSessions = Array.from(sessionMap.values())
    .sort((a, b) => b.endedAt - a.endedAt)
    .slice(0, 200);

  return {
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt, Date.now()),
    config: mergedConfig,
    unitsProgress: mergedUnits,
    wordReviews: mergedReviews,
    customReviewCards: mergedCustomCards,
    sessionLogs: mergedSessions,
    activityDates: Array.from(new Set([...cloud.activityDates, ...local.activityDates])).sort(),
    highlights: mergeById(local.highlights, cloud.highlights),
    marginNotes: mergeById(local.marginNotes, cloud.marginNotes),
    journalEntries: mergeById(local.journalEntries, cloud.journalEntries),
    mockTestScores: mergeById(local.mockTestScores, cloud.mockTestScores),
  };
}

export const localStudyRepository: StudyRepository = {
  readUserData(): PersistedUserData {
    if (typeof window === "undefined") return createDefaultUserData();
    try {
      const raw = window.localStorage.getItem(USER_DATA_STORAGE_KEY);
      if (!raw) return createDefaultUserData();
      return sanitizeUserData(JSON.parse(raw));
    } catch {
      return createDefaultUserData();
    }
  },

  writeUserData(data: PersistedUserData): void {
    if (typeof window === "undefined") return;
    try {
      const clean = sanitizeUserData(data);
      window.localStorage.setItem(USER_DATA_STORAGE_KEY, JSON.stringify(clean));
      window.localStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, clean.config.theme);
    } catch {
      // ignore storage quota/privacy errors
    }
  },

  clearUserData(): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(USER_DATA_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  },

  readActiveSession(): PersistedSessionState | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedSessionState;
      if (
        parsed &&
        (parsed.phase === "intro" || parsed.phase === "active" || parsed.phase === "summary")
      ) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  writeActiveSession(state: PersistedSessionState): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  },

  clearActiveSession(): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  },
};

// ============================================================================
// SUPABASE CLOUD REPOSITORY (Synced cleanly via storage-repository.ts)
// ============================================================================

export async function fetchCloudUserData(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: PersistedUserData | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from("user_study_state")
      .select("payload, client_updated_at")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { data: null, error: error.message };
    }
    if (!data || !data.payload) {
      return { data: null, error: null };
    }
    const parsed = sanitizeUserData({
      ...(data.payload as Record<string, unknown>),
      updatedAt: Number(data.client_updated_at ?? 0),
    });
    return { data: parsed, error: null };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : "Cloud fetch failed" };
  }
}

export async function saveCloudUserData(
  supabase: SupabaseClient,
  userId: string,
  rawData: PersistedUserData
): Promise<{ ok: boolean; error: string | null }> {
  try {
    const clean = sanitizeUserData(rawData);
    const updatedAt = clean.updatedAt || Date.now();

    const { error: stateErr } = await supabase.from("user_study_state").upsert(
      {
        user_id: userId,
        payload: { ...clean, updatedAt },
        client_updated_at: updatedAt,
      },
      { onConflict: "user_id" }
    );
    if (stateErr) {
      return { ok: false, error: stateErr.message };
    }

    const { error: profileErr } = await supabase.from("profiles").upsert(
      {
        user_id: userId,
        display_name: clean.config.name,
        target_band: clean.config.targetBand,
        exam_date: clean.config.examDate || null,
      },
      { onConflict: "user_id" }
    );
    if (profileErr) {
      return { ok: false, error: profileErr.message };
    }

    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Cloud save failed" };
  }
}

export async function deleteCloudAccount(
  supabase: SupabaseClient
): Promise<{ ok: boolean; error: string | null }> {
  try {
    const { error } = await supabase.rpc("delete_my_account");
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Account deletion failed" };
  }
}

export function createSafeExportPayload(data: PersistedUserData): Record<string, unknown> {
  const clean = sanitizeUserData(data);
  return {
    exportedAt: new Date().toISOString(),
    config: clean.config,
    unitsProgress: clean.unitsProgress,
    wordReviews: clean.wordReviews,
    customReviewCards: clean.customReviewCards,
    sessionLogs: clean.sessionLogs,
    activityDates: clean.activityDates,
    highlights: clean.highlights,
    marginNotes: clean.marginNotes,
    journalEntries: clean.journalEntries,
    mockTestScores: clean.mockTestScores,
  };
}

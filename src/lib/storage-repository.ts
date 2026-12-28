import {
  CurrentLevelOption,
  SessionLogEntry,
  UnitProgressState,
  WeakestSkillOption,
  WordReviewRecord,
} from "./study-metrics";
import { UnitPartId } from "./unit-parts-data";

export type ThemePreference = "system" | "light" | "dark";
export type HighlightColor = "amber" | "sage" | "sky";
export type AmbientSoundChoice = "rain" | "library";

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
  geminiKey: string;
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

/**
 * Single data repository interface.
 * Backed by localStorage today; swap implementation to Supabase later without touching UI components.
 */
export interface StudyRepository {
  readUserData: () => PersistedUserData;
  writeUserData: (data: PersistedUserData) => void;
  readActiveSession: () => PersistedSessionState | null;
  writeActiveSession: (state: PersistedSessionState) => void;
  clearActiveSession: () => void;
}

export const USER_DATA_STORAGE_KEY = "tomeband_user_data_v1";
export const ACTIVE_SESSION_STORAGE_KEY = "tomeband_active_session_v2";
export const THEME_PREFERENCE_STORAGE_KEY = "tomeband_theme_v1";

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: false,
  choice: "rain",
  volume: 0.35,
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
  geminiKey: "",
  prioritizedWordIds: [],
  theme: "system",
  sound: { ...DEFAULT_SOUND_SETTINGS },
};

export function createDefaultUserData(): PersistedUserData {
  return {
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
  const s = raw as Partial<SoundSettings>;
  const choice: AmbientSoundChoice = s.choice === "library" ? "library" : "rain";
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

export const localStudyRepository: StudyRepository = {
  readUserData(): PersistedUserData {
    if (typeof window === "undefined") return createDefaultUserData();
    try {
      const raw = window.localStorage.getItem(USER_DATA_STORAGE_KEY);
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
          theme: normalizeTheme(rawCfg.theme),
          sound: normalizeSound(rawCfg.sound),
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
    } catch {
      return createDefaultUserData();
    }
  },

  writeUserData(data: PersistedUserData): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(USER_DATA_STORAGE_KEY, JSON.stringify(data));
      window.localStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, data.config.theme);
    } catch {
      // ignore storage quota/privacy errors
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

export function createSafeExportPayload(data: PersistedUserData): Record<string, unknown> {
  // Explicitly strip all API keys before exporting
  const { geminiKey: _omittedKey, ...safeConfig } = data.config;
  void _omittedKey;
  return {
    exportedAt: new Date().toISOString(),
    config: safeConfig,
    unitsProgress: data.unitsProgress,
    wordReviews: data.wordReviews,
    customReviewCards: data.customReviewCards,
    sessionLogs: data.sessionLogs,
    activityDates: data.activityDates,
    highlights: data.highlights,
    marginNotes: data.marginNotes,
    journalEntries: data.journalEntries,
    mockTestScores: data.mockTestScores,
  };
}

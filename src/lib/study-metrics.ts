import { ALL_30_UNITS_META, getUnitVocab, UnitMetadata } from "./units-data";
import { UNIT_PARTS, UnitPartId } from "./unit-parts-data";
import { DailyStudyRow, WeakWordRow } from "./analytics-data";

export type CurrentLevelOption =
  | "Band 5.0 or below"
  | "Band 5.5"
  | "Band 6.0"
  | "Band 6.5"
  | "Band 7.0+";

export type WeakestSkillOption = "Vocabulary" | "Reading" | "Writing" | "Speaking";

export interface DrillAnswersState {
  exA: Record<string, string>;
  exB: Record<string, string>;
  exC: Record<string, string>;
  exD: Record<string, string>;
  graded: boolean;
  score: number | null;
  total: number;
}

export interface UnitProgressState {
  completedParts: UnitPartId[];
  drillAnswers: DrillAnswersState;
  summaryDraft: string;
  essayDraft: string;
  speakingPracticed: boolean;
}

export interface WordReviewRecord {
  wordId: string;
  unitId: number;
  intervalDays: number;
  ease: number;
  reps: number;
  lastReviewedAt: number;
  nextDueAt: number;
  status: "Weak" | "Reviewing" | "Mastered";
  misses: number;
}

export interface SessionLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: number;
  endedAt: number;
  durationSec: number;
  unitId: number;
  unitCode: string;
  unitTitle: string;
  timerMode: "countup" | "countdown";
  completedTaskIds: string[];
  completedTaskTitles: string[];
}

export interface UnitComputedRecord extends UnitMetadata {
  locked: boolean;
  partsDone: number;
  completedParts: UnitPartId[];
  wordsMastered: number;
  masteryPct: number;
  drillAccuracy: number | null;
  essayWordCount: number;
  essayDone: boolean;
  speakingDone: boolean;
}

export interface StudyTaskItem {
  id: string;
  partId: UnitPartId;
  time: string;
  minutes: number;
  title: string;
  tag: string;
  href: string;
  done: boolean;
}

export interface PlanFeasibility {
  minutesPerUnit: number;
  weeklyMinutes: number;
  studyDaysBeforeExam: number;
  totalHoursBeforeExam: number;
  unitsPerWeekExact: number;
  unitsThatFit: number;
  all30Fit: boolean;
  weeksNeededFor30: number;
  honestSummary: string;
  warningMessage: string | null;
}

export interface StreakCalendarDay {
  dateIso: string;
  dayOfMonth: number;
  weekdayShort: string;
  studied: boolean;
  frozen: boolean;
  isToday: boolean;
  minutes: number;
  stepsCount: number;
}

export interface DerivedStudyMetrics {
  currentWeek: number;
  totalWeeks: number;
  todayIndex: number; // 0=Mon..6=Sun
  todayName: string;
  todayDateIso: string;
  streakDays: number;
  frozenDates: string[];
  streakCalendar: StreakCalendarDay[];
  examDate: string;
  daysToExam: number;
  plan: PlanFeasibility;
  // Units & Words
  units: UnitComputedRecord[];
  activeUnit: UnitComputedRecord;
  nextUnit: UnitComputedRecord;
  totalUnits: number;
  completedUnits: number;
  masteredWords: number;
  totalBookWords: number;
  masteredWordsPct: string;
  // Weekly progress
  weeklyUnitsDone: number;
  weeklyUnitsDoneFormatted: string;
  weeklyTargetUnits: number;
  weeklyTargetUnitsFormatted: string;
  weeklyProgressPct: number;
  // Review Cards
  reviewedToday: number;
  dueCardsToday: number;
  dueWordIds: string[];
  // Scores & Study Time
  drillAvg: number | null;
  totalStudySeconds: number;
  totalStudyHoursFormatted: string;
  dailyStudyRows: DailyStudyRow[];
  weakWords: WeakWordRow[];
  // Today's dynamically scheduled parts matching daily study minutes
  dailyStudyMinutes: number;
  scheduledPartIds: UnitPartId[];
  todayTasks: StudyTaskItem[];
}

export const MINUTES_PER_UNIT = 120; // ~2 hours across all 8 steps of a unit

export function getLocalDateIso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createEmptyUnitProgress(): UnitProgressState {
  return {
    completedParts: [],
    drillAnswers: {
      exA: {},
      exB: {},
      exC: {},
      exD: { d1: "", d2: "", d3: "" },
      graded: false,
      score: null,
      total: 12,
    },
    summaryDraft: "",
    essayDraft: "",
    speakingPracticed: false,
  };
}

export function computeDaysToExam(examDateIso: string, now: Date = new Date()): number {
  const parts = examDateIso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const [y, m, d] = parts;
  const targetUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((targetUtc - todayUtc) / 86_400_000));
}

export function calculateStudyPlan(
  examDate: string,
  daysPerWeek: number,
  minutesPerDay: number,
  totalUnits: number = 30,
  now: Date = new Date()
): PlanFeasibility {
  const safeDays = Math.max(1, Math.min(7, daysPerWeek));
  const safeMinutes = Math.max(10, minutesPerDay);
  const daysToExam = computeDaysToExam(examDate, now);
  const weeksToExam = daysToExam / 7;
  const studyDaysBeforeExam = Math.floor(weeksToExam * safeDays);
  const weeklyMinutes = safeDays * safeMinutes;
  const totalMinutesBeforeExam = studyDaysBeforeExam * safeMinutes;
  const totalHoursBeforeExam = Number((totalMinutesBeforeExam / 60).toFixed(1));
  const unitsPerWeekExact = Number((weeklyMinutes / MINUTES_PER_UNIT).toFixed(1));
  const unitsThatFit = Math.min(totalUnits, Math.floor(totalMinutesBeforeExam / MINUTES_PER_UNIT));
  const all30Fit = unitsThatFit >= totalUnits;
  const weeksNeededFor30 = Math.max(1, Math.ceil((totalUnits * MINUTES_PER_UNIT) / weeklyMinutes));

  const honestSummary = all30Fit
    ? `All ${totalUnits} units fit before your exam — about ${weeksNeededFor30} weeks at ${safeDays} days × ${safeMinutes} min/day (${unitsPerWeekExact} units/week).`
    : `At ${safeDays} days × ${safeMinutes} min/day before ${examDate}, you have about ${totalHoursBeforeExam} hours (${unitsThatFit} of ${totalUnits} units fit).`;

  const warningMessage = all30Fit
    ? null
    : `All ${totalUnits} units will not fit before ${examDate} at ${safeDays} days × ${safeMinutes} min/day. You have time for about ${unitsThatFit} unit${unitsThatFit === 1 ? "" : "s"} (~${totalHoursBeforeExam}h total). Add more daily time, choose a later exam date, or focus on your highest-priority topics.`;

  return {
    minutesPerUnit: MINUTES_PER_UNIT,
    weeklyMinutes,
    studyDaysBeforeExam,
    totalHoursBeforeExam,
    unitsPerWeekExact,
    unitsThatFit,
    all30Fit,
    weeksNeededFor30,
    honestSummary,
    warningMessage,
  };
}

function computeStreakWithFreeze(
  studiedDates: string[],
  streakFreezeEnabled: boolean,
  now: Date
): { streakDays: number; frozenDates: string[] } {
  if (studiedDates.length === 0) return { streakDays: 0, frozenDates: [] };
  const dateSet = new Set(studiedDates);
  const frozenDates: string[] = [];
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = getLocalDateIso(cursor);

  // If user has not studied today yet, start checking from yesterday without breaking streak
  if (!dateSet.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streakDays = 0;
  let daysSinceLastFreeze = 7;

  for (let i = 0; i < 365; i++) {
    const iso = getLocalDateIso(cursor);
    if (dateSet.has(iso)) {
      streakDays += 1;
      daysSinceLastFreeze += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    // Bridge 1 missed day per 7-day window if streakFreeze is enabled AND there is an earlier studied day
    const prevDay = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
    const prevIso = getLocalDateIso(prevDay);
    if (streakFreezeEnabled && daysSinceLastFreeze >= 7 && dateSet.has(prevIso)) {
      frozenDates.push(iso);
      daysSinceLastFreeze = 0;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    break;
  }

  return { streakDays, frozenDates };
}

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function deriveStudyMetrics(
  input: {
    examDate: string;
    daysPerWeek: number;
    minutesPerDay: number;
    streakFreeze?: boolean;
    unitsProgress: Record<number, UnitProgressState>;
    wordReviews: Record<string, WordReviewRecord>;
    sessionLogs: SessionLogEntry[];
    activityDates: string[];
  },
  now: Date = new Date()
): DerivedStudyMetrics {
  const nowMs = now.getTime();
  const todayDateIso = getLocalDateIso(now);
  const todayIndex = (now.getDay() + 6) % 7;
  const todayName = WEEKDAY_NAMES[todayIndex];

  const totalUnits = ALL_30_UNITS_META.length;
  const dailyStudyMinutes = Math.max(10, Math.round(input.minutesPerDay));
  const hoursPerDay = dailyStudyMinutes / 60;
  const plan = calculateStudyPlan(input.examDate, input.daysPerWeek, dailyStudyMinutes, totalUnits, now);

  const weeklyTargetUnits = Math.max(0.5, plan.unitsPerWeekExact);
  const weeklyTargetUnitsFormatted = weeklyTargetUnits.toFixed(1);
  const totalWeeks = plan.weeksNeededFor30;

  // Build real computed unit records
  const units: UnitComputedRecord[] = [];
  for (let idx = 0; idx < ALL_30_UNITS_META.length; idx++) {
    const meta = ALL_30_UNITS_META[idx];
    const progress = input.unitsProgress[meta.id] ?? createEmptyUnitProgress();
    const partsDone = progress.completedParts.length;
    const locked = false;

    const wordsMastered = Object.values(input.wordReviews).filter(
      (r) => r.unitId === meta.id && r.status === "Mastered"
    ).length;

    const drillAccuracy =
      progress.drillAnswers.graded && progress.drillAnswers.score !== null
        ? Math.round((progress.drillAnswers.score / progress.drillAnswers.total) * 100)
        : null;

    const essayWordCount = progress.essayDraft.trim().split(/\s+/).filter(Boolean).length;
    const masteryPct = Math.round((partsDone / 8) * 100);

    units.push({
      ...meta,
      locked,
      partsDone,
      completedParts: progress.completedParts,
      wordsMastered,
      masteryPct,
      drillAccuracy,
      essayWordCount,
      essayDone: progress.completedParts.includes("p6"),
      speakingDone: progress.completedParts.includes("p8"),
    });
  }

  const completedUnits = units.filter((u) => u.partsDone >= 8).length;
  const currentWeek = Math.min(totalWeeks, Math.floor(completedUnits / Math.max(1, weeklyTargetUnits)) + 1);
  const activeUnit = units.find((u) => u.hasFullContent && u.partsDone < 8) ?? units[0];
  const nextUnit = units[Math.min(units.length - 1, activeUnit.id)] ?? units[1];

  const weeklyUnitsDone = units.reduce((sum, u) => sum + u.partsDone / 8, 0);
  const weeklyUnitsDoneFormatted = weeklyUnitsDone.toFixed(1);
  const weeklyProgressPct = Math.min(100, Math.round((weeklyUnitsDone / weeklyTargetUnits) * 100));

  const masteredWords = units.reduce((sum, u) => sum + u.wordsMastered, 0);
  const totalBookWords = units.reduce((sum, u) => sum + u.totalWords, 0);
  const masteredWordsPct =
    totalBookWords > 0 ? ((masteredWords / totalBookWords) * 100).toFixed(1) : "0.0";

  const allReviews = Object.values(input.wordReviews);
  const reviewedToday = allReviews.filter(
    (r) => getLocalDateIso(new Date(r.lastReviewedAt)) === todayDateIso
  ).length;
  const dueWordIds = allReviews
    .filter((r) => r.nextDueAt <= nowMs)
    .sort((a, b) => a.nextDueAt - b.nextDueAt)
    .map((r) => r.wordId);
  const dueCardsToday = dueWordIds.length;

  // A day counts toward the streak after finishing at least one step or logged activity
  const combinedDates = [
    ...input.activityDates,
    ...input.sessionLogs.filter((s) => s.completedTaskIds.length > 0).map((s) => s.date),
  ];
  const studiedDateSet = new Set(combinedDates);
  const { streakDays, frozenDates } = computeStreakWithFreeze(
    Array.from(studiedDateSet),
    Boolean(input.streakFreeze),
    now
  );
  const frozenSet = new Set(frozenDates);

  // Build 35-day (5-week) Mon-Sun streak calendar ending on the Sunday of the current week
  const endOfThisWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + (6 - todayIndex)
  );
  const streakCalendar: StreakCalendarDay[] = [];
  for (let offset = 34; offset >= 0; offset--) {
    const d = new Date(
      endOfThisWeek.getFullYear(),
      endOfThisWeek.getMonth(),
      endOfThisWeek.getDate() - offset
    );
    const iso = getLocalDateIso(d);
    const logsForDay = input.sessionLogs.filter((s) => s.date === iso);
    const sec = logsForDay.reduce((sum, s) => sum + s.durationSec, 0);
    const stepsCount = logsForDay.reduce((sum, s) => sum + s.completedTaskIds.length, 0);
    streakCalendar.push({
      dateIso: iso,
      dayOfMonth: d.getDate(),
      weekdayShort: WEEKDAY_SHORT[(d.getDay() + 6) % 7],
      studied: studiedDateSet.has(iso),
      frozen: frozenSet.has(iso),
      isToday: iso === todayDateIso,
      minutes: Math.round(sec / 60),
      stepsCount,
    });
  }

  const gradedUnits = units.filter((u) => u.drillAccuracy !== null);
  const drillAvg =
    gradedUnits.length > 0
      ? Math.round(
          gradedUnits.reduce((sum, u) => sum + (u.drillAccuracy ?? 0), 0) / gradedUnits.length
        )
      : null;

  const totalStudySeconds = input.sessionLogs.reduce((sum, s) => sum + s.durationSec, 0);
  const totalStudyHoursFormatted = (totalStudySeconds / 3600).toFixed(1);

  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIndex);
  const dailyStudyRows: DailyStudyRow[] = WEEKDAY_SHORT.map((day, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const iso = getLocalDateIso(d);
    const sec = input.sessionLogs
      .filter((s) => s.date === iso)
      .reduce((sum, s) => sum + s.durationSec, 0);
    return {
      day,
      date: iso,
      hours: Number((sec / 3600).toFixed(2)),
      goal: hoursPerDay,
    };
  });

  const weakWords: WeakWordRow[] = allReviews
    .filter((r) => r.status === "Weak" || r.misses > 0)
    .map((r) => {
      const unitVocab = getUnitVocab(r.unitId);
      const vocab = unitVocab.find((v) => v.id === r.wordId);
      const u = units.find((x) => x.id === r.unitId) ?? units[0];
      return {
        id: r.wordId,
        word: vocab?.word ?? r.wordId,
        unitId: u.id,
        unitCode: u.code,
        unitTitle: u.title,
        unitGroup: u.group,
        skill: "Vocab",
        missedIn: r.misses > 0 ? "Flashcard / Drill review" : "Needs review",
        errorCount: Math.max(1, r.misses),
        interval: r.intervalDays === 0 ? "10m" : `${r.intervalDays}d`,
        warning: vocab?.warning ?? u.warningBody,
      };
    });

  // Allocate exact minutes matching the user's daily study time across upcoming incomplete parts
  const incompleteParts = UNIT_PARTS.filter((p) => !activeUnit.completedParts.includes(p.id));
  const pool = incompleteParts.length > 0 ? incompleteParts : UNIT_PARTS.slice(-2);

  const selectedParts: typeof UNIT_PARTS = [];
  let naturalSum = 0;
  for (const part of pool) {
    if (selectedParts.length === 0) {
      selectedParts.push(part);
      naturalSum += part.minutes;
      continue;
    }
    if (selectedParts.length >= 4) break;
    const diffWithout = Math.abs(dailyStudyMinutes - naturalSum);
    const diffWith = Math.abs(dailyStudyMinutes - (naturalSum + part.minutes));
    if (diffWith <= diffWithout) {
      selectedParts.push(part);
      naturalSum += part.minutes;
    } else {
      break;
    }
  }

  const totalWeight = selectedParts.reduce((s, p) => s + p.minutes, 0) || 1;
  const allocatedMinutes = selectedParts.map((p) =>
    Math.max(5, Math.round((p.minutes / totalWeight) * dailyStudyMinutes))
  );
  const diff = dailyStudyMinutes - allocatedMinutes.reduce((s, m) => s + m, 0);
  if (allocatedMinutes.length > 0 && diff !== 0) {
    let maxIdx = 0;
    for (let i = 1; i < allocatedMinutes.length; i++) {
      if (allocatedMinutes[i] > allocatedMinutes[maxIdx]) maxIdx = i;
    }
    allocatedMinutes[maxIdx] = Math.max(1, allocatedMinutes[maxIdx] + diff);
  }

  const scheduledPartIds = selectedParts.map((p) => p.id);

  const todayTasks: StudyTaskItem[] = selectedParts.map((part, idx) => {
    const mins = allocatedMinutes[idx] ?? part.minutes;
    return {
      id: `${activeUnit.code}-${part.id}`,
      partId: part.id,
      time: `${mins} min`,
      minutes: mins,
      title: part.title,
      tag: `Step ${UNIT_PARTS.findIndex((x) => x.id === part.id) + 1}`,
      href: `/units/${activeUnit.id}`,
      done: activeUnit.completedParts.includes(part.id),
    };
  });

  return {
    currentWeek,
    totalWeeks,
    todayIndex,
    todayName,
    todayDateIso,
    streakDays,
    frozenDates,
    streakCalendar,
    examDate: input.examDate,
    daysToExam: computeDaysToExam(input.examDate, now),
    plan,
    units,
    activeUnit,
    nextUnit,
    totalUnits,
    completedUnits,
    masteredWords,
    totalBookWords,
    masteredWordsPct,
    weeklyUnitsDone,
    weeklyUnitsDoneFormatted,
    weeklyTargetUnits,
    weeklyTargetUnitsFormatted,
    weeklyProgressPct,
    reviewedToday,
    dueCardsToday,
    dueWordIds,
    drillAvg,
    totalStudySeconds,
    totalStudyHoursFormatted,
    dailyStudyRows,
    weakWords,
    dailyStudyMinutes,
    scheduledPartIds,
    todayTasks,
  };
}

import { ALL_30_UNITS_META, UNIT_1_VOCAB, UnitMetadata } from "./units-data";
import { UNIT_PARTS, UnitPartId } from "./unit-parts-data";
import { DailyStudyRow, WeakWordRow } from "./analytics-data";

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

export interface DerivedStudyMetrics {
  currentWeek: number;
  totalWeeks: number;
  todayIndex: number; // 0=Mon..6=Sun (real local day of week)
  todayName: string;
  todayDateIso: string;
  streakDays: number;
  examDate: string;
  daysToExam: number;
  // Units & Words (all derived from real user actions)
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
  weeklyProgressPct: number;
  // Review Cards (derived strictly from real word reviews)
  reviewedToday: number;
  dueCardsToday: number;
  dueWordIds: string[];
  // Scores & Study Time (derived strictly from real drills & sessions)
  drillAvg: number | null;
  totalStudySeconds: number;
  totalStudyHoursFormatted: string;
  dailyStudyRows: DailyStudyRow[];
  weakWords: WeakWordRow[];
  // Today's dynamically scheduled parts for active unit (minutes always sum to daily study time)
  dailyStudyMinutes: number;
  scheduledPartIds: UnitPartId[];
  todayTasks: StudyTaskItem[];
}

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

function computeStreakDays(activityDates: string[], now: Date): number {
  if (activityDates.length === 0) return 0;
  const dateSet = new Set(activityDates);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // If no activity yet today, check if streak is alive through yesterday
  if (!dateSet.has(getLocalDateIso(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(getLocalDateIso(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (dateSet.has(getLocalDateIso(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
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
    unitsPerWeek: 1 | 2;
    hoursPerDay: number;
    unitsProgress: Record<number, UnitProgressState>;
    wordReviews: Record<string, WordReviewRecord>;
    sessionLogs: SessionLogEntry[];
    activityDates: string[];
  },
  now: Date = new Date()
): DerivedStudyMetrics {
  const nowMs = now.getTime();
  const todayDateIso = getLocalDateIso(now);
  // JS getDay(): 0=Sun..6=Sat -> convert to 0=Mon..6=Sun
  const todayIndex = (now.getDay() + 6) % 7;
  const todayName = WEEKDAY_NAMES[todayIndex];

  const totalUnits = ALL_30_UNITS_META.length;
  const totalWeeks = Math.ceil(totalUnits / input.unitsPerWeek);

  // Build real computed unit records
  const units: UnitComputedRecord[] = [];
  for (let idx = 0; idx < ALL_30_UNITS_META.length; idx++) {
    const meta = ALL_30_UNITS_META[idx];
    const progress = input.unitsProgress[meta.id] ?? createEmptyUnitProgress();
    const partsDone = progress.completedParts.length;
    const prevDone = idx === 0 ? true : units[idx - 1].partsDone >= 8;
    const locked = idx > 0 && (!meta.hasFullContent || !prevDone);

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
  const currentWeek = Math.min(totalWeeks, Math.floor(completedUnits / input.unitsPerWeek) + 1);
  const weekStartIdx = (currentWeek - 1) * input.unitsPerWeek;
  const weekUnits = units.slice(weekStartIdx, weekStartIdx + input.unitsPerWeek);

  const activeUnit = units.find((u) => u.hasFullContent && u.partsDone < 8) ?? units[0];
  const nextUnit = units[Math.min(units.length - 1, activeUnit.id)] ?? units[1];

  const weeklyUnitsDone = weekUnits.reduce((sum, u) => sum + u.partsDone / 8, 0);
  const weeklyUnitsDoneFormatted = weeklyUnitsDone.toFixed(1);
  const weeklyTargetUnits = input.unitsPerWeek;
  const weeklyProgressPct = Math.round((weeklyUnitsDone / weeklyTargetUnits) * 100);

  const masteredWords = units.reduce((sum, u) => sum + u.wordsMastered, 0);
  const totalBookWords = units.reduce((sum, u) => sum + u.totalWords, 0);
  const masteredWordsPct =
    totalBookWords > 0 ? ((masteredWords / totalBookWords) * 100).toFixed(1) : "0.0";

  // Real review cards
  const allReviews = Object.values(input.wordReviews);
  const reviewedToday = allReviews.filter(
    (r) => getLocalDateIso(new Date(r.lastReviewedAt)) === todayDateIso
  ).length;
  const dueWordIds = allReviews
    .filter((r) => r.nextDueAt <= nowMs)
    .sort((a, b) => a.nextDueAt - b.nextDueAt)
    .map((r) => r.wordId);
  const dueCardsToday = dueWordIds.length;

  // Real streak from actual activity dates (sessions, reviews, completed parts)
  const combinedDates = [
    ...input.activityDates,
    ...input.sessionLogs.map((s) => s.date),
    ...allReviews.map((r) => getLocalDateIso(new Date(r.lastReviewedAt))),
  ];
  const streakDays = computeStreakDays(combinedDates, now);

  // Real graded drill average
  const gradedUnits = units.filter((u) => u.drillAccuracy !== null);
  const drillAvg =
    gradedUnits.length > 0
      ? Math.round(
          gradedUnits.reduce((sum, u) => sum + (u.drillAccuracy ?? 0), 0) / gradedUnits.length
        )
      : null;

  // Real study hours from sessionLogs
  const totalStudySeconds = input.sessionLogs.reduce((sum, s) => sum + s.durationSec, 0);
  const totalStudyHoursFormatted = (totalStudySeconds / 3600).toFixed(1);

  // Build Mon–Sun real study hours for current week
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
      goal: input.hoursPerDay,
    };
  });

  // Real weak words (only words rated Weak or missed in reviews/drills)
  const vocabById = new Map(UNIT_1_VOCAB.map((v) => [v.id, v]));
  const weakWords: WeakWordRow[] = allReviews
    .filter((r) => r.status === "Weak" || r.misses > 0)
    .map((r) => {
      const vocab = vocabById.get(r.wordId);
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

  // Pick upcoming incomplete parts and allocate exact minutes matching the user's daily study time
  const dailyStudyMinutes = Math.max(10, Math.round(input.hoursPerDay * 60));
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
      title: `${part.title}`,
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
    examDate: input.examDate,
    daysToExam: computeDaysToExam(input.examDate, now),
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

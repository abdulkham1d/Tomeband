export type TimeRangeFilter = "7D" | "30D" | "15W" | "ALL";
export type UnitRangeFilter = "ALL" | "Units 1–10" | "Units 11–20" | "Units 21–30";
export type SkillFilter = "ALL" | "Vocab" | "Reading" | "Writing" | "Speaking";

export interface VelocityPoint {
  week: string;
  unitsCompleted: number;
  targetPace: number;
  essayBand: number;
  hoursLogged: number;
  range: "7D" | "30D" | "15W";
}

export interface CriterionScore {
  code: "TR" | "CC" | "LR" | "GRA";
  name: string;
  current: number;
  goal: number;
  skill: SkillFilter;
}

export interface DailyStudyRow {
  day: string;
  date: string;
  hours: number;
  goal: number;
}

export interface DemoDailySkillRow {
  day: string;
  vocab: number;
  reading: number;
  writing: number;
  drills: number;
  speaking: number;
  goal: number;
}

export interface RetentionPoint {
  interval: string;
  retention: number;
  baseline: number;
}

export interface WeakWordRow {
  id: string;
  word: string;
  unitId: number;
  unitCode: string;
  unitTitle: string;
  unitGroup: "Units 1–10" | "Units 11–20" | "Units 21–30";
  skill: Exclude<SkillFilter, "ALL">;
  missedIn: string;
  errorCount: number;
  interval: string;
  warning: string;
}

// Optional preview dataset — ONLY used when the user turns ON "Show demo data"
export const DEMO_WEEKLY_VELOCITY: VelocityPoint[] = [
  { week: "Wk 1", unitsCompleted: 2.0, targetPace: 2, essayBand: 6.5, hoursLogged: 5.5, range: "15W" },
  { week: "Wk 2", unitsCompleted: 2.0, targetPace: 2, essayBand: 6.5, hoursLogged: 5.8, range: "15W" },
  { week: "Wk 3", unitsCompleted: 1.5, targetPace: 2, essayBand: 7.0, hoursLogged: 4.9, range: "30D" },
  { week: "Wk 4", unitsCompleted: 2.0, targetPace: 2, essayBand: 7.0, hoursLogged: 6.2, range: "30D" },
  { week: "Wk 5", unitsCompleted: 2.5, targetPace: 2, essayBand: 7.5, hoursLogged: 6.9, range: "30D" },
  { week: "Wk 6", unitsCompleted: 2.0, targetPace: 2, essayBand: 7.5, hoursLogged: 6.0, range: "7D" },
];

export const DEMO_CRITERION_SCORES: CriterionScore[] = [
  { code: "TR", name: "Task Response", current: 7.0, goal: 7.5, skill: "Writing" },
  { code: "CC", name: "Coherence & Cohesion", current: 7.5, goal: 7.5, skill: "Writing" },
  { code: "LR", name: "Lexical Resource", current: 7.5, goal: 8.0, skill: "Vocab" },
  { code: "GRA", name: "Grammar & Accuracy", current: 6.5, goal: 7.5, skill: "Speaking" },
];

export const DEMO_DAILY_SKILL_HOURS: DemoDailySkillRow[] = [
  { day: "Mon", vocab: 0.25, reading: 0.35, writing: 0.25, drills: 0.15, speaking: 0.1, goal: 1.0 },
  { day: "Tue", vocab: 0.25, reading: 0.15, writing: 0.5, drills: 0.1, speaking: 0.15, goal: 1.0 },
  { day: "Wed", vocab: 0.25, reading: 0.1, writing: 0.15, drills: 0.35, speaking: 0.25, goal: 1.0 },
  { day: "Thu", vocab: 0.25, reading: 0.4, writing: 0.2, drills: 0.15, speaking: 0.05, goal: 1.0 },
  { day: "Fri", vocab: 0.25, reading: 0.1, writing: 0.55, drills: 0.1, speaking: 0.15, goal: 1.0 },
  { day: "Sat", vocab: 0.25, reading: 0.15, writing: 0.15, drills: 0.35, speaking: 0.3, goal: 1.0 },
  { day: "Sun", vocab: 0.2, reading: 0, writing: 0, drills: 0.1, speaking: 0, goal: 0.3 },
];

export const DEMO_RETENTION_CURVE: RetentionPoint[] = [
  { interval: "1d", retention: 96, baseline: 68 },
  { interval: "3d", retention: 93, baseline: 49 },
  { interval: "7d", retention: 91, baseline: 34 },
  { interval: "14d", retention: 88, baseline: 24 },
  { interval: "30d", retention: 85, baseline: 16 },
];

export const DEMO_UNIT_MASTERY: Record<number, { masteryPct: number; wordsMastered: number; drillAccuracy: number | null }> = {
  1: { masteryPct: 100, wordsMastered: 22, drillAccuracy: 92 },
  2: { masteryPct: 88, wordsMastered: 19, drillAccuracy: 86 },
  3: { masteryPct: 75, wordsMastered: 17, drillAccuracy: 83 },
  4: { masteryPct: 63, wordsMastered: 14, drillAccuracy: 79 },
  5: { masteryPct: 50, wordsMastered: 11, drillAccuracy: 75 },
  6: { masteryPct: 38, wordsMastered: 8, drillAccuracy: 72 },
  7: { masteryPct: 25, wordsMastered: 6, drillAccuracy: null },
  8: { masteryPct: 25, wordsMastered: 5, drillAccuracy: null },
  9: { masteryPct: 13, wordsMastered: 3, drillAccuracy: null },
  10: { masteryPct: 13, wordsMastered: 3, drillAccuracy: null },
  12: { masteryPct: 25, wordsMastered: 5, drillAccuracy: null },
  17: { masteryPct: 13, wordsMastered: 2, drillAccuracy: null },
  23: { masteryPct: 13, wordsMastered: 2, drillAccuracy: null },
  30: { masteryPct: 25, wordsMastered: 6, drillAccuracy: 80 },
};

export const DEMO_WEAK_WORDS: WeakWordRow[] = [
  { id: "demo-w1", word: "subliminal", unitId: 1, unitCode: "U01", unitTitle: "Advertising", unitGroup: "Units 1–10", skill: "Vocab", missedIn: "Step 7 · Collocation", errorCount: 4, interval: "10m", warning: "Pair with 'subliminal messaging', never use as a verb." },
  { id: "demo-w2", word: "manipulate", unitId: 1, unitCode: "U01", unitTitle: "Advertising", unitGroup: "Units 1–10", skill: "Writing", missedIn: "Step 1 · Exam note", errorCount: 3, interval: "10m", warning: "Transitive: 'manipulate consumers', never 'manipulate on'." },
  { id: "demo-w3", word: "impulse buying", unitId: 1, unitCode: "U01", unitTitle: "Advertising", unitGroup: "Units 1–10", skill: "Vocab", missedIn: "Step 7 · Gap fill", errorCount: 3, interval: "1d", warning: "Uncountable phrase: 'curb impulse buying'." },
  { id: "demo-w4", word: "fiscal strain", unitId: 2, unitCode: "U02", unitTitle: "Ageing Population", unitGroup: "Units 1–10", skill: "Reading", missedIn: "Step 2 · Context guess", errorCount: 2, interval: "1d", warning: "Do not confuse 'fiscal' (budgets) with 'physical'." },
  { id: "demo-w5", word: "economic vs economical", unitId: 5, unitCode: "U05", unitTitle: "Business & Economy", unitGroup: "Units 1–10", skill: "Writing", missedIn: "Step 6 · Writing check", errorCount: 3, interval: "10m", warning: "Economic = economy; economical = cost-saving." },
  { id: "demo-w6", word: "rote learning", unitId: 10, unitCode: "U10", unitTitle: "Education", unitGroup: "Units 1–10", skill: "Speaking", missedIn: "Step 8 · Part 3", errorCount: 2, interval: "1d", warning: "Write 'rote learning' or 'learn by rote', never 'rote study'." },
  { id: "demo-w7", word: "mitigate", unitId: 12, unitCode: "U12", unitTitle: "Environment & Animals", unitGroup: "Units 11–20", skill: "Writing", missedIn: "Step 1 · Exam note", errorCount: 2, interval: "3d", warning: "Mitigate risks or harm, never 'mitigate the environment'." },
  { id: "demo-w8", word: "disparity", unitId: 17, unitCode: "U17", unitTitle: "Globalisation & Poverty", unitGroup: "Units 11–20", skill: "Reading", missedIn: "Step 7 · Word form", errorCount: 2, interval: "1d", warning: "Use 'socioeconomic disparity' or 'widening wealth gap'." },
  { id: "demo-w9", word: "algorithmic", unitId: 23, unitCode: "U23", unitTitle: "Science & Technology", unitGroup: "Units 21–30", skill: "Speaking", missedIn: "Step 8 · Cue card", errorCount: 1, interval: "3d", warning: "Pair with 'bias', 'feeds', or 'decision-making'." },
  { id: "demo-w10", word: "staff retention", unitId: 30, unitCode: "U30", unitTitle: "Work", unitGroup: "Units 21–30", skill: "Vocab", missedIn: "Step 7 · Matching", errorCount: 2, interval: "1d", warning: "Use 'staff retention' or 'employee retention', not 'worker keeping'." },
];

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

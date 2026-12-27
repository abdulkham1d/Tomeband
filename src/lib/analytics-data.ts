export type TimeRangeFilter = "7D" | "30D" | "15W" | "ALL";
export type UnitRangeFilter = "ALL" | "Units 1–10" | "Units 11–20" | "Units 21–30";
export type SkillFilter = "ALL" | "Vocab" | "Reading" | "Writing" | "Speaking";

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

export interface DailyStudyRow {
  day: string;
  date: string;
  hours: number;
  goal: number;
}

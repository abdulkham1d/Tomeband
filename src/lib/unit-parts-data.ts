import { UNIT_01_CONTENT } from "./units/unit-01";

export type UnitPartId = "p1" | "p2" | "p3" | "p4" | "p5" | "p6" | "p7" | "p8";

export interface UnitPartMeta {
  id: UnitPartId;
  shortLabel: string;
  title: string;
  minutes: number;
  dashboardTaskId?: string;
}

export const UNIT_PARTS: UnitPartMeta[] = [
  { id: "p1", shortLabel: "P1", title: "Word List", minutes: 10 },
  { id: "p2", shortLabel: "P2", title: "Reading & Summary", minutes: 15 },
  { id: "p3", shortLabel: "P3", title: "Model Essay", minutes: 10 },
  { id: "p4", shortLabel: "P4", title: "Breakdown", minutes: 8 },
  { id: "p5", shortLabel: "P5", title: "Word Upgrades", minutes: 10 },
  { id: "p6", shortLabel: "P6", title: "Essay Studio", minutes: 35 },
  { id: "p7", shortLabel: "P7", title: "4 Drills", minutes: 20, dashboardTaskId: "t2" },
  { id: "p8", shortLabel: "P8", title: "Speaking", minutes: 15, dashboardTaskId: "t3" },
];

export const TODAY_SCHEDULED_PART_IDS: UnitPartId[] = ["p7", "p8"];

export const UNIT_1_MODEL_ESSAY = UNIT_01_CONTENT.modelEssay;
export const UNIT_1_BREAKDOWN = UNIT_01_CONTENT.breakdown;
export const UNIT_1_VOCAB_MATRIX = UNIT_01_CONTENT.vocabMatrix;
export const UNIT_1_ESSAY_STUDIO = UNIT_01_CONTENT.essayStudio;
export const UNIT_1_DRILLS = UNIT_01_CONTENT.drills;
export const UNIT_1_SPEAKING = UNIT_01_CONTENT.speaking;

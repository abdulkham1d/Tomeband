export interface VocabItem {
  id: string;
  word: string;
  pos: string;
  definition: string;
  example: string;
  collocation: string;
  warning: string;
}

export type ReadingSegment =
  | { type: "text"; text: string }
  | { type: "word"; wordId: string; displayText?: string };

export interface UnitReadingPassage {
  unitId: number;
  title: string;
  paragraphs: ReadingSegment[][];
  modelSummary: string;
}

export interface EssayParagraph {
  id: string;
  label: string;
  role: string;
  text: string;
}

export interface BreakdownRow {
  id: string;
  slot: string;
  body1: string;
  body2: string;
}

export interface VocabUpgradeRow {
  band6: string;
  band8: string;
  note: string;
}

export interface UnitDrills {
  exA: { id: string; prompt: string; options: string[]; answer: string; wordId?: string }[];
  exBWordBox: string[];
  exB: { id: string; sentence: string; answer: string; wordId?: string }[];
  exC: { id: string; sentence: string; options: string[]; answer: string; wordId?: string }[];
  exD: { id: string; sentence: string; root: string; answer: string; wordId?: string }[];
}

export interface UnitSpeaking {
  part1: string[];
  part2: {
    title: string;
    bullets: string[];
  };
  part3: string[];
  modelExcerpt: string;
  discourseStarters: string[];
}

export interface UnitFullContent {
  unitId: number;
  code: string;
  title: string;
  vocab: VocabItem[];
  reading: UnitReadingPassage;
  modelEssay: {
    prompt: string;
    wordCount: number;
    band: string;
    paragraphs: EssayParagraph[];
  };
  breakdown: BreakdownRow[];
  vocabMatrix: {
    collocations: VocabUpgradeRow[];
    usage: VocabUpgradeRow[];
    linkers: VocabUpgradeRow[];
  };
  essayStudio: {
    prompt: string;
    plan: { step: string; detail: string }[];
    targetPhrases: string[];
  };
  drills: UnitDrills;
  speaking: UnitSpeaking;
}

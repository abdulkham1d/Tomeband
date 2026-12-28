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

export interface BodySectionBreakdown {
  heading: string;
  rows: { label: string; answer: string }[];
}

export interface VocabUpgradeRow {
  band6: string;
  band8: string;
  note: string;
}

export interface UnitDrills {
  exADefinitions?: { letter: string; text: string }[];
  exA: {
    id: string;
    prompt: string;
    options: string[];
    answer: string;
    answerLetter?: string;
    wordId?: string;
  }[];
  exBWordBox: string[];
  exB: { id: string; sentence: string; answer: string; wordId?: string }[];
  exC: { id: string; sentence: string; options: string[]; answer: string; wordId?: string }[];
  exD: { id: string; sentence: string; root: string; answer: string; wordId?: string }[];
}

export interface SpeakingModelAnswer {
  questionNum: number;
  question: string;
  answer: string;
}

export interface UnitSpeaking {
  part1Topic?: string;
  part1: string[];
  part1Models?: SpeakingModelAnswer[];
  part2: {
    title: string;
    bullets: string[];
  };
  part2Model?: string;
  part3Tip?: string;
  part3: string[];
  part3Models?: SpeakingModelAnswer[];
  modelExcerpt: string;
  discourseStarters: string[];
}

export interface UnitFullContent {
  unitId: number;
  code: string;
  title: string;
  topicsCovered?: string;
  warning?: string;
  vocab: VocabItem[];
  reading: UnitReadingPassage;
  modelEssay: {
    prompt: string;
    wordCount: number;
    band: string;
    tip?: string;
    paragraphs: EssayParagraph[];
  };
  breakdown: BreakdownRow[];
  bodySections?: BodySectionBreakdown[];
  vocabMatrix: {
    collocations: VocabUpgradeRow[];
    usage: VocabUpgradeRow[];
    linkers: VocabUpgradeRow[];
  };
  essayStudio: {
    prompt: string;
    reuseTip?: string;
    plan: { step: string; detail: string }[];
    targetPhrases: string[];
  };
  drills: UnitDrills;
  speaking: UnitSpeaking;
}

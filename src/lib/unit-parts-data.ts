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

// Today is Wednesday of Week 1: P1–P6 were completed Mon–Tue; P7 & P8 are scheduled today.
export const TODAY_SCHEDULED_PART_IDS: UnitPartId[] = ["p7", "p8"];

export const UNIT_1_MODEL_ESSAY = {
  prompt: "Should advertising aimed at children be banned?",
  wordCount: 292,
  band: "Band 7.5",
  paragraphs: [
    {
      id: "intro",
      label: "Introduction",
      role: "Context & Thesis",
      text: "In recent decades, commercial promotions have become increasingly ubiquitous across children's digital media. Because young audiences cannot reliably evaluate commercial persuasion, I strongly agree that advertising aimed directly at minors should be strictly restricted.",
    },
    {
      id: "body1",
      label: "Body 1",
      role: "Cognitive Vulnerability",
      text: "First, children lack the cognitive maturity to separate entertainment from persuasive intent. Intrusive pop-ups, advergames, and repetitive jingles deliberately manipulate young viewers and exploit pester power at supermarket checkouts.",
    },
    {
      id: "body2",
      label: "Body 2",
      role: "Consumerism & Health",
      text: "Second, heavy exposure to fast-food and toy sponsorships fuels early consumerism and impulse buying. Countries with strict regulatory oversight—such as pre-9 PM broadcast bans—report lower childhood obesity without harming adult commerce.",
    },
    {
      id: "conclusion",
      label: "Conclusion",
      role: "Restated Position",
      text: "In conclusion, prohibiting child-targeted marketing shields a vulnerable target audience from manipulation while leaving informative adult advertising intact.",
    },
  ],
};

export const UNIT_1_BREAKDOWN = [
  {
    id: "claim",
    slot: "Topic Claim",
    body1: "Minors lack cognitive defences against commercial persuasion.",
    body2: "Child marketing accelerates consumerism and health risks.",
  },
  {
    id: "mechanism",
    slot: "Causal Mechanism",
    body1: "Covert product placement and jingles bypass rational scrutiny.",
    body2: "Repeated sugary-snack promotions normalise impulse buying.",
  },
  {
    id: "evidence",
    slot: "Concrete Evidence",
    body1: "In-app game rewards gated behind 30-second toy video ads.",
    body2: "Pre-9 PM watershed bans curbing junk-food pester power.",
  },
  {
    id: "cohesion",
    slot: "Cohesion Linker",
    body1: "First, / Deliberately...",
    body2: "Second, / Such as...",
  },
];

export const UNIT_1_VOCAB_MATRIX: Record<
  "collocations" | "usage" | "linkers",
  { band6: string; band8: string; note: string }[]
> = {
  collocations: [
    { band6: "make kids buy more things", band8: "fuel early consumerism", note: "Band 8.0 LR" },
    { band6: "old enough to understand ads", band8: "cognitive maturity to detect persuasive intent", note: "Band 8.5 LR" },
    { band6: "tough government rules", band8: "strict regulatory oversight", note: "Band 8.0 LR" },
    { band6: "keep customers coming back", band8: "cultivate lasting brand loyalty", note: "Band 7.5 LR" },
    { band6: "stop unplanned shopping", band8: "curb impulse buying", note: "Band 7.5 LR" },
    { band6: "ads hidden inside movies", band8: "covert product placement", note: "Band 8.0 LR" },
  ],
  usage: [
    { band6: "ads are everywhere", band8: "promotions are increasingly ubiquitous", note: "Word #1" },
    { band6: "annoying pop-up ads", band8: "intrusive behavioural campaigns", note: "Word #2" },
    { band6: "trick young buyers", band8: "manipulate a vulnerable target audience", note: "Word #4" },
    { band6: "kids nagging parents", band8: "exploit pester power at checkouts", note: "Word #14" },
    { band6: "false health numbers", band8: "misleading and exaggerated claims", note: "Word #13" },
    { band6: "famous people promoting", band8: "paid celebrity endorsements", note: "Word #8" },
  ],
  linkers: [
    { band6: "I totally agree", band8: "I strongly contend that restrictions are warranted", note: "Thesis" },
    { band6: "Also, another point is", band8: "Furthermore, from a public-health standpoint,", note: "Addition" },
    { band6: "In the other hand (Trap)", band8: "On the other hand, proponents argue that...", note: "Contrast" },
    { band6: "So governments must", band8: "Consequently, policymakers ought to...", note: "Result" },
    { band6: "For example kids ads", band8: "A clear illustration is watershed broadcast rules,", note: "Example" },
    { band6: "To sum up", band8: "In conclusion, balancing commerce with child welfare...", note: "Closing" },
  ],
};

export const UNIT_1_ESSAY_STUDIO = {
  prompt:
    "Advertising encourages people to buy things they do not need. Do the disadvantages outweigh the advantages?",
  plan: [
    { step: "1. Introduction", detail: "Paraphrase the prompt and state your clear position." },
    { step: "2. Body 1 — Consumerism", detail: "Intrusive targeting leads to impulse buying and financial strain." },
    { step: "3. Body 2 — Concession & Rebuttal", detail: "Informs buyers about innovation, yet misleading claims need oversight." },
    { step: "4. Conclusion", detail: "Summarise both arguments and restate why regulation is essential." },
  ],
};

export const UNIT_1_DRILLS = {
  exA: [
    { id: "q1", prompt: "ubiquitous", options: ["everywhere", "expensive", "temporary"], answer: "everywhere" },
    { id: "q2", prompt: "intrusive", options: ["helpful", "unwelcome", "traditional"], answer: "unwelcome" },
    { id: "q3", prompt: "subliminal", options: ["loud", "official", "subconscious"], answer: "subconscious" },
  ],
  exBWordBox: ["impulse buying", "pester power", "regulatory oversight"],
  exB: [
    {
      id: "b1",
      sentence: "Checkout sweet displays are designed to trigger unplanned ________.",
      answer: "impulse buying",
    },
    {
      id: "b2",
      sentence: "Toy adverts encourage children to use ________ on exhausted parents.",
      answer: "pester power",
    },
    {
      id: "b3",
      sentence: "Algorithmic ad feeds require stricter government ________.",
      answer: "regulatory oversight",
    },
  ],
  exC: [
    {
      id: "c1",
      sentence: "Broadcast bans can ____ the influence of junk-food adverts.",
      options: ["curb", "make", "rise", "do"],
      answer: "curb",
    },
    {
      id: "c2",
      sentence: "Transparent warranties ____ lasting brand loyalty.",
      options: ["cultivate", "do", "push", "force"],
      answer: "cultivate",
    },
    {
      id: "c3",
      sentence: "Commuters are ____ with digital billboards every morning.",
      options: ["bombarded", "filled", "thrown", "given"],
      answer: "bombarded",
    },
  ],
  exD: [
    {
      id: "d1",
      sentence: "Holiday discounts accelerate modern ________.",
      root: "CONSUME",
      answer: "consumerism",
    },
    {
      id: "d2",
      sentence: "Young viewers cannot detect ________ intent.",
      root: "PERSUADE",
      answer: "persuasive",
    },
    {
      id: "d3",
      sentence: "Regulators fined the firm for ________ claims.",
      root: "MISLEAD",
      answer: "misleading",
    },
  ],
};

export const UNIT_1_SPEAKING = {
  part1: [
    "Do you often notice advertisements on your daily commute?",
    "Have you ever bought an item purely because of a persuasive advert?",
    "What kinds of digital pop-up adverts do you find most intrusive?",
  ],
  part2: {
    title: "Describe an advertisement you remember vividly.",
    bullets: [
      "Where and when you encountered it",
      "Which product or brand awareness goal it served",
      "Why it stood out from ubiquitous, intrusive campaigns",
    ],
  },
  part3: [
    "Should governments ban all commercial advertising aimed at children under twelve?",
    "How have algorithmic social feeds altered brand loyalty compared with traditional television?",
    "To what extent does modern marketing manufacture artificial consumer needs?",
  ],
  modelExcerpt:
    "From a regulatory standpoint, restricting adverts aimed at minors is entirely justified. Young viewers lack the cognitive maturity to filter persuasive intent, so intrusive sponsorships easily trigger pester power and early consumerism.",
  discourseStarters: [
    "From a regulatory standpoint, policymakers must weigh...",
    "While transparent campaigns inform consumers, covert placement...",
  ],
};

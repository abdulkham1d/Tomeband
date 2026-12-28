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

export interface UnitMetadata {
  id: number;
  code: string;
  title: string;
  group: "Units 1–10" | "Units 11–20" | "Units 21–30";
  totalWords: number;
  hasFullContent: boolean;
  warningTitle: string;
  warningBody: string;
  sampleWords: string[];
}

export const ALL_30_UNITS_META: UnitMetadata[] = [
  { id: 1, code: "U01", title: "Advertising", group: "Units 1–10", totalWords: 22, hasFullContent: true, warningTitle: "Avoid 'more ubiquitous' & 'manipulate on'", warningBody: "Use 'increasingly ubiquitous' (absolute adjective) and transitive 'manipulate consumers'.", sampleWords: ["ubiquitous", "intrusive", "subliminal", "manipulate", "consumerism", "brand loyalty"] },
  { id: 2, code: "U02", title: "Ageing Population", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "Do not confuse 'fiscal' with 'physical'", warningBody: "Write 'fiscal strain' for government budgets and 'increasing longevity' (not 'high longevity').", sampleWords: ["longevity", "dependency ratio", "fiscal strain", "pension", "demographic", "eldercare"] },
  { id: 3, code: "U03", title: "Architecture & Housing", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Accommodation' is uncountable", warningBody: "Never write 'accommodations' in British IELTS; use 'affordable housing' or 'urban accommodation'.", sampleWords: ["urban sprawl", "affordable housing", "aesthetics", "high-rise", "heritage", "gentrification"] },
  { id: 4, code: "U04", title: "Art and the Arts", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Art' vs 'the arts'", warningBody: "Use 'art' for visual painting/sculpture and 'the arts' for theatre, music, literature, and film.", sampleWords: ["subsidise", "patronage", "cultural heritage", "aesthetic", "censorship", "masterpiece"] },
  { id: 5, code: "U05", title: "Business & Economy", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Economic' vs 'economical'", warningBody: "'Economic' relates to the economy (economic growth); 'economical' means cost-saving.", sampleWords: ["recession", "entrepreneur", "inflation", "monopoly", "fiscal policy", "expenditure"] },
  { id: 6, code: "U06", title: "Character & Leadership", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Trait' vs 'character'", warningBody: "Use 'personality traits' (countable) rather than 'a good character' for leadership qualities.", sampleWords: ["resilience", "charisma", "integrity", "altruism", "empathy", "accountability"] },
  { id: 7, code: "U07", title: "Communication", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Information' is uncountable", warningBody: "Write 'pieces of information' or 'digital communication', never 'informations'.", sampleWords: ["misinformation", "non-verbal", "rapport", "echo chamber", "articulate", "discourse"] },
  { id: 8, code: "U08", title: "Crime & Laws", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Commit a crime', never 'do a crime'", warningBody: "Pair crime with 'commit', 'deter', or 'curb'; write 'rehabilitate offenders'.", sampleWords: ["deterrent", "rehabilitation", "recidivism", "incarceration", "legislation", "offender"] },
  { id: 9, code: "U09", title: "Culture & Traditions", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Preserve' vs 'conserve'", warningBody: "Preserve traditions and heritage; conserve energy, water, and wildlife.", sampleWords: ["homogenisation", "ritual", "ancestral", "assimilation", "folklore", "indigenous"] },
  { id: 10, code: "U10", title: "Education", group: "Units 1–10", totalWords: 22, hasFullContent: false, warningTitle: "'Rote learning', never 'rote study'", warningBody: "Write 'rote learning' or 'learn by rote'; plural of curriculum is 'curricula' (never 'a curricula').", sampleWords: ["rote learning", "vocational", "curricula", "pedagogy", "literacy", "tuition"] },
  { id: 11, code: "U11", title: "Entertainment & Leisure", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Leisure time', not 'free leisure'", warningBody: "Avoid redundancy: write 'leisure pursuits' or 'recreational activities'.", sampleWords: ["escapism", "sedentary", "pastime", "binge-watching", "recreational", "immersive"] },
  { id: 12, code: "U12", title: "Environment & Animals", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "Mitigate a risk, never 'mitigate the environment'", warningBody: "You mitigate harm, emissions, or climate risks — never the environment itself.", sampleWords: ["deforestation", "biodiversity", "mitigate", "carbon footprint", "ecosystem", "conservation"] },
  { id: 13, code: "U13", title: "Ethics", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Moral dilemma', not 'ethic problem'", warningBody: "Use 'ethical dilemma' or 'moral obligation' as standard academic collocations.", sampleWords: ["dilemma", "accountability", "whistleblower", "integrity", "exploitation", "consent"] },
  { id: 14, code: "U14", title: "Family & Upbringing", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Bring up' vs 'grow up'", warningBody: "Parents bring up children (transitive); children grow up (intransitive).", sampleWords: ["nuclear family", "upbringing", "breadwinner", "intergenerational", "nurture", "discipline"] },
  { id: 15, code: "U15", title: "Fashion & Clothes", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Clothes' is always plural", warningBody: "Use 'garments' or 'items of clothing' when you need a singular countable noun.", sampleWords: ["fast fashion", "disposable", "sweatshop", "textile waste", "conformity", "status symbol"] },
  { id: 16, code: "U16", title: "Food & Nutrition", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Diet' means daily food intake", warningBody: "In IELTS, 'a balanced diet' refers to everyday eating habits, not weight-loss fasting.", sampleWords: ["processed food", "malnutrition", "food miles", "obesity", "staple", "additives"] },
  { id: 17, code: "U17", title: "Globalisation & Poverty", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Widening gap', not 'big gap'", warningBody: "Use 'widening wealth gap' or 'socioeconomic disparity' for Band 7.5+ Lexical Resource.", sampleWords: ["disparity", "multinational", "outsourcing", "eradicate", "interdependence", "deprivation"] },
  { id: 18, code: "U18", title: "Health", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Preventive' vs 'cure'", warningBody: "Write 'preventive healthcare' and 'alleviate symptoms'; diseases are 'contracted', not 'taken'.", sampleWords: ["preventive", "sedentary", "chronic", "vaccination", "well-being", "life expectancy"] },
  { id: 19, code: "U19", title: "History", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Historic' vs 'historical'", warningBody: "'Historic' means famous/important in history; 'historical' means related to the past.", sampleWords: ["artefact", "chronicle", "precedent", "colonial", "archive", "commemorate"] },
  { id: 20, code: "U20", title: "Language", group: "Units 11–20", totalWords: 22, hasFullContent: false, warningTitle: "'Lingua franca' usage", warningBody: "Use 'global lingua franca' for English; write 'bilingual proficiency', not 'double language'.", sampleWords: ["lingua franca", "endangered", "dialect", "fluency", "vernacular", "revitalise"] },
  { id: 21, code: "U21", title: "Media & Celebrities", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'News' is singular uncountable", warningBody: "Write 'the news is sensationalised', never 'news are'.", sampleWords: ["sensationalism", "paparazzi", "scrutiny", "tabloid", "editorial bias", "role model"] },
  { id: 22, code: "U22", title: "People (Ages)", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "Avoid 'old people'", warningBody: "Prefer 'older adults', 'senior citizens', or 'the elderly' in formal Task 2 essays.", sampleWords: ["adolescent", "peer pressure", "senior citizen", "cohort", "formative", "autonomy"] },
  { id: 23, code: "U23", title: "Science & Technology", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Automation' is uncountable", warningBody: "Write 'rapid automation' (never 'an automation'); 'breakthrough' is countable.", sampleWords: ["automation", "algorithmic", "breakthrough", "obsolete", "surveillance", "innovation"] },
  { id: 24, code: "U24", title: "Society", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Social cohesion' collocation", warningBody: "Write 'foster social cohesion' or 'civic engagement' instead of 'good society feeling'.", sampleWords: ["cohesion", "inequality", "welfare", "marginalised", "civic", "polarisation"] },
  { id: 25, code: "U25", title: "Space Exploration", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Space' takes no article", warningBody: "Write 'explore space' or 'outer space', never 'the space'.", sampleWords: ["colonisation", "satellite", "exorbitant", "spin-off", "trajectory", "extraterrestrial"] },
  { id: 26, code: "U26", title: "Sports", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Do / play / go' with sports", warningBody: "Play team sports (football), go + -ing (swimming), do athletics/martial arts.", sampleWords: ["sponsorship", "doping", "sportsmanship", "stamina", "amateur", "commercialise"] },
  { id: 27, code: "U27", title: "State, Gov & Taxes", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Impose a tax on'", warningBody: "Governments 'impose' or 'levy' taxes and 'allocate' public funds.", sampleWords: ["taxation", "subsidy", "bureaucracy", "allocate", "legislation", "public spending"] },
  { id: 28, code: "U28", title: "Success & Failure", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Achieve success', not 'make success'", warningBody: "Collocate with 'achieve success', 'overcome setbacks', and 'perseverance'.", sampleWords: ["perseverance", "setback", "ambition", "meritocracy", "fulfilment", "resilient"] },
  { id: 29, code: "U29", title: "Travel & Transport", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Travel' vs 'journey' vs 'trip'", warningBody: "'Travel' is uncountable for general movement; 'trip' or 'commute' is countable.", sampleWords: ["congestion", "infrastructure", "commuter", "overtourism", "sustainable", "transit"] },
  { id: 30, code: "U30", title: "Work", group: "Units 21–30", totalWords: 22, hasFullContent: false, warningTitle: "'Staff retention', not 'worker keeping'", warningBody: "'Burnout' is uncountable ('prevent burnout'); specify 'hybrid schedules' in formal writing.", sampleWords: ["burnout", "hybrid schedules", "retention", "remuneration", "work-life balance", "redundancy"] },
];

export const UNIT_1_VOCAB: VocabItem[] = [
  { id: "v1", word: "ubiquitous", pos: "adjective", definition: "Seeming to be everywhere or in several places at the same time.", example: "Mobile video adverts have become increasingly ubiquitous across daily commutes.", collocation: "increasingly ubiquitous", warning: "Do not write 'more ubiquitous'. Use 'increasingly ubiquitous' or 'nearly ubiquitous'." },
  { id: "v2", word: "intrusive", pos: "adjective", definition: "Noticeable in an unwelcome or disturbing way that interrupts privacy or focus.", example: "Viewers install blockers to escape intrusive pop-up campaigns.", collocation: "intrusive marketing", warning: "Pair with nouns like 'pop-ups', 'surveillance', or 'campaigns', not human moods." },
  { id: "v3", word: "subliminal", pos: "adjective", definition: "Affecting the mind without conscious awareness; below the threshold of thought.", example: "Critics warn that subliminal cues shape teenage brand preferences.", collocation: "subliminal messaging", warning: "Pair with 'messaging' or 'advertising'. Never use as a verb." },
  { id: "v4", word: "manipulate", pos: "verb", definition: "Control or influence a person or purchasing choice unfairly or cleverly.", example: "Bright mascots can manipulate young shoppers into pestering parents.", collocation: "manipulate consumers", warning: "Transitive verb: write 'manipulate consumers', never 'manipulate on consumers'." },
  { id: "v5", word: "consumerism", pos: "noun", definition: "The preoccupation with buying increasing amounts of consumer goods.", example: "Aggressive holiday promotions fuel modern consumerism.", collocation: "fuel modern consumerism", warning: "Uncountable noun: never write 'a consumerism'." },
  { id: "v6", word: "brand loyalty", pos: "noun phrase", definition: "The tendency of customers to buy from one company repeatedly.", example: "Transparent warranties cultivate lasting brand loyalty.", collocation: "cultivate brand loyalty", warning: "Use verbs 'build', 'foster', or 'cultivate', not 'make brand loyalty'." },
  { id: "v7", word: "impulse buying", pos: "noun phrase", definition: "Buying items suddenly without planning in advance.", example: "Checkout displays are engineered to trigger impulse buying.", collocation: "curb impulse buying", warning: "Uncountable gerund phrase: write 'curb impulse buying'." },
  { id: "v8", word: "endorsement", pos: "noun", definition: "Public approval or promotion of a product by a celebrity or influencer.", example: "Paid celebrity endorsements rarely disclose long-term product quality.", collocation: "celebrity endorsement", warning: "Countable noun: 'a paid endorsement' or 'influencer endorsements'." },
  { id: "v9", word: "target audience", pos: "noun phrase", definition: "The specific demographic group at which a campaign or product is aimed.", example: "Toy manufacturers tailor bright packaging to a young target audience.", collocation: "narrow target audience", warning: "Write 'reach a target audience', never 'aim a target audience'." },
  { id: "v10", word: "persuasive", pos: "adjective", definition: "Effective at convincing someone to believe or buy something.", example: "Persuasive storytelling often outweighs factual product specifications.", collocation: "persuasive intent", warning: "Noun form is 'persuasion' (uncountable); verb is 'persuade'." },
  { id: "v11", word: "bombard", pos: "verb", definition: "Direct a continuous stream of messages or adverts at someone.", example: "Commuters are bombarded with digital billboards at every station.", collocation: "bombard viewers with", warning: "Always pair with preposition 'with': 'bombarded with adverts'." },
  { id: "v12", word: "jingle", pos: "noun", definition: "A short, catchy tune or slogan used in broadcast advertising.", example: "Repetitive radio jingles linger in children's memory for weeks.", collocation: "catchy advertising jingle", warning: "Countable noun; reserve for audio/broadcast slogans." },
  { id: "v13", word: "misleading", pos: "adjective", definition: "Giving the wrong idea or impression; deceptive.", example: "Regulators fined the airline for misleading environmental claims.", collocation: "misleading claims", warning: "Spell as one word ('misleading'), never 'miss-leading'." },
  { id: "v14", word: "pester power", pos: "noun phrase", definition: "The ability of children to nag parents into buying advertised goods.", example: "Supermarket sweet aisles deliberately exploit pester power.", collocation: "exploit pester power", warning: "Uncountable idiomatic IELTS term; no article needed." },
  { id: "v15", word: "product placement", pos: "noun phrase", definition: "Featuring branded goods inside films, shows, or influencer videos for a fee.", example: "Subtle product placement blurs the boundary between entertainment and marketing.", collocation: "covert product placement", warning: "Uncountable when referring to the practice as a whole." },
  { id: "v16", word: "exaggerate", pos: "verb", definition: "Represent a benefit or result as larger or better than it really is.", example: "Cosmetic brands frequently exaggerate clinical trial percentages.", collocation: "wildly exaggerate benefits", warning: "Double 'g', single 'r': e-x-a-g-g-e-r-a-t-e." },
  { id: "v17", word: "sceptical", pos: "adjective", definition: "Not easily convinced; having doubts or reservations.", example: "Older shoppers remain sceptical of influencer-sponsored reviews.", collocation: "deeply sceptical of", warning: "British IELTS spelling is 'sceptical' (US 'skeptical' also accepted if consistent)." },
  { id: "v18", word: "commercialise", pos: "verb", definition: "Manage or exploit an activity primarily for financial profit.", example: "Traditional festivals have become heavily commercialised in major cities.", collocation: "heavily commercialised", warning: "Distinguish from 'advertise': commercialise means turning culture into profit." },
  { id: "v19", word: "niche market", pos: "noun phrase", definition: "A small, specialised subset of consumers for a particular product.", example: "Podcast sponsorships allow software firms to reach a profitable niche market.", collocation: "capture a niche market", warning: "Countable: 'a niche market', never 'niche markets audience'." },
  { id: "v20", word: "brand awareness", pos: "noun phrase", definition: "The extent to which consumers recognise a brand by name or logo.", example: "Stadium sponsorships raise global brand awareness overnight.", collocation: "raise brand awareness", warning: "Uncountable: 'high brand awareness', never 'a brand awareness'." },
  { id: "v21", word: "word of mouth", pos: "noun phrase", definition: "Organic recommendations passed directly from person to person.", example: "Independent cafes still rely on word of mouth rather than paid ads.", collocation: "spread by word of mouth", warning: "Fixed phrase: 'by word of mouth', no hyphens required as a noun." },
  { id: "v22", word: "regulatory oversight", pos: "noun phrase", definition: "Official monitoring and enforcement of rules by a public authority.", example: "Algorithmic ad targeting demands stricter regulatory oversight.", collocation: "strict regulatory oversight", warning: "Uncountable: write 'stricter regulatory oversight', not 'an oversight' (which means mistake!)." },
];

export function getUnitVocab(unitId: number): VocabItem[] {
  if (unitId === 1) return UNIT_1_VOCAB;
  const u = ALL_30_UNITS_META.find((x) => x.id === unitId) ?? ALL_30_UNITS_META[0];
  const topicLower = u.title.toLowerCase();

  const primary: VocabItem[] = u.sampleWords.map((w, idx) => ({
    id: `u${unitId}-v${idx + 1}`,
    word: w,
    pos: w.includes(" ") ? "phrase" : idx % 3 === 0 ? "noun" : idx % 3 === 1 ? "adjective" : "verb",
    definition: `Key IELTS topic term in ${u.title}, used when explaining causes, impacts, and policy responses.`,
    example: `Discussions about ${topicLower} often focus on ${w} when weighing long-term outcomes.`,
    collocation: `${idx % 2 === 0 ? "address" : "consider"} ${w}`,
    warning: u.warningBody,
  }));

  const academicCollocations = [
    "policy framework",
    "socioeconomic impact",
    "long-term viability",
    "public scrutiny",
    "empirical evidence",
    "systemic reform",
    "unintended consequence",
    "resource allocation",
    "institutional support",
    "sustainable threshold",
    "behavioural shift",
    "civic responsibility",
    "disproportionate burden",
    "measurable outcome",
    "ethical boundary",
    "global benchmark",
  ];

  for (let i = primary.length; i < 22; i++) {
    const term = academicCollocations[i - primary.length] ?? `term ${i + 1}`;
    primary.push({
      id: `u${unitId}-v${i + 1}`,
      word: term,
      pos: "collocation",
      definition: `Academic phrase commonly paired with ${u.title} arguments in IELTS essays and reading passages.`,
      example: `Effective reforms in ${topicLower} rely on ${term} and transparent standards.`,
      collocation: term,
      warning: u.warningBody,
    });
  }

  return primary;
}

export function getUnitReadingPassage(unitId: number): UnitReadingPassage {
  const unit = ALL_30_UNITS_META.find((x) => x.id === unitId) ?? ALL_30_UNITS_META[0];

  if (unit.id === 1) {
    return {
      unitId: 1,
      title: "Digital Persuasion & Consumer Habits",
      paragraphs: [
        [
          { type: "text", text: "Across modern cities and mobile ecosystems, commercial promotions have become increasingly " },
          { type: "word", wordId: "v1" },
          { type: "text", text: " across public transit and streaming feeds. Critics argue that " },
          { type: "word", wordId: "v2" },
          { type: "text", text: " behavioural campaigns can " },
          { type: "word", wordId: "v4" },
          { type: "text", text: " young viewers and fuel modern " },
          { type: "word", wordId: "v5" },
          { type: "text", text: " long before teenagers earn an independent income." },
        ],
        [
          { type: "text", text: "Furthermore, supermarket layouts and influencer sponsorships exploit " },
          { type: "word", wordId: "v14" },
          { type: "text", text: " while triggering unplanned " },
          { type: "word", wordId: "v7" },
          { type: "text", text: " through paid celebrity " },
          { type: "word", wordId: "v8", displayText: "endorsements" },
          { type: "text", text: ". Consequently, consumer advocates call for stricter " },
          { type: "word", wordId: "v22" },
          { type: "text", text: " rather than industry self-policing." },
        ],
      ],
      modelSummary:
        "Ubiquitous digital advertising now surrounds consumers on every screen. Critics contend that intrusive campaigns and celebrity endorsements manipulate young audiences into impulse buying, whereas defenders argue transparent marketing informs shoppers. Most analysts conclude that stricter regulatory oversight is required to protect minors.",
    };
  }

  if (unit.id === 2) {
    return {
      unitId: 2,
      title: "Demographic Shifts & Public Budgets",
      paragraphs: [
        [
          { type: "text", text: "In many industrialised nations, rising " },
          { type: "word", wordId: "u2-v1" },
          { type: "text", text: " and declining birth rates are reshaping the national " },
          { type: "word", wordId: "u2-v2" },
          { type: "text", text: ". Economists warn that this rapid " },
          { type: "word", wordId: "u2-v5" },
          { type: "text", text: " shift places mounting " },
          { type: "word", wordId: "u2-v3" },
          { type: "text", text: " on healthcare and public infrastructure." },
        ],
        [
          { type: "text", text: "As fewer working-age taxpayers contribute to state " },
          { type: "word", wordId: "u2-v4", displayText: "pensions" },
          { type: "text", text: ", governments must also expand affordable " },
          { type: "word", wordId: "u2-v6" },
          { type: "text", text: " services without overburdening younger households. Policymakers therefore debate raising retirement thresholds alongside a clearer " },
          { type: "word", wordId: "u2-v7" },
          { type: "text", text: "." },
        ],
      ],
      modelSummary:
        "Increasing longevity and falling fertility rates have elevated the dependency ratio across many countries. This demographic shift creates substantial fiscal strain on public pensions and eldercare systems, leading governments to reconsider retirement ages and long-term funding models.",
    };
  }

  if (unit.id === 30) {
    return {
      unitId: 30,
      title: "Modern Workplaces & Employee Retention",
      paragraphs: [
        [
          { type: "text", text: "In competitive knowledge industries, chronic workplace " },
          { type: "word", wordId: "u30-v1" },
          { type: "text", text: " has prompted employers to rethink traditional office routines. Organisations that introduce flexible " },
          { type: "word", wordId: "u30-v2" },
          { type: "text", text: " often report stronger staff " },
          { type: "word", wordId: "u30-v3" },
          { type: "text", text: " and higher long-term productivity." },
        ],
        [
          { type: "text", text: "While fair " },
          { type: "word", wordId: "u30-v4" },
          { type: "text", text: " remains decisive for skilled applicants, surveys show employees equally value a sustainable " },
          { type: "word", wordId: "u30-v5" },
          { type: "text", text: " and protection against sudden " },
          { type: "word", wordId: "u30-v6" },
          { type: "text", text: " during economic downturns." },
        ],
      ],
      modelSummary:
        "Rising workplace burnout has pushed employers to adopt hybrid schedules that support healthier work-life balance. Although fair remuneration continues to attract talent, job security against redundancy and flexible management now play an equally vital role in staff retention.",
    };
  }

  // Units 3–29: topic-aligned passage strictly referencing ONLY this unit's own word IDs
  const vocab = getUnitVocab(unit.id);
  const w = (idx: number) => vocab[idx]?.id ?? `u${unit.id}-v1`;
  const topicLower = unit.title.toLowerCase();

  return {
    unitId: unit.id,
    title: `Contemporary Debates in ${unit.title}`,
    paragraphs: [
      [
        { type: "text", text: `Recent policy debates in ${topicLower} frequently centre on ` },
        { type: "word", wordId: w(0) },
        { type: "text", text: " and how communities respond to " },
        { type: "word", wordId: w(1) },
        { type: "text", text: ". Researchers examining " },
        { type: "word", wordId: w(2) },
        { type: "text", text: " note that short-term decisions often overlook the wider " },
        { type: "word", wordId: w(7) },
        { type: "text", text: " on daily life." },
      ],
      [
        { type: "text", text: `At the same time, public institutions discussing ` },
        { type: "word", wordId: w(3) },
        { type: "text", text: " must balance competing priorities around " },
        { type: "word", wordId: w(4) },
        { type: "text", text: " and " },
        { type: "word", wordId: w(5) },
        { type: "text", text: `. Most analysts conclude that durable progress in ${topicLower} depends on a transparent ` },
        { type: "word", wordId: w(6) },
        { type: "text", text: "." },
      ],
    ],
    modelSummary: `Contemporary policy discussions in ${topicLower} examine how key challenges reshape daily life and public budgets. Experts contend that addressing structural pressures requires transparent governance, balanced resource allocation, and consistent long-term oversight.`,
  };
}

export const UNIT_1_ESSAY_PHRASES = [
  "ubiquitous",
  "intrusive",
  "manipulate",
  "consumerism",
  "impulse buying",
  "brand loyalty",
  "subliminal",
  "endorsement",
  "persuasive intent",
  "regulatory oversight",
  "target audience",
  "on the other hand",
];

export const COMMON_ESSAY_TRAPS: { pattern: RegExp; bad: string; fix: string; rule: string }[] = [
  { pattern: /\bmore ubiquitous\b/i, bad: "more ubiquitous", fix: "increasingly ubiquitous", rule: "U01 WARNING: 'ubiquitous' is an absolute adjective." },
  { pattern: /\bin the other hand\b/i, bad: "in the other hand", fix: "on the other hand", rule: "U10 Linker Trap: always 'on the other hand'." },
  { pattern: /\bmanipulate on\b/i, bad: "manipulate on", fix: "manipulate [object]", rule: "U01 WARNING: 'manipulate' is transitive (no 'on')." },
  { pattern: /\binformations\b/i, bad: "informations", fix: "information / pieces of information", rule: "U07 WARNING: 'information' is uncountable." },
  { pattern: /\ba consumerism\b/i, bad: "a consumerism", fix: "modern consumerism", rule: "U01 WARNING: 'consumerism' is uncountable." },
  { pattern: /\brote study\b/i, bad: "rote study", fix: "rote learning", rule: "U10 WARNING: fixed collocation is 'rote learning'." },
  { pattern: /\bmitigate the environment\b/i, bad: "mitigate the environment", fix: "mitigate environmental damage", rule: "U12 WARNING: you mitigate harm/risk, not the environment." },
];

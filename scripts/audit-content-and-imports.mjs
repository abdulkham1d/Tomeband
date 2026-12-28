#!/usr/bin/env node
/**
 * 1. Verifies EVERY relative and `@/` import path in `src/` matches exact file-system casing
 *    (Windows is case-insensitive, Vercel builds on Linux).
 * 2. Deeply proofreads all 30 units (`src/lib/units/unit-01.ts`..`unit-30.ts`):
 *    - Checks all 360 drill questions (bijection on Ex B, valid wordIds, valid blanks, root != answer on Ex D)
 *    - Checks Reading segment spacing around `{ type: "word" }` tokens
 *    - Checks duplicate words, double spaces, common English typos, and exact essay wordCount metadata
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function existsExactCase(targetPath) {
  const rel = path.relative(rootDir, targetPath);
  const parts = rel.split(path.sep);
  let cur = rootDir;
  for (const part of parts) {
    if (!fs.existsSync(cur)) return false;
    const entries = fs.readdirSync(cur);
    if (!entries.includes(part)) return false;
    cur = path.join(cur, part);
  }
  return true;
}

function resolveImportExactCase(fromFile, spec) {
  let base;
  if (spec.startsWith("@/")) {
    base = path.join(srcDir, spec.slice(2));
  } else if (spec.startsWith("./") || spec.startsWith("../")) {
    base = path.resolve(path.dirname(fromFile), spec);
  } else {
    return true; // external package
  }

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.css`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
  return candidates.some((c) => existsExactCase(c));
}

const importErrors = [];
const allSrcFiles = walkFiles(srcDir);
const importRegex = /(?:from|import)\s+["']([^"']+)["']/g;

for (const file of allSrcFiles) {
  const content = fs.readFileSync(file, "utf8");
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const spec = match[1];
    if (!resolveImportExactCase(file, spec)) {
      importErrors.push(`${path.relative(rootDir, file)} -> "${spec}" (missing or case mismatch)`);
    }
  }
}

// Load and deeply proofread all 30 units
function loadUnit(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  vm.runInNewContext(transpiled.outputText, { module: mod, exports: mod.exports, require: () => ({}) }, { filename: filePath });
  return Object.values(mod.exports).find((v) => v && typeof v === "object" && typeof v.unitId === "number");
}

function countWords(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

const TYPO_REGEX = /\b(teh|recieve|seperate|occured|definately|goverment|enviroment|accomodation|untill|wierd|develope|arguement|independant|peoples'|informations|accommodations|rote study)\b/i;
const DUP_WORD_REGEX = /\b(the|a|an|to|of|in|on|for|with|and|or|is|are|was|were|that|this)\s+\1\b/i;

const contentIssues = [];
const unitsDir = path.join(srcDir, "lib", "units");

for (let id = 1; id <= 30; id++) {
  const file = path.join(unitsDir, `unit-${String(id).padStart(2, "0")}.ts`);
  const u = loadUnit(file);
  const tag = `U${String(id).padStart(2, "0")}`;
  const vocabIds = new Set(u.vocab.map((v) => v.id));

  // Check Reading segment boundary spacing
  u.reading.paragraphs.forEach((para, pIdx) => {
    for (let i = 0; i < para.length; i++) {
      const seg = para[i];
      if (seg.type === "word") {
        const prev = para[i - 1];
        const next = para[i + 1];
        if (prev && prev.type === "text" && prev.text.length > 0 && !/[\s(\u201c\u2018"'—-]$/.test(prev.text)) {
          contentIssues.push(`${tag} reading p${pIdx + 1}: missing trailing space before word "${seg.wordId}" ("${prev.text.slice(-15)}")`);
        }
        if (next && next.type === "text" && next.text.length > 0 && !/^[\s.,;:!?)\u201d\u2019"'—-]/.test(next.text)) {
          contentIssues.push(`${tag} reading p${pIdx + 1}: missing leading space after word "${seg.wordId}" ("${next.text.slice(0, 15)}")`);
        }
      }
    }
  });

  // Check exact modelEssay wordCount metadata
  const actualEssayWords = countWords(u.modelEssay.paragraphs.map((p) => p.text).join(" "));
  if (u.modelEssay.wordCount !== actualEssayWords) {
    contentIssues.push(`${tag} modelEssay.wordCount says ${u.modelEssay.wordCount}, actual is ${actualEssayWords}`);
  }

  // Deep Drill checks
  const d = u.drills;
  d.exA.forEach((q) => {
    if (q.wordId && !vocabIds.has(q.wordId)) contentIssues.push(`${tag} exA ${q.id}: invalid wordId "${q.wordId}"`);
    if (!q.options.includes(q.answer)) contentIssues.push(`${tag} exA ${q.id}: answer not in options`);
  });

  const exBAnswers = new Set(d.exB.map((q) => q.answer));
  if (exBAnswers.size !== d.exB.length) {
    contentIssues.push(`${tag} exB: answers are not ${d.exB.length} distinct items`);
  }
  d.exB.forEach((q) => {
    if (!q.sentence.includes("____")) contentIssues.push(`${tag} exB ${q.id}: sentence missing blank`);
    if (q.wordId && !vocabIds.has(q.wordId)) contentIssues.push(`${tag} exB ${q.id}: invalid wordId "${q.wordId}"`);
  });

  d.exC.forEach((q) => {
    if (!q.sentence.includes("____")) contentIssues.push(`${tag} exC ${q.id}: sentence missing blank`);
    if (q.options.length !== 3) contentIssues.push(`${tag} exC ${q.id}: expected 3 options, got ${q.options.length}`);
    if (q.wordId && !vocabIds.has(q.wordId)) contentIssues.push(`${tag} exC ${q.id}: invalid wordId "${q.wordId}"`);
  });

  d.exD.forEach((q) => {
    if (!q.sentence.includes("____")) contentIssues.push(`${tag} exD ${q.id}: sentence missing blank`);
    if (q.answer.toLowerCase() === q.root.toLowerCase()) {
      contentIssues.push(`${tag} exD ${q.id}: answer "${q.answer}" is identical to root "${q.root}"`);
    }
    if (q.wordId && !vocabIds.has(q.wordId)) contentIssues.push(`${tag} exD ${q.id}: invalid wordId "${q.wordId}"`);
  });

  // Check English text for typos, double spaces, duplicate words (skip warning fields which intentionally quote traps!)
  const textBlobs = [
    ...u.vocab.flatMap((v) => [
      [`vocab.${v.id}.definition`, v.definition],
      [`vocab.${v.id}.example`, v.example],
    ]),
    ["reading.modelSummary", u.reading.modelSummary],
    ...u.modelEssay.paragraphs.map((p) => [`modelEssay.${p.id}`, p.text]),
    ...u.breakdown.flatMap((b) => [
      [`breakdown.${b.id}.body1`, b.body1],
      [`breakdown.${b.id}.body2`, b.body2],
    ]),
    ["essayStudio.prompt", u.essayStudio.prompt],
    ...d.exB.map((q) => [`drills.exB.${q.id}`, q.sentence]),
    ...d.exC.map((q) => [`drills.exC.${q.id}`, q.sentence]),
    ...d.exD.map((q) => [`drills.exD.${q.id}`, q.sentence]),
    ...u.speaking.part1.map((s, i) => [`speaking.part1.${i + 1}`, s]),
    ["speaking.part2.title", u.speaking.part2.title],
    ...u.speaking.part3.map((s, i) => [`speaking.part3.${i + 1}`, s]),
    ["speaking.modelExcerpt", u.speaking.modelExcerpt],
  ];

  for (const [loc, text] of textBlobs) {
    if (/\s{2,}/.test(text)) {
      contentIssues.push(`${tag} ${loc}: double space detected`);
    }
    const typo = text.match(TYPO_REGEX);
    if (typo) {
      contentIssues.push(`${tag} ${loc}: possible typo "${typo[0]}"`);
    }
    const dup = text.match(DUP_WORD_REGEX);
    if (dup) {
      contentIssues.push(`${tag} ${loc}: duplicate word "${dup[0]}"`);
    }
  }
}

console.log(`Checked ${allSrcFiles.length} TS/TSX files for case-sensitive imports.`);
console.log(`Import casing errors: ${importErrors.length}`);
for (const e of importErrors) console.error("  [IMPORT]", e);

console.log(`Deep content/drill proofreading issues across 30 units: ${contentIssues.length}`);
for (const c of contentIssues) console.error("  [CONTENT]", c);

if (importErrors.length > 0 || contentIssues.length > 0) {
  process.exit(1);
}
console.log("ALL case-sensitive imports and all 30 units passed proofreading audit!");

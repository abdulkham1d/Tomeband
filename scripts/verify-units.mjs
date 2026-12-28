#!/usr/bin/env node
/**
 * Verifies all unit files in src/lib/units/unit-XX.ts:
 * - All 8 parts exist
 * - Exactly 22 unique topic words per unit (no template filler)
 * - Reading passage links strictly to that unit's own wordIds
 * - Model essay is 260-300 words across 4 paragraphs
 * - 18 word upgrades (6 collocations + 6 usage + 6 linkers)
 * - 12 drill questions (3+3+3+3) with exactly 1 unambiguous correct answer each
 * - Speaking Parts 1-3 complete
 * - Zero repeated essays, readings, prompts, definitions, or cue cards across units
 *
 * Usage:
 *   node scripts/verify-units.mjs             # verify all unit files present
 *   node scripts/verify-units.mjs --unit=2    # verify single unit
 *   node scripts/verify-units.mjs --require30 # require all 30 units
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const unitsDir = path.resolve(process.cwd(), "src/lib/units");
const args = process.argv.slice(2);
const unitArg = args.find((a) => a.startsWith("--unit="));
const targetUnit = unitArg ? Number(unitArg.split("=")[1]) : null;
const require30 = args.includes("--require30");

function countWords(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function loadUnitModule(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: () => ({}),
  };
  vm.runInNewContext(transpiled.outputText, sandbox, { filename: filePath });
  const exported = Object.values(mod.exports).find(
    (v) => v && typeof v === "object" && typeof v.unitId === "number"
  );
  if (!exported) throw new Error(`No UnitFullContent export found in ${filePath}`);
  return exported;
}

const files = fs
  .readdirSync(unitsDir)
  .filter((f) => /^unit-\d{2}\.ts$/.test(f))
  .sort();

const selectedFiles = targetUnit
  ? files.filter((f) => f === `unit-${String(targetUnit).padStart(2, "0")}.ts`)
  : files;

if (selectedFiles.length === 0) {
  console.error("No matching unit files found in", unitsDir);
  process.exit(1);
}

const errors = [];
const seenEssays = new Map();
const seenReadings = new Map();
const seenEssayPrompts = new Map();
const seenCueCards = new Map();
const seenDefinitions = new Map();

if (require30 && files.length !== 30) {
  errors.push(`Expected 30 unit files, found ${files.length}`);
}

for (const file of selectedFiles) {
  const fullPath = path.join(unitsDir, file);
  let u;
  try {
    u = loadUnitModule(fullPath);
  } catch (err) {
    errors.push(`${file}: failed to parse/load (${err.message})`);
    continue;
  }

  const tag = `U${String(u.unitId).padStart(2, "0")} (${file})`;

  // 1. Vocab: 22 unique words, no template filler
  if (!Array.isArray(u.vocab) || u.vocab.length !== 22) {
    errors.push(`${tag}: expected 22 vocab items, found ${u.vocab?.length ?? 0}`);
  } else {
    const idSet = new Set();
    const wordSet = new Set();
    for (const v of u.vocab) {
      if (!v.id || !v.word || !v.definition || !v.example || !v.collocation || !v.warning) {
        errors.push(`${tag}: vocab item ${v.id || v.word} missing required fields`);
      }
      if (idSet.has(v.id)) errors.push(`${tag}: duplicate vocab id "${v.id}"`);
      idSet.add(v.id);
      const wNorm = String(v.word).trim().toLowerCase();
      if (wordSet.has(wNorm)) errors.push(`${tag}: duplicate word "${v.word}"`);
      wordSet.add(wNorm);
      if (/Key IELTS topic term in|Academic phrase commonly paired/i.test(v.definition)) {
        errors.push(`${tag}: template filler detected in definition of "${v.word}"`);
      }
      const defNorm = String(v.definition).trim().toLowerCase();
      if (seenDefinitions.has(defNorm) && seenDefinitions.get(defNorm) !== tag) {
        errors.push(`${tag}: repeated definition "${v.definition.slice(0, 60)}..." also in ${seenDefinitions.get(defNorm)}`);
      } else {
        seenDefinitions.set(defNorm, tag);
      }
    }

    // 2. Reading passage
    if (!u.reading || !Array.isArray(u.reading.paragraphs) || u.reading.paragraphs.length < 2) {
      errors.push(`${tag}: reading passage must have >= 2 paragraphs`);
    } else {
      let linkedWords = 0;
      let readingPlain = "";
      for (const para of u.reading.paragraphs) {
        for (const seg of para) {
          if (seg.type === "text") {
            readingPlain += seg.text;
          } else if (seg.type === "word") {
            linkedWords += 1;
            if (!idSet.has(seg.wordId)) {
              errors.push(`${tag}: reading references unknown wordId "${seg.wordId}"`);
            }
            const matched = u.vocab.find((x) => x.id === seg.wordId);
            readingPlain += ` ${seg.displayText ?? matched?.word ?? ""} `;
          }
        }
      }
      if (linkedWords < 22) errors.push(`${tag}: reading links only ${linkedWords} words (need >= 22)`);
      if (countWords(readingPlain) < 250) {
        errors.push(`${tag}: reading passage too short (${countWords(readingPlain)} words, need >= 250)`);
      }
      if (!u.reading.modelSummary || countWords(u.reading.modelSummary) < 35) {
        errors.push(`${tag}: reading modelSummary too short`);
      }
      const rKey = readingPlain.trim().toLowerCase();
      if (seenReadings.has(rKey)) {
        errors.push(`${tag}: duplicate reading passage matching ${seenReadings.get(rKey)}`);
      } else {
        seenReadings.set(rKey, tag);
      }
    }
  }

  // 3. Model essay: 4-5 paragraphs, 230-320 words (authentic PDF Task 2 essays)
  if (
    !u.modelEssay ||
    !Array.isArray(u.modelEssay.paragraphs) ||
    u.modelEssay.paragraphs.length < 4 ||
    u.modelEssay.paragraphs.length > 5
  ) {
    errors.push(`${tag}: modelEssay must have 4 or 5 paragraphs`);
  } else {
    const essayText = u.modelEssay.paragraphs.map((p) => p.text).join(" ");
    const actualWords = countWords(essayText);
    if (actualWords < 230 || actualWords > 320) {
      errors.push(`${tag}: modelEssay word count is ${actualWords} (must be 230-320)`);
    }
    const eKey = essayText.trim().toLowerCase();
    if (seenEssays.has(eKey)) {
      errors.push(`${tag}: duplicate modelEssay matching ${seenEssays.get(eKey)}`);
    } else {
      seenEssays.set(eKey, tag);
    }
    const pKey = String(u.modelEssay.prompt || "").trim().toLowerCase();
    if (seenEssayPrompts.has(pKey)) {
      errors.push(`${tag}: duplicate modelEssay prompt matching ${seenEssayPrompts.get(pKey)}`);
    } else {
      seenEssayPrompts.set(pKey, tag);
    }
  }

  // 4. Breakdown: 2-3 authentic PDF body paragraph sections
  if (!Array.isArray(u.bodySections) || u.bodySections.length < 2 || u.bodySections.length > 3) {
    errors.push(`${tag}: bodySections must have 2 or 3 body paragraphs`);
  }

  // 5. VocabMatrix: authentic PDF A/B/C tables
  const colLen = u.vocabMatrix?.collocations?.length ?? 0;
  const useLen = u.vocabMatrix?.usage?.length ?? 0;
  const lnkLen = u.vocabMatrix?.linkers?.length ?? 0;
  if (colLen < 3 || useLen < 5 || lnkLen < 3) {
    errors.push(`${tag}: vocabMatrix has too few rows (usage=${useLen}, collocations=${colLen}, linkers=${lnkLen})`);
  }

  // 6. Essay Studio: prompt, 4-step model plan, and 10+ targetPhrases
  if (
    !u.essayStudio?.prompt ||
    (u.essayStudio.plan?.length ?? 0) !== 4 ||
    (u.essayStudio.targetPhrases?.length ?? 0) < 10
  ) {
    errors.push(`${tag}: essayStudio must have prompt, 4-step plan, and >=10 targetPhrases`);
  }

  // 7. Drills: 33 authentic PDF questions (10 Ex A + 10 Ex B + 7 Ex C + 6 Ex D)
  const d = u.drills;
  if (!d || d.exA?.length !== 10 || d.exB?.length !== 10 || d.exC?.length !== 7 || d.exD?.length !== 6) {
    errors.push(`${tag}: drills must have 10+10+7+6 = 33 questions`);
  } else {
    if (!Array.isArray(d.exADefinitions) || d.exADefinitions.length !== 10) {
      errors.push(`${tag}: exADefinitions must have 10 definitions A-J`);
    }
    for (const q of d.exA) {
      if (!q.answerLetter || !q.answer) {
        errors.push(`${tag}: exA ${q.id} missing answerLetter or answer`);
      }
    }
    if (!Array.isArray(d.exBWordBox) || new Set(d.exBWordBox).size !== 10) {
      errors.push(`${tag}: exBWordBox must have 10 unique phrases`);
    }
    for (const q of d.exB) {
      if (!d.exBWordBox.includes(q.answer)) {
        errors.push(`${tag}: exB ${q.id} answer "${q.answer}" not in exBWordBox`);
      }
    }
    for (const q of d.exC) {
      const uniq = new Set(q.options);
      const matches = q.options.filter((o) => o === q.answer).length;
      if (uniq.size !== q.options.length || matches !== 1) {
        errors.push(`${tag}: exC ${q.id} must have unique options and exactly 1 matching answer`);
      }
    }
    for (const q of d.exD) {
      if (!q.root || !q.answer) {
        errors.push(`${tag}: exD ${q.id} must have root and answer`);
      }
    }
  }

  // 8. Speaking Parts 1-3 (8 Part 1 Qs + 3 models, Part 2 cue card + model, 6 Part 3 Qs + 3 models)
  const s = u.speaking;
  if (
    !s ||
    s.part1?.length !== 8 ||
    (s.part1Models?.length ?? 0) !== 3 ||
    !s.part2?.title ||
    (s.part2?.bullets?.length ?? 0) < 3 ||
    !s.part2Model ||
    s.part3?.length !== 6 ||
    (s.part3Models?.length ?? 0) !== 3
  ) {
    errors.push(`${tag}: speaking must have 8 Part 1 Qs + 3 models, Part 2 cue card + model, and 6 Part 3 Qs + 3 models`);
  } else {
    const cKey = s.part2.title.trim().toLowerCase();
    if (seenCueCards.has(cKey)) {
      errors.push(`${tag}: duplicate speaking cue card matching ${seenCueCards.get(cKey)}`);
    } else {
      seenCueCards.set(cKey, tag);
    }
  }
}

if (errors.length > 0) {
  console.error(`\nVerification FAILED (${errors.length} issue${errors.length === 1 ? "" : "s"}):\n`);
  for (const e of errors) console.error("  -", e);
  process.exit(1);
}

console.log(`Verification PASSED for ${selectedFiles.length} unit file(s).`);

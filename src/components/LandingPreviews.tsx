"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Mic, Pause, Play } from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";
import {
  getUnitReadingPassage,
  UNIT_1_ESSAY_PHRASES,
  UNIT_1_VOCAB,
  VocabItem,
} from "@/lib/units-data";
import {
  UNIT_1_BREAKDOWN,
  UNIT_1_DRILLS,
  UNIT_1_ESSAY_STUDIO,
  UNIT_1_MODEL_ESSAY,
  UNIT_1_SPEAKING,
  UNIT_1_VOCAB_MATRIX,
  UNIT_PARTS,
  UnitPartId,
} from "@/lib/unit-parts-data";

function formatClockSec(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * Large live preview of the real /session screen for the Hero.
 * Interactive: tap any highlighted word in the real Unit 1 passage, or pause/resume the rolling timer.
 */
export function HeroSessionPreview() {
  const prefersReducedMotion = useReducedMotion();
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const passage = useMemo(() => getUnitReadingPassage(1), []);
  const vocabById = useMemo(
    () => new Map(UNIT_1_VOCAB.map((v) => [v.id, v])),
    []
  );

  const [selectedWord, setSelectedWord] = useState<VocabItem>(UNIT_1_VOCAB[0]);
  const [running, setRunning] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [accumMs, setAccumMs] = useState(742_000); // 12:22 realistic mid-session timestamp
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsedSec = Math.floor(
    (accumMs + (running && startedAt ? Math.max(0, now - startedAt) : 0)) / 1000
  );

  const toggleTimer = () => {
    const ts = Date.now();
    setNow(ts);
    if (running) {
      setAccumMs((prev) => prev + (startedAt ? Math.max(0, ts - startedAt) : 0));
      setStartedAt(null);
      setRunning(false);
    } else {
      setStartedAt(ts);
      setRunning(true);
    }
  };

  return (
    <div
      aria-label="Live preview of the Tomeband study session"
      className="rounded-3xl bg-[#faf7f2] border border-[#e2dbd0] shadow-[0_12px_40px_rgba(26,25,23,0.06)] overflow-hidden"
    >
      {/* Real Session Focus Header */}
      <div className="bg-[var(--bg-main)] border-b border-[var(--border-subtle)] px-4 sm:px-6 min-h-[58px] py-1.5 flex items-center justify-between gap-3">
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
          U01 · Advertising
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="min-h-[32px] px-3 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] text-[14px] font-semibold inline-flex items-center">
            <RollingCounter value={formatClockSec(elapsedSec)} />
          </span>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={toggleTimer}
            aria-label={running ? "Pause preview timer" : "Start preview timer"}
            className="min-h-[44px] px-3.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1.5 hover:border-[var(--ink-primary)] cursor-pointer transition-colors"
          >
            {running ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Timer</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Real Step Bar (Step 2 of 8 + Other parts) */}
      <div className="bg-[var(--bg-main)] border-b border-[var(--border-subtle)] px-4 sm:px-6 h-[44px] flex items-center justify-between gap-2 text-[14px]">
        <span className="font-medium text-[var(--ink-primary)] truncate">
          Step <strong className="text-[var(--accent-primary)] tabular-nums-ios">2</strong> of 8
          <span className="text-[var(--ink-muted)]"> · Reading &amp; Summary</span>
        </span>
        <span className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] text-[13px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 shrink-0">
          Other parts <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>

      {/* Real Reading Passage Body */}
      <div className="px-5 sm:px-8 py-6 sm:py-7 grid gap-5 bg-[#faf7f2]">
        <div className="grid gap-1">
          <div className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#1a1917]">
            {passage?.title}
          </div>
          <p className="text-[14px] text-[#5c5852]">
            Tap a green word to inspect its meaning and exam note.
          </p>
        </div>

        <div className="grid gap-4 text-[16px] sm:text-[17px] leading-[1.7] text-[#1a1917]">
          {passage?.paragraphs.slice(0, 2).map((segments, pIdx) => (
            <p key={pIdx}>
              {segments.map((seg, sIdx) => {
                if (seg.type === "text") {
                  return <React.Fragment key={sIdx}>{seg.text}</React.Fragment>;
                }
                const matched = vocabById.get(seg.wordId);
                if (!matched) return null;
                const active = selectedWord.id === matched.id;
                return (
                  <button
                    key={`${pIdx}-${sIdx}-${matched.id}`}
                    type="button"
                    onClick={() => setSelectedWord(matched)}
                    aria-pressed={active}
                    className={`mx-0.5 px-1.5 py-0.5 rounded-md font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-[#1f6b3a] text-white"
                        : "bg-[#e3efe7] text-[#1f6b3a] hover:bg-[#1f6b3a] hover:text-white"
                    }`}
                  >
                    {seg.displayText ?? matched.word}
                  </button>
                );
              })}
            </p>
          ))}
        </div>

        {/* Inline Margin Footnote */}
        <div className="border-t border-[#e2dcd2] pt-4 grid gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[17px] font-semibold text-[#1a1917]">
              {selectedWord.word}{" "}
              <span className="text-[14px] font-normal text-[#5c5852]">({selectedWord.pos})</span>
            </span>
            <span className="text-[14px] font-medium text-[#1f6b3a]">
              {selectedWord.collocation}
            </span>
          </div>
          <p className="text-[15px] leading-[1.6] text-[#1a1917]">{selectedWord.definition}</p>
          <p className="text-[14px] leading-[1.55] text-[#5c5852]">
            Note: {selectedWord.warning}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive "One unit, 8 steps" explorer using real Unit 1 content.
 */
export function EightStepExplorer() {
  const prefersReducedMotion = useReducedMotion();
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const [activePartId, setActivePartId] = useState<UnitPartId>("p1");
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  // Step 1 flashcard state
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);

  // Step 2 reading word state
  const passage = useMemo(() => getUnitReadingPassage(1), []);
  const vocabById = useMemo(() => new Map(UNIT_1_VOCAB.map((v) => [v.id, v])), []);
  const [readWord, setReadWord] = useState<VocabItem>(UNIT_1_VOCAB[10] ?? UNIT_1_VOCAB[0]); // be bombarded with

  // Step 6 writing sheet sample
  const [essayPreview, setEssayPreview] = useState(
    "Companies often use celebrity endorsement to create a false need. As a result, young people are bombarded with adverts and fall into impulse buying."
  );

  // Step 7 real drill preview
  const [drillAnswers, setDrillAnswers] = useState<Record<string, string>>({});

  const selectPart = (nextId: UnitPartId) => {
    const curIdx = UNIT_PARTS.findIndex((p) => p.id === activePartId);
    const nextIdx = UNIT_PARTS.findIndex((p) => p.id === nextId);
    setSlideDir(nextIdx >= curIdx ? 1 : -1);
    setActivePartId(nextId);
  };

  const activeIdx = UNIT_PARTS.findIndex((p) => p.id === activePartId);
  const sampleCard = UNIT_1_VOCAB[cardIdx] ?? UNIT_1_VOCAB[0];
  const essayWordCount = essayPreview.trim().split(/\s+/).filter(Boolean).length;
  const essayHits = UNIT_1_ESSAY_PHRASES.filter((p) =>
    essayPreview.toLowerCase().includes(p.toLowerCase())
  );

  return (
    <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Clickable 8 Steps List */}
      <div
        role="tablist"
        aria-label="Unit 01 study steps"
        className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2"
      >
        {UNIT_PARTS.map((part, idx) => {
          const active = activePartId === part.id;
          return (
            <motion.button
              key={part.id}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={tapMotion}
              onClick={() => selectPart(part.id)}
              className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                active
                  ? "bg-[#1f6b3a] text-white font-semibold"
                  : "bg-[#f3eee5] text-[#1a1917] hover:bg-[#eae3d7]"
              }`}
            >
              <span className="text-[16px] truncate">
                <span className="tabular-nums-ios opacity-75 mr-2">{idx + 1}.</span>
                {part.title}
              </span>
              <span
                className={`text-[14px] tabular-nums-ios shrink-0 ${
                  active ? "text-white/85" : "text-[#5c5852]"
                }`}
              >
                {part.minutes}m
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Live Preview Panel */}
      <div
        role="tabpanel"
        aria-label={`Preview of step ${activeIdx + 1}: ${UNIT_PARTS[activeIdx]?.title}`}
        className="lg:col-span-8 rounded-3xl bg-white border border-[#e6dfd4] px-6 sm:px-9 py-7 sm:py-8 min-h-[430px] flex flex-col justify-between"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePartId}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: slideDir * 18 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: slideDir * -18 }
            }
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-5"
          >
            {/* STEP 1: FLASHCARD */}
            {activePartId === "p1" && (
              <div className="grid gap-5">
                <div className="flex items-baseline justify-between gap-3 border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 1 · Word List</h3>
                  <span className="text-[15px] text-[#5c5852] tabular-nums-ios">
                    Card {cardIdx + 1} of {UNIT_1_VOCAB.length}
                  </span>
                </div>

                <div className="perspective-1000">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={
                      cardFlipped
                        ? `Showing back of flashcard ${sampleCard.word}`
                        : `Flip flashcard ${sampleCard.word}`
                    }
                    onClick={() => setCardFlipped((f) => !f)}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        setCardFlipped((f) => !f);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {!cardFlipped ? (
                        <motion.div
                          key={`preview-front-${sampleCard.id}`}
                          initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                          className="min-h-[240px] rounded-2xl bg-[#faf7f2] border border-[#e6dfd4] px-5 sm:px-6 py-8 flex flex-col justify-between text-center"
                        >
                          <span className="text-[15px] text-[#5c5852]">{sampleCard.pos}</span>
                          <div className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1a1917] break-words">
                            {sampleCard.word}
                          </div>
                          <span className="text-[15px] font-medium text-[#1f6b3a]">
                            Tap card to flip
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key={`preview-back-${sampleCard.id}`}
                          initial={prefersReducedMotion ? { opacity: 0 } : { rotateY: -80, opacity: 0 }}
                          animate={{ rotateY: 0, opacity: 1 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { rotateY: 80, opacity: 0 }}
                          transition={{ duration: prefersReducedMotion ? 0.05 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                          className="min-h-[240px] rounded-2xl bg-[#faf7f2] border border-[#1f6b3a]/40 px-5 sm:px-6 py-6 flex flex-col justify-between gap-3"
                        >
                          <div className="grid gap-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-[22px] font-semibold">{sampleCard.word}</span>
                              <span className="text-[15px] font-medium text-[#1f6b3a]">
                                {sampleCard.collocation}
                              </span>
                            </div>
                            <p className="text-[17px] leading-[1.6]">{sampleCard.definition}</p>
                          </div>
                          <p className="text-[15px] text-[#5c5852] border-t border-[#e6dfd4] pt-2.5">
                            <strong className="text-[#1f6b3a]">Note:</strong> {sampleCard.warning}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <motion.button
                    type="button"
                    whileTap={tapMotion}
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIdx((i) => (i + 1) % 6);
                    }}
                    className="min-h-[44px] px-4 rounded-full bg-[#ede8df] text-[15px] font-medium text-[#1a1917] hover:bg-[#e4ded3] cursor-pointer"
                  >
                    Next word
                  </motion.button>
                  <span className="text-[15px] text-[#5c5852]">22 words in Unit 01</span>
                </div>
              </div>
            )}

            {/* STEP 2: READING */}
            {activePartId === "p2" && passage && (
              <div className="grid gap-5">
                <div className="border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 2 · {passage.title}</h3>
                </div>
                <p className="text-[18px] leading-[1.75] text-[#1a1917]">
                  {passage.paragraphs[0].map((seg, i) => {
                    if (seg.type === "text") return <React.Fragment key={i}>{seg.text}</React.Fragment>;
                    const w = vocabById.get(seg.wordId);
                    if (!w) return null;
                    const active = readWord.id === w.id;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setReadWord(w)}
                        className={`mx-0.5 px-1.5 py-0.5 rounded-md font-medium cursor-pointer transition-colors ${
                          active
                            ? "bg-[#1f6b3a] text-white"
                            : "bg-[#e3efe7] text-[#1f6b3a] hover:bg-[#1f6b3a] hover:text-white"
                        }`}
                      >
                        {seg.displayText ?? w.word}
                      </button>
                    );
                  })}
                </p>
                <div className="border-t border-[#ece6dd] pt-4 grid gap-1">
                  <div className="text-[17px] font-semibold">
                    {readWord.word}{" "}
                    <span className="text-[15px] font-normal text-[#1f6b3a]">
                      · {readWord.collocation}
                    </span>
                  </div>
                  <p className="text-[16px] text-[#5c5852]">{readWord.definition}</p>
                </div>
              </div>
            )}

            {/* STEP 3: MODEL ESSAY */}
            {activePartId === "p3" && (
              <div className="grid gap-5">
                <div className="border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">
                    Step 3 · {UNIT_1_MODEL_ESSAY.prompt}
                  </h3>
                  <p className="text-[15px] text-[#5c5852] mt-0.5">
                    {UNIT_1_MODEL_ESSAY.band} sample · {UNIT_1_MODEL_ESSAY.wordCount} words
                  </p>
                </div>
                <div className="grid gap-4">
                  {UNIT_1_MODEL_ESSAY.paragraphs.slice(0, 2).map((p) => (
                    <div key={p.id} className="grid gap-1">
                      <span className="text-[14px] font-medium text-[#1f6b3a]">
                        {p.label} · {p.role}
                      </span>
                      <p className="text-[17px] leading-[1.7] text-[#1a1917]">{p.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: BREAKDOWN */}
            {activePartId === "p4" && (
              <div className="grid gap-4">
                <div className="border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 4 · Paragraph Breakdown</h3>
                </div>
                <div className="divide-y divide-[#ece6dd]">
                  {UNIT_1_BREAKDOWN.slice(0, 3).map((row) => (
                    <div key={row.id} className="py-3.5 grid sm:grid-cols-12 gap-3 text-[16px]">
                      <div className="sm:col-span-4 font-semibold text-[#1f6b3a]">{row.slot}</div>
                      <div className="sm:col-span-8 grid gap-1 text-[#1a1917]">
                        <div>{row.body1}</div>
                        <div className="text-[#5c5852]">{row.body2}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 5: WORD UPGRADES */}
            {activePartId === "p5" && (
              <div className="grid gap-4">
                <div className="border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 5 · Vocabulary Breakdown</h3>
                </div>
                <div className="divide-y divide-[#ece6dd]">
                  {UNIT_1_VOCAB_MATRIX.usage.slice(0, 4).map((item) => (
                    <div key={item.band8} className="py-3.5 grid gap-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        {item.band6 && (
                          <span className="text-[15px] line-through text-[#78736c]">
                            {item.band6}
                          </span>
                        )}
                        <span className="text-[18px] font-semibold text-[#1a1917]">{item.band8}</span>
                      </div>
                      <span className="text-[15px] text-[#5c5852] leading-[1.55]">{item.note}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 6: ESSAY STUDIO */}
            {activePartId === "p6" && (
              <div className="grid gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 6 · Essay Writing Sheet</h3>
                  <span className="text-[15px] text-[#5c5852] tabular-nums-ios">
                    <RollingCounter value={`${essayWordCount}`} className="font-semibold text-[#1a1917]" /> / 250 words
                  </span>
                </div>
                <p className="text-[16px] text-[#5c5852]">{UNIT_1_ESSAY_STUDIO.prompt}</p>
                <textarea
                  rows={4}
                  value={essayPreview}
                  onChange={(e) => setEssayPreview(e.target.value)}
                  aria-label="Try typing an IELTS essay sentence"
                  className="w-full rounded-2xl bg-[#faf7f2] border border-[#e6dfd4] px-4 py-3 text-[17px] leading-[1.65] text-[#1a1917] outline-none focus:border-[#1f6b3a]"
                />
                <div className="flex flex-wrap gap-2">
                  {UNIT_1_ESSAY_PHRASES.slice(0, 6).map((phrase) => {
                    const hit = essayHits.includes(phrase);
                    return (
                      <span
                        key={phrase}
                        className={`px-3 py-1 rounded-full text-[14px] ${
                          hit
                            ? "bg-[#e3efe7] text-[#1f6b3a] font-medium"
                            : "bg-[#ede8df] text-[#5c5852]"
                        }`}
                      >
                        {phrase}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 7: 4 DRILLS */}
            {activePartId === "p7" && (
              <div className="grid gap-4">
                <div className="border-b border-[#ece6dd] pb-3">
                  <h3 className="text-[20px] font-semibold">Step 7 · Matching Drill (Exercise A)</h3>
                </div>
                <div className="divide-y divide-[#ece6dd]">
                  {UNIT_1_DRILLS.exA.slice(0, 3).map((q, idx) => {
                    const picked = drillAnswers[q.id];
                    const right = picked === q.answer;
                    return (
                      <div key={q.id} className="py-3.5 grid gap-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[18px] font-semibold">
                            {idx + 1}. {q.prompt}
                          </span>
                          {picked && (
                            <span className={`text-[14px] font-medium ${right ? "text-[#1f6b3a]" : "text-[#8a4f0e]"}`}>
                              {right ? "Correct" : `Try "${q.answer}"`}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt) => (
                            <motion.button
                              key={opt}
                              type="button"
                              whileTap={tapMotion}
                              onClick={() => setDrillAnswers((p) => ({ ...p, [q.id]: opt }))}
                              className={`min-h-[44px] px-4 rounded-xl border text-[15px] font-medium cursor-pointer transition-colors ${
                                picked === opt
                                  ? "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                                  : "bg-[#faf7f2] border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                              }`}
                            >
                              {opt}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 8: SPEAKING CUE CARD */}
            {activePartId === "p8" && (
              <div className="grid gap-5">
                <div className="rounded-2xl bg-[#faf7f2] border border-[#e6dfd4] overflow-hidden">
                  <div className="h-1.5 bg-[#1f6b3a]" />
                  <div className="p-6 grid gap-3.5">
                    <span className="text-[15px] font-medium text-[#1f6b3a]">Part 2 Cue Card</span>
                    <h3 className="text-[22px] font-semibold leading-snug text-[#1a1917]">
                      {UNIT_1_SPEAKING.part2.title}
                    </h3>
                    <ul className="list-disc pl-5 text-[17px] leading-[1.65] text-[#5c5852] grid gap-1.5">
                      {UNIT_1_SPEAKING.part2.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 text-[16px]">
                  <span className="font-semibold tabular-nums-ios text-[#1a1917]">
                    01:00 prep · 02:00 talk
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#1f6b3a]">
                    <Mic className="w-4 h-4" aria-hidden="true" /> Built-in prep and talk timers
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * Interactive "Your day" section: 3 real UI fragments (Onboarding minutes, Today queue, Review card).
 */
export function YourDaySection() {
  const prefersReducedMotion = useReducedMotion();
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const [demoMinutes, setDemoMinutes] = useState(45);
  const [reviewFlipped, setReviewFlipped] = useState(false);

  const reviewCard = UNIT_1_VOCAB[2]; // brand awareness
  const maskedReviewExample = reviewCard.example.replace(
    new RegExp(reviewCard.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
    "________"
  );
  const demoUnitsPerWeek = Number(((5 * demoMinutes) / 120).toFixed(1));
  const task1Min = Math.round(demoMinutes * 0.45);
  const task2Min = demoMinutes - task1Min;

  return (
    <div className="divide-y divide-[#e6dfd4] border-t border-b border-[#e6dfd4]">
      {/* Row 1: Answer 7 questions */}
      <div className="py-10 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 grid gap-2.5">
          <span className="text-[15px] font-medium text-[#1f6b3a] tabular-nums-ios">01</span>
          <h3 className="text-[24px] font-semibold tracking-[-0.02em]">
            Answer 7 quick questions
          </h3>
          <p className="text-[17px] leading-[1.7] text-[#5c5852]">
            Pick your goal band, exam date, weakest skill, and daily study time. If all 30 units will not fit before your exam, Tomeband tells you honestly.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-6 grid gap-4">
          <div className="text-[17px] font-semibold text-[#1a1917]">
            How many minutes per study day?
          </div>
          <div className="flex flex-wrap gap-2">
            {[30, 45, 60, 90].map((m) => (
              <motion.button
                key={m}
                type="button"
                whileTap={tapMotion}
                onClick={() => setDemoMinutes(m)}
                aria-pressed={demoMinutes === m}
                className={`min-h-[44px] px-4 rounded-full border text-[15px] font-semibold tabular-nums-ios cursor-pointer transition-colors ${
                  demoMinutes === m
                    ? "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                    : "bg-[#faf7f2] border-[#e2dcd2] text-[#1a1917] hover:border-[#1f6b3a]"
                }`}
              >
                {m} min
              </motion.button>
            ))}
          </div>
          <p className="text-[15px] text-[#5c5852] tabular-nums-ios">
            At 5 days × {demoMinutes} min/day: about{" "}
            <strong className="text-[#1a1917]">{demoUnitsPerWeek} units per week</strong>.
          </p>
        </div>
      </div>

      {/* Row 2: Start a session */}
      <div className="py-10 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 grid gap-2.5">
          <span className="text-[15px] font-medium text-[#1f6b3a] tabular-nums-ios">02</span>
          <h3 className="text-[24px] font-semibold tracking-[-0.02em]">
            Start a focused session
          </h3>
          <p className="text-[17px] leading-[1.7] text-[#5c5852]">
            Today lists only the steps that fit your daily time. Press Start session to study full screen with a timer that survives page refresh.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-6 grid gap-4">
          <div className="flex items-baseline justify-between gap-2 text-[15px]">
            <span className="font-semibold text-[#1a1917]">Today&apos;s plan</span>
            <span className="text-[#5c5852] tabular-nums-ios">{demoMinutes} min total</span>
          </div>
          <div className="divide-y divide-[#ece6dd] border-t border-b border-[#ece6dd] text-[16px]">
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#1f6b3a] text-white inline-flex items-center justify-center">
                  <Check className="w-3 h-3" aria-hidden="true" />
                </span>
                <span className="line-through text-[#5c5852]">Word List</span>
              </span>
              <span className="text-[#5c5852] tabular-nums-ios">{task1Min} min</span>
            </div>
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full border border-[#cfc8bc] inline-block" />
                <span className="font-medium text-[#1a1917]">Reading &amp; Summary</span>
              </span>
              <span className="text-[#5c5852] tabular-nums-ios">{task2Min} min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Review missed words */}
      <div className="py-10 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 grid gap-2.5">
          <span className="text-[15px] font-medium text-[#1f6b3a] tabular-nums-ios">03</span>
          <h3 className="text-[24px] font-semibold tracking-[-0.02em]">
            Review missed words
          </h3>
          <p className="text-[17px] leading-[1.7] text-[#5c5852]">
            Any word you miss in a drill or mark Again moves into Review. Flip one card at a time and pick when to see it next.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-6 grid gap-4">
          <button
            type="button"
            onClick={() => setReviewFlipped((f) => !f)}
            className="w-full text-left rounded-xl bg-[#faf7f2] border border-[#ece6dd] px-5 py-4 grid gap-1.5 cursor-pointer hover:border-[#1f6b3a] transition-colors"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[22px] font-semibold text-[#1a1917]">{reviewCard.word}</span>
              <span className="text-[14px] text-[#1f6b3a] font-medium">
                {reviewFlipped ? reviewCard.collocation : "Tap to flip"}
              </span>
            </div>
            {reviewFlipped ? (
              <p className="text-[16px] leading-[1.6] text-[#5c5852]">{reviewCard.definition}</p>
            ) : (
              <p className="text-[16px] leading-[1.6] text-[#5c5852]">
                &ldquo;{maskedReviewExample}&rdquo;
              </p>
            )}
          </button>

          <div className="grid grid-cols-4 gap-2">
            {[
              ["Again", "10m"],
              ["Hard", "1d"],
              ["Good", "6d"],
              ["Easy", "14d"],
            ].map(([label, time]) => (
              <span
                key={label}
                className={`min-h-[46px] rounded-xl border px-2 py-1.5 flex flex-col items-center justify-center text-center ${
                  label === "Good"
                    ? "bg-[#1f6b3a] border-[#1f6b3a] text-white"
                    : "bg-[#faf7f2] border-[#e6dfd4] text-[#1a1917]"
                }`}
              >
                <span className="text-[14px] font-semibold">{label}</span>
                <span
                  className={`text-[12px] tabular-nums-ios ${
                    label === "Good" ? "text-white/85" : "text-[#5c5852]"
                  }`}
                >
                  {time}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  BookMarked,
  Clock,
  Flame,
  Highlighter,
  Layers,
  Snowflake,
  StickyNote,
  Trash2,
} from "lucide-react";
import { ILLUSTRATIONS } from "@/lib/illustrations";
import { ALL_30_UNITS_META } from "@/lib/units-data";
import { getLocalDateIso } from "@/lib/study-metrics";
import { HighlightColor, useStudy } from "@/lib/study-store";

function formatMinutes(sec: number): string {
  const mins = Math.round(sec / 60);
  if (mins <= 0 && sec > 0) return "<1 min";
  return `${mins} min`;
}

function highlightAccent(color: HighlightColor): string {
  if (color === "sage") return "border-l-[#3d945b] bg-[#60b67d]/12";
  if (color === "sky") return "border-l-[#4a89ba] bg-[#6ba8d6]/12";
  return "border-l-[#d9a72b] bg-[#ecc456]/12";
}

export default function JournalPage() {
  const prefersReducedMotion = useReducedMotion();
  const {
    config,
    metrics,
    sessionLogs,
    highlights,
    marginNotes,
    journalEntries,
    updateConfig,
    addJournalEntry,
    removeHighlight,
    removeMarginNote,
    sendPhraseToReview,
  } = useStudy();

  const [reflection, setReflection] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState<number>(metrics.activeUnit.id);
  const [sentHighlightId, setSentHighlightId] = useState<string | null>(null);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const totalMinutes = Math.round(metrics.totalStudySeconds / 60);

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reflection.trim();
    if (!cleaned) return;
    addJournalEntry({
      date: getLocalDateIso(),
      unitId: selectedUnitId,
      reflection: cleaned,
    });
    setReflection("");
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[760px] px-4 sm:px-6 py-10 sm:py-14 grid gap-10"
    >
      <header className="grid gap-2">
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Journal
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)]">
          A day counts toward your streak after one finished step. Every highlight, note, and reflection stays here.
        </p>
      </header>

      {/* Real-Data Summary Strip */}
      <section
        aria-label="Journal summary"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[var(--accent-primary)]" /> Streak
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {metrics.streakDays} {metrics.streakDays === 1 ? "day" : "days"}
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[var(--accent-primary)]" /> Study time
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {totalMinutes} min
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Highlighter className="w-4 h-4 text-[var(--accent-primary)]" /> Highlights
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {highlights.length}
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1">
          <span className="text-[13px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <StickyNote className="w-4 h-4 text-[var(--accent-primary)]" /> Notes
          </span>
          <span className="text-[24px] font-semibold tabular-nums-ios">
            {marginNotes.length}
          </span>
        </div>
      </section>

      {/* Streak Calendar + Working Streak Freeze */}
      <section
        aria-label="Streak calendar"
        className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 sm:p-6 grid gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold">Streak calendar (last 5 weeks)</h2>
            <p className="text-[14px] text-[var(--ink-muted)]">
              {metrics.frozenDates.length > 0
                ? `${metrics.frozenDates.length} rest day${metrics.frozenDates.length === 1 ? "" : "s"} protected by streak freeze`
                : "Finish at least one step on any day to light it up."}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => updateConfig({ streakFreeze: !config.streakFreeze })}
            className={`min-h-[44px] px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              config.streakFreeze
                ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                : "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
            }`}
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>Streak freeze: {config.streakFreeze ? "On" : "Off"}</span>
          </motion.button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-medium text-[var(--ink-muted)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {metrics.streakCalendar.map((day) => {
            const label = day.studied
              ? `${day.dateIso}: Studied (${day.minutes}m, ${day.stepsCount} steps)`
              : day.frozen
              ? `${day.dateIso}: Streak frozen`
              : `${day.dateIso}: No finished step`;
            return (
              <div
                key={day.dateIso}
                title={label}
                className={`min-h-[40px] rounded-xl flex flex-col items-center justify-center text-[13px] tabular-nums-ios transition-colors ${
                  day.studied
                    ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)] font-semibold"
                    : day.frozen
                    ? "bg-[var(--bg-sky-panel)] text-[var(--ink-primary)] border border-[var(--accent-primary)]/40 font-medium"
                    : "bg-[var(--bg-surface)]/75 text-[var(--ink-muted)]"
                } ${day.isToday ? "ring-2 ring-[var(--ink-primary)] ring-offset-1 ring-offset-[var(--bg-card)]" : ""}`}
              >
                <span>{day.dayOfMonth}</span>
                {day.frozen && <Snowflake className="w-3 h-3 mt-0.5" />}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[13px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[var(--accent-primary)]" /> Finished a step
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[var(--bg-sky-panel)] border border-[var(--accent-primary)]/40" /> Frozen rest day (1/week)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[var(--bg-surface)]" /> Rest
          </span>
        </div>
      </section>

      {/* "What did I learn?" Reflections */}
      <section aria-label="Study reflections" className="grid gap-4">
        <div className="grid gap-1">
          <h2 className="text-[22px] font-semibold">What did I learn?</h2>
          <p className="text-[15px] text-[var(--ink-muted)]">
            Capture one takeaway after a study session or anytime at your desk.
          </p>
        </div>

        <form onSubmit={handleSaveReflection} className="grid gap-3">
          <textarea
            rows={3}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Write a collocation, grammar rule, or idea you want to remember..."
            aria-label="What did I learn?"
            className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 text-[16px] leading-[1.6] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(Number(e.target.value))}
              aria-label="Related unit"
              className="min-h-[44px] max-w-full px-3.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[16px] text-[var(--ink-primary)]"
            >
              {ALL_30_UNITS_META.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} · {u.title}
                </option>
              ))}
            </select>
            <motion.button
              type="submit"
              whileTap={tapMotion}
              disabled={!reflection.trim()}
              className="min-h-[44px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold disabled:opacity-40 cursor-pointer"
            >
              Add reflection
            </motion.button>
          </div>
        </form>

        {journalEntries.length > 0 && (
          <div className="grid gap-3 pt-2">
            {journalEntries.map((entry) => {
              const u = ALL_30_UNITS_META.find((x) => x.id === entry.unitId);
              return (
                <article
                  key={entry.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--ink-muted)] tabular-nums-ios">
                    <span>{entry.date}</span>
                    {u && (
                      <Link
                        href={`/units/${u.id}`}
                        className="text-[var(--accent-primary)] font-medium hover:underline"
                      >
                        {u.code}: {u.title}
                      </Link>
                    )}
                  </div>
                  <p className="font-reading text-[17px] leading-[1.65] text-[var(--ink-primary)]">
                    {entry.reflection}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Highlights & Margin Notes */}
      <section aria-label="Highlights and margin notes" className="grid gap-4 border-t border-[var(--border-subtle)] pt-8">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[22px] font-semibold">Highlights &amp; margin notes</h2>
          <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
            {highlights.length + marginNotes.length} saved
          </span>
        </div>

        {highlights.length === 0 && marginNotes.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-3">
            <p className="text-[16px] text-[var(--ink-muted)]">
              No highlights or margin notes yet. Select any text while reading a unit to highlight it in 3 colours or save a note.
            </p>
            <div>
              <Link
                href={`/units/${metrics.activeUnit.id}`}
                className="text-[15px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:underline"
              >
                Open {metrics.activeUnit.code}: {metrics.activeUnit.title} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            {highlights.map((hl) => {
              const u = ALL_30_UNITS_META.find((x) => x.id === hl.unitId);
              return (
                <div
                  key={hl.id}
                  className={`rounded-2xl border border-[var(--border-subtle)] border-l-[4px] p-4 grid gap-2 ${highlightAccent(
                    hl.color
                  )}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--ink-muted)]">
                    {u && (
                      <Link
                        href={`/units/${u.id}`}
                        className="font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        {u.code} · {u.title} ({hl.partId.toUpperCase()})
                      </Link>
                    )}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          sendPhraseToReview(hl.unitId, hl.quote, hl.note);
                          setSentHighlightId(hl.id);
                        }}
                        className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        {sentHighlightId === hl.id ? "Queued" : "Send to Review"}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete highlight"
                        onClick={() => removeHighlight(hl.id)}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="font-reading text-[17px] leading-[1.65] text-[var(--ink-primary)]">
                    &ldquo;{hl.quote}&rdquo;
                  </p>
                  {hl.note && (
                    <p className="text-[15px] text-[var(--ink-muted)]">{hl.note}</p>
                  )}
                </div>
              );
            })}

            {marginNotes.map((note) => {
              const u = ALL_30_UNITS_META.find((x) => x.id === note.unitId);
              return (
                <div
                  key={note.id}
                  className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 flex items-start justify-between gap-3"
                >
                  <div className="grid gap-1">
                    {u && (
                      <Link
                        href={`/units/${u.id}`}
                        className="text-[13px] font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        {u.code} · {u.title} ({note.partId.toUpperCase()})
                      </Link>
                    )}
                    <p className="text-[16px] leading-[1.6] text-[var(--ink-primary)] whitespace-pre-wrap">
                      {note.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={() => removeMarginNote(note.id)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Study Session Log */}
      <section aria-label="Recent sessions" className="grid gap-4 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="text-[22px] font-semibold">Study sessions</h2>
        {sessionLogs.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-4">
            {ILLUSTRATIONS.emptyJournal ? (
              <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-paper)]">
                <Image
                  src={ILLUSTRATIONS.emptyJournal}
                  alt="Hand-painted gouache illustration of a closed green linen notebook with a pencil and pressed leaf"
                  fill
                  loading="lazy"
                  sizes="128px"
                  className="object-cover unit-art"
                />
              </div>
            ) : (
              <BookMarked className="w-6 h-6 text-[var(--accent-primary)]" />
            )}
            <p className="text-[16px] text-[var(--ink-muted)]">
              No timed sessions logged yet. Start your first session to record real minutes and build your streak.
            </p>
            <div>
              <Link
                href="/session"
                className="min-h-[46px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center gap-2 hover:opacity-92"
              >
                <span>Start a session</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {sessionLogs.slice(0, 20).map((log) => (
              <li key={log.id} className="py-4 flex items-baseline justify-between gap-4">
                <div className="grid gap-0.5 min-w-0">
                  <Link
                    href={`/units/${log.unitId}`}
                    className="text-[17px] font-medium truncate hover:text-[var(--accent-primary)]"
                  >
                    {log.unitCode}: {log.unitTitle}
                  </Link>
                  <span className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
                    {log.date} · {log.completedTaskIds.length} step
                    {log.completedTaskIds.length === 1 ? "" : "s"} done
                  </span>
                </div>
                <span className="text-[15px] font-medium text-[var(--accent-primary)] tabular-nums-ios shrink-0">
                  {formatMinutes(log.durationSec)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.div>
  );
}

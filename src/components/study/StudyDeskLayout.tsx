"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bookmark,
  Check,
  Highlighter,
  Layers,
  MessageSquarePlus,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { ILLUSTRATIONS } from "@/lib/illustrations";
import { HighlightColor, useStudy } from "@/lib/study-store";
import { UnitPartId } from "@/lib/unit-parts-data";

interface StudyDeskLayoutProps {
  unitId: number;
  partId: UnitPartId;
  stepNumber: number;
  totalSteps: number;
  stepTitle: string;
  slideDir: 1 | -1;
  compact?: boolean;
  children: React.ReactNode;
}

const HIGHLIGHT_SWATCHES: {
  color: HighlightColor;
  label: string;
  dot: string;
  cardClass: string;
}[] = [
  {
    color: "amber",
    label: "Amber",
    dot: "bg-[#ecc456]",
    cardClass: "border-l-[3px] border-l-[#d9a72b] bg-[#ecc456]/12",
  },
  {
    color: "sage",
    label: "Sage",
    dot: "bg-[#60b67d]",
    cardClass: "border-l-[3px] border-l-[#3d945b] bg-[#60b67d]/12",
  },
  {
    color: "sky",
    label: "Sky",
    dot: "bg-[#6ba8d6]",
    cardClass: "border-l-[3px] border-l-[#4a89ba] bg-[#6ba8d6]/12",
  },
];

function getHighlightCardClass(color: HighlightColor): string {
  return HIGHLIGHT_SWATCHES.find((s) => s.color === color)?.cardClass ?? HIGHLIGHT_SWATCHES[0].cardClass;
}

export function StudyDeskLayout({
  unitId,
  partId,
  stepNumber,
  totalSteps,
  stepTitle,
  slideDir,
  compact = false,
  children,
}: StudyDeskLayoutProps) {
  const prefersReducedMotion = useReducedMotion();
  const {
    highlights,
    marginNotes,
    addHighlight,
    updateHighlight,
    removeHighlight,
    upsertMarginNote,
    removeMarginNote,
    sendPhraseToReview,
  } = useStudy();

  const pageRef = useRef<HTMLDivElement | null>(null);
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);
  const selectionDebounceRef = useRef<number | null>(null);

  const [selectionState, setSelectionState] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [newNoteText, setNewNoteText] = useState("");
  const [editingHighlightId, setEditingHighlightId] = useState<string | null>(null);
  const [editingHighlightNote, setEditingHighlightNote] = useState("");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const unitStepHighlights = useMemo(
    () => highlights.filter((h) => h.unitId === unitId && h.partId === partId),
    [highlights, unitId, partId]
  );

  const unitStepNotes = useMemo(
    () => marginNotes.filter((n) => n.unitId === unitId && n.partId === partId),
    [marginNotes, unitId, partId]
  );

  const totalItemsCount = unitStepHighlights.length + unitStepNotes.length;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const readSelection = useCallback(() => {
    if (typeof window === "undefined" || !pageRef.current) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelectionState(null);
      return;
    }
    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")
    ) {
      setSelectionState(null);
      return;
    }
    const text = sel.toString().trim().replace(/\s+/g, " ");
    if (text.length < 2 || text.length > 280) {
      setSelectionState(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!pageRef.current.contains(range.commonAncestorContainer)) {
      setSelectionState(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    const containerRect = pageRef.current.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const top = Math.max(8, rect.top - containerRect.top - 56);
    const centerLeft = rect.left - containerRect.left + rect.width / 2;
    const clampedLeft = Math.min(Math.max(140, centerLeft), Math.max(140, containerRect.width - 140));
    setSelectionState({ text, top, left: clampedLeft });
  }, []);

  // Listen to native selectionchange (essential for iOS/Android touch-handle dragging!)
  useEffect(() => {
    const onSelectionChange = () => {
      if (selectionDebounceRef.current) window.clearTimeout(selectionDebounceRef.current);
      selectionDebounceRef.current = window.setTimeout(() => {
        readSelection();
      }, 90);
    };
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-highlighter-popover='true']")) return;
      if (pageRef.current && !pageRef.current.contains(target)) {
        setSelectionState(null);
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => {
      document.removeEventListener("selectionchange", onSelectionChange);
      document.removeEventListener("pointerdown", onDocPointerDown);
      if (selectionDebounceRef.current) window.clearTimeout(selectionDebounceRef.current);
    };
  }, [readSelection]);

  // Track mobile virtual keyboard height so bottom toolbar & notes sheet stay cleanly visible above it
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const updateOffset = () => {
      const kbHeight = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(kbHeight > 80 ? kbHeight : 0);
    };
    vv.addEventListener("resize", updateOffset);
    vv.addEventListener("scroll", updateOffset);
    return () => {
      vv.removeEventListener("resize", updateOffset);
      vv.removeEventListener("scroll", updateOffset);
    };
  }, []);

  const clearSelection = () => {
    setSelectionState(null);
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore
    }
  };

  const handleCreateHighlight = (color: HighlightColor, openNoteEditor = false) => {
    if (!selectionState) return;
    const created = addHighlight({
      unitId,
      partId,
      quote: selectionState.text,
      color,
    });
    clearSelection();
    showToast("Highlighted and saved to Journal");
    if (openNoteEditor) {
      setEditingHighlightId(created.id);
      setEditingHighlightNote("");
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobileSheetOpen(true);
      }
    }
  };

  const handleSendSelectionToReview = () => {
    if (!selectionState) return;
    sendPhraseToReview(unitId, selectionState.text, `Highlighted on Step ${stepNumber} (${stepTitle})`);
    clearSelection();
    showToast("Sent to Review queue");
  };

  const handleSaveMarginNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newNoteText.trim();
    if (!cleaned) return;
    upsertMarginNote(unitId, partId, cleaned);
    setNewNoteText("");
    showToast("Note saved to Journal");
  };

  const renderNotesContent = () => (
    <div className="grid gap-5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--ink-primary)]">
          <StickyNote className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>Margin notes</span>
        </div>
        <span className="text-[13px] text-[var(--ink-muted)] tabular-nums-ios">
          {totalItemsCount} saved
        </span>
      </div>

      <p className="text-[14px] leading-[1.55] text-[var(--ink-muted)]">
        Select any text on the page to highlight in 3 colours, add a note, or send it to Review.
      </p>

      {totalItemsCount === 0 && ILLUSTRATIONS.emptyNotes && (
        <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-paper)]">
          <Image
            src={ILLUSTRATIONS.emptyNotes}
            alt="Hand-painted gouache illustration of a fountain pen beside three pastel highlighter strokes on cream paper"
            fill
            loading="lazy"
            sizes="112px"
            className="object-cover unit-art"
          />
        </div>
      )}

      {/* Add Margin Note Form */}
      <form onSubmit={handleSaveMarginNote} className="grid gap-2.5">
        <textarea
          ref={noteInputRef}
          rows={3}
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          placeholder="Write a margin note for this step..."
          aria-label="Write a margin note"
          className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-[16px] leading-[1.55] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)] resize-y"
        />
        <motion.button
          type="submit"
          whileTap={tapMotion}
          disabled={!newNoteText.trim()}
          className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold justify-self-start disabled:opacity-40 cursor-pointer transition-opacity"
        >
          Save note
        </motion.button>
      </form>

      {/* Highlights List */}
      {unitStepHighlights.length > 0 && (
        <div className="grid gap-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <Highlighter className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            Highlights ({unitStepHighlights.length})
          </div>
          {unitStepHighlights.map((hl) => {
            const isEditing = editingHighlightId === hl.id;
            return (
              <div
                key={hl.id}
                className={`rounded-xl p-3 grid gap-2 border border-[var(--border-subtle)] ${getHighlightCardClass(
                  hl.color
                )}`}
              >
                <p className="font-reading text-[15px] leading-[1.55] text-[var(--ink-primary)]">
                  &ldquo;{hl.quote}&rdquo;
                </p>

                {isEditing ? (
                  <div className="grid gap-2">
                    <textarea
                      rows={2}
                      value={editingHighlightNote}
                      onChange={(e) => setEditingHighlightNote(e.target.value)}
                      placeholder="Add a note about this highlight..."
                      className="w-full rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2.5 py-2 text-[16px] text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateHighlight(hl.id, { note: editingHighlightNote.trim() });
                          setEditingHighlightId(null);
                        }}
                        className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingHighlightId(null)}
                        className="min-h-[44px] px-3 text-[14px] text-[var(--ink-muted)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : hl.note ? (
                  <p className="text-[14px] leading-[1.5] text-[var(--ink-muted)]">{hl.note}</p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1">
                    {HIGHLIGHT_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        aria-label={`Set highlight to ${sw.label}`}
                        onClick={() => updateHighlight(hl.id, { color: sw.color })}
                        className="min-h-[44px] min-w-[36px] inline-flex items-center justify-center cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-full ${sw.dot} ${
                            hl.color === sw.color ? "ring-2 ring-[var(--ink-primary)] ring-offset-1" : "opacity-65"
                          }`}
                        />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHighlightId(hl.id);
                        setEditingHighlightNote(hl.note ?? "");
                      }}
                      className="min-h-[44px] px-2 text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      {hl.note ? "Edit note" : "+ Note"}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        sendPhraseToReview(unitId, hl.quote, hl.note || `Step ${stepNumber}: ${stepTitle}`);
                        showToast("Sent to Review queue");
                      }}
                      title="Send to Review"
                      className="min-h-[44px] px-2.5 text-[13px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      Review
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
              </div>
            );
          })}
        </div>
      )}

      {/* Margin Notes List */}
      {unitStepNotes.length > 0 && (
        <div className="grid gap-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink-muted)]">
            Notes ({unitStepNotes.length})
          </div>
          {unitStepNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-xl p-3 bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-start justify-between gap-2"
            >
              <p className="text-[15px] leading-[1.55] text-[var(--ink-primary)] whitespace-pre-wrap">
                {note.text}
              </p>
              <button
                type="button"
                aria-label="Delete margin note"
                onClick={() => removeMarginNote(note.id)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={
        compact
          ? "relative grid grid-cols-1 items-start"
          : "relative grid lg:grid-cols-[minmax(0,1fr)_310px] gap-6 lg:gap-8 items-start"
      }
    >
      {/* LEFT: Open Paper Page on the Desk with Bookmark Ribbon + Soft Page Turn */}
      <div
        ref={pageRef}
        onMouseUp={readSelection}
        onTouchEnd={() => window.setTimeout(readSelection, 120)}
        className="relative rounded-3xl bg-[var(--bg-paper)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] px-4 sm:px-9 pt-10 pb-8 sm:py-11 min-w-0"
      >
        {/* Tactile Bookmark Ribbon on the Current Step */}
        <div
          aria-label={`Bookmarked at Step ${stepNumber} of ${totalSteps}`}
          className="absolute -top-px right-5 sm:right-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-b-xl bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[12px] font-semibold shadow-xs select-none"
        >
          <Bookmark className="w-3.5 h-3.5 fill-current" />
          <span className="tabular-nums-ios">
            Step {stepNumber}/{totalSteps}
          </span>
        </div>

        {/* DESKTOP Selection Highlighter Popover (hidden on touch/mobile so it never collides with phone Copy menu) */}
        <AnimatePresence>
          {selectionState && (
            <motion.div
              data-highlighter-popover="true"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              style={{
                top: selectionState.top,
                left: selectionState.left,
                transform: "translateX(-50%)",
              }}
              className="hidden lg:flex absolute z-30 items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[var(--bg-dark)] text-[#faf7f2] shadow-lg border border-white/10"
            >
              {HIGHLIGHT_SWATCHES.map((sw) => (
                <button
                  key={sw.color}
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  aria-label={`Highlight in ${sw.label}`}
                  title={`Highlight (${sw.label})`}
                  onClick={() => handleCreateHighlight(sw.color, false)}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                >
                  <span className={`w-6 h-6 rounded-full ${sw.dot}`} />
                </button>
              ))}
              <span className="w-px h-4 bg-white/20 mx-0.5" />
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => handleCreateHighlight("amber", true)}
                className="min-h-[36px] px-2.5 rounded-full text-[13px] font-medium inline-flex items-center gap-1 hover:bg-white/15 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Note</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={handleSendSelectionToReview}
                className="min-h-[36px] px-3 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[13px] font-semibold inline-flex items-center gap-1 hover:opacity-92 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Send to Review</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Soft Page-Turn Content Wrapper */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${unitId}-${partId}`}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: slideDir * 22 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: slideDir * -18 }
            }
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* MOBILE / TOUCH Bottom Highlighting Toolbar — stays at bottom so it NEVER clashes with native Copy menu */}
      <AnimatePresence>
        {selectionState && (
          <motion.div
            data-highlighter-popover="true"
            role="toolbar"
            aria-label="Highlight selected text"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.16 }}
            style={{
              bottom:
                keyboardOffset > 0
                  ? `${keyboardOffset + 12}px`
                  : "calc(72px + env(safe-area-inset-bottom))",
            }}
            className="lg:hidden fixed inset-x-3 z-50 mx-auto max-w-[460px] rounded-2xl bg-[var(--bg-dark)] text-[#faf7f2] shadow-2xl border border-white/15 px-3 py-2 grid gap-1.5"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[12px] text-white/75 truncate">
                &ldquo;{selectionState.text}&rdquo;
              </span>
              <button
                type="button"
                aria-label="Dismiss highlight toolbar"
                onPointerDown={(e) => e.preventDefault()}
                onClick={clearSelection}
                className="min-h-[44px] min-w-[44px] -mr-1 inline-flex items-center justify-center rounded-full text-white/75 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw.color}
                    type="button"
                    onPointerDown={(e) => e.preventDefault()}
                    aria-label={`Highlight in ${sw.label}`}
                    onClick={() => handleCreateHighlight(sw.color, false)}
                    className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center hover:bg-white/10 active:bg-white/15 cursor-pointer"
                  >
                    <span className={`w-6 h-6 rounded-full ${sw.dot}`} />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => handleCreateHighlight("amber", true)}
                  className="min-h-[44px] px-3 rounded-xl bg-white/10 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Note</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={handleSendSelectionToReview}
                  className="min-h-[44px] px-3 rounded-xl bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Review</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RIGHT (Desktop): Margin Notes & Highlights Column */}
      {!compact && (
        <aside
          aria-label="Margin notes and highlights"
          className="hidden lg:block sticky top-[122px] rounded-2xl bg-[var(--bg-surface)]/55 border border-[var(--border-subtle)] p-4 max-h-[calc(100dvh-148px)] overflow-y-auto"
        >
          {renderNotesContent()}
        </aside>
      )}

      {/* MOBILE: Compact Button to Open Notes Bottom Sheet */}
      {!compact && (
        <div className="lg:hidden flex justify-end">
          <motion.button
            type="button"
            whileTap={tapMotion}
            onClick={() => setMobileSheetOpen(true)}
            className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] text-[14px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2 cursor-pointer"
          >
            <StickyNote className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Notes &amp; Highlights</span>
            {totalItemsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] text-[12px] tabular-nums-ios">
                {totalItemsCount}
              </span>
            )}
          </motion.button>
        </div>
      )}

      {/* MOBILE BOTTOM SHEET */}
      <AnimatePresence>
        {mobileSheetOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex items-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSheetOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Margin notes and highlights"
              initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              animate={{ y: 0, opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              style={{
                paddingBottom: `max(${keyboardOffset > 0 ? keyboardOffset + 16 : 32}px, env(safe-area-inset-bottom))`,
              }}
              className="relative w-full max-h-[82dvh] rounded-t-3xl bg-[var(--bg-main)] border-t border-[var(--border-subtle)] p-5 overflow-y-auto overscroll-contain scroll-pb-40 shadow-2xl"
            >
              <div className="w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto mb-4" />
              <div className="flex items-center justify-between mb-3">
                <span className="text-[16px] font-semibold">Desk Notes</span>
                <button
                  type="button"
                  aria-label="Close notes"
                  onClick={() => setMobileSheetOpen(false)}
                  className="h-11 w-11 rounded-full bg-[var(--bg-surface)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderNotesContent()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quiet Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            style={{
              bottom: "calc(80px + env(safe-area-inset-bottom))",
            }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[var(--bg-dark)] text-[#faf7f2] text-[14px] font-medium inline-flex items-center gap-2 shadow-lg max-w-[calc(100vw-24px)]"
          >
            <Check className="w-4 h-4 text-[#48ad6c] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

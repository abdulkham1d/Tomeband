"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AtSign,
  Bug,
  Check,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useStudy } from "@/lib/study-store";

export type FeedbackCategory = "feature" | "improvement" | "bug" | "other";
export type FeedbackMood = "love" | "good" | "meh" | "";

const CATEGORIES: {
  id: FeedbackCategory;
  label: string;
  hint: string;
  placeholder: string;
  starters: string[];
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "feature",
    label: "Feature idea",
    hint: "Add something new",
    placeholder: "What new tool or feature would help your IELTS prep the most?",
    starters: ["Pronunciation audio for words", "More Speaking Part 2 timers", "Custom word lists"],
    icon: Lightbulb,
  },
  {
    id: "improvement",
    label: "Improvement",
    hint: "Make it smoother",
    placeholder: "What part of Tomeband could feel clearer, faster, or easier to use?",
    starters: ["Make review cards faster", "Improve mobile reading layout", "More study desk themes"],
    icon: Sparkles,
  },
  {
    id: "bug",
    label: "Bug / typo",
    hint: "Something broke",
    placeholder: "Tell us what happened or which unit / word / drill needs fixing...",
    starters: ["Found a typo in this unit: ", "Something didn't save properly: "],
    icon: Bug,
  },
  {
    id: "other",
    label: "Other",
    hint: "Question or note",
    placeholder: "Share any thought, question, or study story with us...",
    starters: [],
    icon: MessageSquare,
  },
];

const MOODS: { id: Exclude<FeedbackMood, "">; emoji: string; label: string }[] = [
  { id: "love", emoji: "💚", label: "Loving it" },
  { id: "good", emoji: "🙂", label: "Helpful" },
  { id: "meh", emoji: "🤔", label: "Needs work" },
];

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const { config, authUser } = useStudy();

  const [category, setCategory] = useState<FeedbackCategory>("feature");
  const [mood, setMood] = useState<FeedbackMood>("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  useEffect(() => {
    if (!open) return;
    setError(null);
    const focusTimer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleClose = () => {
    onClose();
    window.setTimeout(() => {
      if (sent) {
        setSent(false);
        setMessage("");
        setMood("");
        setError(null);
      }
    }, 220);
  };

  const submitFeedback = async () => {
    if (submitting) return;
    const trimmed = message.trim();
    if (trimmed.length < 4) {
      setError("Please write a short note (at least 4 characters).");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const viewport =
        typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : "";

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          mood,
          message: trimmed,
          contact: contact.trim(),
          page: pathname || "/",
          userName: config.name?.trim() || authUser?.name || "",
          userEmail: authUser?.email || "",
          viewport,
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send feedback right now. Please try again.");
        setSubmitting(false);
        return;
      }

      setSent(true);
      setMessage("");
      setMood("");
      setSubmitting(false);
    } catch {
      setError("Connection error. Please check your internet and try again.");
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitFeedback();
  };

  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#141210]/55 backdrop-blur-[4px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }
            }
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="w-full sm:max-w-[540px] max-h-[92dvh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-[0_24px_70px_rgba(0,0,0,0.28)]"
          >
            {/* Warm book-desk header strip */}
            <div className="relative bg-[var(--bg-sand-panel)]/70 border-b border-[var(--border-subtle)] px-5 sm:px-6 pt-3 sm:pt-5 pb-4 sm:pb-5">
              {/* Mobile sheet handle */}
              <div
                aria-hidden="true"
                className="sm:hidden mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]"
              />
              <div className="flex items-start justify-between gap-3">
                <div className="grid gap-1.5">
                  <span className="inline-flex items-center gap-1.5 w-fit px-2.5 py-0.5 rounded-full bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/20 text-[11px] font-semibold tracking-[0.04em] uppercase text-[var(--accent-primary)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
                    Direct to creator · Telegram
                  </span>
                  <h2
                    id="feedback-modal-title"
                    className="font-reading text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink-primary)]"
                  >
                    Shape what we build next
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)] leading-[1.5]">
                    Share a feature wish, improvement, or spotted typo—your note lands directly on our desk.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close feedback dialog"
                  className="h-10 w-10 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-card)]/80 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div
              style={{ paddingBottom: "max(22px, env(safe-area-inset-bottom))" }}
              className="px-5 sm:px-6 pt-5"
            >
              {sent ? (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.22 }}
                  className="py-6 sm:py-8 grid gap-5 text-center justify-items-center"
                >
                  <motion.div
                    initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 18 }}
                    className="w-14 h-14 rounded-2xl bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)] inline-flex items-center justify-center shadow-xs"
                  >
                    <CheckCircle2 className="w-7 h-7" />
                  </motion.div>
                  <div className="grid gap-1.5 max-w-[38ch]">
                    <p className="font-reading text-[22px] font-semibold text-[var(--ink-primary)]">
                      Note delivered — thank you!
                    </p>
                    <p className="text-[15px] text-[var(--ink-muted)] leading-[1.6]">
                      We read every message on Telegram and use your ideas to keep making Tomeband better.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      onClick={() => {
                        setSent(false);
                        setError(null);
                      }}
                      className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-sand-panel)] text-[14px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors"
                    >
                      Send another note
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={tapMotion}
                      onClick={handleClose}
                      className="min-h-[44px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold cursor-pointer hover:opacity-92 transition-opacity"
                    >
                      Back to study
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="grid gap-4">
                  {/* Category selector cards */}
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((item) => {
                      const Icon = item.icon;
                      const active = category === item.id;
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileTap={tapMotion}
                          onClick={() => setCategory(item.id)}
                          className={`relative min-h-[60px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                            active
                              ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] shadow-[0_2px_10px_rgba(31,107,58,0.08)]"
                              : "bg-[var(--bg-paper)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors ${
                              active
                                ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                                : "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="grid min-w-0">
                            <span
                              className={`text-[14px] leading-tight truncate ${
                                active
                                  ? "font-semibold text-[var(--ink-primary)]"
                                  : "font-medium text-[var(--ink-primary)]"
                              }`}
                            >
                              {item.label}
                            </span>
                            <span className="text-[12px] text-[var(--ink-muted)] truncate">
                              {item.hint}
                            </span>
                          </span>
                          {active && (
                            <span
                              aria-hidden="true"
                              className="ml-auto w-4 h-4 rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] inline-flex items-center justify-center shrink-0"
                            >
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Quick-tap idea starters when message is empty */}
                  {message.length === 0 && activeCategory.starters.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] text-[var(--ink-muted)] mr-0.5">Quick ideas:</span>
                      {activeCategory.starters.map((starter) => (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => {
                            setMessage(starter);
                            textareaRef.current?.focus();
                          }}
                          className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-accent-tint)] border border-transparent hover:border-[var(--accent-primary)]/30 text-[12px] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                        >
                          + {starter.replace(/:\s*$/, "")}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Warm paper note textarea */}
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <label htmlFor="feedback-message" className="font-medium text-[var(--ink-primary)]">
                        Your note
                      </label>
                      <span className="tabular-nums-ios text-[12px] text-[var(--ink-muted)]">
                        {message.length}/2000
                      </span>
                    </div>
                    <textarea
                      ref={textareaRef}
                      id="feedback-message"
                      rows={4}
                      maxLength={2000}
                      required
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (error) setError(null);
                      }}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          void submitFeedback();
                        }
                      }}
                      placeholder={activeCategory.placeholder}
                      className="w-full rounded-2xl bg-[var(--bg-paper)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:ring-3 focus:ring-[var(--accent-primary)]/12 focus:outline-none px-4 py-3 text-[15px] leading-[1.6] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80 resize-y transition-shadow"
                    />
                  </div>

                  {/* Optional quick experience pulse + optional contact */}
                  <div className="grid sm:grid-cols-[auto_1fr] gap-3 items-end">
                    <div className="grid gap-1.5">
                      <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                        How&apos;s Tomeband? (optional)
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        {MOODS.map((m) => {
                          const selected = mood === m.id;
                          return (
                            <motion.button
                              key={m.id}
                              type="button"
                              whileTap={tapMotion}
                              onClick={() => setMood(selected ? "" : m.id)}
                              title={m.label}
                              aria-pressed={selected}
                              className={`min-h-[42px] px-2.5 rounded-xl border text-[13px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                selected
                                  ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--ink-primary)] font-medium"
                                  : "bg-[var(--bg-paper)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
                              }`}
                            >
                              <span aria-hidden="true">{m.emoji}</span>
                              <span className="hidden xs:inline sm:hidden md:inline text-[12px]">
                                {m.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid gap-1.5">
                      <label
                        htmlFor="feedback-contact"
                        className="text-[12px] font-medium text-[var(--ink-muted)]"
                      >
                        Reply contact (optional)
                      </label>
                      <div className="relative flex items-center">
                        <AtSign className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 pointer-events-none" />
                        <input
                          id="feedback-contact"
                          type="text"
                          maxLength={120}
                          value={contact}
                          onChange={(e) => setContact(e.target.value)}
                          placeholder="Telegram @handle or email"
                          className="w-full min-h-[42px] rounded-xl bg-[var(--bg-paper)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:ring-3 focus:ring-[var(--accent-primary)]/12 focus:outline-none pl-9 pr-3.5 py-2 text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80 transition-shadow"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hidden honeypot for spam bots */}
                  <input
                    type="text"
                    name="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl bg-[#b9382c]/10 border border-[#b9382c]/25 px-3.5 py-2.5 text-[13px] text-[#b9382c] font-medium"
                    >
                      {error}
                    </p>
                  )}

                  {/* Footer bar */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                    <span className="text-[12px] text-[var(--ink-muted)] truncate">
                      From <code className="font-mono text-[11px]">{pathname || "/"}</code>
                      <span className="hidden sm:inline"> · ⌘/Ctrl+Enter</span>
                    </span>
                    <motion.button
                      type="submit"
                      whileTap={tapMotion}
                      disabled={submitting || message.trim().length < 4}
                      className="min-h-[46px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer shrink-0 shadow-[0_4px_14px_rgba(31,107,58,0.24)] hover:opacity-95 transition-all"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Send note</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

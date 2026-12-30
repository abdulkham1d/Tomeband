"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bug, CheckCircle2, Lightbulb, MessageSquare, Send, Sparkles, X } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export type FeedbackCategory = "feature" | "improvement" | "bug" | "other";

const CATEGORIES: {
  id: FeedbackCategory;
  label: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "feature",
    label: "Feature idea",
    placeholder: "What feature would help your IELTS study the most?",
    icon: Lightbulb,
  },
  {
    id: "improvement",
    label: "Improvement",
    placeholder: "What could feel smoother, clearer, or faster?",
    icon: Sparkles,
  },
  {
    id: "bug",
    label: "Bug / typo",
    placeholder: "Describe what went wrong or which word/drill had a typo...",
    icon: Bug,
  },
  {
    id: "other",
    label: "Other",
    placeholder: "Share any thought, question, or encouragement...",
    icon: MessageSquare,
  },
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
    }, 80);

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
        setError(null);
      }
    }, 220);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 4) {
      setError("Please write a short message (at least 4 characters).");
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
      setSubmitting(false);
    } catch {
      setError("Connection error. Please check your internet and try again.");
      setSubmitting(false);
    }
  };

  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}
            className="w-full sm:max-w-[500px] max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-xl p-5 sm:p-6 grid gap-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="grid gap-1">
                <h2
                  id="feedback-modal-title"
                  className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]"
                >
                  Suggest a feature or fix
                </h2>
                <p className="text-[14px] text-[var(--ink-muted)] leading-[1.5]">
                  Your note goes directly to the Tomeband creator on Telegram so we can build what helps you most.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close feedback dialog"
                className="h-10 w-10 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sent ? (
              <div className="py-6 grid gap-4 text-center justify-items-center">
                <div className="w-12 h-12 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] inline-flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="grid gap-1 max-w-[36ch]">
                  <p className="text-[18px] font-semibold text-[var(--ink-primary)]">
                    Sent — thank you!
                  </p>
                  <p className="text-[15px] text-[var(--ink-muted)] leading-[1.55]">
                    We read every suggestion and use them to decide what to improve next.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setError(null);
                    }}
                    className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[14px] font-medium text-[var(--ink-primary)] cursor-pointer"
                  >
                    Send another
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-[44px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold cursor-pointer"
                  >
                    Back to study
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid gap-4">
                {/* Category selector */}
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
                        className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl border text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                          active
                            ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold"
                            : "bg-[var(--bg-main)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Message */}
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between text-[13px] text-[var(--ink-muted)]">
                    <label htmlFor="feedback-message" className="font-medium text-[var(--ink-primary)]">
                      Your message
                    </label>
                    <span className="tabular-nums-ios">{message.length}/2000</span>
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
                    placeholder={activeCategory.placeholder}
                    className="w-full rounded-2xl bg-[var(--bg-main)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none px-4 py-3 text-[15px] leading-[1.55] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-y"
                  />
                </div>

                {/* Optional contact */}
                <div className="grid gap-1.5">
                  <label htmlFor="feedback-contact" className="text-[13px] font-medium text-[var(--ink-muted)]">
                    Telegram @username or email (optional — if you want a reply)
                  </label>
                  <input
                    id="feedback-contact"
                    type="text"
                    maxLength={120}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@yourhandle or name@email.com"
                    className="w-full min-h-[44px] rounded-2xl bg-[var(--bg-main)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none px-4 py-2.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                  />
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
                  <p role="alert" className="text-[14px] text-[#b9382c] font-medium">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-[12px] text-[var(--ink-muted)] truncate">
                    Page: <code className="font-mono">{pathname || "/"}</code>
                  </span>
                  <motion.button
                    type="submit"
                    whileTap={tapMotion}
                    disabled={submitting || message.trim().length < 4}
                    className="min-h-[46px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer shrink-0 transition-opacity"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? "Sending..." : "Send feedback"}</span>
                  </motion.button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

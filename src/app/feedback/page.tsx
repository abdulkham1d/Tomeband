"use client";

import React, { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Bug,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import { useStudy } from "@/lib/study-store";

type FeedbackCategory = "feature" | "improvement" | "bug" | "other";

const CATEGORIES: {
  id: FeedbackCategory;
  label: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "feature",
    label: "Feature idea",
    placeholder: "What new feature would help your IELTS study the most?",
    icon: Lightbulb,
  },
  {
    id: "improvement",
    label: "Improvement",
    placeholder: "What could feel clearer, smoother, or faster?",
    icon: Sparkles,
  },
  {
    id: "bug",
    label: "Bug / typo",
    placeholder: "Tell us what went wrong or which unit, word, or drill needs fixing...",
    icon: Bug,
  },
  {
    id: "other",
    label: "Other",
    placeholder: "Share any question, thought, or feedback...",
    icon: MessageSquare,
  },
];

function FeedbackPageContent() {
  const prefersReducedMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const { config, authUser } = useStudy();

  const rawFrom = searchParams.get("from") || "";
  const safeFrom = rawFrom.startsWith("/") && !rawFrom.startsWith("//") ? rawFrom : "";
  const backHref = safeFrom && safeFrom !== "/feedback" ? safeFrom : "/dashboard";

  const [category, setCategory] = useState<FeedbackCategory>("feature");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.98 };
  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const submitFeedback = async () => {
    if (submitting) return;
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
          page: safeFrom || "/feedback",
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitFeedback();
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 grid gap-8"
    >
      <header className="grid gap-3">
        <Link
          href={backHref}
          className="w-fit min-h-[36px] inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
        <div className="grid gap-2">
          <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
            Feedback &amp; ideas
          </h1>
          <p className="text-[17px] text-[var(--ink-muted)] leading-[1.6]">
            Tell us what feature you&apos;d like next, what could work better, or any typo you spotted. Every note goes straight to us on Telegram.
          </p>
        </div>
      </header>

      {sent ? (
        <section className="border-t border-[var(--border-subtle)] pt-8 grid gap-5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] inline-flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="grid gap-1.5">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">
              Sent — thank you!
            </h2>
            <p className="text-[16px] text-[var(--ink-muted)] leading-[1.6]">
              Your note has been delivered. We read every suggestion and use them to decide what to build next.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.button
              type="button"
              whileTap={tapMotion}
              onClick={() => {
                setSent(false);
                setError(null);
                window.setTimeout(() => textareaRef.current?.focus(), 40);
              }}
              className="min-h-[46px] px-5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-sand-panel)] text-[15px] font-medium text-[var(--ink-primary)] cursor-pointer transition-colors"
            >
              Send another
            </motion.button>
            <Link
              href={backHref}
              className="min-h-[46px] px-5 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[15px] font-semibold inline-flex items-center hover:opacity-92 transition-opacity"
            >
              Return to study
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="border-t border-[var(--border-subtle)] pt-7 grid gap-6">
          {/* Category */}
          <div className="grid gap-2.5">
            <span className="text-[15px] font-semibold text-[var(--ink-primary)]">
              Topic
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((item) => {
                const Icon = item.icon;
                const active = category === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={tapMotion}
                    onClick={() => setCategory(item.id)}
                    className={`min-h-[46px] px-3.5 py-2.5 rounded-2xl border text-[14px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      active
                        ? "bg-[var(--bg-accent-tint)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold"
                        : "bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Message */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor="feedback-message" className="text-[15px] font-semibold text-[var(--ink-primary)]">
                Message
              </label>
              <span className="tabular-nums-ios text-[13px] text-[var(--ink-muted)]">
                {message.length}/2000
              </span>
            </div>
            <textarea
              ref={textareaRef}
              id="feedback-message"
              rows={6}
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
              className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none px-4 py-3.5 text-[16px] leading-[1.6] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80 resize-y"
            />
          </div>

          {/* Optional contact */}
          <div className="grid gap-2">
            <label htmlFor="feedback-contact" className="text-[15px] font-semibold text-[var(--ink-primary)]">
              Telegram @username or email{" "}
              <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
            </label>
            <input
              id="feedback-contact"
              type="text"
              maxLength={120}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="@yourhandle or name@email.com — if you want a reply"
              className="w-full min-h-[48px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none px-4 py-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80"
            />
          </div>

          {/* Hidden honeypot */}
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
            <p role="alert" className="text-[15px] text-[#b9382c] font-medium">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[13px] text-[var(--ink-muted)]">
              {safeFrom ? (
                <>
                  Came from <code className="font-mono">{safeFrom}</code>
                </>
              ) : (
                "Sent directly to @tomeband_bot"
              )}
            </span>
            <motion.button
              type="submit"
              whileTap={tapMotion}
              disabled={submitting || message.trim().length < 4}
              className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 disabled:opacity-45 cursor-pointer hover:opacity-92 transition-opacity"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send feedback</span>
                </>
              )}
            </motion.button>
          </div>
        </form>
      )}
    </motion.div>
  );
}

export default function FeedbackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-10 sm:py-16 text-[16px] text-[var(--ink-muted)]">
          Loading...
        </div>
      }
    >
      <FeedbackPageContent />
    </Suspense>
  );
}

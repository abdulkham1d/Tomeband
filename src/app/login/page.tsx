"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, Cloud } from "lucide-react";
import { useStudy } from "@/lib/study-store";

export default function LoginPage() {
  const prefersReducedMotion = useReducedMotion();
  const { supabaseConfigured, authUser, config, signInWithGoogle } = useStudy();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };

  const guestHref = config.onboardingCompleted ? "/dashboard" : "/onboarding";

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    // Always land authorized users on /dashboard (which checks cloud onboarding status)
    const res = await signInWithGoogle("/dashboard");
    if (res.error) {
      setErrorMsg(res.error);
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto max-w-[54ch] px-5 sm:px-6 py-16 sm:py-24 grid gap-8"
    >
      <header className="grid gap-3">
        <p className="text-[15px] font-medium text-[var(--accent-primary)]">
          Optional cloud sync
        </p>
        <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Sign in with Google
        </h1>
        <p className="text-[17px] leading-[1.7] text-[var(--ink-muted)]">
          Sync your 30-unit progress, SM-2 review queue, highlights, margin notes, journal, and mock-test scores across devices. Or study right away as a guest saved locally in this browser.
        </p>
      </header>

      {authUser ? (
        <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-4">
          <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--accent-primary)]">
            <CheckCircle2 className="w-5 h-5" />
            <span>Signed in{authUser.email ? ` as ${authUser.email}` : ""}</span>
          </div>
          <p className="text-[16px] text-[var(--ink-muted)]">
            Your progress is synced automatically to your account.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2"
            >
              <span>Go to Today</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/account"
              className="min-h-[48px] px-5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-medium inline-flex items-center"
            >
              Manage account
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 grid gap-5">
          {supabaseConfigured ? (
            <motion.button
              type="button"
              whileTap={tapMotion}
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="min-h-[52px] w-full px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center justify-center gap-2.5 hover:opacity-92 disabled:opacity-50 cursor-pointer transition-opacity"
            >
              <Cloud className="w-5 h-5" />
              <span>{loading ? "Redirecting to Google..." : "Continue with Google"}</span>
            </motion.button>
          ) : (
            <div className="rounded-2xl bg-[var(--bg-surface)] p-4 text-[15px] leading-[1.6] text-[var(--ink-muted)]">
              <strong className="text-[var(--ink-primary)]">Cloud sync is not configured on this host yet.</strong>{" "}
              Add <code className="text-[13px]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="text-[13px]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to enable Google sign-in. Guest mode works offline right now.
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-[15px] text-[var(--ink-warning)] font-medium">
              {errorMsg}
            </p>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-[15px] text-[var(--ink-muted)]">
              Prefer no account? Everything saves locally.
            </span>
            <Link
              href={guestHref}
              className="min-h-[44px] px-5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-85 transition-opacity shrink-0"
            >
              <span>Continue as guest</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </motion.div>
  );
}

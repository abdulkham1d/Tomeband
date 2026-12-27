"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/onboarding");
  };

  return (
    <div className="min-h-[calc(100svh-72px)] flex items-center justify-center px-6 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[440px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 grid gap-5"
      >
        <div>
          <p className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)] mb-1">SIGN IN TO TOMEBAND</p>
          <h1 className="font-display text-[30px] tracking-[-0.03em] font-normal">Welcome back</h1>
          <p className="text-[14px] text-[var(--ink-muted)] mt-1">
            Sync your 30-unit progress, SM-2 intervals, and Task 2 essay drafts with Supabase.
          </p>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="login-email" className="text-[13px] font-medium text-[var(--ink-muted)]">Email address</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-[46px] px-3.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[15px]"
          />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="login-pass" className="text-[13px] font-medium text-[var(--ink-muted)]">Password</label>
          <input
            id="login-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="min-h-[46px] px-3.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[15px]"
          />
        </div>

        <button
          type="submit"
          className="min-h-[46px] rounded-lg bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-medium text-[15px] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          Sign in &amp; configure weekly plan <ArrowRight className="w-4 h-4" />
        </button>

        <Link
          href="/dashboard"
          className="min-h-[44px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-medium text-[14px] inline-flex items-center justify-center"
        >
          Continue as Guest Preview (Unit 1)
        </Link>
      </form>
    </div>
  );
}

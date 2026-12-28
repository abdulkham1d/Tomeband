"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Tomeband route error:", error);
  }, [error]);

  const handleClearCacheAndReload = () => {
    try {
      window.localStorage.removeItem("tomeband_active_session_v2");
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <div className="min-h-[70dvh] flex items-center justify-center px-5 py-12 bg-[var(--bg-main)] text-[var(--ink-primary)]">
      <div className="max-w-[46ch] w-full rounded-3xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 sm:p-8 grid gap-5">
        <div className="grid gap-2">
          <p className="text-[14px] font-medium text-[var(--accent-primary)]">Tomeband</p>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] leading-[1.2]">
            Something interrupted this page
          </h1>
          <p className="text-[16px] leading-[1.65] text-[var(--ink-muted)]">
            Your saved study progress is safe. Reload to continue, or open Tomeband in Safari or Chrome if you are using an in-app browser.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold cursor-pointer"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="min-h-[48px] px-5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-medium inline-flex items-center"
          >
            Go to Today
          </Link>
          <button
            type="button"
            onClick={handleClearCacheAndReload}
            className="min-h-[48px] px-4 rounded-full text-[14px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            Reload fresh
          </button>
        </div>
      </div>
    </div>
  );
}

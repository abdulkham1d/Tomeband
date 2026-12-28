"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Minimize2 } from "lucide-react";
import { RollingCounter } from "@/components/RollingCounter";

interface FocusModeShellProps {
  active: boolean;
  onExit: () => void;
  progressLabel: string;
  timerLabel?: string | null;
  bottomBar?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Reusable full-screen Focus Mode container used across all 8 unit steps,
 * Study Session, and Review. Uses a single stable subtree around `children`
 * so entering/exiting Focus Mode or pressing Esc never unmounts state or
 * loses typed answers.
 */
export function FocusModeShell({
  active,
  onExit,
  progressLabel,
  timerLabel,
  bottomBar,
  children,
}: FocusModeShellProps) {
  const prefersReducedMotion = useReducedMotion();
  const tapMotion = prefersReducedMotion ? undefined : { scale: 0.97 };
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const enteredNativeFsRef = useRef(false);

  const exitCleanly = useCallback(() => {
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        const res = document.exitFullscreen();
        if (res && typeof res.catch === "function") res.catch(() => {});
      }
    } catch {
      // ignore fullscreen errors
    }
    enteredNativeFsRef.current = false;
    onExit();
  }, [onExit]);

  // Enter native fullscreen where supported; always fall back cleanly to 100dvh overlay
  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (!document.fullscreenElement) {
      try {
        const el = document.documentElement;
        if (typeof el.requestFullscreen === "function") {
          const maybePromise = el.requestFullscreen();
          if (maybePromise && typeof maybePromise.then === "function") {
            maybePromise
              .then(() => {
                enteredNativeFsRef.current = true;
              })
              .catch(() => {
                enteredNativeFsRef.current = false;
              });
          }
        }
      } catch {
        enteredNativeFsRef.current = false;
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        exitCleanly();
      }
    };

    const onFullscreenChange = () => {
      if (enteredNativeFsRef.current && !document.fullscreenElement) {
        enteredNativeFsRef.current = false;
        onExit();
      }
    };

    // Keep focused inputs scrolled cleanly above the mobile virtual keyboard
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA") &&
        scrollContainerRef.current?.contains(target)
      ) {
        window.setTimeout(() => {
          target.scrollIntoView({ block: "center", behavior: prefersReducedMotion ? "auto" : "smooth" });
        }, 120);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [active, exitCleanly, onExit, prefersReducedMotion]);

  return (
    <div
      role={active ? "dialog" : undefined}
      aria-modal={active ? true : undefined}
      aria-label={active ? `Focus mode: ${progressLabel}` : undefined}
      className={
        active
          ? "fixed inset-0 z-50 h-[100dvh] w-full flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]"
          : "contents"
      }
    >
      {active && (
        <header
          style={{ paddingTop: "env(safe-area-inset-top)" }}
          className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 backdrop-blur-md"
        >
          <div className="mx-auto max-w-[780px] min-h-[56px] px-4 sm:px-6 flex items-center justify-between gap-3">
            <span className="text-[15px] font-medium text-[var(--ink-primary)] truncate tabular-nums-ios">
              {progressLabel}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {timerLabel && (
                <span className="min-h-[36px] px-3 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] text-[14px] font-semibold inline-flex items-center">
                  <RollingCounter value={timerLabel} />
                </span>
              )}

              <motion.button
                type="button"
                whileTap={tapMotion}
                onClick={exitCleanly}
                aria-label="Exit focus mode"
                className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] text-[15px] font-medium inline-flex items-center gap-1.5 hover:opacity-85 cursor-pointer transition-opacity"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Exit</span>
              </motion.button>
            </div>
          </div>
        </header>
      )}

      <div
        ref={scrollContainerRef}
        className={
          active
            ? "flex-1 overflow-y-auto overscroll-contain scroll-pb-40"
            : "contents"
        }
      >
        <div className={active ? "mx-auto max-w-[780px] w-full px-4 sm:px-6 py-6 sm:py-10" : "contents"}>
          {children}
        </div>
      </div>

      {active && bottomBar && (
        <div
          style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
          className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-main)]/95 backdrop-blur-md px-4 sm:px-6 pt-3"
        >
          <div className="mx-auto max-w-[780px]">{bottomBar}</div>
        </div>
      )}
    </div>
  );
}

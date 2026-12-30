"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import {
  BarChart3,
  BookMarked,
  CalendarCheck,
  CloudOff,
  Layers,
  Map as MapIcon,
  MessageSquarePlus,
  Moon,
  Play,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { useStudy } from "@/lib/study-store";
import { getAmbientTrackLabel } from "@/lib/ambient-sound";
import { FeedbackModal } from "./FeedbackModal";

export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="grid gap-[3px] shrink-0" aria-hidden="true">
        <span
          className={`block h-[2.5px] w-[16px] rounded-xs ${
            inverse ? "bg-[var(--ink-inverse)]" : "bg-[var(--ink-primary)]"
          }`}
        />
        <span
          className={`block h-[2.5px] w-[16px] rounded-xs ${
            inverse ? "bg-[var(--ink-inverse)]" : "bg-[var(--ink-primary)]"
          }`}
        />
        <span className="block h-[2.5px] w-[16px] rounded-xs bg-[var(--accent-primary)]" />
      </span>
      <span
        className={`text-[18px] font-semibold tracking-[-0.025em] ${
          inverse ? "text-[var(--ink-inverse)]" : "text-[var(--ink-primary)]"
        }`}
      >
        Tomeband
      </span>
    </span>
  );
}

function ThemeToggleButton() {
  const { resolvedTheme, setTheme } = useStudy();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light desk theme" : "Switch to night desk theme"}
      title={isDark ? "Light theme" : "Night theme"}
      className="h-11 w-11 rounded-full inline-flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { config, metrics, authUser, syncStatus, soundStatus, retrySyncNow, resumeSoundFromGesture } =
    useStudy();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Allow any page (e.g. Settings) to open the shared feedback dialog
  useEffect(() => {
    const onOpenFeedback = () => setFeedbackOpen(true);
    window.addEventListener("tomeband:open-feedback", onOpenFeedback);
    return () => window.removeEventListener("tomeband:open-feedback", onOpenFeedback);
  }, []);

  // Keep focused form controls visible above the virtual keyboard on phones
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") {
        window.setTimeout(() => {
          target.scrollIntoView({ block: "center", behavior: "smooth" });
        }, 180);
      }
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  const isFocusRoute =
    pathname === "/session" ||
    pathname.startsWith("/session/") ||
    pathname === "/onboarding";

  const isPublicRoute =
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/login";

  if (isFocusRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-[100dvh] bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[var(--accent-primary)] focus:text-[var(--ink-on-accent)] focus:font-semibold"
          >
            Skip to main content
          </a>
          <main id="main-content" className="min-h-[100dvh]">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  if (isPublicRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[var(--accent-primary)] focus:text-[var(--ink-on-accent)] focus:font-semibold"
          >
            Skip to main content
          </a>
          <header
            style={{ paddingTop: "env(safe-area-inset-top)" }}
            className="sticky top-0 z-30 bg-[var(--bg-main)]/90 backdrop-blur-md border-b border-[var(--border-subtle)]"
          >
            <div className="mx-auto max-w-[920px] min-h-[64px] px-4 sm:px-8 flex items-center justify-between gap-3">
              <Link
                href={authUser || config.onboardingCompleted ? "/dashboard" : "/"}
                className="min-h-[44px] inline-flex items-center"
              >
                <BrandMark />
              </Link>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(true)}
                  aria-label="Send feedback or feature suggestion"
                  title="Suggest a feature or report an issue"
                  className="min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-accent-tint)] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] text-[14px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Feedback</span>
                </button>
                <ThemeToggleButton />
                <Link
                  href={authUser || config.onboardingCompleted ? "/dashboard" : "/onboarding"}
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] sm:text-[15px] font-semibold inline-flex items-center whitespace-nowrap shrink-0 hover:opacity-92 transition-opacity"
                >
                  {authUser ? "Open Today" : "Open Tomeband"}
                </Link>
              </div>
            </div>
          </header>
          <main
            id="main-content"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
            className="flex-1"
          >
            {children}
          </main>
          <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
        </div>
      </MotionConfig>
    );
  }

  const navItems = [
    {
      href: "/dashboard",
      label: "Today",
      icon: CalendarCheck,
      match: (p: string) => p === "/dashboard",
    },
    {
      href: "/units",
      label: "Path",
      icon: MapIcon,
      match: (p: string) => p === "/units" || p.startsWith("/units/") || p === "/path",
    },
    {
      href: "/review",
      label: "Review",
      icon: Layers,
      badge: metrics.dueCardsToday > 0 ? String(metrics.dueCardsToday) : undefined,
      match: (p: string) => p === "/review",
    },
    {
      href: "/analytics",
      label: "Dashboard",
      icon: BarChart3,
      match: (p: string) => p === "/analytics",
    },
    {
      href: "/journal",
      label: "Journal",
      icon: BookMarked,
      match: (p: string) => p === "/journal",
    },
  ];

  const profileActive = pathname === "/account";
  const settingsActive = pathname === "/settings";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[var(--accent-primary)] focus:text-[var(--ink-on-accent)] focus:font-semibold"
        >
          Skip to main content
        </a>
        {/* Top Bar: Brand + 5 Nav Items (desktop) + Theme / Profile / Settings in Top Corner */}
        <header
          style={{ paddingTop: "env(safe-area-inset-top)" }}
          className="sticky top-0 z-30 bg-[var(--bg-main)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]"
        >
          <div className="mx-auto max-w-[1160px] min-h-[60px] px-3 sm:px-6 flex items-center justify-between gap-2">
            <Link href="/dashboard" className="min-h-[44px] inline-flex items-center shrink-0">
              <BrandMark />
            </Link>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`min-h-[44px] px-3.5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="tabular-nums-ios text-[12px] font-semibold px-1.5 py-0.2 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Top corner: Sync status (if failed), Theme switch, Profile, Settings */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
              {syncStatus === "unsynced" && (
                <button
                  type="button"
                  onClick={() => void retrySyncNow()}
                  title="Cloud save failed — tap to retry sync"
                  className="min-h-[44px] px-2.5 rounded-full bg-[var(--bg-sand-panel)] text-[var(--ink-warning)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CloudOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Not synced</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                aria-label="Send feedback or feature suggestion"
                title="Suggest a feature or report an issue"
                className="min-h-[44px] min-w-[44px] px-2.5 lg:px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-accent-tint)] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] text-[14px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span className="hidden lg:inline">Feedback</span>
              </button>
              <ThemeToggleButton />
              <Link
                href="/account"
                aria-label="Profile"
                className={`relative min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full text-[14px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  profileActive
                    ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                }`}
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Profile</span>
                {authUser && (
                  <span
                    aria-label="Signed in"
                    className="w-2 h-2 rounded-full bg-[var(--accent-primary)]"
                  />
                )}
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-full text-[14px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  settingsActive
                    ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                }`}
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
            </div>
          </div>
          {config.sound.enabled && soundStatus === "needs-tap" && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-accent-tint)]/75">
              <div className="mx-auto max-w-[1160px] px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3">
                <span className="text-[13px] sm:text-[14px] text-[var(--ink-primary)] truncate">
                  {getAmbientTrackLabel(config.sound.choice)} paused after reload
                </span>
                <button
                  type="button"
                  onClick={resumeSoundFromGesture}
                  className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tap to play</span>
                </button>
              </div>
            </div>
          )}
        </header>

        <main
          id="main-content"
          className="flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-14"
        >
          {children}
        </main>

        {/* iPhone-style Mobile Bottom Tab Bar: Today, Path, Review, Dashboard, Journal */}
        <nav
          aria-label="Mobile navigation"
          style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-main)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-1.5 pt-1.5 grid grid-cols-5 gap-0.5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-[var(--accent-primary)] font-semibold bg-[var(--bg-accent-tint)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-0.5">{item.label}</span>
                {item.badge && (
                  <span className="absolute top-1 right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[11px] font-semibold flex items-center justify-center tabular-nums-ios">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      </div>
    </MotionConfig>
  );
}

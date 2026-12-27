"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import { BookOpen, CalendarCheck, Layers, TrendingUp, User } from "lucide-react";
import { useStudy } from "@/lib/study-store";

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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { metrics } = useStudy();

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
        <div className="min-h-screen bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <main className="min-h-screen">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  if (isPublicRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <header className="sticky top-0 z-30 h-[64px] bg-[var(--bg-main)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]">
            <div className="mx-auto max-w-[920px] h-full px-5 sm:px-8 flex items-center justify-between gap-4">
              <Link href="/" className="min-h-[44px] inline-flex items-center">
                <BrandMark />
              </Link>
              <Link
                href="/dashboard"
                className="min-h-[40px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[15px] font-medium inline-flex items-center hover:opacity-92 transition-opacity"
              >
                Open Tomeband
              </Link>
            </div>
          </header>
          <main className="flex-1">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Today", icon: CalendarCheck, match: (p: string) => p === "/dashboard" },
    { href: "/units", label: "Units", icon: BookOpen, match: (p: string) => p === "/units" || p.startsWith("/units/") },
    {
      href: "/review",
      label: "Review",
      icon: Layers,
      badge: metrics.dueCardsToday > 0 ? String(metrics.dueCardsToday) : undefined,
      match: (p: string) => p === "/review",
    },
    { href: "/analytics", label: "Progress", icon: TrendingUp, match: (p: string) => p === "/analytics" },
  ];

  const profileActive = pathname === "/account";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]">
        {/* Clean Minimal Top Bar: Brand + 4 Items + Profile */}
        <header className="sticky top-0 z-30 h-[60px] bg-[var(--bg-main)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]">
          <div className="mx-auto max-w-[920px] h-full px-5 sm:px-8 flex items-center justify-between gap-4">
            <Link href="/dashboard" className="min-h-[40px] inline-flex items-center shrink-0">
              <BrandMark />
            </Link>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`min-h-[38px] px-3.5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="tabular-nums-ios text-[13px] px-1.5 py-0.2 rounded-full bg-[var(--accent-primary)] text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/account"
              className={`min-h-[38px] px-3.5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                profileActive
                  ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-14">{children}</main>

        {/* Mobile Bottom Bar: 4 Items + Profile */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-main)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-2 py-1.5 grid grid-cols-5 gap-1"
        >
          {[
            ...navItems,
            {
              href: "/account",
              label: "Profile",
              icon: User,
              badge: undefined,
              match: (p: string) => p === "/account",
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[12px] font-medium ${
                  active
                    ? "text-[var(--accent-primary)] font-semibold bg-[var(--bg-accent-tint)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="absolute top-1 right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--accent-primary)] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums-ios">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
}

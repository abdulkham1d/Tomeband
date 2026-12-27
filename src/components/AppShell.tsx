"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  BarChart3,
  BookOpen,
  Bot,
  CalendarRange,
  ChevronRight,
  Command,
  FileSpreadsheet,
  Flame,
  Layers,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  Target,
  X,
} from "lucide-react";
import { useStudy } from "@/lib/study-store";
import { ALL_30_UNITS_META, UNIT_1_VOCAB } from "@/lib/units-data";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  accentBadge?: boolean;
  matchPrefix?: string;
}

export function BrandMark({
  inverse = false,
  compact = false,
}: {
  inverse?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="grid gap-[3px] shrink-0" aria-hidden="true">
        <span
          className={`block h-[3px] w-[18px] rounded-xs ${
            inverse ? "bg-[var(--ink-inverse)]" : "bg-[var(--ink-primary)]"
          }`}
        />
        <span
          className={`block h-[3px] w-[18px] rounded-xs ${
            inverse ? "bg-[var(--ink-inverse)]" : "bg-[var(--ink-primary)]"
          }`}
        />
        <span className="block h-[3px] w-[18px] rounded-xs bg-[var(--accent-primary)]" />
      </span>
      {!compact && (
        <span
          className={`font-display text-[18px] font-semibold tracking-[-0.03em] ${
            inverse ? "text-[var(--ink-inverse)]" : "text-[var(--ink-primary)]"
          }`}
        >
          Tomeband
        </span>
      )}
    </span>
  );
}

function resolveBreadcrumb(pathname: string): { group: string; current: string } {
  if (pathname === "/dashboard") return { group: "Overview", current: "Dashboard" };
  if (pathname === "/analytics") return { group: "Overview", current: "Power BI Analytics" };
  if (pathname === "/units") return { group: "Curriculum", current: "30-Unit Directory" };
  if (pathname.startsWith("/units/")) {
    const id = Number(pathname.split("/")[2]) || 1;
    const u = ALL_30_UNITS_META.find((x) => x.id === id);
    return {
      group: "Curriculum",
      current: u ? `${u.code} · ${u.title}` : `Unit ${id}`,
    };
  }
  if (pathname === "/traps") return { group: "Curriculum", current: "30 IELTS WARNING Traps" };
  if (pathname === "/review") return { group: "Practice", current: "Review Cards" };
  if (pathname === "/tutor") return { group: "Practice", current: "AI Examiner & Lexical Coach" };
  if (pathname === "/onboarding") return { group: "Schedule", current: "Weekly Pacing Planner" };
  if (pathname === "/account") return { group: "System", current: "Settings, BYOK & Export" };
  return { group: "Tomeband", current: "Workspace" };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { config, metrics, setCmdkOpen } = useStudy();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tomeband_sidebar_collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tomeband_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isSessionRoute = pathname === "/session" || pathname.startsWith("/session/");

  const isPublicRoute =
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/login";

  const navGroups: { title: string; items: NavItem[] }[] = useMemo(
    () => [
      {
        title: "OVERVIEW",
        items: [
          {
            href: "/dashboard",
            label: "Dashboard",
            icon: LayoutDashboard,
            badge: `Wk ${metrics.currentWeek}`,
          },
          {
            href: "/analytics",
            label: "Power BI Hub",
            icon: BarChart3,
            badge: "BI",
          },
        ],
      },
      {
        title: "CURRICULUM",
        items: [
          {
            href: "/units",
            label: "30 Units Matrix",
            icon: BookOpen,
            badge: `${metrics.completedUnits}/${metrics.totalUnits}`,
          },
          {
            href: "/units/1",
            label: "Active Unit",
            icon: FileSpreadsheet,
            badge: metrics.activeUnit.code,
            matchPrefix: "/units/",
          },
          {
            href: "/traps",
            label: "WARNING Vault",
            icon: ShieldAlert,
            badge: `${metrics.totalUnits}`,
          },
        ],
      },
      {
        title: "PRACTICE",
        items: [
          {
            href: "/review",
            label: "Review Cards",
            icon: Layers,
            badge: `${metrics.dueCardsToday} due`,
            accentBadge: metrics.dueCardsToday > 0,
          },
          {
            href: "/tutor",
            label: "AI Examiner",
            icon: Bot,
            badge: `B${config.targetBand.toFixed(1)}`,
          },
        ],
      },
    ],
    [metrics, config.targetBand]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const unitHits = metrics.units.filter(
      (u) =>
        !q ||
        u.title.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        u.warningTitle.toLowerCase().includes(q) ||
        u.sampleWords.some((w) => w.toLowerCase().includes(q))
    )
      .slice(0, 5)
      .map((u) => ({
        id: `u-${u.id}`,
        label: `${u.code} · ${u.title}`,
        sub: u.hasFullContent ? `WARNING: ${u.warningTitle}` : "Coming soon",
        tag: u.hasFullContent ? `${u.partsDone}/8 parts` : "Coming soon",
        href: `/units/${u.id}`,
      }));

    const vocabHits = UNIT_1_VOCAB.filter(
      (v) =>
        !q ||
        v.word.toLowerCase().includes(q) ||
        v.collocation.toLowerCase().includes(q) ||
        v.warning.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .map((v) => ({
        id: `v-${v.id}`,
        label: `${v.word} (${v.pos})`,
        sub: v.warning,
        tag: "U01",
        href: "/units/1",
      }));

    return [...vocabHits, ...unitHits].slice(0, 8);
  }, [query, metrics.units]);

  const crumb = resolveBreadcrumb(pathname);

  const isItemActive = (item: NavItem) => {
    if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
    return pathname === item.href;
  };

  const renderSidebarContent = (isMobileDrawer = false) => {
    const isCompact = collapsed && !isMobileDrawer;
    return (
      <div className="h-full flex flex-col justify-between bg-[var(--bg-card)] text-[var(--ink-primary)] select-none">
        {/* Top Brand + Rail Toggle */}
        <div className="grid">
          <div
            className={`h-[56px] border-b border-[var(--border-subtle)] flex items-center ${
              isCompact ? "justify-center px-2" : "justify-between px-4"
            }`}
          >
            <Link
              href="/dashboard"
              className="min-h-[40px] inline-flex items-center"
              title="Tomeband Dashboard"
            >
              <BrandMark compact={isCompact} />
            </Link>
            {!isCompact && !isMobileDrawer && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="h-8 w-8 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation drawer"
                className="h-9 w-9 rounded-lg bg-[var(--bg-surface)] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isCompact && !isMobileDrawer && (
            <div className="px-2 pt-2.5 pb-1 flex justify-center">
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="h-9 w-9 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Active Week Progress Widget (Expanded only — synced to shared metrics) */}
          {!isCompact && (
            <div className="px-3.5 pt-3.5 pb-1">
              <Link
                href="/onboarding"
                className="block rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] p-3 hover:border-[var(--accent-primary)] transition-colors"
              >
                <div className="flex items-center justify-between font-mono-num text-[12px]">
                  <span className="font-semibold text-[var(--accent-primary)]">
                    WK {metrics.currentWeek}/{metrics.totalWeeks}
                  </span>
                  <span className="text-[var(--ink-muted)]">
                    {metrics.weeklyProgressPct}%
                  </span>
                </div>
                <div className="text-[14px] font-semibold mt-1 truncate">
                  {metrics.weeklyUnitsDoneFormatted}/{metrics.weeklyTargetUnits}.0 units this wk
                </div>
                <div className="font-mono-num text-[12px] text-[var(--ink-muted)] mt-0.5">
                  {metrics.masteredWords}/{metrics.totalBookWords} words ({metrics.masteredWordsPct}%)
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{ width: `${metrics.weeklyProgressPct}%` }}
                  />
                </div>
              </Link>
            </div>
          )}

          {/* Grouped Navigation */}
          <nav aria-label="Sidebar navigation" className="px-2.5 py-3 grid gap-4">
            {navGroups.map((group) => (
              <div key={group.title} className="grid gap-1">
                {!isCompact && (
                  <p className="px-2.5 pb-0.5 font-mono-num text-[12px] font-semibold tracking-wider text-[var(--ink-muted)]">
                    {group.title}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCompact ? `${item.label} (${item.badge ?? ""})` : undefined}
                      className={`relative isolate min-h-[42px] rounded-lg flex items-center ${
                        isCompact ? "justify-center px-0" : "justify-between px-2.5"
                      } text-[14px] font-medium transition-colors ${
                        active
                          ? "text-[var(--accent-primary)] font-semibold"
                          : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-main)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={isMobileDrawer ? "mob-sidebar-pill" : "desk-sidebar-pill"}
                          transition={{ type: "spring", stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/20 -z-0"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </span>
                      {!isCompact && item.badge && (
                        <span
                          className={`relative z-10 font-mono-num text-[12px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                            item.accentBadge || active
                              ? "bg-[var(--accent-primary)] text-white"
                              : "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom System Links */}
        <div className="border-t border-[var(--border-subtle)] p-2.5 grid gap-1">
          <Link
            href="/onboarding"
            title={isCompact ? "Weekly Schedule Planner" : undefined}
            className={`min-h-[42px] rounded-lg flex items-center ${
              isCompact ? "justify-center px-0" : "justify-between px-2.5"
            } text-[14px] font-medium ${
              pathname === "/onboarding"
                ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-main)]"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <CalendarRange className="w-4 h-4 shrink-0" />
              {!isCompact && <span>Weekly Planner</span>}
            </span>
            {!isCompact && (
              <span className="font-mono-num text-[12px] text-[var(--ink-muted)]">
                {config.daysPerWeek}d×{config.hoursPerDay}h
              </span>
            )}
          </Link>

          <Link
            href="/account"
            title={isCompact ? "Account, BYOK & Export" : undefined}
            className={`min-h-[42px] rounded-lg flex items-center ${
              isCompact ? "justify-center px-0" : "justify-between px-2.5"
            } text-[14px] font-medium ${
              pathname === "/account"
                ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-main)]"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Settings className="w-4 h-4 shrink-0" />
              {!isCompact && <span>Settings &amp; BYOK</span>}
            </span>
            {!isCompact && (
              <span
                className={`w-2 h-2 rounded-full ${
                  config.geminiKey ? "bg-[var(--accent-primary)]" : "bg-[#666666]"
                }`}
                title={config.geminiKey ? "Gemini Key Active" : "Offline Local Mode"}
              />
            )}
          </Link>
        </div>
      </div>
    );
  };

  if (isSessionRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <main className="min-h-screen">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {isPublicRoute ? (
        /* CLEAN MINIMAL PUBLIC SHELL */
        <div className="min-h-screen flex flex-col bg-[var(--bg-main)] text-[var(--ink-primary)]">
          <header className="sticky top-0 z-30 h-[64px] bg-[var(--bg-main)]/95 backdrop-blur-xs border-b border-[var(--border-subtle)]">
            <div className="mx-auto max-w-[1280px] h-full px-6 md:px-10 flex items-center justify-between gap-4">
              <Link href="/" className="min-h-[44px] inline-flex items-center">
                <BrandMark />
              </Link>
              <nav
                aria-label="Public navigation"
                className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[var(--ink-muted)]"
              >
                <Link href="/#workspace" className="hover:text-[var(--ink-primary)] transition-colors">
                  Workbook
                </Link>
                <Link href="/about" className="hover:text-[var(--ink-primary)] transition-colors">
                  8-Part Method
                </Link>
                <Link href="/analytics" className="hover:text-[var(--ink-primary)] transition-colors">
                  Power BI Hub
                </Link>
              </nav>
              <div className="flex items-center gap-2.5">
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex min-h-[40px] px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] items-center text-[14px] font-medium text-[var(--ink-primary)] hover:border-[var(--ink-primary)] transition-colors"
                >
                  Open App
                </Link>
                <Link
                  href="/onboarding"
                  className="min-h-[40px] px-4 rounded-lg inline-flex items-center gap-1.5 bg-[var(--accent-primary)] text-[var(--ink-inverse)] text-[14px] font-medium hover:opacity-92 transition-opacity"
                >
                  Start 15-Wk Plan →
                </Link>
              </div>
            </div>
          </header>
          <main className="flex-1">{children}</main>
        </div>
      ) : (
        /* COLLAPSIBLE LEFT SIDEBAR + SLIM TOP UTILITY BAR APP SHELL */
        <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--ink-primary)]">
          {/* Desktop Left Sidebar Rail */}
          <aside
            className={`hidden lg:block shrink-0 sticky top-0 h-screen border-r border-[var(--border-subtle)] z-30 transition-[width] duration-200 ease-out ${
              collapsed ? "w-[68px]" : "w-[252px]"
            }`}
          >
            {renderSidebarContent(false)}
          </aside>

          {/* Right Main Column */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Slim Top Utility Bar */}
            <header className="sticky top-0 z-20 h-[56px] bg-[var(--bg-main)]/95 backdrop-blur-xs border-b border-[var(--border-subtle)] px-4 md:px-8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden h-10 w-10 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 text-[14px] min-w-0">
                  <span className="text-[var(--ink-muted)] hidden sm:inline">{crumb.group}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-muted)] hidden sm:inline shrink-0" />
                  <span className="font-semibold text-[var(--ink-primary)] truncate">
                    {crumb.current}
                  </span>
                </div>
              </div>

              {/* Right Utility Controls: Cmd+K Search + Streak + Target Band */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCmdkOpen(true)}
                  aria-label="Open global search"
                  className="h-9 px-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] inline-flex items-center gap-2.5 text-[14px] text-[var(--ink-muted)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] cursor-pointer transition-colors"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span className="hidden md:inline">Search 660 words...</span>
                  <span className="md:hidden">Search</span>
                  <kbd className="font-mono-num text-[12px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center gap-0.5">
                    <Command className="w-3 h-3" />K
                  </kbd>
                </button>

                <Link
                  href="/dashboard"
                  title={`${metrics.streakDays}-day study streak`}
                  className="hidden sm:inline-flex h-9 px-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] items-center gap-1.5 font-mono-num text-[12px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <Flame className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>{metrics.streakDays}d streak</span>
                </Link>

                <Link
                  href="/account"
                  title="Target Band & Weekly Pace"
                  className="h-9 px-2.5 rounded-lg bg-[var(--bg-accent-tint)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)] font-mono-num text-[12px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Goal B{config.targetBand.toFixed(1)}</span>
                </Link>
              </div>
            </header>

            <main className="flex-1 min-w-0 pb-20 lg:pb-10">{children}</main>
          </div>

          {/* Mobile Slide-Over Sidebar Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden fixed inset-0 z-50 bg-black/45 flex"
              >
                <motion.aside
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-[268px] max-w-[84vw] h-full border-r border-[var(--border-subtle)]"
                >
                  {renderSidebarContent(true)}
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Bottom Quick Bar (<= 5 items) */}
          <nav
            aria-label="Mobile quick navigation"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-card)] border-t border-[var(--border-subtle)] px-2 py-1 grid grid-cols-5 gap-1"
          >
            {[
              { href: "/dashboard", label: "Home", icon: LayoutDashboard },
              { href: "/analytics", label: "BI", icon: BarChart3 },
              { href: "/units", label: "Units", icon: BookOpen },
              { href: "/review", label: "Cards", icon: Layers },
              { href: "/tutor", label: "Tutor", icon: Bot },
            ].map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href === "/units" && pathname.startsWith("/units"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[12px] font-medium ${
                    active
                      ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-semibold"
                      : "text-[var(--ink-muted)]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {/* Global Cmd+K Command Palette */}
      <AnimatePresence>
        {config.cmdkOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setCmdkOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center pt-20 px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -6 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Global search palette"
              className="w-full max-w-[580px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
                <Search className="w-4 h-4 text-[var(--accent-primary)]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Jump to any unit (U01–U30), target word, or IELTS WARNING trap..."
                  className="w-full bg-transparent text-[15px] outline-none placeholder:text-[var(--ink-muted)]"
                />
                <button
                  type="button"
                  onClick={() => setCmdkOpen(false)}
                  aria-label="Close search"
                  className="h-8 w-8 rounded-lg bg-[var(--bg-surface)] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-2 max-h-[380px] overflow-y-auto grid gap-1">
                {results.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setCmdkOpen(false);
                      router.push(r.href);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-[var(--bg-accent-tint)] flex items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold truncate">{r.label}</div>
                      <div className="text-[12px] text-[var(--ink-muted)] truncate">{r.sub}</div>
                    </div>
                    <span className="font-mono-num text-[12px] font-medium px-2 py-1 rounded-md bg-[var(--bg-surface)] text-[var(--accent-primary)] shrink-0">
                      {r.tag}
                    </span>
                  </button>
                ))}
                {results.length === 0 && (
                  <div className="p-6 text-center text-[14px] text-[var(--ink-muted)]">
                    No matching units, words, or WARNING traps found.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

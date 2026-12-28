"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowRight, ArrowUpDown, Check, ClipboardPlus, Filter, Plus, RotateCcw, Trash2 } from "lucide-react";
import { getLocalDateIso } from "@/lib/study-metrics";
import {
  CriterionScore,
  DEMO_CRITERION_SCORES,
  DEMO_DAILY_SKILL_HOURS,
  DEMO_RETENTION_CURVE,
  DEMO_UNIT_MASTERY,
  DEMO_WEAK_WORDS,
  DEMO_WEEKLY_VELOCITY,
  RetentionPoint,
  SkillFilter,
  TimeRangeFilter,
  UnitRangeFilter,
  VelocityPoint,
  WeakWordRow,
} from "@/lib/analytics-data";
import { useStudy } from "@/lib/study-store";

const colHelper = createColumnHelper<WeakWordRow>();

function heatClass(pct: number, selected: boolean, isDark: boolean) {
  const ring = selected
    ? isDark
      ? "ring-2 ring-[#f2ece2] ring-offset-1 ring-offset-[#211d18]"
      : "ring-2 ring-[#1a1917] ring-offset-1 ring-offset-white"
    : "";
  if (isDark) {
    if (pct >= 80) return `bg-[#48ad6c] text-[#0d1911] ${ring}`;
    if (pct >= 50) return `bg-[#2f7c4c] text-[#f2ece2] ${ring}`;
    if (pct >= 20) return `bg-[#214b31] text-[#e3efe7] ${ring}`;
    if (pct > 0) return `bg-[#1a3022] text-[#cde6d6] ${ring}`;
    return `bg-[#2a2520] text-[#b8afa3] ${ring}`;
  }
  if (pct >= 80) return `bg-[#1f6b3a] text-white ${ring}`;
  if (pct >= 50) return `bg-[#56946c] text-white ${ring}`;
  if (pct >= 20) return `bg-[#b9d6c3] text-[#1a1917] ${ring}`;
  if (pct > 0) return `bg-[#e3efe7] text-[#1a1917] ${ring}`;
  return `bg-[#ede8df] text-[#5c5852] ${ring}`;
}

export default function PowerBIDashboardPage() {
  const {
    config,
    resolvedTheme,
    metrics,
    wordReviews,
    sessionLogs,
    mockTestScores,
    addMockTestScore,
    removeMockTestScore,
    togglePrioritizeWord,
  } = useStudy();
  const isDark = resolvedTheme === "dark";

  // Mock test score form state
  const [mockFormOpen, setMockFormOpen] = useState(false);
  const [mockDate, setMockDate] = useState(() => getLocalDateIso());
  const [mockTr, setMockTr] = useState(6.5);
  const [mockCc, setMockCc] = useState(6.5);
  const [mockLr, setMockLr] = useState(6.5);
  const [mockGra, setMockGra] = useState(6.5);
  const [mockNote, setMockNote] = useState("");

  const computedMockOverall = useMemo(() => {
    const avg = (mockTr + mockCc + mockLr + mockGra) / 4;
    return Number((Math.round(avg * 2) / 2).toFixed(1));
  }, [mockTr, mockCc, mockLr, mockGra]);

  const handleSaveMockScore = (e: React.FormEvent) => {
    e.preventDefault();
    addMockTestScore({
      date: mockDate || getLocalDateIso(),
      overall: computedMockOverall,
      tr: mockTr,
      cc: mockCc,
      lr: mockLr,
      gra: mockGra,
      note: mockNote.trim() || undefined,
    });
    setMockNote("");
    setMockFormOpen(false);
  };

  const chartColors = useMemo(
    () => ({
      grid: isDark ? "#352f28" : "#e6dfd4",
      tick: isDark ? "#b8afa3" : "#5c5852",
      ink: isDark ? "#f2ece2" : "#1a1917",
      accent: isDark ? "#48ad6c" : "#1f6b3a",
      areaFill: isDark ? "#1d3526" : "#e3efe7",
      goalBar: isDark ? "#3c4b59" : "#c8d6e3",
      stackReading: isDark ? "#378754" : "#56946c",
      stackWriting: isDark ? "#d9cfc2" : "#1a1917",
      stackDrills: isDark ? "#255739" : "#b9d6c3",
      stackSpeaking: isDark ? "#877a68" : "#d9ccb7",
      tooltipStyle: {
        borderRadius: 12,
        backgroundColor: isDark ? "#211d18" : "#ffffff",
        borderColor: isDark ? "#3d362e" : "#e6dfd4",
        color: isDark ? "#f2ece2" : "#1a1917",
        fontSize: 14,
      },
    }),
    [isDark]
  );

  // Off by default — clearly labelled switch to preview full charts
  const [showDemoData, setShowDemoData] = useState(false);

  // Global Cross-Filter Slicers
  const [timeRange, setTimeRange] = useState<TimeRangeFilter>("ALL");
  const [unitRange, setUnitRange] = useState<UnitRangeFilter>("ALL");
  const [skillFilter, setSkillFilter] = useState<SkillFilter>("ALL");
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);
  const [criterionView, setCriterionView] = useState<"radar" | "bar">("radar");
  const [sorting, setSorting] = useState<SortingState>([{ id: "errorCount", desc: true }]);

  const hasFilters =
    timeRange !== "ALL" ||
    unitRange !== "ALL" ||
    skillFilter !== "ALL" ||
    selectedUnitId !== null;

  const resetFilters = () => {
    setTimeRange("ALL");
    setUnitRange("ALL");
    setSkillFilter("ALL");
    setSelectedUnitId(null);
  };

  // 30-unit dataset (real progress OR clearly-labelled demo preview)
  const effectiveUnits = useMemo(() => {
    return metrics.units.map((u) => {
      if (!showDemoData) return u;
      const d = DEMO_UNIT_MASTERY[u.id];
      return {
        ...u,
        masteryPct: d?.masteryPct ?? 0,
        wordsMastered: d?.wordsMastered ?? 0,
        drillAccuracy: d?.drillAccuracy ?? null,
      };
    });
  }, [metrics.units, showDemoData]);

  const filteredUnits = useMemo(() => {
    return effectiveUnits.filter((u) => {
      if (unitRange !== "ALL" && u.group !== unitRange) return false;
      if (selectedUnitId !== null && u.id !== selectedUnitId) return false;
      return true;
    });
  }, [effectiveUnits, unitRange, selectedUnitId]);

  // Velocity series
  const velocitySeries: VelocityPoint[] = useMemo(() => {
    const targetPace = Number(metrics.weeklyTargetUnits.toFixed(1));
    if (showDemoData) {
      const base = DEMO_WEEKLY_VELOCITY.map((pt) => ({ ...pt, targetPace }));
      if (timeRange === "7D") return base.slice(-2);
      if (timeRange === "30D") return base.slice(-4);
      return base;
    }
    if (mockTestScores.length > 0) {
      const sorted = [...mockTestScores].sort((a, b) => a.date.localeCompare(b.date));
      return sorted.map((m, idx) => ({
        week: m.date.slice(5),
        unitsCompleted: Number(
          (idx === sorted.length - 1 ? metrics.weeklyUnitsDone : Math.max(0, metrics.weeklyUnitsDone * ((idx + 1) / sorted.length))).toFixed(2)
        ),
        targetPace,
        essayBand: m.overall,
        hoursLogged: Number((metrics.totalStudySeconds / 3600).toFixed(2)),
        range: "15W",
      }));
    }
    if (metrics.weeklyUnitsDone === 0 && sessionLogs.length === 0) return [];
    const bandEstimate =
      metrics.drillAvg !== null ? Number((5.5 + (metrics.drillAvg / 100) * 2.5).toFixed(1)) : 0;
    return [
      {
        week: `Wk ${metrics.currentWeek}`,
        unitsCompleted: Number(metrics.weeklyUnitsDone.toFixed(2)),
        targetPace,
        essayBand: bandEstimate,
        hoursLogged: Number((metrics.totalStudySeconds / 3600).toFixed(2)),
        range: "7D",
      },
    ];
  }, [showDemoData, timeRange, metrics, sessionLogs.length, mockTestScores]);

  // 4-criterion scores
  const criteriaSeries: CriterionScore[] = useMemo(() => {
    if (showDemoData) {
      const base = DEMO_CRITERION_SCORES.map((c) => ({ ...c, goal: config.targetBand }));
      if (skillFilter === "ALL") return base;
      return base.map((c) => ({
        ...c,
        current: c.skill === skillFilter ? c.current : Number((c.current * 0.92).toFixed(1)),
      }));
    }
    if (mockTestScores.length > 0) {
      const latest = mockTestScores[0];
      return [
        { code: "TR", name: "Task Response", current: latest.tr, goal: config.targetBand, skill: "Writing" },
        { code: "CC", name: "Coherence & Cohesion", current: latest.cc, goal: config.targetBand, skill: "Writing" },
        { code: "LR", name: "Lexical Resource", current: latest.lr, goal: config.targetBand, skill: "Vocab" },
        { code: "GRA", name: "Grammar & Accuracy", current: latest.gra, goal: config.targetBand, skill: "Speaking" },
      ];
    }
    const hasRealActivity =
      metrics.masteredWords > 0 || metrics.drillAvg !== null || metrics.activeUnit.essayWordCount > 0;
    if (!hasRealActivity) return [];
    const lr = Number(Math.min(9, 5 + (metrics.masteredWords / 22) * 3).toFixed(1));
    const tr =
      metrics.activeUnit.essayWordCount > 0
        ? Number(Math.min(9, 5 + (metrics.activeUnit.essayWordCount / 250) * 2.5).toFixed(1))
        : 0;
    const gra =
      metrics.drillAvg !== null ? Number((5 + (metrics.drillAvg / 100) * 3).toFixed(1)) : 0;
    const cc = tr > 0 ? tr : gra;
    return [
      { code: "TR", name: "Task Response", current: tr, goal: config.targetBand, skill: "Writing" },
      { code: "CC", name: "Coherence & Cohesion", current: cc, goal: config.targetBand, skill: "Writing" },
      { code: "LR", name: "Lexical Resource", current: lr, goal: config.targetBand, skill: "Vocab" },
      { code: "GRA", name: "Grammar & Accuracy", current: gra, goal: config.targetBand, skill: "Speaking" },
    ];
  }, [showDemoData, skillFilter, config.targetBand, metrics, mockTestScores]);

  // Weak words table
  const filteredWeakWords = useMemo(() => {
    const source = showDemoData ? DEMO_WEAK_WORDS : metrics.weakWords;
    return source.filter((row) => {
      if (unitRange !== "ALL" && row.unitGroup !== unitRange) return false;
      if (skillFilter !== "ALL" && row.skill !== skillFilter) return false;
      if (selectedUnitId !== null && row.unitId !== selectedUnitId) return false;
      return true;
    });
  }, [showDemoData, metrics.weakWords, unitRange, skillFilter, selectedUnitId]);

  // Retention curve
  const retentionSeries: RetentionPoint[] = useMemo(() => {
    if (showDemoData) return DEMO_RETENTION_CURVE;
    const reviews = Object.values(wordReviews);
    if (reviews.length === 0) return [];
    const pctGood = Math.round(
      (reviews.filter((r) => r.status !== "Weak").length / reviews.length) * 100
    );
    return [
      { interval: "1d", retention: pctGood, baseline: 68 },
      { interval: "3d", retention: Math.max(0, pctGood - 3), baseline: 49 },
      { interval: "7d", retention: Math.max(0, pctGood - 6), baseline: 34 },
      { interval: "14d", retention: Math.max(0, pctGood - 9), baseline: 24 },
      { interval: "30d", retention: Math.max(0, pctGood - 12), baseline: 16 },
    ];
  }, [showDemoData, wordReviews]);

  // Dynamic 5 KPI cards
  const kpis = useMemo(() => {
    const totalWords = filteredUnits.length * 22;
    const masteredWords = filteredUnits.reduce((sum, u) => sum + u.wordsMastered, 0);
    const masteryPct = totalWords > 0 ? ((masteredWords / totalWords) * 100).toFixed(1) : "0.0";
    const graded = filteredUnits.filter((u) => u.drillAccuracy !== null);
    const avgDrill =
      graded.length > 0
        ? (graded.reduce((s, u) => s + (u.drillAccuracy ?? 0), 0) / graded.length).toFixed(0)
        : "—";
    const avgPace =
      velocitySeries.length > 0
        ? (
            velocitySeries.reduce((sum, v) => sum + v.unitsCompleted, 0) / velocitySeries.length
          ).toFixed(1)
        : "0.0";
    const totalHrs = showDemoData
      ? velocitySeries.reduce((sum, v) => sum + v.hoursLogged, 0).toFixed(1)
      : metrics.totalStudyHoursFormatted;
    const bandValues = criteriaSeries.filter((c) => c.current > 0);
    const bandEst =
      bandValues.length > 0
        ? (
            Math.round(
              (bandValues.reduce((s, c) => s + c.current, 0) / bandValues.length) * 2
            ) / 2
          ).toFixed(1)
        : "—";

    return [
      {
        label: "Estimated Band",
        value: bandEst,
        sub: `Goal ${config.targetBand.toFixed(1)}`,
        tag: showDemoData ? "Demo" : bandEst === "—" ? "No scores" : "Live",
      },
      {
        label: "Words Learned",
        value: `${masteredWords}/${totalWords}`,
        sub: `${masteryPct}% complete`,
        tag: `${filteredUnits.length} units`,
      },
      {
        label: "Weekly Pace",
        value: `${avgPace} u/wk`,
        sub: `Target ${metrics.weeklyTargetUnitsFormatted} u/wk`,
        tag: Number(avgPace) >= metrics.weeklyTargetUnits ? "On track" : "Behind",
      },
      {
        label: "Drill Accuracy",
        value: avgDrill === "—" ? "—" : `${avgDrill}%`,
        sub: `${filteredWeakWords.length} weak words`,
        tag: graded.length > 0 ? `${graded.length} graded` : "None yet",
      },
      {
        label: "Study Hours",
        value: `${totalHrs}h`,
        sub: `${config.daysPerWeek}d × ${config.minutesPerDay}m plan`,
        tag: showDemoData ? timeRange : `${sessionLogs.length} sessions`,
      },
    ];
  }, [
    filteredUnits,
    velocitySeries,
    criteriaSeries,
    filteredWeakWords.length,
    showDemoData,
    config,
    metrics,
    timeRange,
    sessionLogs.length,
  ]);

  const columns = useMemo(
    () => [
      colHelper.accessor("word", {
        header: "Word",
        cell: (info) => (
          <div>
            <div className="font-semibold text-[15px] text-[#1a1917]">{info.getValue()}</div>
            <div className="text-[13px] text-[#5c5852] truncate max-w-[240px]">
              {info.row.original.warning}
            </div>
          </div>
        ),
      }),
      colHelper.accessor("unitCode", {
        header: "Unit",
        cell: (info) => (
          <Link
            href={`/units/${info.row.original.unitId}`}
            className="tabular-nums-ios text-[13px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-accent-tint)]"
          >
            {info.getValue()}
          </Link>
        ),
      }),
      colHelper.accessor("missedIn", {
        header: "Source",
        cell: (info) => <span className="text-[14px] text-[var(--ink-muted)]">{info.getValue()}</span>,
      }),
      colHelper.accessor("errorCount", {
        header: "Misses",
        cell: (info) => <span className="tabular-nums-ios text-[14px] font-semibold">{info.getValue()}×</span>,
      }),
      colHelper.accessor("interval", {
        header: "Next",
        cell: (info) => (
          <span className="tabular-nums-ios text-[14px] text-[var(--accent-primary)] font-medium">
            {info.getValue()}
          </span>
        ),
      }),
      colHelper.display({
        id: "action",
        header: "Review",
        cell: (info) => {
          const id = info.row.original.id;
          const active = config.prioritizedWordIds.includes(id);
          return (
            <button
              type="button"
              onClick={() => togglePrioritizeWord(id)}
              className={`min-h-[36px] px-3 rounded-full text-[13px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                active
                  ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]"
                  : "bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--ink-on-accent)]"
              }`}
            >
              {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {active ? "Queued" : "Queue"}
            </button>
          );
        },
      }),
    ],
    [config.prioritizedWordIds, togglePrioritizeWord]
  );

  const table = useReactTable({
    data: filteredWeakWords,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasRealStudyHours = metrics.totalStudySeconds > 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 md:px-8 py-8 grid gap-6">
      {/* Header + Clearly Labelled "Show demo data" Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="grid gap-1">
          <p className="text-[15px] font-medium text-[var(--accent-primary)]">
            {showDemoData
              ? "Showing demo data · Sample numbers for chart preview"
              : "Live progress from your real study sessions"}
          </p>
          <h1 className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1]">
            Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMockFormOpen((v) => !v)}
            className="min-h-[44px] px-4 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold inline-flex items-center gap-1.5 hover:opacity-92 cursor-pointer transition-opacity"
          >
            <ClipboardPlus className="w-4 h-4" />
            <span>Log mock test</span>
          </button>

          {/* Clearly labelled Show demo data switch (OFF by default) */}
          <label className="min-h-[44px] px-4 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] inline-flex items-center gap-3 cursor-pointer select-none">
            <span className="text-[15px] font-medium text-[var(--ink-primary)]">Show demo data</span>
            <button
              type="button"
              role="switch"
              aria-checked={showDemoData}
              aria-label="Show demo data"
              onClick={() => setShowDemoData((v) => !v)}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                showDemoData ? "bg-[var(--accent-primary)]" : "bg-[var(--border-strong)]"
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-[var(--bg-card)] shadow-xs transition-transform ${
                  showDemoData ? "translate-x-[22px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-4 rounded-full bg-[var(--ink-primary)] text-[var(--bg-main)] text-[14px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {mockFormOpen && (
        <section
          aria-label="Log mock-test score"
          className="rounded-2xl bg-[var(--bg-card)] border border-[var(--accent-primary)] p-5 grid gap-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold">Log mock-test score</h2>
              <p className="text-[14px] text-[var(--ink-muted)]">
                Your real mock-test scores update the Band Trajectory and 4-Criterion Radar charts.
              </p>
            </div>
            <span className="text-[16px] font-semibold text-[var(--accent-primary)] tabular-nums-ios">
              Overall Band {computedMockOverall.toFixed(1)}
            </span>
          </div>

          <form onSubmit={handleSaveMockScore} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <label className="grid gap-1 text-[13px] font-medium text-[var(--ink-muted)]">
              <span>Date</span>
              <input
                type="date"
                value={mockDate}
                onChange={(e) => setMockDate(e.target.value)}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14px] text-[var(--ink-primary)] tabular-nums-ios"
              />
            </label>

            {(
              [
                ["TR (Task)", mockTr, setMockTr],
                ["CC (Cohesion)", mockCc, setMockCc],
                ["LR (Lexical)", mockLr, setMockLr],
                ["GRA (Grammar)", mockGra, setMockGra],
              ] as [string, number, React.Dispatch<React.SetStateAction<number>>][]
            ).map(([label, val, setter]) => (
              <label key={label} className="grid gap-1 text-[13px] font-medium text-[var(--ink-muted)]">
                <span>{label}</span>
                <select
                  value={val}
                  onChange={(e) => setter(Number(e.target.value))}
                  className="min-h-[42px] px-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14px] text-[var(--ink-primary)] tabular-nums-ios"
                >
                  {[4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                    <option key={b} value={b}>
                      {b.toFixed(1)}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[14px] font-semibold cursor-pointer hover:opacity-92"
            >
              Save score
            </button>

            <input
              type="text"
              value={mockNote}
              onChange={(e) => setMockNote(e.target.value)}
              placeholder="Optional note (e.g. Cambridge 18 Test 2)"
              aria-label="Mock test note"
              className="sm:col-span-2 lg:col-span-6 min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14px] text-[var(--ink-primary)]"
            />
          </form>

          {mockTestScores.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-3 grid gap-2">
              <div className="text-[13px] font-semibold text-[var(--ink-muted)]">
                Logged mock tests ({mockTestScores.length})
              </div>
              <div className="grid gap-1.5">
                {mockTestScores.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[14px] bg-[var(--bg-main)] rounded-xl px-3 py-2"
                  >
                    <span className="tabular-nums-ios font-medium">
                      {m.date} · <strong className="text-[var(--accent-primary)]">Band {m.overall.toFixed(1)}</strong>{" "}
                      <span className="text-[var(--ink-muted)]">
                        (TR {m.tr} · CC {m.cc} · LR {m.lr} · GRA {m.gra})
                      </span>
                      {m.note ? ` · ${m.note}` : ""}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete mock test score"
                      onClick={() => removeMockTestScore(m.id)}
                      className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {showDemoData && (
        <div
          role="status"
          className="rounded-2xl bg-[var(--bg-sand-panel)] border-l-4 border-[var(--accent-primary)] px-4 py-3 text-[15px] flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            <strong>Demo data is on.</strong> Turn off &ldquo;Show demo data&rdquo; anytime to view your own saved progress.
          </span>
          <button
            type="button"
            onClick={() => setShowDemoData(false)}
            className="text-[14px] font-semibold text-[var(--accent-primary)] underline cursor-pointer"
          >
            Back to my data
          </button>
        </div>
      )}

      {/* Global Cross-Filter Slicer Bar */}
      <section
        aria-label="Dashboard slicers"
        className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center gap-3"
      >
        <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ink-muted)]">
          <Filter className="w-4 h-4 text-[var(--accent-primary)]" /> Filters
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-main)] p-1 rounded-xl border border-[var(--border-subtle)]">
          {(["7D", "30D", "15W", "ALL"] as TimeRangeFilter[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTimeRange(t)}
              className={`min-h-[34px] px-3 rounded-lg text-[13px] font-medium tabular-nums-ios cursor-pointer transition-colors ${
                timeRange === t
                  ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-main)] p-1 rounded-xl border border-[var(--border-subtle)] flex-wrap">
          {(["ALL", "Units 1–10", "Units 11–20", "Units 21–30"] as UnitRangeFilter[]).map((ur) => (
            <button
              key={ur}
              type="button"
              onClick={() => {
                setUnitRange(ur);
                setSelectedUnitId(null);
              }}
              className={`min-h-[34px] px-3 rounded-lg text-[13px] font-medium cursor-pointer transition-colors ${
                unitRange === ur
                  ? "bg-[var(--accent-primary)] text-[var(--ink-on-accent)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {ur === "ALL" ? "All 30 Units" : ur}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-[var(--bg-main)] p-1 rounded-xl border border-[var(--border-subtle)] flex-wrap">
          {(["ALL", "Vocab", "Reading", "Writing", "Speaking"] as SkillFilter[]).map((sk) => (
            <button
              key={sk}
              type="button"
              onClick={() => setSkillFilter(sk)}
              className={`min-h-[34px] px-3 rounded-lg text-[13px] font-medium cursor-pointer transition-colors ${
                skillFilter === sk
                  ? "bg-[var(--ink-primary)] text-[var(--bg-main)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {sk === "ALL" ? "All Skills" : sk}
            </button>
          ))}
        </div>
      </section>

      {/* ROW 1 — 5 KPI Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 grid gap-1.5"
          >
            <span className="text-[13px] font-medium text-[var(--ink-muted)]">{k.label}</span>
            <span className="text-[26px] font-semibold tracking-[-0.02em] tabular-nums-ios text-[var(--ink-primary)]">
              {k.value}
            </span>
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="text-[var(--ink-muted)] truncate">{k.sub}</span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-medium shrink-0">
                {k.tag}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* ROW 2 — Weekly Velocity Chart (7) + 4-Criterion Radar/Bar (5) */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[#1a1917]">
                Weekly Velocity &amp; Band Trajectory
              </h2>
              <p className="text-[14px] text-[#5c5852]">
                Units completed vs {metrics.weeklyTargetUnitsFormatted} units/week target
              </p>
            </div>
          </div>

          {velocitySeries.length === 0 ? (
            <div className="min-h-[240px] rounded-xl bg-[#faf7f2] border border-[#e6dfd4] p-6 flex flex-col justify-center gap-3">
              <p className="text-[16px] text-[#5c5852]">
                No weekly progress recorded yet. Complete a step in a session or switch on &ldquo;Show demo data&rdquo; above to preview this chart.
              </p>
              <Link
                href="/session"
                className="text-[15px] font-semibold text-[#1f6b3a] inline-flex items-center gap-1 hover:underline"
              >
                Start a session <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={velocitySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: chartColors.tick }} />
                  <YAxis
                    yAxisId="left"
                    domain={[0, Math.max(4, Math.ceil(showDemoData ? 2 : metrics.weeklyTargetUnits) + 1)]}
                    tick={{ fontSize: 12, fill: chartColors.tick }}
                  />
                  <YAxis yAxisId="right" orientation="right" domain={[5, 9]} tick={{ fontSize: 12, fill: chartColors.ink }} />
                  <Tooltip contentStyle={chartColors.tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 13, color: chartColors.tick }} />
                  <ReferenceLine
                    yAxisId="left"
                    y={showDemoData ? 2 : metrics.weeklyTargetUnits}
                    stroke={chartColors.accent}
                    strokeDasharray="4 4"
                  />
                  <Area yAxisId="left" type="monotone" dataKey="unitsCompleted" name="Units done" fill={chartColors.areaFill} stroke={chartColors.accent} strokeWidth={2} isAnimationActive={false} />
                  <Line yAxisId="right" type="monotone" dataKey="essayBand" name="Band estimate" stroke={chartColors.ink} strokeWidth={2.5} dot={{ r: 4, fill: chartColors.ink }} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[#1a1917]">4-Criterion Scores</h2>
              <p className="text-[14px] text-[#5c5852]">TR · CC · LR · GRA vs goal</p>
            </div>
            <div className="flex bg-[#ede8df] p-0.5 rounded-lg text-[13px]">
              <button
                type="button"
                onClick={() => setCriterionView("radar")}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  criterionView === "radar" ? "bg-white font-semibold text-[#1a1917]" : "text-[#5c5852]"
                }`}
              >
                Radar
              </button>
              <button
                type="button"
                onClick={() => setCriterionView("bar")}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  criterionView === "bar" ? "bg-white font-semibold text-[#1a1917]" : "text-[#5c5852]"
                }`}
              >
                Bar
              </button>
            </div>
          </div>

          {criteriaSeries.length === 0 ? (
            <div className="min-h-[240px] rounded-xl bg-[#faf7f2] border border-[#e6dfd4] p-6 flex flex-col justify-center gap-3">
              <p className="text-[16px] text-[#5c5852]">
                No scores yet. Grade drills, study words, or write an essay draft to populate your radar.
              </p>
              <button
                type="button"
                onClick={() => setShowDemoData(true)}
                className="text-[15px] font-semibold text-[#1f6b3a] hover:underline self-start cursor-pointer"
              >
                Show demo data
              </button>
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer key={`${criterionView}-${resolvedTheme}`} width="100%" height="100%">
                {criterionView === "radar" ? (
                  <RadarChart data={criteriaSeries}>
                    <PolarGrid stroke={chartColors.grid} />
                    <PolarAngleAxis dataKey="code" tick={{ fontSize: 12, fill: chartColors.ink, fontWeight: 600 }} />
                    <PolarRadiusAxis domain={[0, 9]} tick={{ fontSize: 11, fill: chartColors.tick }} />
                    <Radar name="Current" dataKey="current" stroke={chartColors.accent} fill={chartColors.accent} fillOpacity={0.28} isAnimationActive={false} />
                    <Radar name="Goal" dataKey="goal" stroke={chartColors.ink} fill="none" strokeDasharray="4 4" isAnimationActive={false} />
                    <Tooltip contentStyle={chartColors.tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                  </RadarChart>
                ) : (
                  <BarChart data={criteriaSeries} layout="vertical" margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis type="number" domain={[0, 9]} tick={{ fontSize: 12, fill: chartColors.tick }} />
                    <YAxis type="category" dataKey="code" tick={{ fontSize: 12, fontWeight: 600, fill: chartColors.ink }} width={42} />
                    <Tooltip contentStyle={chartColors.tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Bar dataKey="current" name="Current" fill={chartColors.accent} radius={[0, 6, 6, 0]} barSize={16} isAnimationActive={false} />
                    <Bar dataKey="goal" name="Goal" fill={chartColors.goalBar} radius={[0, 6, 6, 0]} barSize={10} isAnimationActive={false} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* ROW 3 — 30-Unit Mastery Heatmap (7) + Study Hours Chart (5) */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[#1a1917]">
                30-Unit Heatmap (U01–U30)
              </h2>
              <p className="text-[14px] text-[#5c5852]">
                Click any unit tile to filter metrics and weak words
              </p>
            </div>
            {selectedUnitId && (
              <button
                type="button"
                onClick={() => setSelectedUnitId(null)}
                className="text-[14px] font-semibold text-[#1f6b3a] underline cursor-pointer"
              >
                Clear U{String(selectedUnitId).padStart(2, "0")} filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
            {effectiveUnits.map((u) => {
              const dimmed = unitRange !== "ALL" && u.group !== unitRange;
              const selected = selectedUnitId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUnitId(selected ? null : u.id)}
                  title={`${u.code} ${u.title}: ${u.masteryPct}% (${u.wordsMastered}/22 words)`}
                  className={`rounded-xl p-2.5 text-left transition-all cursor-pointer ${heatClass(
                    u.masteryPct,
                    selected,
                    isDark
                  )} ${dimmed ? "opacity-30" : "opacity-100"}`}
                >
                  <div className="tabular-nums-ios text-[12px] font-semibold flex justify-between gap-1">
                    <span>{u.code}</span>
                    <span>{u.masteryPct}%</span>
                  </div>
                  <div className="text-[12px] font-medium truncate mt-1">{u.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1a1917]">Study Hours (Mon–Sun)</h2>
            <p className="text-[14px] text-[#5c5852]">
              Daily goal: {(config.minutesPerDay / 60).toFixed(1)}h
            </p>
          </div>

          {!showDemoData && !hasRealStudyHours ? (
            <div className="min-h-[250px] rounded-xl bg-[#faf7f2] border border-[#e6dfd4] p-6 flex flex-col justify-center gap-3">
              <p className="text-[16px] text-[#5c5852]">
                No study sessions saved yet. Complete a timed session and your real hours per day will appear here.
              </p>
              <Link
                href="/session"
                className="text-[15px] font-semibold text-[#1f6b3a] inline-flex items-center gap-1 hover:underline"
              >
                Start a session <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {showDemoData ? (
                  <BarChart data={DEMO_DAILY_SKILL_HOURS} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: chartColors.tick }} />
                    <YAxis tick={{ fontSize: 12, fill: chartColors.tick }} />
                    <Tooltip contentStyle={chartColors.tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <ReferenceLine y={config.minutesPerDay / 60} stroke={chartColors.ink} strokeDasharray="3 3" />
                    <Bar dataKey="vocab" name="Words" stackId="a" fill={chartColors.accent} isAnimationActive={false} />
                    <Bar dataKey="reading" name="Reading" stackId="a" fill={chartColors.stackReading} isAnimationActive={false} />
                    <Bar dataKey="writing" name="Writing" stackId="a" fill={chartColors.stackWriting} isAnimationActive={false} />
                    <Bar dataKey="drills" name="Drills" stackId="a" fill={chartColors.stackDrills} isAnimationActive={false} />
                    <Bar dataKey="speaking" name="Speaking" stackId="a" fill={chartColors.stackSpeaking} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                ) : (
                  <BarChart data={metrics.dailyStudyRows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: chartColors.tick }} />
                    <YAxis tick={{ fontSize: 12, fill: chartColors.tick }} />
                    <Tooltip contentStyle={chartColors.tooltipStyle} />
                    <ReferenceLine y={config.minutesPerDay / 60} stroke={chartColors.ink} strokeDasharray="3 3" />
                    <Bar dataKey="hours" name="Hours studied" fill={chartColors.accent} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* ROW 4 — Weak Words Table (7) + Retention Chart (5) */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[#1a1917]">
                Weak Words ({filteredWeakWords.length})
              </h2>
              <p className="text-[14px] text-[#5c5852]">
                Words missed in drills or marked Again
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-[#e6dfd4] text-[13px] text-[#5c5852]">
                    {hg.headers.map((header) => (
                      <th key={header.id} className="py-2.5 pr-3 font-semibold">
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 cursor-pointer hover:text-[#1a1917]"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && <ArrowUpDown className="w-3.5 h-3.5" />}
                        </button>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#ece6dd] last:border-0">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-3 pr-3 align-middle">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[15px] text-[#5c5852]">
                      {showDemoData
                        ? "No demo words match the active filters."
                        : "No missed words yet. Words you miss in drills or flashcards appear here."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#e6dfd4] p-5 grid gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1a1917]">Memory Retention</h2>
            <p className="text-[14px] text-[#5c5852]">
              Recall rate vs unreviewed baseline (1d–30d)
            </p>
          </div>

          {retentionSeries.length === 0 ? (
            <div className="min-h-[240px] rounded-xl bg-[#faf7f2] border border-[#e6dfd4] p-6 flex flex-col justify-center gap-3">
              <p className="text-[16px] text-[#5c5852]">
                No flashcard reviews recorded yet. Review words in any unit to build your retention curve.
              </p>
              <Link
                href="/units/1"
                className="text-[15px] font-semibold text-[#1f6b3a] inline-flex items-center gap-1 hover:underline"
              >
                Open Unit 01 words <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={retentionSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis dataKey="interval" tick={{ fontSize: 12, fill: chartColors.tick }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: chartColors.tick }} />
                  <Tooltip contentStyle={chartColors.tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Line type="monotone" dataKey="retention" name="Your recall" stroke={chartColors.accent} strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
                  <Line type="monotone" dataKey="baseline" name="No review baseline" stroke={chartColors.tick} strokeDasharray="4 4" strokeWidth={2} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Search } from "lucide-react";
import { useStudy } from "@/lib/study-store";

type FilterTab = "ALL" | "READY" | "DONE" | "COMING";

export default function UnitsDirectoryPage() {
  const { config, metrics } = useStudy();
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return metrics.units.filter((u) => {
      if (tab === "READY" && !u.hasFullContent) return false;
      if (tab === "DONE" && u.partsDone < 8) return false;
      if (tab === "COMING" && u.hasFullContent) return false;
      if (
        q &&
        !u.title.toLowerCase().includes(q) &&
        !u.code.toLowerCase().includes(q) &&
        !u.warningTitle.toLowerCase().includes(q) &&
        !u.sampleWords.some((w) => w.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [metrics.units, tab, query]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 md:px-8 py-6 grid gap-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[14px] font-medium text-[var(--accent-primary)] mb-1">
            {metrics.totalWeeks}-week plan · {config.unitsPerWeek} unit{config.unitsPerWeek > 1 ? "s" : ""}/week
          </p>
          <h1 className="font-display text-[28px] md:text-[32px] font-semibold tracking-[-0.03em]">
            30 Units
          </h1>
        </div>

        <div className="text-[14px] text-[var(--ink-muted)] tabular-nums-ios">
          {metrics.completedUnits}/{metrics.totalUnits} units done · {metrics.masteredWords}/{metrics.totalBookWords} words learned
        </div>
      </div>

      <section className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["ALL", `All (${metrics.units.length})`],
              ["READY", "Available now"],
              ["DONE", `Completed (${metrics.completedUnits})`],
              ["COMING", "Coming soon"],
            ] as [FilterTab, string][]
          ).map(([key, lbl]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`h-9 px-3.5 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
                tab === key
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-[var(--bg-main)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-[290px]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search unit or word..."
            className="h-10 w-full pl-9 pr-3 rounded-lg bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14px]"
          />
        </div>
      </section>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((u) => {
          const isDone = u.partsDone >= 8;
          return (
            <Link
              key={u.id}
              href={`/units/${u.id}`}
              className={`rounded-2xl p-5 border grid gap-3 content-between transition-colors ${
                u.hasFullContent
                  ? "bg-[var(--bg-card)] border-[var(--accent-primary)]/60 hover:border-[var(--accent-primary)]"
                  : "bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--ink-primary)]"
              }`}
            >
              <div className="grid gap-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-[var(--accent-primary)] tabular-nums-ios">
                    {u.code}
                  </span>
                  {u.hasFullContent ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-accent-tint)] text-[var(--accent-primary)] font-medium tabular-nums-ios">
                      {isDone ? "Done" : `${u.partsDone}/8 parts`}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-muted)] font-medium inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Coming soon
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-[18px] font-semibold leading-snug">
                    {u.title}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)] truncate mt-1">
                    {u.sampleWords.slice(0, 3).join(" · ")}
                  </p>
                </div>

                {u.hasFullContent && (
                  <div className="grid grid-cols-8 gap-1 pt-1">
                    {Array.from({ length: 8 }, (_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full ${
                          idx < u.partsDone ? "bg-[var(--accent-primary)]" : "bg-[var(--bg-surface)]"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[14px] text-[var(--ink-muted)]">
                {u.hasFullContent ? (
                  <>
                    <span className="tabular-nums-ios">
                      {u.wordsMastered}/{u.totalWords} words · {u.drillAccuracy !== null ? `${u.drillAccuracy}% drills` : "No drills yet"}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  </>
                ) : (
                  <>
                    <span>Content coming soon</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

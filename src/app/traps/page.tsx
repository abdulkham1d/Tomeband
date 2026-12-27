"use client";

import React, { useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { ALL_30_UNITS_META } from "@/lib/units-data";
import { useStudy } from "@/lib/study-store";

export default function TrapsVaultPage() {
  const { config, togglePrioritizeWord } = useStudy();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_30_UNITS_META.filter(
      (u) =>
        !q ||
        u.title.toLowerCase().includes(q) ||
        u.warningTitle.toLowerCase().includes(q) ||
        u.warningBody.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 md:px-8 py-6 grid gap-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)] mb-1">
            ALL 30 IELTS WARNING BOXES · COLLOCATIONS · LINKERS
          </p>
          <h1 className="font-display text-[32px] tracking-[-0.03em] font-normal">Common IELTS Traps Vault</h1>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search traps (ubiquitous, fiscal, rote...)"
            className="min-h-[44px] w-full sm:w-[320px] pl-9 pr-4 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[14px]"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((u) => {
          const trapId = `trap-${u.id}`;
          const saved = config.prioritizedWordIds.includes(trapId);
          return (
            <div key={u.id} className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 flex items-start justify-between gap-4">
              <div className="grid gap-1">
                <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)]">
                  {u.code} · {u.title}
                </span>
                <h2 className="font-display text-[17px] font-semibold">{u.warningTitle}</h2>
                <p className="text-[14px] text-[var(--ink-muted)]">{u.warningBody}</p>
              </div>
              <button
                type="button"
                onClick={() => togglePrioritizeWord(trapId)}
                className={`min-h-[40px] px-3.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                  saved ? "bg-[var(--bg-accent-tint)] text-[var(--accent-primary)]" : "bg-[var(--bg-surface)] hover:bg-[var(--accent-primary)] hover:text-white"
                }`}
              >
                {saved ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {saved ? "In SM-2" : "SM-2"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

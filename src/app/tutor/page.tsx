"use client";

import React, { useState } from "react";
import { AlertTriangle, Send, Sparkles } from "lucide-react";
import { COMMON_ESSAY_TRAPS } from "@/lib/units-data";

type TutorMode = "Speaking Examiner" | "Essay Surgeon" | "Vocab Drill Coach";

interface Message {
  role: "examiner" | "user";
  label: string;
  text: string;
}

export default function TutorPage() {
  const [mode, setMode] = useState<TutorMode>("Speaking Examiner");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "examiner",
      label: "EXAMINER · UNIT 01 PART 3",
      text: "Should governments restrict advertising aimed at children, or is that primarily the responsibility of parents?",
    },
    {
      role: "user",
      label: "YOU · RESPONSE #1",
      text: "In the other hand, I think adverts are everywhere now, so parents alone cannot stop kids from buying things without thinking. Companies try to make kids buy sugary snacks.",
    },
    {
      role: "examiner",
      label: "EXAMINER · RUBRIC DIAGNOSTIC",
      text: "Clear stance (TR 7.0), but we can lift Lexical Resource from Band 6.5 → 8.0 using the three Unit 01 upgrades on the right, and fix the 'in the other hand' linker slip. Try rewriting your response below.",
    },
  ]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input.trim();
    const trap = COMMON_ESSAY_TRAPS.find((t) => t.pattern.test(text));
    const reply = trap
      ? `Watch out for "${trap.bad}" → use "${trap.fix}" (${trap.rule}). Otherwise strong academic register.`
      : "Band 8.0 lexical precision achieved. Good deployment of academic collocations and clean clause cohesion.";

    setMessages((prev) => [
      ...prev,
      { role: "user", label: `YOU · ${mode.toUpperCase()}`, text },
      { role: "examiner", label: "EXAMINER · LIVE RUBRIC", text: reply },
    ]);
    setInput("");
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 md:px-8 py-6 grid gap-5">
      {/* Header + Mode Slicer */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono-num text-[10.5px] font-semibold text-[var(--accent-primary)] mb-1">
            INTERACTIVE AI EXAMINER &amp; LEXICAL UPGRADE WORKBENCH
          </p>
          <h1 className="font-display text-[26px] md:text-[30px] font-semibold tracking-[-0.03em]">
            Band 6 → Band 8 Speaking &amp; Writing Coach
          </h1>
        </div>

        <div className="inline-flex bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1 rounded-xl self-start md:self-auto">
          {(["Speaking Examiner", "Essay Surgeon", "Vocab Drill Coach"] as TutorMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`h-9 px-3 rounded-lg text-[12.5px] font-medium cursor-pointer transition-colors ${
                mode === m
                  ? "bg-[var(--accent-primary)] text-white"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left 7: Dialogue Stream */}
        <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-4">
          <div className="grid gap-3 max-h-[460px] overflow-y-auto pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-4 border ${
                  m.role === "user"
                    ? "bg-[var(--bg-accent-tint)]/70 border-[var(--accent-primary)]/25"
                    : "bg-[var(--bg-main)] border-[var(--border-subtle)]"
                }`}
              >
                <p className="font-mono-num text-[10px] font-semibold text-[var(--accent-primary)] mb-1">
                  {m.label}
                </p>
                <p className="text-[14.5px] leading-[1.65]">{m.text}</p>
              </div>
            ))}
          </div>

          <form onSubmit={send} className="flex gap-2 pt-1">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Rewrite using 'increasingly ubiquitous' and 'curb impulse buying'..."
              className="flex-1 h-11 px-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] text-[14.5px]"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[var(--accent-primary)] text-white text-[13.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Evaluate
            </button>
          </form>
        </div>

        {/* Right 5: Live Rubric Telemetry & Band 8 Lexical Upgrades */}
        <aside className="lg:col-span-5 rounded-2xl bg-[var(--bg-dark)] text-[var(--ink-inverse)] p-6 grid gap-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-num text-[10.5px] font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> LIVE RUBRIC TELEMETRY
            </span>
            <span className="font-mono-num text-[11px] text-[#999]">EST. BAND 7.5</span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              ["TR", "7.0"],
              ["CC", "7.5"],
              ["LR", "8.0"],
              ["GRA", "7.0"],
            ].map(([c, sc]) => (
              <div key={c} className="rounded-xl bg-white/10 p-2.5 text-center">
                <div className="font-mono-num text-[10px] text-[#a0a0a0]">{c}</div>
                <div className="font-mono-num text-[16px] font-semibold">{sc}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            <span className="font-mono-num text-[10px] text-[#999] uppercase">
              UNIT 01 BAND 6 → BAND 8 UPGRADES
            </span>
            {[
              ['"adverts are everywhere"', '→ "increasingly ubiquitous campaigns"'],
              ['"buying things without thinking"', '→ "curb impulse buying"'],
              ['"make kids buy sugary snacks"', '→ "manipulate young consumers"'],
            ].map(([b6, b8]) => (
              <div
                key={b6}
                className="rounded-xl bg-[var(--bg-card)] text-[var(--ink-primary)] px-3.5 py-2.5"
              >
                <div className="text-[12px] line-through text-[var(--ink-muted)]">{b6}</div>
                <div className="text-[13.5px] font-semibold text-[var(--accent-primary)] mt-0.5">
                  {b8}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[var(--bg-sand-panel)] text-[var(--ink-primary)] p-3.5 text-[12.5px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <div>
              <strong className="font-mono-num text-[10px] text-[var(--accent-primary)] block">
                ACTIVE WARNING TRAP DETECTED
              </strong>
              &quot;in the other hand&quot; → replace with <strong>&quot;on the other hand&quot;</strong>.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

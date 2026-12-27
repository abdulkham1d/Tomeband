import Link from "next/link";

const EIGHT_PARTS = [
  ["01 · Word List", "22 target words with POS, examples, collocations, and IELTS WARNING boxes."],
  ["02 · Reading", "400-word article with clickable vocab popovers, Context-Guess Mode, and 60-word summary."],
  ["03 · Model Essay", "Band 7.0–7.5 Task 2 sample on a recent exam question with structure tags."],
  ["04 · Breakdown", "Body paragraph claim, explanation, and concrete example note table."],
  ["05 · Vocab Map", "Word-list usage, paraphrases, and linking & position language."],
  ["06 · Essay Studio", "40-minute timer, 250+ word count, live Part 6 phrase detector, optional Gemini scoring."],
  ["07 · 4 Drills", "Auto-graded matching, gap-fill, collocation MCQ, and word formation feeding SM-2."],
  ["08 · Speaking", "Part 1, 2 & 3 questions with 1-minute prep and 2-minute cue-card timers."],
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-6 md:px-10 py-14 grid gap-8">
      <div className="max-w-[780px] grid gap-3">
        <p className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)]">ABOUT THE METHOD &amp; BOOK CREDITS</p>
        <h1 className="font-display text-[36px] md:text-[44px] leading-[1.08] tracking-[-0.035em] font-normal">
          Built around the 488-page IELTS Topic Book
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] leading-[1.65]">
          Every unit in Tomeband maps 1-to-1 to the 30-unit curriculum authored by <strong>@diyorbeksenglish</strong>. Instead of reading a static PDF, each unit runs as an 8-part active recall loop synced to Supabase.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {EIGHT_PARTS.map(([title, desc]) => (
          <div key={title} className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-5 grid gap-2 content-start">
            <p className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)]">{title}</p>
            <p className="text-[14px] text-[var(--ink-muted)] leading-[1.55]">{desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-[var(--bg-sand-panel)] border border-[var(--accent-primary)] p-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[14px] font-medium">
          Source Material: IELTS Topic Book (Units 1–30, 488 pages) by @diyorbeksenglish · Personal non-commercial study edition
        </p>
        <Link href="/onboarding" className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)] hover:underline">
          Start 15-Week Plan →
        </Link>
      </div>
    </div>
  );
}

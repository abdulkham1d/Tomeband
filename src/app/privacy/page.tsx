export default function PrivacyPage() {
  const sections = [
    ["1. Personal Supabase Postgres Storage", "All unit progress, SM-2 review intervals, Part 7 drill scores, and Task 2 essay drafts are stored exclusively in your own Supabase project with Row-Level Security (RLS) restricted to your authenticated user ID."],
    ["2. Private Speaking Audio Recordings", "Part 2 Speaking cue-card recordings stay in browser memory during practice. Optional uploads go only to your private Supabase Storage bucket."],
    ["3. Optional BYOK Gemini API Usage", "Tomeband runs completely offline from AI services by default. When you add a personal Gemini API key in Account Settings, only explicitly submitted essay text or transcripts are sent for Band 1–9 scoring."],
    ["4. Data Export & Deletion", "Export all study history, essays, and SM-2 decks as JSON or CSV anytime from /account."],
  ];
  return (
    <div className="mx-auto max-w-[920px] px-6 md:px-10 py-14 grid gap-6">
      <p className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)]">LEGAL · PRIVACY</p>
      <h1 className="font-display text-[38px] tracking-[-0.035em] font-normal">Privacy Policy</h1>
      <div className="grid gap-4">
        {sections.map(([h, p]) => (
          <div key={h} className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-2">
            <h2 className="font-display text-[18px] font-semibold">{h}</h2>
            <p className="text-[15px] text-[var(--ink-muted)] leading-[1.6]">{p}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

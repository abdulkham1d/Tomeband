export default function TermsPage() {
  const sections = [
    ["1. Personal Non-Commercial Use", "Tomeband is configured as a personal study platform for your own copy of the IELTS Topic Book (Units 1–30). Seeded vocabulary lists, reading passages, and model essays remain strictly for private exam preparation."],
    ["2. Band 1–9 Feedback Disclaimer", "Automated essay rubric scores (TR, CC, LR, GRA) and Speaking Coach estimates are practice indicators only and do not represent official British Council, IDP, or Cambridge IELTS marking."],
    ["3. Self-Hosted Infrastructure", "You control your own Vercel deployment, Supabase database credentials, and optional Gemini API quota."],
  ];
  return (
    <div className="mx-auto max-w-[920px] px-6 md:px-10 py-14 grid gap-6">
      <p className="font-mono-num text-[12px] font-semibold text-[var(--accent-primary)]">LEGAL · TERMS</p>
      <h1 className="font-display text-[38px] tracking-[-0.035em] font-normal">Terms of Service</h1>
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

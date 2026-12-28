export default function TermsPage() {
  const sections = [
    [
      "1. Personal & Student Study Use",
      "Tomeband is built for personal and student IELTS preparation across 30 academic topic units. Study content, drills, essays, and speaking cue cards are provided for private educational practice.",
    ],
    [
      "2. Practice Metrics Disclaimer",
      "Self-logged mock-test scores, drill accuracy, SM-2 intervals, and band trajectories on the Dashboard are study aids only and do not represent official British Council, IDP, or Cambridge IELTS scores.",
    ],
    [
      "3. Guest Storage & Optional Cloud Accounts",
      "Guest progress is stored locally in your browser and may be cleared if you clear browser site data. When signed in with Google via Supabase, you are responsible for keeping access to your Google account secure and may export or permanently delete your account at any time from Profile.",
    ],
    [
      "4. Self-Hosted Deployments",
      "If you deploy your own copy of Tomeband on Vercel and Supabase, you manage your own hosting, environment variables, and database configuration.",
    ],
  ];

  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-12 sm:py-16 grid gap-8">
      <header className="grid gap-2">
        <p className="text-[15px] font-medium text-[var(--accent-primary)]">Terms</p>
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Terms of Service
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] leading-[1.65]">
          Plain terms for using Tomeband in guest mode or with optional Google sign-in.
        </p>
      </header>
      <div className="grid gap-4">
        {sections.map(([heading, body]) => (
          <section
            key={heading}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 grid gap-2"
          >
            <h2 className="text-[19px] font-semibold text-[var(--ink-primary)]">{heading}</h2>
            <p className="text-[16px] text-[var(--ink-muted)] leading-[1.65]">{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function PrivacyPage() {
  const sections = [
    [
      "1. Guest Mode (Local-Only by Default)",
      "You can use Tomeband without creating an account. In guest mode, your study plan, unit progress, highlights, margin notes, journal entries, mock-test scores, and SM-2 review queue are stored only in your browser's local storage and are never sent to a server.",
    ],
    [
      "2. Optional Google Sign-In & Supabase Cloud Sync",
      "If you choose to sign in with Google, Tomeband uses Supabase Auth to identify your account and sync your study data across devices. Every database table enforces Postgres Row Level Security (RLS) so authenticated users can read, write, and delete only their own rows, with zero anonymous database access.",
    ],
    [
      "3. No AI Services, Audio Uploads, or API Keys",
      "Tomeband does not send your essays, notes, or speaking practice to third-party AI APIs. Speaking practice runs locally as timed cue cards without recording or uploading audio, and Tomeband never stores external API keys.",
    ],
    [
      "4. Export, Sign-Out & Account Deletion",
      "You can export all study data as JSON anytime from Profile or Settings. Signing out syncs your latest changes first and clears local browser data. Deleting your account from Profile runs a scoped database function that permanently deletes only your signed-in user and cascades deletion to all synced rows.",
    ],
  ];

  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-12 sm:py-16 grid gap-8">
      <header className="grid gap-2">
        <p className="text-[15px] font-medium text-[var(--accent-primary)]">Privacy</p>
        <h1 className="text-[36px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.12]">
          Privacy Policy
        </h1>
        <p className="text-[17px] text-[var(--ink-muted)] leading-[1.65]">
          How Tomeband handles local guest storage and optional Supabase cloud sync.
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

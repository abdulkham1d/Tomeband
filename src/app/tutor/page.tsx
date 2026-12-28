import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function TutorPage() {
  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-14 grid gap-6">
      <h1 className="text-[34px] font-semibold tracking-[-0.03em]">
        Focused self-study, no AI gimmicks
      </h1>
      <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
        Tomeband keeps Writing and Speaking calm and distraction-free: practice with real model essays, 4-step outlines, auto-graded drills, and timed Speaking cue cards across all 30 units.
      </p>
      <div>
        <Link
          href="/units"
          className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-[var(--ink-on-accent)] text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
        >
          <span>Open 30-unit Path</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function TutorHiddenPage() {
  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-14 grid gap-6">
      <h1 className="text-[34px] font-semibold tracking-[-0.03em]">
        AI Coach is coming soon
      </h1>
      <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
        Live AI writing and speaking feedback is hidden until real AI scoring is connected. You can study all 8 steps of Unit 01 offline right now.
      </p>
      <div>
        <Link
          href="/dashboard"
          className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
        >
          <span>Back to Today</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

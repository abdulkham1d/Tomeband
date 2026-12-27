import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-16 grid gap-6">
      <h1 className="text-[36px] font-semibold tracking-[-0.03em] leading-tight">
        No sign-in needed yet
      </h1>
      <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
        Your study plan, drafts, and session history are saved locally in this browser. Answer 7 quick questions to build your plan.
      </p>
      <div>
        <Link
          href="/onboarding"
          className="min-h-[50px] px-7 rounded-full bg-[var(--accent-primary)] text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
        >
          <span>Set up your plan</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

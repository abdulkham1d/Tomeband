import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function TrapsMovedPage() {
  return (
    <div className="mx-auto max-w-[65ch] px-5 sm:px-6 py-14 grid gap-6">
      <h1 className="text-[34px] font-semibold tracking-[-0.03em]">
        Warnings now live inside each unit
      </h1>
      <p className="text-[18px] leading-[1.7] text-[var(--ink-muted)]">
        Each unit displays its common IELTS mistake right at the top of the unit page and inside its flashcards, so you see every warning in context.
      </p>
      <div>
        <Link
          href="/units"
          className="min-h-[48px] px-6 rounded-full bg-[var(--accent-primary)] text-white text-[16px] font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity"
        >
          <span>Open Units</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

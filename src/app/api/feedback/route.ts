import { NextResponse, type NextRequest } from "next/server";
import { metric } from "@vercel/functions";

type FeedbackCategory = "feature" | "improvement" | "bug" | "other";
type FeedbackMood = "love" | "good" | "meh" | "";

const MOOD_LABELS: Record<Exclude<FeedbackMood, "">, string> = {
  love: "💚 Loving it",
  good: "🙂 Helpful",
  meh: "🤔 Needs work",
};

const CATEGORY_META: Record<FeedbackCategory, { emoji: string; label: string }> = {
  feature: { emoji: "💡", label: "Feature Idea" },
  improvement: { emoji: "✨", label: "Improvement" },
  bug: { emoji: "🐛", label: "Bug / Typo" },
  other: { emoji: "💬", label: "Feedback" },
};

// Lightweight per-instance rate limit (max 5 submissions per 10 minutes per IP)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  // Keep memory bounded across warm invocations
  if (ipHits.size > 500) {
    for (const [key, times] of ipHits) {
      if (times.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        ipHits.delete(key);
      }
    }
  }
  return false;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, maxLen);
}

function isValidCategory(raw: unknown): raw is FeedbackCategory {
  return raw === "feature" || raw === "improvement" || raw === "bug" || raw === "other";
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Honeypot field for automated spam bots: pretend success silently
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const category: FeedbackCategory = isValidCategory(body.category) ? body.category : "feature";
  const mood: FeedbackMood =
    body.mood === "love" || body.mood === "good" || body.mood === "meh" ? body.mood : "";
  const message = cleanText(body.message, 2000);
  const contact = cleanText(body.contact, 120);
  const page = cleanText(body.page, 120);
  const userName = cleanText(body.userName, 80);
  const userEmail = cleanText(body.userEmail, 120);
  const viewport = cleanText(body.viewport, 40);

  if (message.length < 4) {
    return NextResponse.json(
      { error: "Please write a short message (at least 4 characters)." },
      { status: 400 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(ip)) {
    metric("feedback.submitted", 1, { outcome: "rate_limited", category });
    return NextResponse.json(
      { error: "You have sent several suggestions recently. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    metric("feedback.submitted", 1, { outcome: "misconfigured", category });
    return NextResponse.json(
      { error: "Feedback delivery is not configured yet. Please try again shortly." },
      { status: 503 }
    );
  }

  const meta = CATEGORY_META[category];
  const lines: string[] = [
    `${meta.emoji} <b>New ${meta.label} — Tomeband</b>`,
    "",
    escapeHtml(message),
    "",
  ];

  if (mood) lines.push(`<b>Feeling:</b> ${MOOD_LABELS[mood]}`);
  if (page) lines.push(`<b>Page:</b> <code>${escapeHtml(page)}</code>`);
  if (userName || userEmail) {
    const who = [userName, userEmail ? `(${userEmail})` : ""].filter(Boolean).join(" ");
    lines.push(`<b>User:</b> ${escapeHtml(who)}`);
  }
  if (contact) lines.push(`<b>Contact:</b> ${escapeHtml(contact)}`);
  if (viewport) lines.push(`<b>Screen:</b> ${escapeHtml(viewport)}`);

  const telegramText = lines.join("\n");

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: telegramText,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      metric("feedback.submitted", 1, { outcome: "error", category });
      metric("feedback.duration_ms", performance.now() - startedAt, { outcome: "error" });
      return NextResponse.json(
        { error: "Could not deliver your feedback right now. Please try again in a moment." },
        { status: 502 }
      );
    }

    metric("feedback.submitted", 1, { outcome: "success", category });
    metric("feedback.duration_ms", performance.now() - startedAt, { outcome: "success" });
    return NextResponse.json({ ok: true });
  } catch {
    metric("feedback.submitted", 1, { outcome: "error", category });
    metric("feedback.duration_ms", performance.now() - startedAt, { outcome: "error" });
    return NextResponse.json(
      { error: "Network issue while sending feedback. Please try again." },
      { status: 502 }
    );
  }
}

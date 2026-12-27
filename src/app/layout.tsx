import type { Metadata } from "next";
import { Figtree, Inter, Martian_Mono, Sora } from "next/font/google";
import "./globals.css";
import { StudyProvider } from "@/lib/study-store";
import { AppShell } from "@/components/AppShell";

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-sora",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-figtree",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const martianMono = Martian_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-martian-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tomeband — IELTS Topic Book Adaptive Study Platform",
  description:
    "Interactive 30-unit IELTS vocabulary, reading, Task 2 essay studio, Speaking simulator, SM-2 spaced repetition, and Power BI–style exam analytics.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sora.variable} ${figtree.variable} ${inter.variable} ${martianMono.variable}`}>
      <body suppressHydrationWarning>
        <StudyProvider>
          <AppShell>{children}</AppShell>
        </StudyProvider>
      </body>
    </html>
  );
}

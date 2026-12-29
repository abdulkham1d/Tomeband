import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { StudyProvider } from "@/lib/study-store";
import { AppShell } from "@/components/AppShell";
import { ILLUSTRATIONS } from "@/lib/illustrations";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

const literata = localFont({
  src: [
    {
      path: "./fonts/literata-latin.woff2",
      weight: "200 900",
      style: "normal",
    },
    {
      path: "./fonts/literata-latin-italic.woff2",
      weight: "200 900",
      style: "italic",
    },
  ],
  variable: "--font-literata",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tomeband — IELTS Topic Book Study Desk",
  description:
    "Interactive 30-unit IELTS vocabulary, reading, Task 2 essay studio, Speaking simulator, SM-2 spaced repetition, and study analytics.",
  ...(ILLUSTRATIONS.ogShare
    ? {
        openGraph: {
          title: "Tomeband — IELTS Topic Book Study Desk",
          description:
            "Study the IELTS Topic Book like an open book on your desk — 30 units, 660 words, highlights, SM-2 review, and study analytics.",
          images: [
            {
              url: ILLUSTRATIONS.ogShare,
              width: 1200,
              height: 630,
              alt: "Hand-painted gouache study desk with open green-bound IELTS book and pen",
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          images: [ILLUSTRATIONS.ogShare],
        },
      }
    : {}),
};

const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem('tomeband_theme_v1');if(!p){var raw=localStorage.getItem('tomeband_user_data_v1');if(raw){var parsed=JSON.parse(raw);p=parsed&&parsed.config&&parsed.config.theme;}}if(p!=='light'&&p!=='dark'){p=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',p);document.documentElement.style.colorScheme=p;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${literata.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <StudyProvider>
          <AppShell>{children}</AppShell>
        </StudyProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

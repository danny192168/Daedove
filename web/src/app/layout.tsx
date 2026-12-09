import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./fonts/pretendard.css";

/**
 * Three Latin faces, one Korean face.
 *
 * Excon leads display — it is top-heavy and only earns its keep at 40px and
 * above. Outfit carries every UI string. CommitMono is metadata only.
 * Pretendard covers Hangul; its CSS is self-hosted and dynamically subset, so
 * a Korean visitor downloads ~40KB of glyphs rather than a 2MB face.
 */
const excon = localFont({
  src: [
    { path: "./fonts/Excon-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Excon-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Excon-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-excon",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const outfit = localFont({
  src: [
    { path: "./fonts/Outfit-400Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Outfit-500Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Outfit-600SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-outfit",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const mono = localFont({
  src: [{ path: "./fonts/CommitMono-Regular.woff2", weight: "400", style: "normal" }],
  variable: "--font-commit-mono",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});

const site = "https://daedove.citcs.site";
const tagline = "A quiet messenger for the people you actually talk to";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: `Daedove — ${tagline}`,
    template: "%s · Daedove",
  },
  description:
    "Daedove is a small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm. Real-time one-to-one conversations in English and 한국어.",
  applicationName: "Daedove",
  keywords: [
    "Daedove",
    "messaging app",
    "private messenger",
    "Android chat app",
    "quiet messaging",
    "한국어 메신저",
  ],
  authors: [{ name: "Daedove" }],
  openGraph: {
    type: "website",
    url: site,
    siteName: "Daedove",
    title: `Daedove — ${tagline}`,
    description:
      "A small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm.",
  },
  twitter: {
    card: "summary_large_image",
    title: `Daedove — ${tagline}`,
    description:
      "A small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm.",
  },
  alternates: { canonical: site },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F0E6" },
    { media: "(prefers-color-scheme: dark)", color: "#1B1A18" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${excon.variable} ${outfit.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        {/* Resolve the stored theme before first paint so the page never flashes
            white on a dark screen. Inline and tiny — no layout cost. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("daedove-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}

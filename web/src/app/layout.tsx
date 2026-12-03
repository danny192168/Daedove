import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const site = "https://daedove.citcs.site";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "Daedove — Pigeon post, quietly",
    template: "%s · Daedove",
  },
  description:
    "Daedove is a small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm. Just conversations, in English and 한국어.",
  applicationName: "Daedove",
  keywords: [
    "Daedove",
    "messaging app",
    "private messenger",
    "Android chat app",
    "quiet messaging",
  ],
  authors: [{ name: "Daedove" }],
  openGraph: {
    type: "website",
    url: site,
    siteName: "Daedove",
    title: "Daedove — Pigeon post, quietly",
    description:
      "A small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Daedove — Pigeon post, quietly",
    description:
      "A small, calm messenger for the people you actually want to hear from. No feed, no ads, no algorithm.",
  },
  alternates: { canonical: site },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2eee6" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1512" },
  ],
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}

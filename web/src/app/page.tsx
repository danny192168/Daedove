"use client";

import { useState } from "react";
import { Dove } from "@/components/dove";
import {
  IconArrowRight,
  IconBell,
  IconDownload,
  IconHeart,
  IconMedia,
  IconShield,
  IconSearch,
  IconTranslate,
} from "@/components/icons";

const HERO_TITLE =
  "A small, calm place for the people you actually want to hear from.";
const HERO_EYEBROW = "Pigeon post, quietly.";

export default function Home() {
  const [dark, setDark] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);

  return (
    <main>
      {/* Header */}
      <header className="sticky top-0 z-40 py-12 px-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Dove size={26} beak />
          <h1 className="font-serif font-medium text-xl tracking-tight">
            Daedove
          </h1>
        </div>
        <nav className="hidden md:flex items-center gap-10 text-sm font-medium">
          <a href="#features" className="text-ink-soft hover:text-ink">
            Features
          </a>
          <a href="#app" className="text-ink-soft hover:text-ink">
            App
          </a>
          <a href="#download" className="text-ink-soft hover:text-ink">
            Download
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <button
            aria-label="Toggle theme"
            onClick={() => setDark((d) => !d)}
            className="inline-flex w-9 h-9 items-center justify-center rounded-full border border-hairline bg-paper text-ink hover:bg-paper-raised transition"
          >
            {dark ? (
              <IconSun size={18} />
            ) : (
              <IconMoonInline size={18} />
            )}
          </button>
          <button
            className="btn btn-primary btn-small text-sm"
            onClick={() => setDownloadOpen(true)}
          >
            Download APK
          </button>
        </div>
      </header>

      {/* Hero */}
      <section id="hero" className="relative pt-20 pb-32 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-5">
              <p className="eyebrow">{HERO_EYEBROW}</p>
              <h2 className="serif text-[56px] leading-[1.05] tracking-tight">
                {HERO_TITLE}
              </h2>
              <p className="text-lg text-ink-soft leading-relaxed max-w-[46ch]">
                No feed. No ads. No algorithm. Just real-time one-to-one
                conversations, message translation, reactions, replies, and
                GIFs — in English and 한국어.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <button
                  className="btn btn-primary"
                  onClick={() => setDownloadOpen(true)}
                >
                  <IconDownload size={16} /> Download for Android
                </button>
                <button className="btn btn-ghost">
                  <IconArrowRight size={16} /> See how it works
                </button>
              </div>
            </div>
            <div className="hidden lg:block h-[460px] flex items-end justify-end pr-8">
              <PhoneScreen />
            </div>
          </div>
        </div>

        {/* subtle background marks */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[260px] w-[260px] rounded-full bg-evergreen-tint/40 blur-[60px]" />
        <div className="absolute bottom-0 right-1/4 h-[200px] w-[200px] rounded-full bg-terracotta-tint/40 blur-[60px]" />
      </section>

      {/* Features */}
      <section id="features" className="py-32 px-4 border-t border-hairline">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center">
            <p className="eyebrow serif" style={{ fontSize: "1rem" }}>
              What you&apos;d expect, nothing more
            </p>
            <h3 className="serif text-3xl text-ink mt-3">
              Messages that feel like letters
            </h3>
            <p className="text-lg text-ink-soft mt-4 leading-relaxed max-w-[54ch] mx-auto">
              Daedove is sized for close circles, not broadcasts. Every
              conversation is real-time, every message is yours, and nothing is
              ever optimized for your attention.
            </p>
          </div>

          <div className="mt-16 grid md:grid-cols-3 gap-10">
            {[
              {
                title: "Real-time messaging",
                body: "One-to-one text, image, video, and GIF messages that arrive as they're sent — no feed, no delay.",
                icon: <IconMedia size={20} />,
              },
              {
                title: "Reactions & replies",
                body: "React to a message or reply inline. Small gestures that keep a conversation threaded.",
                icon: <IconHeart size={20} />,
              },
              {
                title: "Message translation",
                body: "Translate any message inline. The UI itself defaults to Korean on Korean-language\u00a0devices.",
                icon: <IconTranslate size={20} />,
              },
              {
                title: "Discoverable people",
                body: "Search by name or @handle. Start a conversation with anyone you actually know.",
                icon: <IconSearch size={20} />,
              },
              {
                title: "Light & dark themes",
                body: "An editorial warm-paper theme by day and an evergreen night theme by night.",
                icon: <IconMoonInline size={20} />,
              },
              {
                title: "Push notifications",
                body: "Get notified of new messages and app-update announcements, even when the app is closed.",
                icon: <IconBell size={20} />,
              },
            ].map((f, i) => (
              <div
                key={i}
                className="rounded-lg border border-hairline bg-paper p-6 hover:bg-paper-raised transition"
              >
                <div className="flex items-center gap-3 mb-3">
                  {f.icon}
                  <h4 className="font-serif text-lg leading-tight">{f.title}</h4>
                </div>
                <p className="text-sm text-ink-soft leading-relaxed text-wrap-pretty">
                  {f.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* App preview */}
      <section id="app" className="py-32 px-4">
        <div className="container">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-5">
              <p className="eyebrow serif" style={{ fontSize: "1rem" }}>
                The app
              </p>
              <h3 className="serif text-3xl text-ink">
                Built for close circles
              </h3>
              <p className="text-lg text-ink-soft leading-relaxed max-w-[44ch]">
                Send messages, photos, and videos. React and reply. Search your
                conversations. Read in either language. No algorithm decides
                what you see.
              </p>
            </div>
            <div className="relative flex justify-center">
              <PhoneScreen />
            </div>
          </div>
        </div>
      </section>

      {/* Download */}
      <section id="download" className="py-32 px-4 border-t border-hairline">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <p className="eyebrow serif" style={{ fontSize: "1rem" }}>
              Get Daedove
            </p>
            <h3 className="serif text-3xl text-ink mt-3">
              Android first. More coming.
            </h3>
            <p className="text-lg text-ink-soft mt-4 leading-relaxed">
              Daedove v2 is a signed Android APK. Install it directly — no app
              store, no Expo Go, no dev&nbsp;server.
            </p>
          </div>

          <div className="mt-16 flex flex-col sm:flex-row gap-6 items-center justify-center">
            <button
              className="btn btn-primary text-lg"
              onClick={() => setDownloadOpen(true)}
            >
              <IconDownload size={18} />
              Download Daedove-v2.0.0.apk
            </button>
            <button className="btn btn-ghost text-lg">
              <IconShield size={18} />
              Verify checksum
            </button>
          </div>

          {downloadOpen && (
            <div className="mt-12 max-w-md mx-auto rounded-xl border border-hairline bg-paper p-8 text-center">
              <p className="text-sm text-ink-soft mb-6">
                Installing an APK outside of Google Play requires enabling
                &quot;Install unknown apps&quot; on your device. The APK is signed and
                checksummed on every release.
              </p>
              <button
                className="btn btn-ghost text-sm w-full"
                onClick={() => setDownloadOpen(false)}
              >
                Close
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-4 border-t border-hairline">
        <div className="container flex flex-col lg:flex-row gap-12 justify-between items-center">
          <div className="flex items-center gap-4">
            <Dove size={24} beak />
            <span className="font-serif font-medium text-lg">Daedove</span>
          </div>
          <nav className="hidden md:flex gap-10 text-sm text-ink-soft">
            <a href="#" className="hover:text-ink">Privacy</a>
            <a href="#" className="hover:text-ink">Terms</a>
            <a href="#" className="hover:text-ink">Contact</a>
          </nav>
          <p className="text-xs text-ink-faint">
            Daedove v2.0.0 · Built with Expo and Supabase ·{" "}
            <a href="#" className="text-terracotta hover:underline">
              daedove.citcs.site
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}

function PhoneScreen() {
  // A stylized phone mockup showing a conversation + typing indicator.
  return (
    <div className="relative w-[320px] h-[640px] rounded-2xl border border-hairline bg-paper overflow-hidden">
      <div className="absolute inset-0 bg-paper-raised pointer-events-none opacity-60" />
      {/* status bar */}
      <div className="absolute top-4 left-4 right-4 h-4 flex items-center justify-between z-10 text-[11px] text-ink-faint font-mono">
        <span>10:42</span>
        <span>📶 · 100%</span>
      </div>
      {/* header */}
      <div className="absolute top-10 left-4 right-4 h-12 flex items-center justify-between px-2 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-evergreen-tint flex items-center justify-center">
            <Dove size={14} beak={false} className="text-ink" />
          </div>
          <div>
            <div className="text-[12px] font-medium text-ink leading-tight">Daniel</div>
            <div className="text-[11px] text-ink-soft leading-tight">typing…</div>
          </div>
        </div>
        <div className="text-[11px] text-ink-faint">3:14 PM</div>
      </div>
      {/* messages */}
      <div className="absolute top-20 bottom-16 left-4 right-4 overflow-hidden">
        <div className="flex flex-col gap-4 py-2 pb-8">
          {[
            {
              mine: false,
              body: "Hey — did you see the note I sent this morning?",
              time: "2:50 PM",
            },
            {
              mine: true,
              body: "Yeah, just saw it. Thanks for flagging.",
              time: "2:53 PM",
            },
            {
              mine: false,
              body: "No rush, reply whenever you can.",
              time: "2:54 PM",
            },
          ].map((m, i) => (
            <div
              key={i}
              className={`flex ${
                m.mine ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[72%] rounded-lg px-4 py-2.5 text-[14px] leading-relaxed ${
                  m.mine
                    ? "bg-evergreen text-on-evergreen self-end"
                    : "bg-paper-sunk border border-hairline text-ink self-start"
                }`}
              >
                {m.body}
                <div
                  className={`text-[11px] mt-1 ${
                    m.mine
                      ? "text-on-evergreen/70 self-end"
                      : "text-ink-faint self-start"
                  }`}
                >
                  {m.time}
                </div>
              </div>
            </div>
          ))}
          {/* typing indicator placeholder */}
          <div className="flex justify-start mt-2 animate-pulse">
            <div className="flex gap-1.5 items-end">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-[6px] h-[6px] rounded-full bg-ink-faint typing-dot"
                  style={{ animationDelay: `${i * 0.14}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* composer */}
      <div className="absolute bottom-4 left-4 right-4 h-10 rounded-lg border border-hairline bg-paper-sunk flex items-center px-2.5 z-20">
        <button className="text-[12px] text-ink-soft p-1.5 hover:bg-paper rounded">
          <IconMedia size={14} />
        </button>
        <div className="flex-1 h-full flex items-center">
          <input
            type="text"
            placeholder="Message…"
            className="w-full h-full bg-transparent border-none outline-none text-[13px] text-ink placeholder-ink-faint"
          />
        </div>
        <button className="text-[12px] text-ink-soft p-1.5 hover:bg-paper rounded ml-2">
          <IconPaperPlane size={14} />
        </button>
      </div>
    </div>
  );
}

function IconMoonInline({ size = 18, ...props }: { size?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
function IconSun({ size = 18, ...props }: { size?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}
function IconPaperPlane({ size = 14, ...props }: { size?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2 21l19-9-19-9" />
    </svg>
  );
}

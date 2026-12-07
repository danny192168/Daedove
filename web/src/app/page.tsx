/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { Dove } from "@/components/dove";
import { Icon } from "@/components/icon";

const RELEASE = {
  version: "2.0.0",
  apk: "https://github.com/danny192168/Daedove/releases/latest/download/Daedove-v2.0.0.apk",
  page: "https://github.com/danny192168/Daedove/releases/latest",
  repo: "https://github.com/danny192168/Daedove",
};

const copy = {
  en: {
    hero: {
      headline: "A quiet messenger.",
      sub: "For the people you actually talk to. One conversation at a time, in English and Korean. No feed, no ads, no algorithm deciding what you see.",
      cta: "Download for Android",
      link: "See what it does",
      meta: "Android 8.0 and up. 12 MB. Signed APK.",
    },
    features: {
      headline: "Everything a conversation needs.",
      sub: "Sized for close circles, not broadcasts. Nothing here is optimised for your attention.",
      items: [
        {
          title: "Real time, one to one",
          body: "Text, photos, video and GIFs arrive as they are sent. No feed sits between one conversation and the next.",
        },
        {
          title: "Translate in place",
          body: "A mixed-language thread stays one thread. A message you receive can be read in your language without leaving the conversation.",
          demo: {
            original: "안녕하세요. 오늘 시간 있으세요?",
            translated: "Hello. Are you free today?",
            label: "Translate",
            labelAlt: "Show original",
          },
        },
        {
          title: "Replies and reactions",
          body: "Answer one message inline or leave a reaction on it. Small gestures that keep a thread readable.",
        },
        {
          title: "Find people you know",
          body: "Search by name or handle. There is no directory to browse and no one to discover you by accident.",
        },
      ],
    },
    app: {
      headline: "Built for close circles.",
      sub: "Send a photo or a video. React, reply, search the thread. Read it in whichever language you think in. The app follows your device into dark mode and never asks you to build a profile you did not want.",
      bullets: [
        "One-to-one only. No groups, no channels.",
        "Korean and English in the same conversation.",
        "No analytics or crash reporting.",
      ],
    },
    download: {
      headline: "Android first.",
      sub: "Daedove ships as a signed APK from the release page. No app store account, no installer bundling anything you did not ask for.",
      cta: `Download Daedove-v${RELEASE.version}.apk`,
      link: "Checksum and release notes",
      note: "Allow installs from your browser when Android asks. Compare the SHA-256 on the release page with the file you downloaded before you open it.",
    },
    footer: {
      source: "Source",
      releases: "Releases",
      issue: "Report a problem",
      meta: `Version ${RELEASE.version}. Built with Expo and Supabase.`,
    },
    nav: {
      features: "What it does",
      app: "The app",
      download: "Download",
    },
    theme: {
      light: "Switch to dark theme",
      dark: "Switch to light theme",
    },
    skip: "Skip to content",
  },
  ko: {
    hero: {
      headline: "조용한 메신저.",
      sub: "진짜 대화하는 사람들을 위해. 한 번에 한 대화만, 한국어와 영어로. 피드도, 광고도, 무엇을 볼지 정하는 알고리즘도 없습니다.",
      cta: "안드로이드용 다운로드",
      link: "기능 보기",
      meta: "Android 8.0 이상. 12 MB. 서명된 APK.",
    },
    features: {
      headline: "대화에 필요한 모든 것.",
      sub: "가까운 사람들을 위한 크기입니다. 방송이 아니라 대화를 위해 만들었습니다. 여기엔 당신의 관심을 끄는 장치가 없습니다.",
      items: [
        {
          title: "실시간, 일대일",
          body: "문자, 사진, 동영상, GIF가 보낸 즉시 도착합니다. 대화 사이에 피드가 끼어들지 않습니다.",
        },
        {
          title: "그 자리에서 번역",
          body: "여러 언어가 섞인 스레드도 하나입니다. 받은 메시지를 나가는 일 없이 내 언어로 읽을 수 있습니다.",
          demo: {
            original: "안녕하세요. 오늘 시간 있으세요?",
            translated: "Hello. Are you free today?",
            label: "번역하기",
            labelAlt: "원문 보기",
          },
        },
        {
          title: "답장과 반응",
          body: "한 메시지에 답하거나 반응을 남길 수 있습니다. 스레드를 읽기 쉽게 만드는 작은 몸짓들입니다.",
        },
        {
          title: "아는 사람 찾기",
          body: "이름이나 핸들로 검색합니다. 둘러볼 디렉터리도, 우연히 발견당할 일도 없습니다.",
        },
      ],
    },
    app: {
      headline: "가까운 사람들을 위해 만들었습니다.",
      sub: "사진이나 동영상을 보내세요. 답장하고, 반응하고, 스레드를 검색하세요. 생각하는 언어로 읽으세요. 앱은 기기를 따라 다크 모드로 바뀌고, 원치 않는 프로필을 만들라고 하지 않습니다.",
      bullets: [
        "일대일만. 그룹도, 채널도 없습니다.",
        "한 대화 안에서 한국어와 영어를 함께 씁니다.",
        "분석 도구나 크래시 리포팅이 없습니다.",
      ],
    },
    download: {
      headline: "안드로이드 먼저.",
      sub: "다이브는 릴리스 페이지에서 서명된 APK로 배포됩니다. 앱 스토어 계정도, 원치 않는 것을 끼워 넣는 설치 프로그램도 없습니다.",
      cta: `Daedove-v${RELEASE.version}.apk 다운로드`,
      link: "체크섬과 릴리스 노트",
      note: "안드로이드가 브라우저 설치 허용을 묻으면 허용하세요. 릴리스 페이지의 SHA-256과 다운로드한 파일을 비교한 뒤 여세요.",
    },
    footer: {
      source: "소스",
      releases: "릴리스",
      issue: "문제 신고",
      meta: `버전 ${RELEASE.version}. Expo와 Supabase로 만들었습니다.`,
    },
    nav: {
      features: "기능",
      app: "앱",
      download: "다운로드",
    },
    theme: {
      light: "다크 테마로 전환",
      dark: "라이트 테마로 전환",
    },
    skip: "본문으로 건너뛰기",
  },
};

export default function Home() {
  const [lang, setLang] = useState<"en" | "ko">("en");
  const t = copy[lang];

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {t.skip}
      </a>
      <Header lang={lang} setLang={setLang} t={t} />
      <main id="main">
        <Hero t={t.hero} />
        <WhatItDoes t={t.features} lang={lang} />
        <ProductView t={t.app} />
        <Download t={t.download} />
      </main>
      <Footer t={t.footer} />
    </>
  );
}

function Header({ lang, setLang, t }: { lang: "en" | "ko"; setLang: (l: "en" | "ko") => void; t: typeof copy.en }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="container flex h-16 items-center justify-between">
        <a href="#top" className="flex items-center gap-2.5 text-ink">
          <Dove size={26} fill={0.72} title="Daedove" />
          <span className="display text-[19px] leading-none">Daedove</span>
        </a>
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <a href="#features" className="hover:text-ink">{t.nav.features}</a>
          <a href="#app" className="hover:text-ink">{t.nav.app}</a>
          <a href="#download" className="hover:text-ink">{t.nav.download}</a>
        </nav>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "ko" : "en")}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-sunk transition-colors"
            aria-label={lang === "en" ? "한국어로 보기" : "View in English"}
          >
            <span className="uppercase">{lang === "en" ? "KO" : "EN"}</span>
          </button>
          <ThemeToggle t={t.theme} />
          <a href={RELEASE.apk} className="btn btn-primary btn-small">
            {t.hero.cta}
          </a>
        </div>
      </div>
    </header>
  );
}

function ThemeToggle({ t }: { t: typeof copy.en.theme }) {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = document.documentElement.dataset.theme as "light" | "dark" | undefined;
    const system = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const initial = stored ?? system;
    document.documentElement.dataset.theme = initial;
    const frame = requestAnimationFrame(() => {
      setMode(initial);
      setMounted(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function toggle() {
    const next = mode === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setMode(next);
    try {
      localStorage.setItem("daedove-theme", next);
    } catch {
      /* private browsing — the toggle still works for this page view */
    }
  }

  if (!mounted) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-surface"
        aria-hidden="true"
      >
        <span className="sr-only">{t.light}</span>
        <Icon name="themeDark" size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? t.light : t.dark}
      data-theme={mode}
      className="theme-toggle inline-flex h-10 w-10 items-center justify-center rounded-md border border-line bg-surface text-ink transition-all duration-300 ease-out hover:border-accent hover:shadow-[0_0_0_2px_var(--tint)]"
    >
      <span className={`theme-toggle-icon sun ${mode === "dark" ? "hidden" : "block"}`}>
        <Icon name="themeLight" size={18} />
      </span>
      <span className={`theme-toggle-icon moon ${mode === "light" ? "hidden" : "block"}`}>
        <Icon name="themeDark" size={18} />
      </span>
    </button>
  );
}

function Hero({ t }: { t: typeof copy.en.hero }) {
  return (
    <section id="top" className="border-b border-line">
      <div className="container hero-grid">
        <div>
          <h1 className="enter max-w-[13ch] text-[clamp(48px,7.4vw,82px)]">
            {t.headline}
          </h1>
          <p className="lede enter enter-1 mt-8 max-w-[44ch]">
            {t.sub}
          </p>
          <div className="enter enter-2 mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href={RELEASE.apk} className="btn btn-primary">
              {t.cta}
              <Icon name="download" size={17} />
            </a>
            <a href="#features" className="text-link">{t.link}</a>
          </div>
          <p className="fine enter enter-3 mt-7">
            {t.meta}
          </p>
        </div>

        <div className="enter-art">
          <div className="art-frame">
            <img
              className="art-light"
              src="/brand/doves.svg"
              alt="Two doves facing each other with one sealed letter between them"
              width={1200}
              height={640}
            />
            <img
              className="art-dark"
              src="/brand/doves-dark.svg"
              alt=""
              aria-hidden="true"
              width={1200}
              height={640}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function WhatItDoes({ t, lang }: { t: typeof copy.en.features; lang: "en" | "ko" }) {
  const [translated, setTranslated] = useState(false);

  return (
    <section id="features" className="border-b border-line">
      <div className="container py-24 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.3fr] lg:gap-24">
          <div>
            <h2 className="display max-w-[14ch] text-[clamp(30px,3.6vw,40px)]">
              {t.headline}
            </h2>
            <p className="lede mt-6 max-w-[34ch]">
              {t.sub}
            </p>
          </div>

          <div>
            {t.items.map((item, i) => (
              <div key={item.title} className={`feature-row border-t border-line ${i === 1 && "demo-row"}`}>
                <h3 className="text-[17px] font-semibold">{item.title}</h3>
                {item.demo ? (
                  <div className="text-[15px] leading-relaxed text-muted">
                    <p>{item.body}</p>
                    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-ink">
                      <span>{translated ? item.demo.translated : item.demo.original}</span>
                      <button
                        type="button"
                        onClick={() => setTranslated((t) => !t)}
                        aria-pressed={translated}
                        className="text-link text-[13px]"
                      >
                        {translated ? item.demo.labelAlt : item.demo.label}
                      </button>
                    </p>
                  </div>
                ) : (
                  <p className="text-[15px] leading-relaxed text-muted">{item.body}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ProductView({ t }: { t: typeof copy.en.app }) {
  return (
    <section id="app" className="border-b border-line">
      <div className="container grid items-center gap-16 py-24 lg:grid-cols-2 lg:gap-24 lg:py-32">
        <div>
          <h2 className="display max-w-[13ch] text-[clamp(30px,3.6vw,40px)]">
            {t.headline}
          </h2>
          <p className="lede mt-6 max-w-[42ch]">
            {t.sub}
          </p>
          <ul className="mt-8 space-y-3 text-[15px] text-muted">
            {t.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
        <div className="flex justify-center lg:justify-end">
          <ChatFrame />
        </div>
      </div>
    </section>
  );
}

function ChatFrame() {
  const messages = [
    { mine: false, body: "Did you see the note I sent this morning?", time: "2:50" },
    { mine: true, body: "Yeah, just read it. Thanks for flagging.", time: "2:53" },
    { mine: false, body: "No rush — reply whenever you can.", time: "2:54" },
  ];

  return (
    <figure className="w-[280px] overflow-hidden rounded-lg border border-line bg-canvas sm:w-[300px]">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink">
            <Dove size={16} fill={0.9} beak={false} />
          </span>
          <span className="text-[13px] font-medium leading-tight">
            Daniel
            <span className="block text-[11px] font-normal text-muted">online</span>
          </span>
        </div>
        <Icon name="info" size={16} className="text-muted" />
      </div>
      <figcaption className="sr-only">A Daedove one-to-one conversation with three messages</figcaption>
      <div className="flex flex-col gap-3 px-4 py-5">
        {messages.map((m) => (
          <div key={m.body} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-lg px-3 py-2 text-[13px] leading-snug ${
              m.mine
                ? "rounded-br-sm bg-accent text-on-accent"
                : "rounded-bl-sm bg-surface text-ink"
            }`}>
              {m.body}
              <span className={`mt-1 block text-[10px] ${
                m.mine ? "text-on-accent/90" : "text-muted"
              }`}>{m.time}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex h-11 items-center gap-2 border-t border-line px-4 text-[13px] text-muted">
        <Icon name="plus" size={17} />
        <span className="flex-1">Message…</span>
        <Icon name="arrowRight" size={16} className="text-accent" />
      </div>
    </figure>
  );
}

function Download({ t }: { t: typeof copy.en.download }) {
  return (
    <section id="download" className="border-b border-line">
      <div className="container py-24 lg:py-32">
        <h2 className="display text-[clamp(30px,3.6vw,40px)]">{t.headline}</h2>
        <p className="lede mt-6 max-w-[48ch]">{t.sub}</p>
        <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
          <a href={RELEASE.apk} className="btn btn-primary">
            {t.cta}
            <Icon name="download" size={17} />
          </a>
          <a href={RELEASE.page} className="text-link">{t.link}</a>
        </div>
        <p className="fine mt-8 max-w-[52ch]">{t.note}</p>
      </div>
    </section>
  );
}

function Footer({ t }: { t: typeof copy.en.footer }) {
  return (
    <footer className="container flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2.5">
        <Dove size={24} fill={0.72} />
        <span className="display text-[17px] leading-none">Daedove</span>
      </div>
      <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
        <a href={RELEASE.repo} className="hover:text-ink">{t.source}</a>
        <a href={RELEASE.page} className="hover:text-ink">{t.releases}</a>
        <a href={`${RELEASE.repo}/issues`} className="hover:text-ink">{t.issue}</a>
      </nav>
      <p className="text-xs text-muted">{t.meta}</p>
    </footer>
  );
}
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dove } from "@/components/dove";
import { Icon } from "@/components/icon";
import { Phone } from "@/components/phone";
import {
  ChatsScreen,
  PeopleScreen,
  ProfileScreen,
  ScreenSlot,
  SettingsScreen,
  ThreadScreen,
} from "@/components/screens";
import { RELEASE, formatBytes } from "@/lib/release";
import { ThemeToggle } from "@/components/theme-toggle";

const SIZE = formatBytes(RELEASE.bytes);
const META_EN = ["Android " + RELEASE.minAndroid + " and up", SIZE, "Signed APK"]
  .filter(Boolean)
  .join(". ");
const META_KO = ["안드로이드 " + RELEASE.minAndroid + " 이상", SIZE, "서명된 APK"]
  .filter(Boolean)
  .join(". ");

const copy = {
  en: {
    hero: {
      headline: "A quiet messenger.",
      sub: "For the people you actually talk to. One conversation at a time, in English and Korean. No feed, no ads, no algorithm deciding what you see.",
      cta: "Download for Android",
      ctaShort: "Download",
      link: "Open web app",
      meta: META_EN,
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
      headline: "Five screens. Nothing else.",
      sub: "A chat list, a thread, people, your profile, settings. There is no feed to fill, so every screen has room to breathe.",
      screens: [
        {
          tag: "Thread",
          title: "One conversation",
          body: "Text, photos, replies and reactions, in whichever language the other person thinks in.",
        },
        {
          tag: "People",
          title: "Find who you know",
          body: "Search a name or a handle. No directory, no suggestions, no one discovering you by accident.",
        },
        {
          tag: "Profile",
          title: "Yours to change",
          body: "A handle, a name, a face. Save sits under your thumb, and leaving with edits asks first.",
        },
        {
          tag: "Settings",
          title: "Quiet defaults",
          body: "Follows your device's light or dark mode, in English or Korean. No notification theatre.",
        },
      ],
      note: "Flip the theme — the screens follow.",
    },
    download: {
      headline: "Android, signed directly.",
      sub: "One signed APK from the release page. No store account, nothing bundled that you did not ask for. From this version on, the app also updates itself in the background.",
      cta: "Get Daedove for Android",
      link: `Version ${RELEASE.version} · checksum · release notes`,
      note: "If Android asks, allow installs from your browser. Compare the SHA-256 before you open the file.",
    },
    footer: {
      source: "Source",
      releases: "All downloads",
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
      ctaShort: "다운로드",
      link: "웹에서 열기",
      meta: META_KO,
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
      headline: "다섯 개의 화면. 그게 전부입니다.",
      sub: "대화 목록, 스레드, 사람, 프로필, 설정. 채울 피드가 없으니 모든 화면에 여유가 있습니다.",
      screens: [
        {
          tag: "스레드",
          title: "하나의 대화",
          body: "문자, 사진, 답장, 반응을 상대가 생각하는 언어 그대로.",
        },
        {
          tag: "사람",
          title: "아는 사람 찾기",
          body: "이름이나 핸들로 검색합니다. 디렉터리도, 추천도, 우연한 발견도 없습니다.",
        },
        {
          tag: "프로필",
          title: "바꿀 수 있는 것",
          body: "핸들, 이름, 얼굴. 저장은 늘 엄지 아래에 있고, 편집을 두고 나가면 먼저 묻습니다.",
        },
        {
          tag: "설정",
          title: "조용한 기본값",
          body: "기기의 라이트/다크 모드를 따르고, 영어와 한국어를 지원합니다. 알림 과시는 없습니다.",
        },
      ],
      note: "테마를 바꿔 보세요 — 화면도 따라갑니다.",
    },
    download: {
      headline: "안드로이드, 직접 서명해서.",
      sub: "릴리스 페이지에서 서명된 APK 하나. 앱 스토어 계정도, 원치 않는 것을 끼워 넣는 설치 프로그램도 없습니다. 이 버전부터는 앱이 백그라운드에서 스스로 업데이트됩니다.",
      cta: "안드로이드용 다에도브 받기",
      link: `버전 ${RELEASE.version} · 체크섬 · 릴리스 노트`,
      note: "안드로이드가 브라우저 설치 허용을 묻으면 허용하세요. 열기 전에 SHA-256을 비교하세요.",
    },
    footer: {
      source: "소스",
      releases: "모든 다운로드",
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

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {t.skip}
      </a>
      <Header lang={lang} setLang={setLang} t={t} />
      <main id="main">
        <Hero t={t.hero} />
        <WhatItDoes t={t.features} />
        <AppSheet t={t.app} />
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
          <Link href="/download" className="hover:text-ink">{t.nav.download}</Link>
        </nav>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "ko" : "en")}
            className="btn btn-small lang-toggle"
            aria-label={lang === "en" ? "한국어로 보기" : "View in English"}
          >
            <Icon name="translate" size={16} className="text-muted" />
            <span className="hidden uppercase tracking-tighter sm:inline">
              {lang === "en" ? "EN ↔ KO" : "KO ↔ EN"}
            </span>
          </button>
          <ThemeToggle labels={{ light: t.theme.light, dark: t.theme.dark }} />
          <Link
            href="/download"
            className="btn btn-primary btn-small"
            aria-label={t.hero.cta}
            style={{ padding: "0.62rem 1rem" }}
          >
            <Icon name="download" size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero({ t }: { t: typeof copy.en.hero }) {
  return (
    <section id="top" className="border-b border-line">
      <div className="container hero-grid">
        <div>
          <h1 className="display enter max-w-[13ch] text-[clamp(46px,6.6vw,76px)]">
            {t.headline}
          </h1>
          <p className="lede enter enter-1 mt-8 max-w-[44ch]">
            {t.sub}
          </p>
          <div className="enter enter-2 mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href="/download"
              className="btn btn-primary"
              aria-label={t.cta}
              style={{ padding: "0.9rem 1rem" }}
            >
              <Icon name="download" size={17} />
            </Link>
            <a
              href="https://web.daedove.citcs.site"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              {t.link}
            </a>
          </div>
          <p className="fine enter enter-3 mt-7">
            {t.meta}
          </p>
        </div>

        <div className="hero-art enter enter-2">
          <Phone
            width="min(360px, 92vw)"
            label="Daedove chats screen: six conversations, four unread messages from Minji and Theo."
          >
            <ScreenSlot kind="chats">
              <ChatsScreen />
            </ScreenSlot>
          </Phone>
        </div>
      </div>
    </section>
  );
}

function WhatItDoes({ t }: { t: typeof copy.en.features }) {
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
                        onClick={() => setTranslated((v) => !v)}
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

const SHEET_SCREENS = [
  {
    kind: "thread" as const,
    label: "A bilingual conversation with a photo, a quoted reply and a reaction.",
    render: <ThreadScreen />,
  },
  {
    kind: "people" as const,
    label: "People search with two matches and a list of six friends.",
    render: <PeopleScreen />,
  },
  {
    kind: "profile" as const,
    label: "Profile editor with handle, display name and bio, save pinned to the bottom.",
    render: <ProfileScreen />,
  },
  {
    kind: "settings" as const,
    label: "Settings with appearance and language segmented controls.",
    render: <SettingsScreen />,
  },
];

function AppSheet({ t }: { t: typeof copy.en.app }) {
  return (
    <section id="app" className="border-b border-line">
      <div className="container-wide py-24 lg:py-32">
        <div className="grid items-end gap-8 lg:grid-cols-[0.9fr_1.3fr] lg:gap-24">
          <div>
            <h2 className="display max-w-[14ch] text-[clamp(30px,3.6vw,40px)]">
              {t.headline}
            </h2>
            <p className="lede mt-6 max-w-[38ch]">
              {t.sub}
            </p>
          </div>
          <p className="fine lg:justify-self-end lg:text-right">
            {t.note}
          </p>
        </div>

        <div className="sheet mt-14">
          {SHEET_SCREENS.map((screen, i) => {
            const item = t.screens[i];
            return (
              <div key={screen.kind} className="sheet-col">
                <div className="sheet-head">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <b>{item.tag}</b>
                </div>
                <Phone width="min(260px, 90vw)" label={screen.label} tone={screen.kind === "thread" ? "dark" : "light"}>
                  <ScreenSlot kind={screen.kind}>{screen.render}</ScreenSlot>
                </Phone>
                <p className="sheet-cap">
                  <b>{item.title}</b>
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Download({ t }: { t: typeof copy.en.download }) {
  return (
    <section id="download" className="border-b border-line">
      <div className="container py-24 lg:py-32">
        <div className="border border-line bg-surface p-8 lg:p-12">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <h2 className="display text-[clamp(30px,3.6vw,40px)]">{t.headline}</h2>
              <p className="lede mt-6 max-w-[48ch]">{t.sub}</p>
              <p className="fine mt-8 max-w-[52ch]">{t.note}</p>
            </div>
            <div className="flex flex-col items-start gap-4 lg:items-end">
              <Link
                href="/download"
                className="btn btn-primary"
                aria-label={t.cta}
                style={{ padding: "0.9rem 1rem" }}
              >
                <Icon name="download" size={17} />
              </Link>
              <Link href="/download" className="text-link text-[13px]">
                {t.link}
              </Link>
            </div>
          </div>
        </div>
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
        <Link href="/download" className="hover:text-ink">{t.releases}</Link>
        <a href={RELEASE.issues} className="hover:text-ink">{t.issue}</a>
      </nav>
      <p className="fine">{t.meta}</p>
    </footer>
  );
}

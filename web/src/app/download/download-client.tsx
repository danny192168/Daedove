"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dove } from "@/components/dove";
import { Icon } from "@/components/icon";
import { Phone } from "@/components/phone";
import { ScreenSlot, ThreadScreen } from "@/components/screens";
import { ThemeToggle } from "@/components/theme-toggle";
import { RELEASE, formatBytes } from "@/lib/release";

const SIZE = formatBytes(RELEASE.bytes);

const copy = {
  en: {
    navHome: "Home",
    navApp: "The app",
    eyebrow: "Android · signed APK",
    title: "Download Daedove.",
    sub: "One file, signed and direct. No store account, no installer wrapping anything you did not ask for.",
    apk: "Download the APK",
    apkShort: "Download",
    notes: "Release notes on GitHub",
    facts: {
      version: "Version",
      size: "Size",
      android: "Android",
      updated: "Updated",
    },
    checksum: "SHA-256",
    copy: "Copy",
    copied: "Copied",
    copyA11y: "Copy the SHA-256 checksum",
    stepsTitle: "Three steps",
    steps: [
      "Download the APK on your Android phone.",
      "Open it. If Android asks, allow installs from your browser or file manager.",
      "Sign in with Google. An earlier install keeps its account and messages.",
    ],
    updatesTitle: "It updates itself",
    updatesBody:
      "From this version the app checks for updates in the background and applies them on the next launch. Fixes and polish arrive without a new download. Changes to native code still need a new build.",
    newTitle: "What's new",
    reqTitle: "Before you install",
    req: [
      "Android 8.0 or newer.",
      "About 110 MB of free space, plus room for your messages and media.",
      "A Google account for sign-in.",
      "No ads, no analytics, no crash reporting.",
    ],
    ios: "iOS is not available yet. This release is Android only.",
    source: "Source",
    releases: "All releases",
    issue: "Report a problem",
    meta: `Version ${RELEASE.version}. Built with Expo and Supabase.`,
    theme: { light: "Switch to dark theme", dark: "Switch to light theme" },
    lang: "한국어로 보기",
    skip: "Skip to content",
  },
  ko: {
    navHome: "홈",
    navApp: "앱",
    eyebrow: "안드로이드 · 서명된 APK",
    title: "다에도브 다운로드.",
    sub: "서명된 파일 하나, 직접 받습니다. 스토어 계정도, 원치 않는 것을 끼워 넣는 설치 프로그램도 없습니다.",
    apk: "APK 다운로드",
    apkShort: "다운로드",
    notes: "GitHub 릴리스 노트",
    facts: {
      version: "버전",
      size: "크기",
      android: "안드로이드",
      updated: "업데이트",
    },
    checksum: "SHA-256",
    copy: "복사",
    copied: "복사됨",
    copyA11y: "SHA-256 체크섬 복사",
    stepsTitle: "세 단계",
    steps: [
      "안드로이드 폰에서 APK를 다운로드합니다.",
      "파일을 엽니다. 안드로이드가 물으면 브라우저나 파일 관리자의 설치를 허용합니다.",
      "Google로 로그인합니다. 이전에 설치했다면 계정과 메시지가 그대로 남습니다.",
    ],
    updatesTitle: "스스로 업데이트됩니다",
    updatesBody:
      "이 버전부터 앱이 백그라운드에서 업데이트를 확인하고 다음 실행 때 적용합니다. 수정과 다듬기는 새로 받지 않아도 도착합니다. 네이티브 코드 변경은 여전히 새 빌드가 필요합니다.",
    newTitle: "새로운 것",
    reqTitle: "설치 전에",
    req: [
      "안드로이드 8.0 이상.",
      "약 110 MB의 여유 공간, 메시지와 미디어를 위한 공간은 별도.",
      "로그인용 Google 계정.",
      "광고, 분석, 크래시 리포팅 없음.",
    ],
    ios: "iOS는 아직 없습니다. 이 릴리스는 안드로이드 전용입니다.",
    source: "소스",
    releases: "모든 릴리스",
    issue: "문제 신고",
    meta: `버전 ${RELEASE.version}. Expo와 Supabase로 만들었습니다.`,
    theme: { light: "다크 테마로 전환", dark: "라이트 테마로 전환" },
    lang: "View in English",
    skip: "본문으로 건너뛰기",
  },
};

export function DownloadClient() {
  const [lang, setLang] = useState<"en" | "ko">("en");
  const t = copy[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        {t.skip}
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-canvas">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-ink">
            <Dove size={26} fill={0.72} title="Daedove" />
            <span className="display text-[19px] leading-none">Daedove</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <Link href="/" className="hover:text-ink">{t.navHome}</Link>
            <Link href="/#app" className="hover:text-ink">{t.navApp}</Link>
          </nav>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "ko" : "en")}
              className="btn btn-small lang-toggle"
              aria-label={t.lang}
            >
              <Icon name="translate" size={16} className="text-muted" />
              <span className="hidden uppercase tracking-tighter sm:inline">
                {lang === "en" ? "EN ↔ KO" : "KO ↔ EN"}
              </span>
            </button>
            <ThemeToggle labels={t.theme} />
            <a href={RELEASE.apk} className="btn btn-primary btn-small" aria-label={t.apk}>
              <span className="sm:hidden">{t.apkShort}</span>
              <span className="hidden sm:inline">{t.apk}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="border-b border-line">
          <div className="container grid items-center gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24 lg:py-24">
            <div>
              <p className="eyebrow">
                {t.eyebrow} · v{RELEASE.version}
              </p>
              <h1 className="display mt-5 max-w-[12ch] text-[clamp(44px,6vw,72px)]">
                {t.title}
              </h1>
              <p className="lede mt-6 max-w-[46ch]">{t.sub}</p>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
                <a href={RELEASE.apk} className="btn btn-primary">
                  {t.apk}
                  <Icon name="download" size={17} />
                </a>
                <a href={RELEASE.page} className="text-link">
                  {t.notes}
                </a>
              </div>

              <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-6 sm:grid-cols-4">
                <Fact label={t.facts.version} value={`v${RELEASE.version}`} />
                <Fact label={t.facts.size} value={SIZE ?? "—"} />
                <Fact label={t.facts.android} value={`${RELEASE.minAndroid}+`} />
                <Fact label={t.facts.updated} value={formatDate(RELEASE.released, lang)} />
              </dl>

              {RELEASE.sha256 ? (
                <div className="mt-10 border border-line bg-surface">
                  <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2.5">
                    <span className="mono text-[10px] uppercase tracking-[0.12em] text-muted">
                      {t.checksum}
                    </span>
                    <CopyButton value={RELEASE.sha256} labels={{ idle: t.copy, done: t.copied, a11y: t.copyA11y }} />
                  </div>
                  <p className="mono break-all px-4 py-3 text-[12px] leading-relaxed text-muted">
                    {RELEASE.sha256}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="justify-self-center lg:justify-self-end">
              <Phone
                width={300}
                tone="dark"
                label="Daedove conversation screen with a photo, a quoted reply and a reaction."
              >
                <ScreenSlot kind="thread">
                  <ThreadScreen />
                </ScreenSlot>
              </Phone>
            </div>
          </div>
        </section>

        <section className="border-b border-line">
          <div className="container grid gap-16 py-20 lg:grid-cols-2 lg:gap-24 lg:py-24">
            <div>
              <h2 className="display text-[clamp(28px,3.2vw,36px)]">{t.stepsTitle}</h2>
              <ol className="mt-8 flex flex-col gap-5">
                {t.steps.map((step, i) => (
                  <li key={step} className="flex gap-4">
                    <span className="mono pt-[2px] text-[11px] text-accent-strong">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="max-w-[42ch] text-[15px] leading-relaxed text-muted">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="fine mt-8 max-w-[44ch]">{t.ios}</p>
            </div>

            <div className="flex flex-col gap-8">
              <div className="border border-line bg-surface p-6">
                <div className="flex items-center gap-2.5">
                  <Icon name="info" size={17} className="text-accent-strong" />
                  <h3 className="text-[16px] font-semibold">{t.updatesTitle}</h3>
                </div>
                <p className="mt-3 max-w-[44ch] text-[14px] leading-relaxed text-muted">
                  {t.updatesBody}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-normal uppercase tracking-[0.12em] text-muted">
                  {t.newTitle} · v{RELEASE.version}
                </h3>
                <ul className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
                  {RELEASE.highlights.map((h) => (
                    <li key={h} className="flex gap-3 text-[14px] leading-relaxed text-muted">
                      <Icon name="check" size={15} className="mt-[3px] flex-none text-accent-strong" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="container py-20 lg:py-24">
            <h2 className="display text-[clamp(28px,3.2vw,36px)]">{t.reqTitle}</h2>
            <ul className="mt-8 grid gap-x-12 gap-y-4 border-t border-line pt-6 text-[15px] text-muted sm:grid-cols-2">
              {t.req.map((r) => (
                <li key={r} className="flex gap-3">
                  <span className="mt-[9px] block h-[3px] w-[3px] flex-none rounded-full bg-accent-strong" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="container flex flex-col gap-6 border-t border-line py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2.5">
          <Dove size={24} fill={0.72} />
          <span className="display text-[17px] leading-none">Daedove</span>
        </div>
        <nav className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
          <a href={RELEASE.repo} className="hover:text-ink">{t.source}</a>
          <a href={RELEASE.page} className="hover:text-ink">{t.releases}</a>
          <a href={RELEASE.issues} className="hover:text-ink">{t.issue}</a>
        </nav>
        <p className="fine">{t.meta}</p>
      </footer>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="mono text-[10px] uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 text-[15px] font-medium">{value}</dd>
    </div>
  );
}

function CopyButton({
  value,
  labels,
}: {
  value: string;
  labels: { idle: string; done: string; a11y: string };
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the value is on screen to select by hand */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={labels.a11y}
      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition-colors hover:text-ink"
    >
      <Icon name={copied ? "check" : "copy"} size={12} />
      {copied ? labels.done : labels.idle}
    </button>
  );
}

function formatDate(iso: string, lang: "en" | "ko") {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(lang === "ko" ? "ko-KR" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

import Image from "next/image";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import shots from "@/lib/shots.json";

/**
 * The app, drawn at 360 × 800 so it can be scaled into the phone frame at any
 * size and stays crisp at retina density.
 *
 * These are renderings, not photographs: same tokens, same type, same strings
 * as `src/i18n/strings.ts`. `lib/shots.json` flips a slot over to a real
 * screenshot (`scripts/screenshots.mjs` writes it) without touching the page.
 */
export type ScreenKind = "chats" | "thread" | "people" | "profile" | "settings";

export function ScreenSlot({ kind, children }: { kind: ScreenKind; children: ReactNode }) {
  if (shots[kind]) {
    return (
      <Image
        src={`/shots/${kind}.webp`}
        alt=""
        width={360}
        height={800}
        className="scr-shot"
        priority
      />
    );
  }
  return <>{children}</>;
}

/* ── chrome ───────────────────────────────────────────────────────── */

function StatusBar() {
  return (
    <div className="scr-status">
      <span className="scr-time">9:41</span>
      <span className="scr-signal" aria-hidden="true">
        <i /><i /><i /><i />
        <span className="scr-battery" />
      </span>
    </div>
  );
}

function TabBar({ active, badge }: { active: ScreenKind; badge: number }) {
  const tabs: { key: ScreenKind; label: string; icon: IconName }[] = [
    { key: "chats", label: "Chats", icon: "chat" },
    { key: "people", label: "People", icon: "people" },
    { key: "settings", label: "Settings", icon: "settings" },
  ];

  return (
    <div className="tab-wrap">
      <div className="tab">
        {tabs.map((t) => (
          <span key={t.key} className={`tab-item ${active === t.key ? "on" : ""}`}>
            <span className="tab-icon">
              <Icon name={t.icon} size={15} strokeWidth={t.key === active ? 2 : 1.6} />
              {t.key === "chats" && badge > 0 ? <span className="tab-badge">{badge}</span> : null}
            </span>
            <span className="tab-label">{t.label}</span>
          </span>
        ))}
      </div>
      <span className="scr-home" />
    </div>
  );
}

function Disc({ children, accent }: { children: ReactNode; accent?: boolean }) {
  return <span className={`scr-disc ${accent ? "scr-disc-accent" : ""}`}>{children}</span>;
}

function Field({
  label,
  icon,
  value,
  placeholder,
  helper,
}: {
  label: string;
  icon: IconName;
  value?: string;
  placeholder?: string;
  helper?: string;
}) {
  return (
    <div className="pf-field">
      <span className="pf-label">{label}</span>
      <span className="pf-input">
        <Icon name={icon} size={13} />
        <span className={value ? "" : "pf-ph"}>{value ?? placeholder}</span>
      </span>
      {helper ? <span className="pf-helper">{helper}</span> : null}
    </div>
  );
}

/* ── 01 chats ─────────────────────────────────────────────────────── */

const CHATS = [
  // Mirrors `scripts/seed-demo.mjs`: same people, same last line, same unread.
  { seed: "minji", name: "Minji Park", preview: "성수동에서 7시에 보자", time: "2:54", unread: 3, online: true },
  { seed: "theo", name: "Theo Lindqvist", preview: "I'll send the papers tonight.", time: "2:31", unread: 1 },
  { seed: "hana", name: "Hana Kim", preview: "ㅇㅇ 그때 봐", time: "Yesterday", unread: 0 },
  { seed: "jaewon", name: "Jaewon Seo", preview: "다음엔 나도 찍어 줘", time: "Yesterday", unread: 0 },
  { seed: "sofia", name: "Sofia Reyes", preview: "Until Sunday. Come over?", time: "Mon", unread: 0 },
  { seed: "noah", name: "Noah Feld", preview: "I have a folder", time: "Sun", unread: 0 },
  { seed: "yuna", name: "Yuna Cho", preview: "I'll be in Seoul next month", time: "Sun", unread: 0 },
];

export function ChatsScreen() {
  return (
    <div className="scr">
      <StatusBar />
      <div className="scr-bar">
        <span className="scr-title">Chats</span>
        <Disc>
          <Icon name="edit" size={13} />
        </Disc>
      </div>

      <div className="scr-search">
        <Icon name="search" size={13} />
        <span>Search chats</span>
      </div>

      <div className="chat-list">
        {CHATS.map((c) => (
          <div key={c.seed} className="chat-row">
            <span className="scr-ava">
              <Image src={`/avatars/${c.seed}.webp`} alt="" width={52} height={52} />
              {c.online ? <span className="scr-presence" /> : null}
            </span>
            <span className="chat-body">
              <span className="chat-top">
                <span className="chat-name">{c.name}</span>
                <span className="chat-time">{c.time}</span>
              </span>
              <span className="chat-bottom">
                <span className="chat-preview">{c.preview}</span>
                {c.unread > 0 ? <span className="scr-badge">{c.unread}</span> : null}
              </span>
            </span>
          </div>
        ))}
      </div>

      <TabBar active="chats" badge={4} />
    </div>
  );
}

/* ── 02 thread ────────────────────────────────────────────────────── */

function Bubble({
  side,
  time,
  children,
  reaction,
  reply,
  photo,
}: {
  side: "in" | "out";
  time: string;
  children?: ReactNode;
  reaction?: string;
  reply?: { name: string; text: string };
  photo?: string;
}) {
  return (
    <div className={`th-line ${side}`}>
      <div className={`bub ${side} ${photo ? "bub-photo" : ""} ${reaction ? "bub-reacted" : ""}`}>
        {reply ? (
          <span className="bub-reply">
            <span>{reply.name}</span>
            {reply.text}
          </span>
        ) : null}
        {photo ? (
          <Image src={photo} alt="" width={188} height={141} className="bub-img" />
        ) : (
          <span className="bub-text">{children}</span>
        )}
        <span className="bub-time">{time}</span>
        {reaction ? <span className="bub-react">{reaction}</span> : null}
      </div>
    </div>
  );
}

export function ThreadScreen() {
  return (
    <div className="scr scr-thread">
      <StatusBar />
      <div className="th-bar">
        <Icon name="arrowLeft" size={16} />
        <Image src="/avatars/minji.webp" alt="" width={30} height={30} className="th-ava" />
        <span className="th-who">
          <span className="th-name">Minji</span>
          <span className="th-status">online</span>
        </span>
        <Icon name="info" size={15} />
      </div>

      <div className="th-scroll">
        <span className="th-day">Today</span>

        <Bubble side="in" time="2:41">
          안녕! 오늘 시간 괜찮아?
        </Bubble>
        <Bubble side="out" time="2:43">
          Yeah — free after three.
        </Bubble>
        <Bubble side="in" time="2:44" reply={{ name: "Minji", text: "카페에서 볼까?" }}>
          완벽해. 그 카페 좋아해?
        </Bubble>
        <Bubble side="out" time="2:45" photo="/shots/sample-photo.webp" />
        <Bubble side="in" time="2:52" reaction="❤️ 2">
          이 사진 너무 좋다
        </Bubble>
        <div className="th-typing">
          <span /><span /><span />
        </div>
      </div>

      <div className="th-compose">
        <Disc>
          <Icon name="plus" size={16} />
        </Disc>
        <span className="th-input">Message…</span>
        <Disc accent>
          <Icon name="send" size={15} strokeWidth={2} />
        </Disc>
        <span className="scr-home" />
      </div>
    </div>
  );
}

/* ── 03 people ────────────────────────────────────────────────────── */

const FRIENDS = [
  { seed: "hana", name: "Hana Kim", handle: "@hana", online: true },
  { seed: "theo", name: "Theo Lindqvist", handle: "@theo" },
  { seed: "jaewon", name: "Jaewon Seo", handle: "@jaewon" },
  { seed: "yuna", name: "Yuna Cho", handle: "@yuna" },
];

export function PeopleScreen() {
  return (
    <div className="scr">
      <StatusBar />
      <div className="scr-bar">
        <span className="scr-title">People</span>
      </div>
      <p className="scr-sub">Find someone by name or @handle</p>

      <div className="scr-search">
        <Icon name="search" size={13} />
        <span className="scr-typed">mi</span>
        <span className="scr-caret" />
      </div>

      <span className="ppl-count">2 results</span>

      <div className="ppl-result">
        <span className="scr-ava">
          <Image src="/avatars/minji.webp" alt="" width={44} height={44} />
          <span className="scr-presence" />
        </span>
        <span className="ppl-id">
          <span className="ppl-name">Minji Park</span>
          <span className="ppl-handle">@minji</span>
        </span>
        <span className="pill pill-accent">Message</span>
      </div>

      <div className="ppl-result">
        <span className="scr-ava">
          <Image src="/avatars/yuna.webp" alt="" width={44} height={44} />
        </span>
        <span className="ppl-id">
          <span className="ppl-name">Mina Seo</span>
          <span className="ppl-handle">@mina</span>
        </span>
        <span className="pill">Connect</span>
      </div>

      <span className="ppl-sec">Friends · 6</span>

      <div className="ppl-list">
        {FRIENDS.map((f) => (
          <div key={f.handle} className="ppl-row">
            <span className="scr-ava">
              <Image src={`/avatars/${f.seed}.webp`} alt="" width={34} height={34} />
              {f.online ? <span className="scr-presence" /> : null}
            </span>
            <span className="ppl-id">
              <span className="ppl-name">{f.name}</span>
              <span className="ppl-handle">{f.handle}</span>
            </span>
            <Icon name="chevronRight" size={14} />
          </div>
        ))}
      </div>

      <TabBar active="people" badge={4} />
    </div>
  );
}

/* ── 04 profile editor ────────────────────────────────────────────── */

export function ProfileScreen() {
  return (
    <div className="scr">
      <StatusBar />
      <div className="scr-bar scr-bar-back">
        <Disc>
          <Icon name="arrowLeft" size={15} />
        </Disc>
        <span className="scr-bar-title">Your profile</span>
      </div>

      <div className="pf-ava">
        <Image src="/avatars/minji.webp" alt="" width={78} height={78} />
      </div>

      <div className="pf-actions">
        <span className="pill">
          <Icon name="camera" size={12} />
          Upload photo
        </span>
        <span className="pill">
          <Icon name="dice" size={12} />
          Use default
        </span>
      </div>

      <div className="pf-form">
        <div className="pf-field">
          <span className="pf-label">Handle</span>
          <span className="pf-input">
            <Icon name="atSign" size={13} />
            <span>minji</span>
            <Icon name="check" size={13} className="pf-ok" />
          </span>
          <span className="pf-helper">3–20 chars: lowercase letters, numbers, underscores.</span>
        </div>

        <Field label="Display name" icon="idCard" value="Minji Park" />
        <Field label="Bio" icon="notes" value="Seoul · walks, film, and quiet mornings" helper="41/160" />
      </div>

      <div className="pf-footer">
        <span className="btn-accent">
          <Icon name="check" size={14} strokeWidth={2} />
          Save profile
        </span>
        <span className="scr-home" />
      </div>
    </div>
  );
}

/* ── 05 settings ──────────────────────────────────────────────────── */

const SETTINGS_ROWS: { icon: IconName; label: string }[] = [
  { icon: "bell", label: "Notifications" },
  { icon: "shield", label: "Privacy" },
  { icon: "people", label: "Blocked people" },
  { icon: "info", label: "About Daedove" },
];

export function SettingsScreen() {
  return (
    <div className="scr">
      <StatusBar />
      <div className="scr-bar">
        <span className="scr-title">Settings</span>
      </div>

      <div className="st-card">
        <span className="scr-ava">
          <Image src="/avatars/minji.webp" alt="" width={52} height={52} />
        </span>
        <span className="ppl-id">
          <span className="ppl-name">Minji Park</span>
          <span className="ppl-handle">@minji</span>
        </span>
        <span className="pill">Edit profile</span>
      </div>

      <span className="st-sec">Appearance</span>
      <div className="st-seg">
        <span>System</span>
        <span className="on">Light</span>
        <span>Dark</span>
      </div>

      <span className="st-sec">Language</span>
      <div className="st-seg">
        <span className="on">English</span>
        <span>한국어</span>
      </div>

      <span className="st-sec">More</span>
      <div className="st-list">
        {SETTINGS_ROWS.map((r) => (
          <div key={r.label} className="st-row">
            <Icon name={r.icon} size={15} />
            <span>{r.label}</span>
            <Icon name="chevronRight" size={14} className="st-chev" />
          </div>
        ))}
      </div>

      <TabBar active="settings" badge={4} />
    </div>
  );
}

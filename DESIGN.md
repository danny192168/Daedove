# Daedove Design System — "Dove"

Auto-extracted design spec. Captures colors, typography, spacing, radii, and
component patterns so future work stays on-brand. Source of truth for both the
Expo mobile app (`src/design/`) and the Next.js landing/web app (`web/src/app/`).

Generated from: `src/design/tokens.ts`, `src/design/theme.tsx`, `web/src/app/globals.css`, `web/tailwind.config.ts`.

---

## Platform

adaptive — one design language shared across mobile (Expo, Android-first) and
web (Next.js landing → full web chat client).

---

## Palette

Light surface — warm paper:
- paper ............ #f2eee6   (page background)
- paperRaised ...... #faf7f1   (cards, raised surfaces)
- paperSunk ........ #e7e1d5   (inputs, sunk wells)

Light text:
- ink .............. #13201b   (body, 14.5:1 on paper)
- inkSoft .......... #55625c   (body secondary, 5.5:1 on paper)
- inkFaint ......... #5c6460   (metadata / large text only, 5.3:1 on paper)
- hairline ......... #d8d1c2   (dividers, 3:1 for UI borders)

Brand — evergreen:
- evergreen ........ #0e3a31   (primary buttons, links, accents; 10.9:1 on paper)
- evergreenDeep .... #0a2a23
- evergreenTint .... #d7e4dd   (decorative only — never body text)
- onEvergreen ...... #f4efe6   (text on evergreen, 11:1)

Brand — terracotta signal:
- terracotta ....... #a94726   (links & emphasis text, 5.0:1 on paper)
- terracottaBright . #e26d4a   (dove mark beak; decorative)
- terracottaTint ... #f4dfd5   (decorative only)

Quiet decoration — never body text:
- sage ............. #9fbfae
- butter ........... #e8cb8a

Dark surface — evergreen night:
- night ............ #0b1512   (page background)
- nightRaised ...... #11201b
- nightSunk ........ #07100d
- nightInk ......... #f1ede4   (body, 15.9:1 on night)
- nightInkSoft ..... #a5b0a8   (body secondary, 8.3:1)
- nightInkFaint .... #78847c   (metadata / large text only)
- nightHairline .... #22302a   (dividers)

Dark brand:
- evergreenLight ... #5fb49a   (7.5:1 on night)
- evergreenTintDark #16302a
- onEvergreenDark .. #04120d
- terracottaLight .. #e58b66

Contrast notes (WCAG AA):
- ink on paper ................ 14.5:1  pass
- inkSoft on paper ............ 5.5:1   pass
- inkFaint on paper ........... 5.3:1   pass (metadata/large text only)
- evergreen on paper .......... 10.9:1  pass
- terracotta on paper ......... 5.0:1   pass (links/emphasis)
- nightInk on night ........... 15.9:1  pass
- nightInkSoft on night ....... 8.3:1   pass
- evergreenLight on night ..... 7.5:1   pass

Deliberate brand choices (recorded, not slop):
- Warm cream paper background (#f2eee6) — the Dove brand surface.
- Instrument Sans body + Instrument Serif headings — committed brand faces.

---

## Type

Instrument Sans (400/500/600) body; Instrument Serif (400, italic) headings;
CommitMono metadata.

| Token | Size | Line | Use |
|-------|------|------|-----|
| micro | 11px | 15   | timestamps, counts, delivery state (mono) |
| caption | 13px | 18 | labels, chips |
| body | 15px | 21 | body copy |
| bodyStrong | 15px | 21 | emphasized body |
| title | 17px | 23 | section headings |
| heading | 22px | 27 | serif headings |
| display | 28px | 32 | page titles |
| hero | 34px | 38 | hero headings |

Body copy uses `text-wrap: pretty` to avoid stragglers. Functional UI text never
below 11px.

---

## Space

2, 4, 6, 8, 12, 16, gutter 20, 24, 32, 40, 56.

---

## Radius (only these)

sm 4, md 6, lg 10, pill 999. Never 12/16/24.

---

## Motion

snappy (320/28/0.7), soft (200/26/1), sheet (260/30/0.9). Durations: fast 120,
base 200, slow 320. Prefer ease-out-quint/decay over dated bounce/elastic.

---

## Bans (AI slop — never ship)

- No purple→pink gradients, glassmorphism, blurred blobs.
- No sparkle/AI icons, emoji-as-icons.
- No Inter, no default shadcn zinc.
- No 12/16/24 radius-everywhere.
- No shadow-lg on cards.
- No cards-inside-cards.
- No centered hero with gradient text.

---

## Components

Dove mark — single geometric mark (body swoosh + raised wing, punched-out eye),
reused as app icon, avatar fallback, and wordmark companion. Beak is terracotta.
Eye is a real cut-out so the glyph works on any background.

Buttons:
- btn-primary — evergreen fill, onEvergreen text
- btn-ghost — transparent, hairline border, ink text

Chat bubbles:
- mine — evergreen fill, onEvergreen text
- theirs — paperSunk fill, hairline border, ink text

Typing indicator — Supabase Realtime Broadcast on `typing:<conversationId>`,
three smooth decaying dots (ease-out-quint), cleared after ~2.5s.

---

## Files

- src/design/tokens.ts (mobile tokens)
- src/design/theme.tsx (mobile light/dark theme)
- web/src/app/globals.css (web design tokens + components)
- web/tailwind.config.ts (web color/radius/spacing map)
- assets/brand/dove-*.svg (dove mark sources)
- PRODUCT.md (product truth)

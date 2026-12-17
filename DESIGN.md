# Daedove Design System — "Dove"

Design spec. Captures colour, type, spacing, radii and component patterns so
future work stays on-brand. Source of truth for both the Expo mobile app
(`src/design/`) and the Next.js landing/web app (`web/src/app/`).

Generated from: `src/design/tokens.ts`, `src/design/theme.tsx`,
`web/src/app/globals.css`, `web/tailwind.config.ts`.

---

## Platform

adaptive — one design language shared across mobile (Expo, Android-first) and
web (Next.js landing → full web chat client).

Android governs structure and interaction: Material navigation, system Back,
edge-to-edge insets, 48dp touch targets, the system font scale. Brand expresses
through colour, type, motion and content — never through a reskinned iOS control.

---

## Palette

"Letterpress": charcoal ink on bone paper with one vermilion spot colour. The
palette comes from printed matter — paper stock, ink, a single signal — not
from a SaaS template. Primitives live in `src/design/tokens.ts` and
`web/src/app/globals.css`; components read the semantic roles in
`src/design/theme.tsx` / the `--*` names in `globals.css`.

### Light

Surface
- canvas ........... #F4F0E6   (bone, page background — neutral 50)
- surface .......... #EDE8DC   (rows, inputs, cards — neutral 100)
- surfaceSunk ...... #EAE5D9   (composer well, media placeholders — neutral 200)
- hairline ......... #D3CBBA   (separators only — neutral 300)
- border ........... #7E756A   (control edges — neutral 600, 4.0:1 on canvas)

Text
- ink .............. #1B1A18   (charcoal, 15.3:1 on canvas — neutral 900)
- muted ............ #665F55   (5.5:1 on canvas, 5.0:1 on sunk — neutral 700)
- onAccent ......... #FFFFFF   (5.3:1 on accent)

Signal — vermilion (action AND attention)
- accent ........... #C63624   (4.7:1 on canvas — marks, focus, accent text)
- accentStrong ..... #C63624   (solid fill; white label 5.3:1 — buttons, sent
  bubbles, unread pills/badges)
- accentHover ...... #A92C1D
- accentTint ....... #F0DED6   (selected rows, active tab indicator, my reactions)
- presence ......... #15803D   (4.4:1 — the only green, dots only, never text)

Semantic
- success .......... #215E32   (7.4:1 on canvas)
- danger ........... #9B2130   (7.0:1 on canvas — ~35° from vermilion)
- info ............. #00518F   (translation, read receipts, 7.8:1 on canvas)

### Dark

Surface
- night ............ #1B1A18   (charcoal, page background — neutral 950)
- nightRaised ...... #25231F   (rows, inputs, cards — neutral 925)
- nightSunk ........ #2E2B25   (composer well — neutral 975)
- nightHairline .... #3A352E   (separators — neutral 800)
- nightBorder ...... #8A8276   (control edges — neutral 650)

Text
- nightInk ......... #F4F0E6   (15.3:1 on charcoal — neutral 50)
- nightMuted ....... #A8A197   (6.8:1 on charcoal — neutral 500)

Signal — vermilion
- accentDark ....... #E8654E   (5.3:1 on charcoal — accent 400)
- accentStrongDark . #E8654E   (solid fill; charcoal label 5.3:1)
- accentHoverDark .. #F07C66
- accentTintDark ... #3A221B

- presenceDark ..... #4ADE80   (10.0:1 on charcoal — dots only)

Semantic
- successDark ...... #6CB17B   (6.8:1 on charcoal)
- dangerDark ....... #E87985   (6.2:1 on charcoal)
- infoDark ......... #61A3E6   (6.6:1 on charcoal)

### Contrast (WCAG AA)

- ink on canvas ............... 15.3:1  pass
- muted on canvas ............. 5.5:1   pass
- muted on surfaceSunk ........ 5.0:1   pass
- accent on canvas ............ 4.7:1   pass for text and icons
- onAccent on accent .......... 5.3:1   pass
- danger on canvas ............ 7.0:1   pass
- success on canvas ........... 7.4:1   pass
- info on canvas .............. 7.8:1   pass
- border on canvas ............ 4.0:1   pass for control edges
- nightInk on night ........... 15.3:1  pass
- nightMuted on night ......... 6.8:1   pass
- accentDark on night ......... 5.3:1   pass
- charcoal on accentStrongDark  5.3:1   pass
- presence on canvas .......... 4.4:1   pass (non-text, ≥3:1)
- presenceDark on night ....... 10.0:1  pass (non-text, ≥3:1)
- nightBorder on night ........ 4.1:1   pass for control edges

The rendered landing page was measured in Chrome in both themes: 52/52 text
nodes pass AA, tightest 5.15:1 light and 5.30:1 dark.

### Deliberate brand choices (recorded, not slop)

- Vermilion (#C63624) is the only UI spot colour: the primary action, the wax
  seal on the hero asset, the unread pill/badge, the typing indicator, the
  active tab indicator. One hue answers both "what do I press?" and "what needs
  me?" — a second UI spot colour (tried marigold) muddied the palette and was
  removed.
- The logo is the one fixed exception: the supplied seal is reproduced verbatim
  in its own five inks — vermilion #CA3827, bone #F1EFE5, white #FEFEFE, amber
  #F5AF37 (beak) and charcoal #1D1D1C. It is transparent outside the bubble and
  needs no theme swap; components render it as-is rather than recolouring it to
  the UI tokens.
- Green means presence and nothing else — a dot on an avatar, either colour
  mode. It never colours text, never appears as a fill larger than the dot.
- Bone (#F4F0E6) and charcoal (#1B1A18) are paper and ink, not "warm cream with
  a serif and terracotta" — the landing page uses the same sans in every role.
- The light and dark accents are different steps of the same hue. Dark mode
  uses a brighter fill with **charcoal** text, never white on a bright red —
  white on the dark fill is only 3.3:1.
- Status hues sit ≥30° from vermilion: danger ~35°, success 150°, info 250°.
- The hero illustration is an authored isometric brass-and-walnut letterbox
  holding one envelope, built with the `anatomy-asset` kit in
  `brand/dove-post/`. It is the page's one memorable element; everything else
  is quiet type and hairlines. No cards, no numbered lists, no scroll reveals.
- Hairlines are separators (decorative, no AA minimum). Control edges use
  `border`, which does meet 3:1.
- Components read semantic roles only. One deliberate exception: the DiceBear
  avatar grounds in `src/ui/Avatar.tsx` are ramp steps, because they are baked
  into a remote image URL and must stay stable per seed.

---

## Type

App: **Excon** (500/700) owns display — screen headings, page titles, heroes.
**Outfit** (400/500/600) carries body, buttons, captions. **Pretendard** (400/600)
for Hangul. **CommitMono** (400/700) for metadata. No serif.

Web: **Excon** (500/600) owns display — wordmark, hero, section headings,
numerals. **Outfit** (400/500/600) carries nav, body, buttons, captions.
**Pretendard** for Hangul. **CommitMono** for metadata.

React Native has no CSS fallback chain: setting `fontFamily: 'Outfit'` hands
Korean glyphs to the device face, not to Pretendard. `src/ui/Text.tsx` resolves
the family per string, so Hangul always renders in Pretendard regardless of the
UI language. Excon is Latin-only, so the three display slots (heading, display,
hero) re-resolve the same way: a Hangul string in those slots renders in
Pretendard Semibold instead of a missing Excon cut.

| Token | Family | Size | Line | Weight | Use |
|-------|--------|------|------|--------|-----|
| micro | CommitMono | 11 | 15 | 400 | timestamps, counts, delivery state |
| caption | Outfit | 13 | 18 | 400 | labels, chips, helper text |
| body | Outfit | 15 | 22 | 400 | body copy |
| bodyStrong | Outfit | 15 | 22 | 500 | emphasized body |
| lede | Outfit | 18 | 29 | 400 | supporting line under a hero |
| title | Outfit | 17 | 23 | 600 | list titles, section headings |
| heading | Excon | 21 | 26 | 500 | screen headings |
| display | Excon | 27 | 30 | 500 | page titles |
| hero | Excon | 34 | 38 | 700 | empty-state and hero headings |

Tracking: body 0, title -0.01em, lede -0.006em, heading -0.03em, display -0.03em, hero -0.03em.
Outfit's x-height is large, so line height sits one step above Instrument Sans
(15/22 rather than 15/21) or every screen reads cramped.

Body copy uses `text-wrap: pretty`; headings use `text-wrap: balance`. Functional
UI text never below 11px. On Android type is sp-based via `allowFontScaling`, so
it follows the system font-size setting.

---

## Space

2, 4, 6, 8, 12, 16, gutter 20, 24, 32, 40, 56.

---

## Radius (only these)

sm 4, md 6, lg 10, pill 999. Never 12/16/24.

---

## Motion

snappy (320/28/0.7), soft (200/26/1), sheet (260/30/0.9). Durations: fast 120,
base 200, slow 320. Exponential ease-out, never bounce or elastic. One authored
moment per surface — the typing indicator is the app's.

---

## Bans (AI slop — never ship)

- No purple→pink gradients, glassmorphism, blurred blobs, decorative blur.
- No sparkle/AI icons, emoji-as-icons, unicode glyphs standing in for an icon.
- No Inter, no Instrument Sans, no default shadcn zinc.
- No 12/16/24 radius-everywhere. (One documented exception: `radius.xl` = 16
  for chat bubbles, a Telegram-scale arc softer than the 10 of controls.)
- No shadow-lg on cards; hairlines do the separating.
- No cards-inside-cards.
- No kicker or eyebrow above a heading. The heading carries its own weight.
- No centered hero with gradient text.
- No accent-coloured body text. Accent text uses `accent` (5.1:1) or
  `accentStrong`; never tint the body of a message.

---

## Components

Dove mark — the full-colour seal: a bone dove inside a vermilion speech bubble.
Eight opaque paths in five inks (vermilion, bone, white, amber, charcoal) are
defined once in `brand/dove.mjs` and mirrored to `web/src/lib/dove.mjs`; the
generator, `src/ui/DoveMark.tsx` and `web/src/components/dove.tsx` all read that
geometry. The mark is transparent outside the bubble and renders unchanged on
bone and charcoal. `FILL` controls how much of its square the ink occupies: 0.82
for inline marks, 0.72 for launcher tiles, 0.80 for small favicons, 0.60 for
Android adaptive foregrounds and 0.50 for the splash. Opaque icon tiles sit on
the paper canvas #F4F0E6; Android themed and notification icons use the bubble
silhouette in white.

Icons — Lucide, stroke 1.5, round caps and joins, 24-unit grid. One semantic
layer per surface (`src/ui/Icon.tsx`, `web/src/components/icon.tsx`) so icon
names live in one file. Custom paths exist only for the dove and the GIF mark.

Buttons:
- btn-primary — accentStrong fill, onAccent text
- btn-ghost — transparent, hairline border, ink text; a full pill (radius 999),
  never a boxed corner

Soft geometry (the "not boxy" rules):
- Controls read by fill first, edge second: inputs, composer and the segmented
  track carry their surface fill with no border at rest; only focus/error
  draws an edge.
- Stepped radii: controls and tiles 10, pills 999, bubbles `radius.xl` (16)
  with a 6px tail corner on the last of a group.
- No one-sided bars. Quoted replies and the reply preview are tinted chips with
  a sender label — never a colour strip down one edge.
- Chat and people lists carry **no row separators** — whitespace separates rows.
  A hairline closes the header (under the search field) and nothing else.

Tab bar (app only) — one floating capsule, 58px tall (radius 999) inset 16px
from the sides above the safe area. Solid `surface` fill with a hairline edge
and a very soft shadow; no blur material. Each tab is itself a capsule carrying
its icon **and** label together, so the active destination reads as one pill:
the active tab fills `accentTint`, its icon and label turn `accentStrong`, and
the label steps from 500 to 600. Inactive tabs are transparent with
`textSecondary`. The unread badge (accentStrong, onAccent) rides the chats
icon. Hidden inside a conversation. Tab screens reserve
`TABBAR_FLOAT (80) + insets.bottom` of bottom padding
(`src/design/tokens.ts`). Tab scenes animate with `animation: 'shift'` — the
only slide-like value in `TabAnimationName` (`none | fade | shift`).

Chat bubbles:
- mine — accentStrong fill, onAccent text
- theirs — surface fill, hairline border, ink text
- reactions — pills straddle the bubble's bottom-outer corner (bottom -12,
  right 8 for mine / left 8 for theirs), 2px ring in the page background so
  they read attached to the bubble, never floating below it. The bubble gets
  extra bottom padding (20 vs 6) so the timestamp clears the pill.

Typing indicator — Supabase Realtime Broadcast on `typing:<conversationId>`,
three smooth decaying dots (ease-out-quint), cleared after ~2.5s. The typing
line under the list is accent-coloured micro mono text.

Loading & caching:
- Skeletons only. `SkeletonChatList` for the conversation list, `SkeletonList`
  for a thread. A centered `ActivityIndicator` as a screen-level loader is a
  bug, not a fallback.
- Bones are per element, never a stand-in screen: the label, shell and spacing
  of the real element stay put and only the missing content is a `SkeletonPulse`
  (`.loading` on `Field`, a bone disc where an avatar will be, a bone where a
  name or handle will be). Nothing re-flows when the data lands.
- The thread waits for the auth user id before rendering, so a message never
  paints on the left and then jumps right once `sender_id` is known.
- React Query owns conversations and messages (`staleTime` 5 min, `gcTime`
  10 min). `src/lib/queryPersist.ts` mirrors both to AsyncStorage and hydrates
  with `updatedAt: 0`, so the saved copy paints instantly and a background
  refetch reconciles it. Realtime inserts update the query cache directly.

Composer:
- One row: attach (44px, `surfaceSunk` disc) · pill input · send/GIF (44px).
  All three controls share the same 44px circle and fill so the cluster reads as
  one object. The send control sits *outside* the pill; the input and send
  button are never stacked.
- Empty → GIF disc (the wordmark glyph, no border); text → vermilion send disc
  with the paper-plane glyph, so "send" is never an ambiguous arrow.
- Input pill: `surfaceSunk`, radius 22, min 44 / max 132, multiline text at
  15/22. Optimistic send, so no "Sending…" row.
- Keyboard: `KeyboardAvoidingView` with `behavior="padding"` on both platforms.
  Edge-to-edge Android does not resize the window, so leaving the behaviour
  undefined lets the keyboard cover the composer.

Chat header:
- Back disc · avatar · name/handle · search disc. Header actions use the
  `surface` variant of `IconButton` (40px `surfaceSunk` disc) and the header row
  centres on `alignItems: 'center'`, so a lone action is optically aligned with
  the title instead of hanging off its baseline.

Conversation search:
- Opens under the header on a `surface` panel: back disc, pill field with a
  clear affordance, then results.
- Results are `surfaceSunk` cards (radius 8) with sender in micro mono, a
  two-line preview, and the time right-aligned in micro mono. The count is a
  single micro mono line above them; loading uses `SkeletonPulse` blocks, never
  a spinner. Tapping a result closes search, clears the query, and highlights
  the message in the thread.

Media:
- Inline tile shows the Cloudinary poster (`metadata.thumbnail_url`), a centered
  play disc and a duration badge. No inline player.
- Tapping opens a full-screen viewer: video autoplays with `expo-video`;
  `surfaceType="textureView"` so RN controls paint above the video on Android.
- Controls: a 68px play/pause disc with ±10s skip discs either side (the number
  sits inside the circular arrow), and a 30px-tall scrubber that tracks the
  finger through the responder system — tap or drag to seek, with a 12px white
  knob and mono clocks under it. The progress bar is interactive, not a static
  readout. Images and GIFs open in the same black viewer with
  `contentFit="contain"`.

Search fields:
- No rule under a search field. The field's own fill separates it from the list;
  a hairline beneath it was reading as a stray box edge.

Scroll-to-bottom:
- An inverted list treats offset 0 as the newest message. Show the affordance
  past ~120px of scroll, centered just above the composer: a 40px `text`
  circle with a `bg` arrow (not a chevron) and a soft shadow. Not a corner
  accent button.

Navigation chrome:
- The root `Stack` is wrapped in expo-router's `ThemeProvider` with a theme whose
  `background`/`card` are `colors.bg`. React Navigation's default near-white
  background otherwise flashes through the gap while a tab scene slides.

Settings controls:
- The identity block is one flat card: a 52px avatar, the name, a mono handle
  and a 32px "Edit profile" pill, all on `surface` radius 10. No centred hero
  avatar above the rows — settings reads as a page, not a profile page.
- Section labels are eyebrows: `SectionHeading variant="eyebrow"` — 11px
  uppercase mono, tertiary, no rule. The 17px rule style stays for lists.
- A group is one hairline column: a rule above it, a hairline under each row,
  running the full measure. Icons 18px `textSecondary`, labels 15px.
- Segmented tracks use `surfaceSunk`, radius 10, 4 padding. The thumb is a
  `text` fill at radius 6, 32 high, 13px label at 600/500 — the selected option
  is obvious without borrowing the vermilion accent, and the control carries no
  icons (text alone is quieter and fits three options).
- `SectionHeading` carries no built-in bottom gap; pass `bottom={8}` so the
  label is not glued to the control beneath it.

Profile editor (`src/features/profile/ProfileEditor.tsx`, used by both
onboarding and the `/profile` route behind "Edit profile"):
- The primary action is pinned to the bottom edge (hairline top, safe-area
  padding) so "Save profile" is always under the thumb; the body scrolls
  under it if a small screen or the keyboard needs the room.
- Compact header with a 32px `surface` back disc, then an 80px avatar and
  32px pill actions (`Pill`, `src/ui/Pill.tsx`). Field labels are the same mono
  eyebrow as settings (`Field labelVariant="eyebrow"`); 12 gap between fields,
  60 high bio. The back arrow is the only dismiss — there is no second ghost
  "Cancel" under the primary button, and first-run onboarding has no back at
  all.
- Actions are visibly pills (`hairline` edge, `surface` fill, 999 radius), so
  "Use default" reads as a control rather than a footnote. No custom dove
  glyph below 20px — it turns to mush at button sizes.
- Leaving with unsaved edits asks first (Discard / Save changes / Cancel).
  The header arrow, Android hardware back and (disabled) iOS swipe all funnel
  through the same guard.
- A picked photo is shown from its local file the moment it is chosen, then
  swapped for the uploaded URL; the stored URL carries `?v=<timestamp>` because
  re-uploads overwrite the same storage path.

---

## Files

- src/design/tokens.ts (mobile tokens)
- src/design/theme.tsx (mobile light/dark theme)
- src/ui/Text.tsx (script-aware family resolution)
- src/ui/Icon.tsx (Lucide semantic layer)
- src/ui/DoveMark.tsx (shared mark)
- brand/dove.mjs (mark geometry, inks, framing)
- web/src/lib/dove.mjs (web copy of the mark geometry)
- scripts/generate-brand.mjs (app icon, adaptive layers, splash, favicon, PWA icons)
- web/src/app/globals.css (web design tokens + components)
- web/tailwind.config.ts (web colour/radius/spacing map)
- assets/brand/dove-*.svg (generated mark sources)
- PRODUCT.md (product truth)

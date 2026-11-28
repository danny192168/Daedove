---
name: daedove-design
description: Daedove's visual system. Load before any UI work. Pigeon palette, four radii, type scale, motion, anti-slop bans.
---

# Daedove design system

## Palette (Pigeon)
Light: bone #EDE9E1, surface #F7F4EE, sunk #E4DFD5, ink #201E1B, secondary #5F6A69 (4.6:1), tertiary #7A8685 (large text only), hairline #D8D2C6, accent plum #55324F, accent tint #E4DCE3, danger rust #9C4728, success #4E6B5B, highlight butter #E8CE8E, celadon #A9C0B0 (decorative only).
Dark: night #171518, surface #201E22, sunk #121114, ink #EDE9E1, secondary #A8A29A, accent plum light #B98FB0, danger #D97A55.

## Tokens
- Space: 2,4,6,8,12,16,20 (gutter),24,32,40,56. Use `space` from `@/design/tokens`.
- Radius: only 4, 6, 10, 999. Never 12/16/24.
- Type: micro 11 mono, caption 13, body 15, bodyStrong 15, title 17, heading 22 serif, display 28 serif, hero 34 serif. Metadata (timestamps, counts, delivery state) is mono.
- Fonts: InstrumentSans (400/500/600), InstrumentSerif (+ italic), CommitMono.
- Springs: snappy stiffness 320 damping 28; soft 200/26; sheet 260/30.

## Bans (AI slop)
- No purple→pink gradients, glassmorphism, blurred blobs, sparkle/AI icons, emoji-as-icons.
- No Inter, no default shadcn zinc, no 12px-radius-everywhere, no shadow-lg on cards, no centered hero with gradient text, no cards-inside-cards.
- No uniform 8px spacing; gutters are 20.
- No red unread badges; use a small dot or accent pill with mono count.
- Delivery state as small glyphs, not blue double-checks.
- Avatars: DiceBear cats with seed-derived background; never stock photos.

## Rules
- Hairlines (StyleSheet.hairlineWidth) instead of shadows for separation.
- One accent (plum) used sparingly: primary action, active tab dot, focus ring.
- Empty states: serif heading + caption + a small dove stamp illustration.
- Android: ripple on pressables, predictive back, edge-to-edge, 44px min touch targets, maxFontSizeMultiplier 1.3.
- Dark mode follows system by default; manual override persisted.
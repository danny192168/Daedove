# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

Expo SDK 58 / React Native 0.88 (mobile, Android-first); Next.js 16 (web landing page at daedove.citcs.site, Vercel); Supabase (auth, realtime, storage, Edge Functions); TypeScript.

## Users

People who want a small, calm messenger for close circles — no feed, no ads, no algorithm. Primary use: one-to-one text, photo, video, and GIF messaging between people who already know each other.

## Product Purpose

A calm, private messaging app sized for close circles. Real-time one-to-one conversations, reactions, replies, inline message translation, conversation search, light/dark themes, English/Korean i18n, and push notifications for new messages and app-update announcements.

## Positioning

"No feed, no algorithm" — positioned against algorithmic social messengers. Android-first (signed APK, no app store required for v2), with a landing page and web client planned.

## Platform

Mobile native (Expo, Android) plus web (Next.js landing → full web chat client). Cross-platform design language: one Dove design system shared across mobile and web.

## Capabilities

- Google sign-in + profile onboarding (handle, display name, bio, DiceBear cat avatar or photo upload)
- People search by name or @handle
- Real-time one-to-one messaging (text, image, video, GIF)
- Reactions and replies
- Inline message translation
- Conversation and message search
- Light and dark themes (warm-paper light, evergreen-night dark)
- English/Korean UI (Korean default on Korean-language devices)
- DiceBear cat avatars
- Typing indicators (Supabase Realtime Broadcast, `typing:<conversationId>`)
- Push notifications: new messages (Expo tokens + Supabase Edge Function) and app-update announcements
- Android APK releases via EAS; checksummed on GitHub Releases

## Constraints

- Android-first behavior preserved; iOS not yet released
- Server-side secret handling: GIPHY key, Gemini key, Cloudinary secret stay in Supabase Edge Function secrets, never in the app bundle
- English/Korean i18n preserved
- No auto-hooks for Impeccable initially (`hook.enabled: false`); engine pinned to v0.1.35, checksum-verified

## Brand commitments

- Name: Daedove
- Mark: dove logo (evergreen ink, bone/terracotta accents)
- Design system: "Dove" — evergreen ink on warm paper, terracotta signal, sage/butter decoration; four radii (4/6/10/999); editorial serif headings (Instrument Serif) + Instrument Sans body + CommitMono mono
- No AI slop: no purple→pink gradients, glassmorphism, blurred blobs, sparkle/AI icons, emoji-as-icons; no Inter, no default shadcn zinc, no 12px-radius-everywhere, no cards-inside-cards

## Accessibility

WCAG AA contrast targets for text on paper/night; focus visible states; mono metadata; touch targets >= 44px.

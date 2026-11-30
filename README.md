# Daedove

Daedove is an Android-first messaging app built with Expo and React Native. It uses a calm editorial design system ("Pigeon post") and Supabase for authentication, realtime messaging, storage, and server-side integrations.

## Features

- Google sign-in and profile onboarding
- Discoverable people search by name or `@handle`
- Real-time one-to-one messaging
- Text, image, video, and GIF messages
- Reactions and replies
- Conversation and message search
- Message translation
- English and Korean UI, with Korean as the default on Korean-language devices
- Light and dark themes
- DiceBear cat avatars

## Stack

- Expo SDK 58
- React Native 0.88
- Expo Router
- TypeScript
- Supabase
- TanStack Query
- Zustand
- Cloudinary for media uploads
- GIPHY search proxied through a Supabase Edge Function

## Getting started

Install dependencies:

```bash
npm install
```

Create local environment variables:

```bash
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project values. Secrets such as the GIPHY key, Gemini key, and Cloudinary secret must stay in Supabase Edge Function secrets, not in the app bundle.

Start the app:

```bash
npx expo start
```

Run checks:

```bash
npx expo lint
npx tsc --noEmit
```

## Supabase Edge Functions

Deploy the server-side functions as needed:

```bash
npx supabase functions deploy search-gifs
npx supabase functions deploy translate-message
```

Set required secrets in Supabase, for example:

```bash
npx supabase secrets set GIPHY_KEY=...
```

## Builds and releases

Android release builds use EAS:

```bash
npx eas-cli build -p android --profile release-apk
```

The current public release is tagged `v1.0.0` and includes a signed Android APK. See `RELEASE_NOTES.md` for release details.

## Project status

This release is Android-only. iOS, Google Play distribution, and over-the-air updates are not included in this version.

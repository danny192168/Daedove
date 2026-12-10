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

## Database migrations

`scripts/migrate.mjs` applies a SQL file through the Postgres pooler. It reads
the database password from `.env.local` (or the shell) and refuses to run
without one — never commit the password, this repository is public:

```bash
DB_PASS=... node scripts/migrate.mjs supabase/migrations/0006_next.sql
```

The password is in Supabase → Project Settings → Database. Put it in
`.env.local` once (`DB_PASS=...`) and the scripts find it; `DATABASE_URL`
works too if you have a full connection string.

## Push notifications

Delivery is database-side and needs no edge function:

1. Apply `supabase/migrations/0007_push_notifications.sql`. It enables
   `pg_net` and creates a trigger on `messages` that posts to Expo's push
   service for every member of the conversation except the sender.
2. Upload FCM credentials to the EAS project once — Android cannot obtain an
   Expo push token without them:

   ```bash
   npx eas-cli@latest credentials --platform android
   ```

   Choose the project, then "Google Service Account" and paste the FCM v1
   service account JSON (Firebase → Project settings → Service accounts).
   iOS uses the APNs key from the same menu.
3. Build a development/production app (`npx expo run:android` or
   `eas build`). Expo Go cannot receive remote push on SDK 53+.

The app registers its Expo token into `push_tokens` on launch
(`src/lib/notifications.ts`) and removes it on sign-out.

## Keeping credentials out of git

The repository is public, so a password in a tracked file is public the moment
it lands. Three gates guard that:

1. `npm install` points git at `.githooks/`; the pre-commit hook runs
   `scripts/check-secrets.mjs`, which refuses a commit that adds a connection
   string with a password, a cloud token, a private key or a service_role JWT.
2. `.github/workflows/secrets.yml` runs the same check on every push and pull
   request, so an edit made on GitHub or a `--no-verify` commit is still
   caught before it sits on `main`.
3. GitHub secret scanning and push protection are enabled on the repository.

Run it by hand with `npm run check:secrets`. Real values belong in `.env.local`
(gitignored) or the platform's secret store — never in a file git tracks.

`npm run audit:db` is the read-only counterpart: it lists roles, recent
sign-ups, event triggers, replication slots, live sessions and tables without
RLS, so an unfamiliar entry stands out. Run it after rotating the database
password.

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

The current public release is `v2.1.2` and includes a signed Android APK. See the
GitHub releases page for notes and the APK.

### Over-the-air updates

Builds from `v2.1.1` onward ship `expo-updates` and point at the `production`
channel (`runtimeVersion` policy: `appVersion`). JavaScript, styling and asset
changes can go out without a new APK:

```bash
npx eas-cli update --channel production --environment production --message "..."
```

The update only reaches builds whose app version matches the `runtimeVersion` it
was published with, so any change to native code or dependencies still needs a
new build — and a version bump. Devices pick an update up in the background and
apply it on the next launch (close and reopen twice).

## Demo data and screenshots

The website lives in `web/`, and its app visuals come from two scripts so the
marketing page never drifts from what the app actually does.

**A populated chat list.** `scripts/seed-demo.mjs` creates seven people
(`@minji`, `@theo`, …) with bilingual conversations, a reply and a reaction,
attached to the most recently signed-in account. Their emails end in
`@daedove.invalid` and they are not discoverable, so they never show up in
search.

```bash
DB_PASS=... node scripts/seed-demo.mjs            # seed
DB_PASS=... node scripts/seed-demo.mjs --for you@example.com
DB_PASS=... node scripts/seed-demo.mjs --unseed   # remove conversations + accounts
```

Pass `DATABASE_URL` instead of `DB_PASS` if you prefer a full connection string.

**Real screenshots.** The landing page draws each screen in CSS
(`web/src/components/screens.tsx`); when captures exist they replace the
drawing. Drop `chats.png`, `thread.png`, `people.png`, `profile.png` and
`settings.png` into `web/screenshots/`, then:

```bash
cd web
node scripts/screenshots.mjs           # pad to 1080 × 2400, write WebP, flip shots.json
node scripts/screenshots.mjs --reset   # back to the drawn screens
```

## Project status

This release is Android-only. iOS and Google Play distribution are not included
in this version.

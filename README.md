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

### In a desktop browser

The same codebase also runs as a web app. It is not a separate project: Expo
Web builds these routes with `react-native-web`.

```bash
npx expo start --web    # http://localhost:8081
```

What differs on the web:

- **Session storage** is `localStorage` instead of SecureStore
  (`src/lib/storage.ts`), and Google sign-in is a full-page redirect rather than
  an in-app browser tab (`src/lib/auth.ts`).
- **Layout** switches at 1024px wide to a desktop shape: a vertical tab rail and
  a conversation list beside the thread (`src/lib/layout.ts`, `src/ui/TabRail.tsx`).
  Below that, the phone layout returns unchanged.
- **Notifications** are native-only for now; `src/lib/notifications.ts` is a
  no-op in a browser.
- **Alerts** use the browser's own dialog, because react-native-web's `Alert` is
  an empty method (`src/lib/webDialogs.ts`).

Google sign-in needs `http://localhost:8081/auth-callback` in Supabase → Auth →
URL Configuration → Redirect URLs. A deployed web build needs its own origin
added there too.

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

`0009`–`0012` are behaviour, not setup, and the app already expects them:

- `0009_reaction_unique.sql` — one reaction per person per message (key on
  `(message_id, user_id)`, after collapsing any duplicates).
- `0010_contact_notifications.sql` — pushes for a received connection request
  and for an accepted one, plus `contacts` on the Realtime publication so the
  People screen updates without a refresh.
- `0011_message_push_channel.sql` — sets the sound on message pushes.
  Superseded by `0012`; kept because it has already been applied.
- `0012_push_channel_stable.sql` — keeps the channel id `messages`. Android
  channels are immutable, so the app deletes and rebuilds that channel once
  (versioned in `notifications.ts`) instead of moving to a new id, which would
  drop pushes on builds that do not know the new id yet.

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

## Web push

A browser cannot use Expo's push service. It gets a Web Push subscription
instead, stored in the same `push_tokens` table with `platform = 'web'`, and the
payload is encrypted and signed by the `web-push` Edge Function so the VAPID
private key never leaves the server.

1. Generate a VAPID pair once and keep the private half out of the repository:

   ```bash
   node scripts/vapid-keys.mjs   # writes ~/.secrets/daedove-vapid.json
   ```

   Copy the printed public key into `.env.local` as
   `EXPO_PUBLIC_VAPID_PUBLIC_KEY`.

2. Deploy the sender with the JWT check off — the caller is the database, not a
   user, and it authenticates with a shared secret:

   ```bash
   npx supabase functions deploy web-push --no-verify-jwt
   npx supabase secrets set \
     VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com \
     WEB_PUSH_SECRET=...   # same value as step 4
   ```

3. Apply `supabase/migrations/0008_web_push.sql`:

   ```bash
   node scripts/migrate.mjs supabase/migrations/0008_web_push.sql
   ```

4. Point the trigger at the deployed function:

   ```sql
   insert into public.push_relay (url, secret)
   values ('https://<project-ref>.supabase.co/functions/v1/web-push', '<WEB_PUSH_SECRET>');
   ```

Until step 4 runs the trigger finds no relay row and does nothing, so the
migration is safe to apply ahead of the function. The toggle lives in Settings →
Notifications and is visible only in a browser; `public/sw.js` shows the
notification and opens the conversation when it is clicked.

## Hosting the web app

The app is an Expo Router **single-page app** (`web.output: "single"`), built to
`dist/` and hosted on Vercel at <https://web.daedove.citcs.site>. `vercel.json`
at the repository root supplies everything the project needs:

- `npm run build:web` (`expo export --platform web`) → `dist/`
- a rewrite of every unmatched path to `/`, so refreshing `/chats` or
  `/people` loads the app instead of a 404
- immutable caching for the hashed bundles under `/_expo/static/` and
  `/assets/`, no-cache for `sw.js`, and `noindex` for the whole site
- `public/index.html` is the HTML template (Expo reads it when present); it
  links the manifest and the Apple tags that make the app installable

The marketing site lives in `web/` and is a separate Vercel project. Its Root
Directory must stay `web/`; this root configuration would otherwise take over
that build.

One-time setup:

1. Create a Vercel project from this repository with Root Directory `./` and
   the framework preset "Other" (`vercel.json` overrides build and output).
2. Add these environment variables for Production and Preview. They are
   inlined at build time, so changing one needs a redeploy, and `.env.local`
   is never uploaded:

   ```text
   EXPO_PUBLIC_SUPABASE_URL
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
   EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME
   EXPO_PUBLIC_VAPID_PUBLIC_KEY
   ```

3. Add the domain `web.daedove.citcs.site`. `daedove.citcs.site` is a
   Vercel-managed DNS zone, so the subdomain record is created there.
4. In Supabase → Authentication → URL Configuration add
   `https://web.daedove.citcs.site/**` and keep `http://localhost:8081/**` and
   `daedove://auth-callback`. Google sign-in needs nothing else — Supabase's
   own callback stays the OAuth redirect.
5. For browser notifications, follow [Web push](#web-push) above and subscribe
   again on the deployed origin. Push subscriptions are scoped to an origin, so
   the ones created on `localhost:8081` do not carry over.

Preview deployments on `*.vercel.app` cannot finish Google sign-in unless those
origins are allow-listed too, so test on the real domain. A deployed app is a
client-rendered SPA and is deliberately not indexable.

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

# Daedove v2.1.2

Settings, settled — a profile card that leads, sections that say their name, and a profile editor speaking the same language.

## Android install

1. Download `Daedove-v2.1.2.apk` from this release.
2. Open it on your Android phone. If Android asks, allow installs from your browser or file manager.
3. Sign in with Google. An earlier install keeps its account and messages.

This is a signed production APK. It does not need Expo Go or a development server.

## Checksum

```text
SHA-256: 1a5d79f768460166bb35acea9b44e3a50ab145613a47c08215e717913662ab0c
Size:    108,689,981 bytes (104 MB)
```

## What's new

- **Settings, redesigned.** A profile card leads the screen, and the groups below it announce themselves with small eyebrow headings — appearance, language, and everything else in its place.
- **A shared visual grammar.** The fields, pills and section headings from the website now exist in the app too, so profile editing reads like the rest of Daedove instead of a form.
- **Profile editor, same flow.** Avatar, handle, display name, bio on one screen; save stays pinned above the gesture bar, and leaving with unsaved edits still asks first.

## Known limitations

- Android only. No Play Store listing and no iOS build yet.
- Update checks need a network connection at launch; the app works offline afterwards.
- GIF search is proxied through Supabase, so it needs a signed-in session.

---

# Daedove v2.1.1

Pigeon post, quietly — now with a profile editor worth the name, photos that upload for real, and updates that arrive on their own.

## Android install

1. Download `Daedove-v2.1.1.apk` from this release.
2. Open it on your Android phone. If Android asks, allow installs from your browser or file manager.
3. Sign in with Google. An earlier install keeps its account and messages.

This is a signed production APK. It does not need Expo Go or a development server.

## Checksum

```text
SHA-256: b25671f15e8966487bf1f03f53fd5bedb0cef1701bf9558f64447a48c14d068c
Size:    108,689,377 bytes (104 MB)
```

## What's new

- **Profile editor, rebuilt.** One screen: avatar, handle, display name, bio. Save stays pinned above the gesture bar, and leaving with unsaved edits asks first.
- **Photo uploads.** A picked photo now uploads and replaces the old avatar everywhere. Failures leave the previous picture in place.
- **Updates in the background.** Since 2.1.1 the app checks EAS Update on launch and applies JavaScript fixes quietly. No new APK for copy, layout or logic changes; native changes still need a build.
- **Grouped settings.** Appearance and language are segmented controls, the rest is grouped rows with room to tap.
- **A website.** The landing page now shows the actual screens, and [the download page](https://daedove.citcs.site/download) carries the version, size and this checksum.

## Known limitations

- Android only. No Play Store listing and no iOS build yet.
- Update checks need a network connection at launch; the app works offline afterwards.
- GIF search is proxied through Supabase, so it needs a signed-in session.

---

# Daedove v1.0.0

Pigeon post, quietly. A small, calm place for the people you actually want to hear from.

## Android install

1. Download `Daedove-v1.0.0.apk` from this release.
2. Open it on your Android device.
3. Allow installs from your browser or file manager when prompted.
4. Install and open Daedove.

This is a signed production APK. It does not need Expo Go or a development server.

## Checksum

```text
SHA-256: ed9a9819d8ad5e7198b364c1274014b64cd5fa30c73c77ff9b2336c75c4bc971
```

## Included

- Google sign-in and onboarding
- Discoverable people search by name or `@handle`
- Real-time one-to-one messaging
- Text, image, video, and GIF messages
- English and Korean UI, with Korean as the default on Korean-language devices
- Reactions and replies
- Conversation search
- Message translation
- Light and dark themes
- DiceBear cat avatars
- Pigeon design system: bone/ink palette, plum accent, editorial serif headings

## Known limitations

- Android only for this release
- No Google Play listing yet
- No iOS release yet
- No over-the-air updates yet; future versions require a new APK install
- GIF search is proxied through Supabase, so it requires a signed-in session and network access
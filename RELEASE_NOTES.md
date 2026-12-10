# Daedove v2.2.0

Delivered — notifications that arrive with the app closed, messages you can take back, and a thread that keeps going when you scroll up.

## Android install

1. Download `Daedove-v2.2.0.apk` from this release.
2. Open it on your Android phone. If Android asks, allow installs from your browser or file manager.
3. Sign in with Google. An earlier install keeps its account and messages.

This is a signed production APK. It does not need Expo Go or a development server.

## Checksum

```text
SHA-256: 6f995e60287a7783796d4786ef3399019402f17e726895a25cb316090d780beb
Size:    109,269,136 bytes (104 MB)
```

## What's new

- **Notifications.** A message sent while the app is closed now arrives as a notification, and tapping it opens that conversation. Your own thread stays quiet while you are reading it. Sending is done by the database, so no server key ships inside the app.
- **Unsend.** Your own messages can be deleted for everyone from the long-press sheet. The bubble leaves both devices and the chat list stops quoting text that no longer exists.
- **A wider reaction bar.** Ten emojis, two rows, and reactions are cached, so pills are already there when a thread opens instead of fading in a second later.
- **Reply, properly.** Swipe a bubble to the right to reply, and tap a quoted message to jump to the original — even if it is far above in history.
- **Photos swipe.** The full-screen viewer pages left and right through every image and video in a thread. No arrow buttons to aim at.
- **Video that tells you what is happening.** A spinner and a label while it loads, and a Try again button when the network gives up. Posters show their own progress.
- **History on demand.** Scrolling up loads fifty older messages at a time.
- **Back goes back.** The system back button closes a conversation or returns to Chats, instead of dropping you out of the app.
- **Online, separated.** Friends who are online sit in their own section at the top of People, and the list scrolls clear of the navigation pill.
- **A dot that is right.** Presence reconnects after the network drops and clears when the app goes to the background.

## Known limitations

- Android only. No Play Store listing and no iOS build yet.
- Update checks need a network connection at launch; the app works offline afterwards.
- GIF search is proxied through Supabase, so it needs a signed-in session.
- Notifications need this build, or later — an app installed from an earlier APK cannot register for them.

---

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
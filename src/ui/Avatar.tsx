import React, { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Text } from './Text';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';

import { accent, neutral } from '@/design/tokens';

type Props = {
  seed: string;
  url?: string | null;
  name?: string | null;
  size?: number;
  radius?: number;
  /** Online presence dot. `null`/omitted renders nothing. */
  presence?: 'online' | 'offline' | null;
  /** Ring colour behind the dot — match the surface the avatar sits on. */
  ringColor?: string;
};

// DiceBear cats — CC0, free, no API key. PNG endpoint renders like a normal image.
// Grounds come from the neutral/accent ramps so avatars sit on the same paper.
const AVATAR_GROUNDS = [
  accent[100],
  accent[50],
  neutral[200],
  neutral[100],
  accent[200],
  neutral[300],
];

export function dicebearUrl(seed: string, size = 128) {
  const bg = seedHashColor(seed);
  return `https://api.dicebear.com/11.x/cats/png?seed=${encodeURIComponent(seed)}&size=${size}&backgroundColor=${bg}`;
}

function seedHashColor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_GROUNDS[h % AVATAR_GROUNDS.length].slice(1);
}

export function Avatar({
  seed,
  url,
  name,
  size = 40,
  radius = size / 2,
  presence,
  ringColor,
}: Props) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const src = url || dicebearUrl(seed, size * 2);
  // Track the failed URL, not a boolean, so a shuffled seed or a new upload
  // automatically retries without an effect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  const dot = Math.max(10, Math.round(size * 0.3));
  const ring = size >= 44 ? 2 : 1.5;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size, height: size, borderRadius: radius, overflow: 'hidden',
          backgroundColor: t.colors.surfaceSunk,
        }}
      >
        {failed ? (
          <InitialsAvatar name={name || seed} size={size} />
        ) : (
          <Image
            source={{ uri: src }}
            key={src}
            style={{ width: size, height: size }}
            contentFit="cover"
            transition={120}
            accessibilityLabel={name ? tr('shared.avatarA11y', { name }) : tr('shared.avatarFallbackA11y')}
            onError={() => setFailedSrc(src)}
          />
        )}
      </View>
      {presence === 'online' ? (
        <View
          // Decorative duplicate of state announced via the row's label.
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: t.colors.presence,
            borderWidth: ring,
            borderColor: ringColor ?? t.colors.bg,
          }}
        />
      ) : null}
    </View>
  );
}

export function InitialsAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const t = useTheme();
  const initials = name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? '').join('');
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: t.colors.accentTint, alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text variant={size < 36 ? 'caption' : 'title'} color={t.colors.accentStrong}>{initials || '?'}</Text>
    </View>
  );
}

import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/design/theme';
import { domainOf, openExternal } from '@/lib/links';
import { getLinkPreview, type LinkPreview } from '@/lib/linkPreview';
import { Icon } from './Icon';
import { Text } from './Text';
import { Pressable } from './Pressable';

export function LinkPreviewCard({ href }: { href: string }) {
  const t = useTheme();
  const query = useQuery<LinkPreview | null, Error>({
    queryKey: ['link-preview', href],
    queryFn: () => getLinkPreview(href),
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 7 * 24 * 60 * 60 * 1000,
    retry: 1,
  });

  const preview = query.data;
  if (!preview && !query.isPending) return null;

  if (!preview) {
    return (
      <View style={{ width: 236, maxWidth: '100%', marginTop: 8, height: 44, borderRadius: 10, backgroundColor: t.colors.surfaceSunk, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="small" color={t.colors.textTertiary} />
      </View>
    );
  }

  const url = preview.url || href;
  const domain = preview.site_name || domainOf(url);
  return (
    <Pressable
      onPress={() => void openExternal(url)}
      accessibilityRole="link"
      accessibilityLabel={preview.title || url}
      style={{
        width: 236,
        maxWidth: '100%',
        marginTop: 8,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: t.colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.colors.hairline,
      }}
    >
      {preview.image_url ? (
        <Image
          source={preview.image_url}
          style={{ width: '100%', height: 118, backgroundColor: t.colors.surfaceSunk }}
          contentFit="cover"
          transition={120}
        />
      ) : null}
      <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="compass" size={12} color={t.colors.textTertiary} />
          <Text variant="micro" color={t.colors.textTertiary} numberOfLines={1} style={{ flex: 1 }}>
            {domain}
          </Text>
        </View>
        {preview.title ? (
          <Text variant="caption" color={t.colors.text} numberOfLines={2} style={{ fontWeight: '600' }}>
            {preview.title}
          </Text>
        ) : null}
        {preview.description ? (
          <Text variant="micro" color={t.colors.textSecondary} numberOfLines={2}>
            {preview.description}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

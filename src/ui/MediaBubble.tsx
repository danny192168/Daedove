import React, { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Text } from './Text';
import { Pressable } from './Pressable';
import { mediaUrl } from '@/lib/media';
import type { Message } from '@/lib/chat';

const MAX_WIDTH = 260;

function displaySize(m: Message, fallback: [number, number]): [number, number] {
  const ratio = (m.metadata?.width && m.metadata?.height)
    ? m.metadata.width / m.metadata.height
    : fallback[0] / fallback[1];
  const width = MAX_WIDTH;
  const height = Math.max(120, Math.min(300, Math.round(width / Math.max(ratio, 0.4))));
  return [width, height];
}

function formatDuration(seconds?: number | null) {
  if (!seconds || !Number.isFinite(seconds)) return null;
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `0:${String(s).padStart(2, '0')}`;
}

function VideoBubble({ url, width, height }: { url: string; width: number; height: number }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={{ width, height }}
      contentFit="cover"
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  );
}

/** Shown when a video has no usable poster frame. */
function VideoPosterFallback({
  width,
  height,
  duration,
}: {
  width: number;
  height: number;
  duration: string | null;
}) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  return (
    <View
      style={{
        width,
        height,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.colors.surfaceSunk,
      }}
    >
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: t.colors.accentTint,
        }}
      >
        <MaterialIcons name="play-arrow" size={28} color={t.colors.accent} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }}>
        <MaterialIcons name="movie" size={14} color={t.colors.textTertiary} />
        <Text variant="micro" color={t.colors.textTertiary}>
          {tr('shared.video')}{duration ? ` · ${duration}` : ''}
        </Text>
      </View>
    </View>
  );
}

export function MediaBubble({ message }: { message: Message }) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [playVideo, setPlayVideo] = useState(false);
  const [failedPoster, setFailedPoster] = useState<string | null>(null);
  const url = mediaUrl(message);
  if (!url) return null;

  const isVideo = message.kind === 'video';
  const isGif = message.kind === 'gif';
  const [width, height] = displaySize(message, isGif ? [240, 200] : [4, 3]);
  const posterUrl = isVideo ? (message.metadata?.thumbnail_url as string | undefined) : url;
  const duration = formatDuration(message.metadata?.duration);
  const posterBroken = !!posterUrl && failedPoster === posterUrl;

  const badge = isGif ? tr('shared.gifBadge') : duration;

  return (
    <View
      style={{
        width,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: t.colors.surfaceSunk,
      }}
    >
      {isVideo && !playVideo ? (
        <Pressable
          onPress={() => setPlayVideo(true)}
          accessibilityRole="button"
          accessibilityLabel={duration ? tr('shared.playVideoA11y', { duration }) : tr('shared.video')}
          style={{ width, height }}
        >
          {posterUrl && !posterBroken ? (
            <Image
              source={posterUrl}
              style={{ width, height }}
              contentFit="cover"
              transition={120}
              onError={() => setFailedPoster(posterUrl)}
            />
          ) : (
            <VideoPosterFallback width={width} height={height} duration={duration} />
          )}
          {posterUrl && !posterBroken ? (
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                bottom: 0,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 999,
                  backgroundColor: 'rgba(23,21,24,0.58)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: 'rgba(247,244,238,0.32)',
                }}
              >
                <MaterialIcons name="play-arrow" size={28} color="#F7F4EE" />
              </View>
            </View>
          ) : null}
        </Pressable>
      ) : isVideo ? (
        <VideoBubble url={url} width={width} height={height} />
      ) : (
        <Image
          source={url}
          style={{ width, height }}
          contentFit="cover"
          transition={120}
          accessibilityLabel={isGif ? (message.metadata?.title ?? tr('shared.gifBadge')) : tr('shared.photo')}
        />
      )}

      {badge && !playVideo ? (
        <View
          style={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            borderRadius: 4,
            paddingHorizontal: 6,
            paddingVertical: 2,
            backgroundColor: 'rgba(23,21,24,0.62)',
          }}
        >
          <Text variant="micro" color="#F7F4EE" mono>
            {badge}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

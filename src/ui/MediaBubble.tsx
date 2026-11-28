import React, { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '@/design/theme';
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

function VideoBubble({ url, width, height }: { url: string; width: number; height: number }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={{ width, height, borderRadius: 10, overflow: 'hidden' }}
      contentFit="cover"
      nativeControls
      fullscreenOptions={{ enable: true }}
    />
  );
}

export function MediaBubble({ message, isMine }: { message: Message; isMine: boolean }) {
  const t = useTheme();
  const [playVideo, setPlayVideo] = useState(false);
  const url = mediaUrl(message);
  if (!url) return null;

  const isVideo = message.kind === 'video';
  const isGif = message.kind === 'gif';
  const [width, height] = displaySize(message, isGif ? [240, 200] : [4, 3]);
  const poster = isVideo ? (message.metadata?.thumbnail_url ?? url) : url;
  const duration = message.metadata?.duration
    ? `${Math.round(message.metadata.duration)}s`
    : null;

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
        <Pressable onPress={() => setPlayVideo(true)} style={{ width, height }}>
          <Image source={poster} style={{ width, height }} contentFit="cover" />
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
                width: 44,
                height: 44,
                borderRadius: 999,
                backgroundColor: 'rgba(32,30,27,0.62)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="play-arrow" size={26} color="#F7F4EE" />
            </View>
          </View>
        </Pressable>
      ) : isVideo ? (
        <VideoBubble url={url} width={width} height={height} />
      ) : (
        <Image
          source={url}
          style={{ width, height }}
          contentFit="cover"
          transition={120}
          accessibilityLabel={isGif ? (message.metadata?.title ?? 'GIF') : 'Photo'}
        />
      )}

      {(isGif || duration) && !playVideo ? (
        <View
          style={{
            position: 'absolute',
            left: 8,
            bottom: 8,
            borderRadius: 4,
            paddingHorizontal: 6,
            paddingVertical: 2,
            backgroundColor: 'rgba(32,30,27,0.62)',
          }}
        >
          <Text variant="micro" color="#F7F4EE" mono>
            {isGif ? 'GIF' : duration}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

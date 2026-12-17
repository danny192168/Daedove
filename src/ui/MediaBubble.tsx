import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEventListener } from 'expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Text } from './Text';
import { Pressable } from './Pressable';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { mediaUrl, messageMediaItems, type MessageMediaItem } from '@/lib/media';
import type { Message } from '@/lib/chat';

const MAX_WIDTH = 260;

/** Seconds moved by the skip controls. */
const SKIP_SECONDS = 5;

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

/**
 * A media message bubble.
 *
 * Videos show their Cloudinary poster frame with a play badge; tapping opens a
 * full-screen Telegram-style viewer instead of playing a tiny inline clip.
 * Images and GIFs open the same viewer at full size.
 *
 * When `onMediaPress` is provided (by the conversation screen), tapping opens
 * a gallery that can page through every image/video in the thread instead of
 * just this one message.
 */
export function MediaBubble({
  message,
  onMediaPress,
  onLongPress,
}: {
  message: Message;
  /** Opens the media gallery for this bubble's message (index resolved by id). */
  onMediaPress?: (itemIndex?: number) => void;
  /** Same actions sheet as a text bubble, so media can be reacted to/replied. */
  onLongPress?: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [posterLoaded, setPosterLoaded] = useState(false);

  if (message.kind === 'album') {
    return (
      <AlbumBubble
        message={message}
        onMediaPress={onMediaPress}
        onLongPress={onLongPress}
      />
    );
  }

  const url = mediaUrl(message);
  if (!url) return null;

  const isVideo = message.kind === 'video';
  const isGif = message.kind === 'gif';
  const [width, height] = displaySize(message, isGif ? [240, 200] : [4, 3]);
  const duration = formatDuration(message.metadata?.duration);
  const poster: string | null = isVideo ? (message.metadata?.thumbnail_url ?? null) : url;
  const badge = isGif ? tr('shared.gifBadge') : duration;
  const posterPending = !!poster && !posterLoaded && !imageFailed;

  return (
    <View>
      <Pressable
        onPress={() => {
          if (onMediaPress) onMediaPress(0);
          else setViewerOpen(true);
        }}
        onLongPress={onLongPress}
        delayLongPress={280}
        accessibilityRole="button"
        accessibilityLabel={
          isVideo
            ? (duration ? tr('shared.playVideoA11y', { duration }) : tr('shared.video'))
            : isGif
              ? (message.metadata?.title ?? tr('shared.gifBadge'))
              : tr('shared.photo')
        }
        style={{
          width,
          borderRadius: 10,
          overflow: 'hidden',
          backgroundColor: t.colors.surfaceSunk,
        }}
      >
        {poster ? (
          imageFailed ? (
            <View
              style={{
                width,
                height,
                backgroundColor: t.colors.surfaceSunk,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon
                name={isVideo ? 'film' : 'images'}
                size={34}
                color="rgba(255,255,255,0.45)"
              />
            </View>
          ) : (
            <Image
              source={poster}
              style={{ width, height }}
              contentFit="cover"
              transition={120}
              onLoad={() => setPosterLoaded(true)}
              onError={() => setImageFailed(true)}
            />
          )
        ) : (
          <View
            style={{
              width,
              height,
              backgroundColor: '#12100E',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="film" size={34} color="rgba(255,255,255,0.55)" />
          </View>
        )}

        {/* Poster still downloading — a quiet spinner instead of an empty hole. */}
        {posterPending ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(19,16,13,0.24)',
            }}
          >
            <ActivityIndicator size="small" color="#FFFFFF" />
          </View>
        ) : null}

        {isVideo ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: 'rgba(19,16,13,0.66)',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.30)',
              }}
            >
              <Icon name="play" size={28} color="#FFFFFF" />
            </View>
          </View>
        ) : null}

        {badge ? (
          <View
            style={{
              position: 'absolute',
              left: 8,
              bottom: 8,
              borderRadius: 4,
              paddingHorizontal: 6,
              paddingVertical: 2,
              backgroundColor: 'rgba(19,16,13,0.80)',
            }}
          >
            <Text variant="micro" color="#FFFFFF" mono>
              {badge}
            </Text>
          </View>
        ) : null}
      </Pressable>

      <Modal
        visible={viewerOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        presentationStyle="overFullScreen"
        onRequestClose={() => setViewerOpen(false)}
      >
        {viewerOpen ? (
          isVideo ? (
            <FullscreenVideo
              url={url}
              poster={poster}
              fallbackDuration={message.metadata?.duration ?? null}
              onClose={() => setViewerOpen(false)}
            />
          ) : (
            <FullscreenImage url={url} onClose={() => setViewerOpen(false)} />
          )
        ) : null}
      </Modal>
    </View>
  );
}

/** A tight mosaic for 2–4 photos/videos; each tile opens the gallery at its own index. */
function AlbumBubble({
  message,
  onMediaPress,
  onLongPress,
}: {
  message: Message;
  onMediaPress?: (itemIndex?: number) => void;
  onLongPress?: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const items = messageMediaItems(message).slice(0, 4);
  if (!items.length) return null;

  const W = MAX_WIDTH;
  const G = 2;
  const count = items.length;
  const half = (W - G) / 2;

  let tiles: { item: MessageMediaItem; index: number; width: number; height: number }[] = [];
  let rows: number[][] = [];
  let height = 0;

  if (count === 2) {
    height = 170;
    tiles = [
      { item: items[0], index: 0, width: half, height },
      { item: items[1], index: 1, width: half, height },
    ];
    rows = [[0, 1]];
  } else if (count === 3) {
    height = 180;
    const big = 160;
    const small = W - G - big;
    tiles = [
      { item: items[0], index: 0, width: big, height },
      { item: items[1], index: 1, width: small, height: (height - G) / 2 },
      { item: items[2], index: 2, width: small, height: (height - G) / 2 },
    ];
    rows = [[0], [1, 2]];
  } else {
    const tileH = 104;
    height = tileH * 2 + G;
    tiles = items.map((item, index) => ({
      item,
      index,
      width: half,
      height: tileH,
    }));
    rows = [[0, 1], [2, 3]];
  }

  if (count === 3) {
    return (
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={280}
        accessibilityLabel={tr('chats.messageActionsA11y')}
        style={{ width: W, height, flexDirection: 'row', gap: G, borderRadius: 10, overflow: 'hidden', backgroundColor: t.colors.surfaceSunk }}
      >
        <AlbumTile tile={tiles[0]} onPress={() => onMediaPress?.(0)} onLongPress={onLongPress} />
        <View style={{ width: tiles[1].width, gap: G }}>
          <AlbumTile tile={tiles[1]} onPress={() => onMediaPress?.(1)} onLongPress={onLongPress} />
          <AlbumTile tile={tiles[2]} onPress={() => onMediaPress?.(2)} onLongPress={onLongPress} />
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={280}
      accessibilityLabel={tr('chats.messageActionsA11y')}
      style={{ width: W, height, gap: G, borderRadius: 10, overflow: 'hidden', backgroundColor: t.colors.surfaceSunk }}
    >
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap: G, flex: count === 4 || count === 2 ? 1 : undefined, height: count === 4 || count === 2 ? undefined : tiles[row[0]].height }}>
          {row.map((ti) => (
            <AlbumTile
              key={ti}
              tile={tiles[ti]}
              onPress={() => onMediaPress?.(ti)}
              onLongPress={onLongPress}
            />
          ))}
        </View>
      ))}
    </Pressable>
  );
}

function AlbumTile({
  tile,
  onPress,
  onLongPress,
}: {
  tile: { item: MessageMediaItem; index: number; width: number; height: number };
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [failed, setFailed] = useState(false);
  const { item, width, height } = tile;
  const isVideo = item.kind === 'video';
  const src = isVideo ? (item.poster ?? item.url) : item.url;
  const duration = formatDuration(item.duration);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={280}
      accessibilityRole="button"
      accessibilityLabel={isVideo ? (duration ? tr('shared.playVideoA11y', { duration }) : tr('shared.video')) : tr('shared.photo')}
      style={{ width, height, backgroundColor: t.colors.surfaceSunk }}
    >
      {failed ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={isVideo ? 'film' : 'images'} size={26} color="rgba(255,255,255,0.45)" />
        </View>
      ) : (
        <Image
          source={src}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={100}
          onError={() => setFailed(true)}
        />
      )}
      {isVideo ? (
        <>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0, right: 0, top: 0, bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: 34, height: 34, borderRadius: 17,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: 'rgba(19,16,13,0.60)',
              }}
            >
              <Icon name="play" size={18} color="#FFFFFF" />
            </View>
          </View>
          {duration ? (
            <View pointerEvents="none" style={{ position: 'absolute', left: 6, bottom: 6, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, backgroundColor: 'rgba(19,16,13,0.78)' }}>
              <Text variant="micro" color="#FFFFFF" mono>{duration}</Text>
            </View>
          ) : null}
        </>
      ) : null}
    </Pressable>
  );
}

function CloseButton({ onPress, label }: { onPress: () => void; label: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        position: 'absolute',
        top: insets.top + 10,
        left: 14,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.16)',
        zIndex: 10,
      }}
    >
      <Icon name="close" size={22} color="#FFFFFF" />
    </Pressable>
  );
}

function FullscreenImage({ url, onClose, showClose = true }: { url: string; onClose: () => void; showClose?: boolean }) {
  const { t: tr } = useLanguage();
  const [imageFailed, setImageFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      {imageFailed ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' }}>
          <Icon name="images" size={48} color="rgba(255,255,255,0.35)" />
        </View>
      ) : (
        <Image
          source={url}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          transition={120}
          onLoad={() => setLoaded(true)}
          onError={() => setImageFailed(true)}
        />
      )}
      {!loaded && !imageFailed ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <ActivityIndicator size="large" color="#FFFFFF" accessibilityLabel={tr('shared.photoLoading')} />
        </View>
      ) : null}
      {showClose ? <CloseButton onPress={onClose} label={tr('shared.closeViewerA11y')} /> : null}
    </View>
  );
}

const clock = (seconds: number) => formatDuration(seconds) ?? '0:00';

/** Circular skip control with the jump size in the middle of the arrow. */
function SkipButton({
  direction,
  onPress,
  label,
}: {
  direction: 'back' | 'forward';
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.16)',
      }}
    >
      <Icon
        name={direction === 'back' ? 'seekBack' : 'seekForward'}
        size={32}
        color="#FFFFFF"
        strokeWidth={1.8}
      />
      <Text
        variant="micro"
        color="#FFFFFF"
        mono
        style={{
          position: 'absolute',
          fontSize: 9,
          lineHeight: 11,
          fontWeight: '700',
        }}
      >
        {SKIP_SECONDS}
      </Text>
    </Pressable>
  );
}

function FullscreenVideo({
  url,
  poster,
  fallbackDuration,
  onClose,
  showClose = true,
}: {
  url: string;
  poster?: string | null;
  fallbackDuration: number | null;
  onClose: () => void;
  showClose?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { t: tr } = useLanguage();

  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });

  const [playing, setPlaying] = useState(true);
  const [position, setPosition] = useState(0);
  /** Real media length, learned once the source reports `readyToPlay`. */
  const [mediaDuration, setMediaDuration] = useState(0);
  /** Non-null while the finger is on the progress bar. */
  const [scrub, setScrub] = useState<number | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  /** Player status drives the spinner/error overlays. */
  const [status, setStatus] = useState(player.status);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  /** While true, ignore incoming timeUpdate events so the scrubber doesn't
   *  fight the finger and the bar doesn't glitch back and forth. */
  const isScrubbing = useRef(false);

  // The player reports far more often than the bar needs to repaint, but a
  // plain event listener keeps the position honest on every platform.
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (isScrubbing.current) return;
    setPosition(currentTime);
  });
  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    setPlaying(isPlaying);
  });
  useEventListener(player, 'statusChange', ({ status: next, error }) => {
    setStatus(next);
    if (next === 'error') {
      setPlaybackError(error?.message ?? 'playback');
    } else if (next === 'readyToPlay') {
      setPlaybackError(null);
      setMediaDuration(player.duration);
    }
  });
  useEventListener(player, 'playToEnd', () => {
    // `currentTime` is read-only from the compiler's point of view, so rewind
    // with a relative seek instead of assigning the property.
    player.seekBy(-player.currentTime);
    player.pause();
    setPosition(0);
    setPlaying(false);
  });

  const loading = status === 'idle' || status === 'loading';
  // The native video surface paints black before its first frame, and browsers
  // may refuse autoplay. Keep the poster above it until there is actually a
  // moving picture (or a ready native frame) to show.
  const posterVisible = !!poster && status !== 'error' && (
    loading || (Platform.OS === 'web' && !playing && position === 0)
  );

  const retry = useCallback(async () => {
    setPlaybackError(null);
    setPosition(0);
    try {
      await player.replaceAsync(url);
      player.play();
    } catch (e: any) {
      setPlaybackError(e?.message ?? 'playback');
    }
  }, [player, url]);

  const duration = mediaDuration > 0 ? mediaDuration : (fallbackDuration ?? 0);
  const shown = scrub ?? position;
  const progress = duration > 0 ? Math.max(0, Math.min(1, shown / duration)) : 0;
  const knobX = trackWidth * progress;

  const toggle = useCallback(() => {
    if (player.playing) player.pause();
    else player.play();
  }, [player]);

  const skip = useCallback(
    (direction: 'back' | 'forward') => {
      if (duration <= 0) return;
      const delta = direction === 'back' ? -SKIP_SECONDS : SKIP_SECONDS;
      const next = Math.max(0, Math.min(duration, player.currentTime + delta));
      player.seekBy(next - player.currentTime);
      setPosition(next);
      setScrub(null);
    },
    [player, duration],
  );

  const seekFromTouch = useCallback(
    (x: number) => {
      if (duration <= 0 || trackWidth <= 0) return;
      const ratio = Math.max(0, Math.min(1, x / trackWidth));
      const next = ratio * duration;
      setScrub(next);
      player.seekBy(next - player.currentTime);
    },
    [player, duration, trackWidth],
  );

  // React Native's responder system gives us a draggable scrubber without
  // pulling in a gesture dependency for one control.
  const scrubHandlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: any) => {
      isScrubbing.current = true;
      seekFromTouch(e.nativeEvent.locationX);
    },
    onResponderMove: (e: any) => seekFromTouch(e.nativeEvent.locationX),
    onResponderRelease: () => {
      isScrubbing.current = false;
      setScrub(null);
    },
    onResponderTerminate: () => {
      isScrubbing.current = false;
      setScrub(null);
    },
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      {poster ? (
        <Image
          source={poster}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={0}
        />
      ) : null}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        nativeControls={false}
        // TextureView lets the RN controls (close disc, progress bar) paint
        // above the video on Android; a SurfaceView would cover them.
        surfaceType="textureView"
      />

      {posterVisible ? (
        <Image
          source={poster!}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={0}
          pointerEvents="none"
        />
      ) : null}

      {/* Tap anywhere to toggle, unless a control above claims the touch. */}
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={
          playing
            ? tr('shared.pauseVideoA11y')
            : tr('shared.playVideoA11y', { duration: clock(duration) })
        }
        style={StyleSheet.absoluteFill}
      />

      {showClose ? <CloseButton onPress={onClose} label={tr('shared.closeViewerA11y')} /> : null}

      {/* Slow or broken network: say so instead of showing a black rectangle. */}
      {loading && !playbackError ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 }}
        >
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text variant="micro" color="rgba(255,255,255,0.86)" mono>
            {tr('shared.videoLoading')}
          </Text>
        </View>
      ) : null}

      {playbackError ? (
        <View
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32, backgroundColor: 'rgba(0,0,0,0.55)' }}
        >
          <Icon name="film" size={40} color="rgba(255,255,255,0.6)" />
          <Text variant="body" color="#FFFFFF" style={{ textAlign: 'center' }}>
            {tr('shared.videoFailed')}
          </Text>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            accessibilityLabel={tr('shared.retry')}
            style={{
              marginTop: 4,
              paddingHorizontal: 18,
              paddingVertical: 9,
              borderRadius: 999,
              backgroundColor: 'rgba(255,255,255,0.18)',
            }}
          >
            <Text variant="caption" color="#FFFFFF">{tr('shared.retry')}</Text>
          </Pressable>
        </View>
      ) : null}

      {!loading && !playbackError ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 30,
          }}
        >
          <SkipButton
            direction="back"
            onPress={() => skip('back')}
            label={tr('shared.skipBackA11y', { seconds: SKIP_SECONDS })}
          />

          <Pressable
            onPress={toggle}
            accessibilityRole="button"
            accessibilityLabel={playing ? tr('shared.pauseVideoA11y') : tr('shared.playVideoA11y', { duration: clock(duration) })}
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.20)',
            }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={36} color="#FFFFFF" />
          </Pressable>

          <SkipButton
            direction="forward"
            onPress={() => skip('forward')}
            label={tr('shared.skipForwardA11y', { seconds: SKIP_SECONDS })}
          />
        </View>
      ) : null}

      {!playbackError ? (
        <View
          style={{
            position: 'absolute',
            left: 18,
            right: 18,
            bottom: insets.bottom + 16,
          }}
        >
          <View
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            {...scrubHandlers}
            accessibilityRole="adjustable"
            accessibilityLabel={tr('shared.seekA11y')}
            accessibilityValue={{
              min: 0,
              max: Math.max(1, Math.round(duration)),
              now: Math.round(shown),
            }}
            style={{ height: 32, justifyContent: 'center' }}
          >
            <View
              style={{
                height: 4,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.30)',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${progress * 100}%`,
                  height: 4,
                  borderRadius: 999,
                  backgroundColor: '#FFFFFF',
                }}
              />
            </View>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: Math.min(Math.max(0, trackWidth - 12), Math.max(0, knobX - 6)),
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: '#FFFFFF',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
            <Text variant="micro" color="rgba(255,255,255,0.86)" mono>
              {clock(shown)}
            </Text>
            <Text variant="micro" color="rgba(255,255,255,0.86)" mono>
              {clock(duration)}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export type GalleryItem = {
  url: string;
  kind: string;
  poster?: string | null;
  duration?: number | null;
};

/**
 * Telegram-style media gallery: swipe through every image/video in a thread.
 * The current item plays inline; neighbours wait off-screen. A counter and a
 * close disc sit over the content; there are no arrow buttons to aim at.
 */
export function MediaGallery({
  items,
  index,
  onClose,
  onChange,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onChange: (i: number) => void;
}) {
  const { t: tr } = useLanguage();
  const { width, height } = useWindowDimensions();
  const listRef = useRef<FlatList<GalleryItem>>(null);

  if (!items.length) return null;
  // The parent owns the index; scrolling reports back through `onChange`, so
  // there is no local copy to fall out of sync (and no effect to reconcile it).
  const active = Math.min(Math.max(index, 0), items.length - 1);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <FlatList
          ref={listRef}
          data={items}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={active}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(item, i) => `${item.url}-${i}`}
          onMomentumScrollEnd={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
            if (items[next] && next !== active) onChange(next);
          }}
          renderItem={({ item, index: i }) => (
            <View style={{ width, height }}>
              {item.kind === 'video' ? (
                i === active ? (
                  <FullscreenVideo
                    url={item.url}
                    poster={item.poster ?? null}
                    fallbackDuration={item.duration ?? null}
                    onClose={onClose}
                    showClose={false}
                  />
                ) : (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    {item.poster ? (
                      <Image source={item.poster} style={StyleSheet.absoluteFill} contentFit="contain" />
                    ) : (
                      <Icon name="film" size={48} color="rgba(255,255,255,0.35)" />
                    )}
                  </View>
                )
              ) : (
                <FullscreenImage url={item.url} onClose={onClose} showClose={false} />
              )}
            </View>
          )}
        />

        <CloseButton onPress={onClose} label={tr('shared.closeViewerA11y')} />

        {items.length > 1 ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 34,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: 'rgba(19,16,13,0.55)',
              }}
            >
              <Text variant="micro" color="rgba(255,255,255,0.9)" mono>
                {active + 1} / {items.length}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

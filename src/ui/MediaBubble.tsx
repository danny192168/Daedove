import React, { useCallback, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEventListener } from 'expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Text } from './Text';
import { Pressable } from './Pressable';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { mediaUrl } from '@/lib/media';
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
}: {
  message: Message;
  /** Opens the media gallery for this bubble's message (index resolved by id). */
  onMediaPress?: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const url = mediaUrl(message);
  if (!url) return null;

  const isVideo = message.kind === 'video';
  const isGif = message.kind === 'gif';
  const [width, height] = displaySize(message, isGif ? [240, 200] : [4, 3]);
  const duration = formatDuration(message.metadata?.duration);
  const poster: string | null = isVideo ? (message.metadata?.thumbnail_url ?? null) : url;
  const badge = isGif ? tr('shared.gifBadge') : duration;

  return (
    <View>
      <Pressable
        onPress={() => {
          if (onMediaPress) onMediaPress();
          else setViewerOpen(true);
        }}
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

        {isVideo ? (
          <View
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
  return (
    <View style={{ flex: 1, backgroundColor: '#000000' }}>
      {imageFailed ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000' }}>
          <Icon name="images" size={48} color="rgba(255,255,255,0.35)" />
        </View>
      ) : (
        <Image source={url} style={StyleSheet.absoluteFill} contentFit="contain" transition={120} onError={() => setImageFailed(true)} />
      )}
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
  fallbackDuration,
  onClose,
  showClose = true,
}: {
  url: string;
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
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'readyToPlay') setMediaDuration(player.duration);
  });
  useEventListener(player, 'playToEnd', () => {
    // `currentTime` is read-only from the compiler's point of view, so rewind
    // with a relative seek instead of assigning the property.
    player.seekBy(-player.currentTime);
    player.pause();
    setPosition(0);
    setPlaying(false);
  });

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
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        nativeControls={false}
        // TextureView lets the RN controls (close disc, progress bar) paint
        // above the video on Android; a SurfaceView would cover them.
        surfaceType="textureView"
      />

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
    </View>
  );
}

/**
 * Telegram-style media gallery: page through every image/video in a thread.
 * Shows the current item with prev/next arrows, a counter, and a close disc.
 */
export function MediaGallery({
  items,
  index,
  onClose,
  onChange,
}: {
  items: { url: string; kind: string; duration?: number | null }[];
  index: number;
  onClose: () => void;
  onChange: (i: number) => void;
}) {
  const { t: tr } = useLanguage();
  const current = items[index];
  if (!current) return null;

  const isVideo = current.kind === 'video';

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
        {isVideo ? (
          <FullscreenVideo
            url={current.url}
            fallbackDuration={current.duration ?? null}
            onClose={onClose}
            showClose={false}
          />
        ) : (
          <FullscreenImage url={current.url} onClose={onClose} showClose={false} />
        )}

        <CloseButton onPress={onClose} label={tr('shared.closeViewerA11y')} />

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
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingTop: 12,
          }}
        >
          {index > 0 ? (
            <Pressable
              onPress={() => onChange(index - 1)}
              accessibilityRole="button"
              accessibilityLabel={tr('shared.previousMediaA11y')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.16)',
              }}
            >
              <Icon name="chevronLeft" size={24} color="#FFFFFF" />
            </Pressable>
          ) : null}

          <View style={{ alignItems: 'center' }}>
            <Text variant="micro" color="rgba(255,255,255,0.9)" mono>
              {index + 1} / {items.length}
            </Text>
          </View>

          {index < items.length - 1 ? (
            <Pressable
              onPress={() => onChange(index + 1)}
              accessibilityRole="button"
              accessibilityLabel={tr('shared.nextMediaA11y')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.16)',
              }}
            >
              <Icon name="chevronRight" size={24} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

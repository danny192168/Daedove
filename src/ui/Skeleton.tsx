import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  withRepeat,
  withTiming,
  useSharedValue,
  Easing,
} from 'react-native-reanimated';
import { useTheme } from '@/design/theme';

/** A softly pulsing block used as a placeholder while data loads. */
export function SkeletonPulse({
  width,
  height,
  radius = 6,
  style,
}: {
  width: number | string;
  height: number;
  radius?: number;
  style?: any;
}) {
  const t = useTheme();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.4, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: t.colors.surfaceSunk,
          opacity,
        },
        style,
      ]}
    />
  );
}

/** A message bubble placeholder. */
export function SkeletonMessage({ isMine }: { isMine?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: isMine ? 'flex-end' : 'flex-start',
        marginTop: 12,
        paddingHorizontal: 12,
      }}
    >
      <View
        style={{
          width: isMine ? '58%' : '68%',
          backgroundColor: t.colors.surface,
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        <View style={{ paddingHorizontal: 14, paddingVertical: 12 }}>
          <SkeletonPulse width={'92%'} height={14} radius={7} />
          <SkeletonPulse width={isMine ? '52%' : '74%'} height={14} radius={7} style={{ marginTop: 8 }} />
          <SkeletonPulse width={isMine ? '28%' : '34%'} height={9} radius={5} style={{ marginTop: 10 }} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonList({ count }: { count?: number }) {
  const n = count ?? 6;
  return (
    <View style={{ paddingTop: 12 }}>
      {Array.from({ length: n }).map((_, i) => (
        <SkeletonMessage key={i} isMine={i % 3 === 0} />
      ))}
    </View>
  );
}

/** Conversation-row placeholder for the chats list. */
export function SkeletonChatRow() {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 12,
        paddingHorizontal: 20,
        minHeight: 76,
      }}
    >
      <SkeletonPulse width={52} height={52} radius={26} />
      <View style={{ flex: 1 }}>
        <SkeletonPulse width={'46%'} height={14} radius={7} />
        <SkeletonPulse width={'82%'} height={12} radius={6} style={{ marginTop: 9 }} />
      </View>
      <SkeletonPulse width={38} height={10} radius={5} style={{ backgroundColor: t.colors.surfaceSunk }} />
    </View>
  );
}

export function SkeletonChatList({ count }: { count?: number }) {
  const n = count ?? 8;
  return (
    <View style={{ paddingTop: 8 }}>
      {Array.from({ length: n }).map((_, i) => (
        <SkeletonChatRow key={i} />
      ))}
    </View>
  );
}

/** Person-row placeholder for the people directory. */
export function SkeletonPeopleList({ count }: { count?: number }) {
  const t = useTheme();
  const n = count ?? 8;
  return (
    <View style={{ paddingTop: 8 }}>
      {Array.from({ length: n }).map((_, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingVertical: 12,
            paddingHorizontal: 20,
            minHeight: 72,
          }}
        >
          <SkeletonPulse width={46} height={46} radius={23} />
          <View style={{ flex: 1 }}>
            <SkeletonPulse width={'38%'} height={13} radius={6} />
            <SkeletonPulse width={'62%'} height={11} radius={5} style={{ marginTop: 8 }} />
          </View>
          <SkeletonPulse
            width={74}
            height={32}
            radius={999}
            style={{ backgroundColor: t.colors.surfaceSunk }}
          />
        </View>
      ))}
    </View>
  );
}

export function SkeletonComposer() {
  const t = useTheme();
  return (
    <View
      style={{
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: t.colors.hairline,
        backgroundColor: t.colors.bg,
        paddingHorizontal: 12,
        paddingTop: 8,
        paddingBottom: 20,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.surfaceSunk }} />
        <View
          style={{
            flex: 1,
            minHeight: 44,
            backgroundColor: t.colors.surfaceSunk,
            borderRadius: 22,
            overflow: 'hidden',
            justifyContent: 'center',
            paddingHorizontal: 16,
          }}
        >
          <SkeletonPulse width={'46%'} height={13} radius={6} />
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.surfaceSunk }} />
      </View>
    </View>
  );
}

import React from 'react';
import { Pressable as RNPressable, Platform, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

type Props = React.ComponentProps<typeof RNPressable> & {
  haptic?: 'light' | 'medium' | 'selection' | 'none';
  scale?: boolean;
};

export function Pressable({ haptic = 'none', scale = false, style, onPressIn, ...rest }: Props) {
  const fire = () => {
    if (haptic === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (haptic === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (haptic === 'selection') Haptics.selectionAsync();
  };
  return (
    <RNPressable
      android_ripple={{ color: 'rgba(32,30,27,0.08)', borderless: false, foreground: true }}
      hitSlop={8}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        if (!scale || state.pressed) return base as ViewStyle;
        return base as ViewStyle;
      }}
      onPressIn={(e) => { fire(); onPressIn?.(e); }}
      {...rest}
    />
  );
}
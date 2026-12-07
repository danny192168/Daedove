import React from 'react';
import { Pressable as RNPressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/design/theme';

type Props = React.ComponentProps<typeof RNPressable> & {
  haptic?: 'light' | 'medium' | 'selection' | 'none';
};

export function Pressable({ haptic = 'none', style, onPressIn, ...rest }: Props) {
  const t = useTheme();
  const fire = () => {
    if (haptic === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (haptic === 'medium') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (haptic === 'selection') Haptics.selectionAsync();
  };
  const ripple = t.mode === 'dark' ? 'rgba(253,249,246,0.10)' : 'rgba(49,45,40,0.08)';
  return (
    <RNPressable
      android_ripple={{ color: ripple, borderless: false, foreground: true }}
      hitSlop={8}
      style={style as any}
      onPressIn={(e) => { fire(); onPressIn?.(e); }}
      {...rest}
    />
  );
}

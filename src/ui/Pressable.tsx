import React from 'react';
import { Platform, Pressable as RNPressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/design/theme';

type Props = React.ComponentProps<typeof RNPressable> & {
  haptic?: 'light' | 'medium' | 'selection' | 'none';
};

export function Pressable({ haptic = 'none', style, onPressIn, ...rest }: Props) {
  const t = useTheme();
  const fire = () => {
    try {
      let pending: Promise<void> | undefined;
      if (haptic === 'light') pending = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      else if (haptic === 'medium') pending = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else if (haptic === 'selection') {
        // selectionAsync is iOS-only in the native module; Android maps selection
        // feedback onto performAndroidHapticsAsync. Either can be absent in Expo
        // Go, so failures are swallowed — haptics are best-effort decoration.
        pending =
          Platform.OS === 'ios'
            ? Haptics.selectionAsync()
            : Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick);
      }
      pending?.catch(() => {});
    } catch {
      // Swallow — haptics must never crash or nag.
    }
  };
  const ripple = t.mode === 'dark' ? 'rgba(253,249,246,0.04)' : 'rgba(49,45,40,0.03)';
  return (
    <RNPressable
      // Subtle ripple, clipped to the view's rounded bounds so it never
      // spills outside capsules or segmented controls.
      android_ripple={{ color: ripple, borderless: true, foreground: true }}
      hitSlop={8}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        // Opacity is the primary press signal on both platforms; the ripple is
        // a faint accent underneath.
        return state.pressed ? [base as object, { opacity: 0.82 }] : (base as object);
      }}
      onPressIn={(e) => { fire(); onPressIn?.(e); }}
      {...rest}
    />
  );
}

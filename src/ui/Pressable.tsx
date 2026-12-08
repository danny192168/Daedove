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
  const ripple = t.mode === 'dark' ? 'rgba(253,249,246,0.10)' : 'rgba(49,45,40,0.08)';
  return (
    <RNPressable
      // borderless: true keeps the ripple clipped to the view's rounded bounds,
      // so capsules and segmented controls don't spill a square press effect.
      android_ripple={{ color: ripple, borderless: true, foreground: true }}
      hitSlop={8}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        // Consistent pressed feedback on both platforms without spilling outside
        // rounded corners.
        return state.pressed ? [base as object, { opacity: 0.7 }] : (base as object);
      }}
      onPressIn={(e) => { fire(); onPressIn?.(e); }}
      {...rest}
    />
  );
}

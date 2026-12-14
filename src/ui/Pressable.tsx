import React from 'react';
import { Platform, Pressable as RNPressable } from 'react-native';
import * as Haptics from 'expo-haptics';

type Props = React.ComponentProps<typeof RNPressable> & {
  haptic?: 'light' | 'medium' | 'selection' | 'none';
  /**
   * Pointer enter/leave. React Native's own types do not describe these, but
   * react-native-web implements them, so they are declared here and only
   * forwarded in a browser. A phone never sees them, which is why every caller
   * must still be usable without a hover state.
   */
  onHoverIn?: () => void;
  onHoverOut?: () => void;
};

export function Pressable({ haptic = 'none', style, onPressIn, onHoverIn, onHoverOut, ...rest }: Props) {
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
  const hover =
    Platform.OS === 'web' ? ({ onHoverIn, onHoverOut } as Record<string, unknown>) : null;

  return (
    <RNPressable
      // Ripple is removed entirely: a faint opacity change is the press signal,
      // so there's no big circle flashing under the finger.
      hitSlop={8}
      {...hover}
      style={(state) => {
        const base = typeof style === 'function' ? style(state) : style;
        return state.pressed ? [base as object, { opacity: 0.82 }] : (base as object);
      }}
      onPressIn={(e) => { fire(); onPressIn?.(e); }}
      {...rest}
    />
  );
}

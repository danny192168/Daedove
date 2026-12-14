import React from 'react';
import {
  View,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { useWideLayout } from '@/lib/layout';

/** Single-column screens stop widening here; the page breathes at the edges. */
const SINGLE_COLUMN_MAX = 720;

type Props = {
  children: React.ReactNode;
  style?: any;
  padded?: boolean;
  edges?: Edge[];
  scroll?: boolean;
  keyboard?: boolean;
};

export function Screen({
  children,
  style,
  padded = true,
  edges = ['top', 'left', 'right'],
  scroll = false,
  keyboard = false,
}: Props) {
  const t = useTheme();
  const wide = useWideLayout();

  // A browser window is not a phone: a settings row or a sign-in form stretched
  // across 1400px loses its measure. Everything single-column is capped and
  // centred; the chats screen opts out because it fills its own panes.
  const cap = wide ? { width: '100%' as const, maxWidth: SINGLE_COLUMN_MAX, alignSelf: 'center' as const } : null;

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: padded ? 20 : 0, ...cap, ...style }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingHorizontal: padded ? 20 : 0 }, cap, style]}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={edges}
      style={{ flex: 1, backgroundColor: t.colors.bg }}
    >
      <StatusBar barStyle={t.mode === 'dark' ? 'light-content' : 'dark-content'} />
      {keyboard ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          // Edge-to-edge Android does not resize the window when the keyboard
          // opens, so `undefined` lets the keyboard cover the fields.
          behavior="padding"
        >
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import {
  dismissNotice,
  isNoticeDismissed,
  runUpdateAction,
  watchAppUpdates,
  type UpdateNotice,
} from '@/lib/appUpdate';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { Text } from './Text';

/**
 * A slim, non-blocking notice pinned to the top of the app. Never a modal:
 * the user can keep reading or typing, and dismissing remembers that version.
 */
export function UpdateBanner() {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState<UpdateNotice | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const stop = watchAppUpdates({
      onNotice: (next) => {
        if (mounted.current) {
          setNotice(next);
          setFailed(false);
        }
      },
      isDismissed: isNoticeDismissed,
    });
    return () => {
      mounted.current = false;
      stop();
    };
  }, []);

  const onDismiss = useCallback(() => {
    if (!notice || busy) return;
    void dismissNotice(notice);
    setNotice(null);
  }, [notice, busy]);

  const onAction = useCallback(async () => {
    if (!notice || busy) return;
    setFailed(false);
    setBusy(true);
    try {
      await runUpdateAction(notice, (url) => Linking.openURL(url));
      if (notice.kind === 'native') {
        // The store/browser opens on top; keep the banner until dismissed so
        // coming back without updating still explains where to find it.
        setBusy(false);
      }
    } catch {
      if (mounted.current) {
        setBusy(false);
        setFailed(true);
      }
    }
  }, [notice, busy]);

  if (!notice) return null;

  const title =
    notice.kind === 'web'
      ? tr('updates.webTitle')
      : notice.kind === 'ota'
        ? tr('updates.otaTitle')
        : tr('updates.nativeTitle');
  const body =
    notice.kind === 'web'
      ? tr('updates.webBody')
      : notice.kind === 'ota'
        ? tr('updates.otaBody')
        : tr('updates.nativeBody').replace('{version}', notice.version);
  const actionLabel =
    notice.kind === 'web'
      ? tr('updates.refresh')
      : notice.kind === 'ota'
        ? busy
          ? tr('updates.restarting')
          : tr('updates.restart')
        : tr('updates.download');

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 12,
        right: 12,
        zIndex: 1000,
        alignItems: 'center',
      }}
    >
      <View
        accessibilityRole="alert"
        style={{
          width: '100%',
          maxWidth: 560,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingLeft: 12,
          paddingRight: 8,
          paddingVertical: 9,
          borderRadius: 10,
          backgroundColor: t.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.colors.border,
          ...(Platform.OS === 'web' ? ({ boxShadow: '0 4px 18px rgba(27,26,24,0.14)' } as object) : null),
        }}
      >
        <Icon name={notice.kind === 'native' ? 'download' : 'refresh'} size={18} color={t.colors.accent} />
        <View style={{ flex: 1 }}>
          <Text variant="caption" color={t.colors.text} style={{ fontWeight: '600' }}>
            {title}
          </Text>
          <Text variant="micro" color={failed ? t.colors.danger : t.colors.textSecondary} numberOfLines={2}>
            {failed ? tr('updates.failed') : body}
          </Text>
        </View>
        <Pressable
          onPress={() => void onAction()}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            height: 32,
            borderRadius: 999,
            backgroundColor: t.colors.accentStrong,
            opacity: busy ? 0.7 : 1,
          }}
        >
          {busy ? <ActivityIndicator size="small" color={t.colors.onAccent} /> : null}
          <Text variant="micro" color={t.colors.onAccent} style={{ fontWeight: '600' }}>
            {actionLabel}
          </Text>
        </Pressable>
        <Pressable
          onPress={onDismiss}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={tr('updates.dismiss')}
          style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="close" size={16} color={t.colors.textTertiary} />
        </Pressable>
      </View>
    </View>
  );
}

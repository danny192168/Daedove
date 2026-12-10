import React from 'react';
import { Modal, Pressable, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Pressable as UiPressable } from './Pressable';
import { Text } from './Text';

/**
 * Ten reactions in two rows of five. Six felt like a wall — this covers the
 * usual range (love, approve, funny, surprise, sad, thanks, fire, clap, adore,
 * hundred) without turning the sheet into an emoji picker.
 */
const REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏', '🔥', '👏', '😍', '💯'];

type Props = {
  visible: boolean;
  onClose: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onTranslate?: () => void;
  canTranslate?: boolean;
  translating?: boolean;
  /** Only the sender may unsend; the row is hidden for everyone else. */
  canUnsend?: boolean;
  onUnsend?: () => void;
  preview?: string | null;
};

function SheetRow({
  icon,
  label,
  detail,
  onPress,
  disabled = false,
  danger = false,
}: {
  icon: IconName;
  label: string;
  detail?: string | null;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const t = useTheme();
  const color = danger ? t.colors.danger : t.colors.text;
  return (
    <UiPressable
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 50,
        paddingHorizontal: 20,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: t.colors.hairline,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <Icon name={icon} size={20} color={disabled ? t.colors.textTertiary : color} />
      <Text variant="body" color={color} style={{ flex: 1 }}>{label}</Text>
      {detail ? (
        <Text variant="micro" color={t.colors.textTertiary} mono>{detail}</Text>
      ) : null}
    </UiPressable>
  );
}

export function MessageActionsSheet({
  visible,
  onClose,
  onReply,
  onReact,
  onTranslate,
  canTranslate = false,
  translating = false,
  canUnsend = false,
  onUnsend,
  preview,
}: Props) {
  const t = useTheme();
  const { t: tr, language } = useLanguage();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={onClose}
          accessibilityLabel={tr('shared.closeMessageActionsA11y')}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(19,16,13,0.45)' }}
        />
        <View
          style={{
            marginTop: 'auto',
            backgroundColor: t.colors.surface,
            borderTopLeftRadius: 10,
            borderTopRightRadius: 10,
            paddingBottom: insets.bottom + 8,
          }}
        >
          <View
            style={{
              width: 40, height: 4, borderRadius: 999,
              backgroundColor: t.colors.hairline, alignSelf: 'center',
              marginTop: 8, marginBottom: 10,
            }}
          />

          {preview ? (
            <Text
              variant="caption"
              color={t.colors.textTertiary}
              numberOfLines={1}
              style={{ paddingHorizontal: 20, paddingBottom: 12 }}
            >
              {preview}
            </Text>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              rowGap: 8,
              columnGap: 8,
              justifyContent: 'center',
              paddingHorizontal: 16,
              paddingBottom: 14,
            }}
          >
            {REACTIONS.map((emoji) => (
              <UiPressable
                key={emoji}
                onPress={() => onReact(emoji)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={tr('shared.reactWithA11y', { emoji })}
                style={{
                  width: 44, height: 44, borderRadius: 999,
                  backgroundColor: t.colors.surfaceSunk,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: t.colors.hairline,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Text variant="title">{emoji}</Text>
              </UiPressable>
            ))}
          </View>

          <SheetRow icon="reply" label={tr('shared.reply')} onPress={onReply} />
          {canUnsend ? (
            <SheetRow icon="trash" label={tr('shared.unsend')} onPress={onUnsend ?? (() => {})} />
          ) : null}
          {canTranslate ? (
            <SheetRow
              icon="translate"
              label={translating ? tr('chats.translating') : tr('shared.translate')}
              detail={language === 'ko' ? tr('settings.korean') : tr('settings.english')}
              onPress={onTranslate ?? (() => {})}
              disabled={translating}
            />
          ) : null}
          <SheetRow icon="close" label={tr('shared.cancel')} onPress={onClose} danger />
        </View>
      </View>
    </Modal>
  );
}

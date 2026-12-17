import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { Pressable as UiPressable } from './Pressable';
import { Text } from './Text';
import { loadRecentReactions, quickReactions } from '@/lib/reactionRecents';

/**
 * The full palette, opened from the "more" pill. Ordered by how often a chat
 * reaction is actually used, not alphabetically: warmth first, then the
 * workhorse affirmations, then the louder ones.
 */
const ALL_REACTIONS = [
  '❤️', '👍', '😂', '😮', '😢', '🙏', '🔥', '👏',
  '😍', '💯', '🎉', '😅', '🤔', '😎', '🥰', '😭',
  '😡', '🤯', '😴', '🤝', '🙌', '👀', '✅', '❌',
  '⭐', '💡', '🚀', '☕', '🍜', '🎂', '🏆', '💪',
  '🤞', '😇', '😬', '🫠', '🥲', '😌', '🤗', '🫶',
];

type Props = {
  visible: boolean;
  onClose: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  /** Copy is only offered when the message has text to copy. */
  onCopy?: () => void;
  canCopy?: boolean;
  onSelectText?: () => void;
  canSelectText?: boolean;
  onTranslate?: () => void;
  canTranslate?: boolean;
  translating?: boolean;
  /** Only the sender may unsend; the row is hidden for everyone else. */
  canUnsend?: boolean;
  onUnsend?: () => void;
  preview?: string | null;
};

function EmojiPill({
  emoji,
  onPress,
  size = 44,
  label,
}: {
  emoji: string;
  onPress: () => void;
  size?: number;
  label: string;
}) {
  const t = useTheme();
  return (
    <UiPressable
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        backgroundColor: t.colors.surfaceSunk,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: t.colors.hairline,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="title">{emoji}</Text>
    </UiPressable>
  );
}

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
  onCopy,
  canCopy = false,
  onSelectText,
  canSelectText = false,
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

  const [recents, setRecents] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);

  // Read the recents on open, so a reaction made a second ago is already in
  // the quick row the next time the sheet appears. Resolved through a promise
  // so the reset is not a synchronous cascading render; the in-memory cache
  // makes it a single microtask.
  useEffect(() => {
    if (!visible) return;
    let alive = true;
    void loadRecentReactions().then((r) => {
      if (!alive) return;
      setRecents(r);
      setExpanded(false);
    });
    return () => {
      alive = false;
    };
  }, [visible]);

  const quick = useMemo(() => quickReactions(recents), [recents]);

  const close = useCallback(() => {
    setExpanded(false);
    onClose();
  }, [onClose]);

  const run = useCallback((fn?: () => void) => {
    setExpanded(false);
    fn?.();
  }, []);

  const react = useCallback(
    (emoji: string) => {
      setExpanded(false);
      onReact(emoji);
    },
    [onReact],
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={close}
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

          {/* Four recent/default reactions and one more control, the way
              Messenger keeps the common choice one tap away. */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingHorizontal: 16,
              paddingBottom: 14,
            }}
          >
            {quick.map((emoji) => (
              <EmojiPill
                key={emoji}
                emoji={emoji}
                onPress={() => react(emoji)}
                label={tr('shared.reactWithA11y', { emoji })}
              />
            ))}
            <UiPressable
              onPress={() => setExpanded((v) => !v)}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={expanded ? tr('shared.closeMessageActionsA11y') : tr('shared.moreReactions')}
              accessibilityState={{ expanded }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                backgroundColor: t.colors.surfaceSunk,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: t.colors.hairline,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon
                name={expanded ? 'close' : 'plus'}
                size={20}
                color={t.colors.textSecondary}
              />
            </UiPressable>
          </View>

          {expanded ? (
            <ScrollView
              style={{ maxHeight: 232 }}
              contentContainerStyle={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 8,
                paddingHorizontal: 16,
                paddingBottom: 14,
              }}
              showsVerticalScrollIndicator={false}
            >
              {ALL_REACTIONS.map((emoji) => (
                <EmojiPill
                  key={emoji}
                  emoji={emoji}
                  size={40}
                  onPress={() => react(emoji)}
                  label={tr('shared.reactWithA11y', { emoji })}
                />
              ))}
            </ScrollView>
          ) : null}

          <SheetRow icon="reply" label={tr('shared.reply')} onPress={() => run(onReply)} />
          {canCopy ? (
            <SheetRow icon="copy" label={tr('shared.copy')} onPress={() => run(onCopy)} />
          ) : null}
          {canSelectText ? (
            <SheetRow icon="edit" label={tr('shared.selectText')} onPress={() => run(onSelectText)} />
          ) : null}
          {canUnsend ? (
            <SheetRow icon="trash" label={tr('shared.unsend')} onPress={() => run(onUnsend)} />
          ) : null}
          {canTranslate ? (
            <SheetRow
              icon="translate"
              label={translating ? tr('chats.translating') : tr('shared.translate')}
              detail={language === 'ko' ? tr('settings.korean') : tr('settings.english')}
              onPress={() => run(onTranslate)}
              disabled={translating}
            />
          ) : null}
          <SheetRow icon="close" label={tr('shared.cancel')} onPress={close} danger />
        </View>
      </View>
    </Modal>
  );
}

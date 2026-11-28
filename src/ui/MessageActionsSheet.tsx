import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { Pressable as UiPressable } from './Pressable';
import { Text } from './Text';

const REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

type Props = {
  visible: boolean;
  onClose: () => void;
  onReply: () => void;
  onReact: (emoji: string) => void;
  onTranslate?: () => void;
  canTranslate?: boolean;
  translating?: boolean;
};

function SheetRow({
  label, onPress, disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <UiPressable
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      style={{
        minHeight: 48,
        justifyContent: 'center',
        paddingHorizontal: 20,
        borderTopWidth: 1,
        borderTopColor: t.colors.hairline,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text variant="body" color={t.colors.text}>{label}</Text>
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
}: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close message actions"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(23,21,24,0.45)' }}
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
              marginTop: 8, marginBottom: 12,
            }}
          />
          <View
            style={{
              flexDirection: 'row', justifyContent: 'space-between',
              paddingHorizontal: 20, paddingBottom: 14,
            }}
          >
            {REACTIONS.map((emoji) => (
              <UiPressable
                key={emoji}
                onPress={() => onReact(emoji)}
                haptic="selection"
                accessibilityLabel={`React with ${emoji}`}
                style={{
                  width: 44, height: 44, borderRadius: 999,
                  backgroundColor: t.colors.surfaceSunk,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Text variant="title">{emoji}</Text>
              </UiPressable>
            ))}
          </View>
          <SheetRow label="Reply" onPress={onReply} />
          {canTranslate ? (
            <SheetRow
              label={translating ? 'Translating…' : 'Translate to English'}
              onPress={onTranslate ?? (() => {})}
              disabled={translating}
            />
          ) : null}
          <SheetRow label="Cancel" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

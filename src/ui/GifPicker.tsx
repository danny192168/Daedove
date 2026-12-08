import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { useLanguage } from '@/i18n/language';
import { searchGifs, type GifResult } from '@/lib/media';
import { Text } from './Text';
import { Pressable } from './Pressable';
import { Field } from './Field';
import { IconButton } from './IconButton';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (gif: GifResult) => void;
};

export function GifPicker({ visible, onClose, onSelect }: Props) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      setResults(await searchGifs(q || 'happy'));
    } catch (e: any) {
      setError(e?.message ?? tr('shared.couldNotLoadGifs'));
    } finally {
      setLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => { void runSearch(query); }, 300);
    return () => clearTimeout(timer);
  }, [visible, query, runSearch]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: t.colors.bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            paddingTop: insets.top + 8,
            paddingHorizontal: 20,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.hairline,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Text variant="heading">{tr('shared.gifsTitle')}</Text>
              <Text variant="micro" color={t.colors.textTertiary}>
                {tr('shared.searchGiphyTapToSend')}
              </Text>
            </View>
            <IconButton icon="close" label={tr('shared.closeGifPickerA11y')} onPress={onClose} />
          </View>
          <Field
            icon="search"
            value={query}
            onChangeText={setQuery}
            placeholder={tr('shared.searchGifsPlaceholder')}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            trailing={
              loading ? <ActivityIndicator size="small" color={t.colors.textTertiary} /> : null
            }
          />
        </View>

        {error ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
            <Text variant="caption" color={t.colors.danger}>{error}</Text>
          </View>
        ) : null}

        {loading && results.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={t.colors.accent} />
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(g) => g.id}
            numColumns={2}
            columnWrapperStyle={{ gap: 8 }}
            contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 12 }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onSelect(item)}
                accessibilityRole="button"
                accessibilityLabel={tr('shared.sendGifTitleA11y', { title: item.title })}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  overflow: 'hidden',
                  backgroundColor: t.colors.surface,
                  borderWidth: 1,
                  borderColor: t.colors.hairline,
                  marginBottom: 8,
                }}
              >
                <View style={{ height: 132, backgroundColor: t.colors.surfaceSunk }}>
                  <Image
                    source={item.previewUrl}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    transition={120}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      left: 6,
                      bottom: 6,
                      paddingHorizontal: 5,
                      paddingVertical: 2,
                      borderRadius: 4,
                      backgroundColor: 'rgba(19,16,13,0.80)',
                    }}
                  >
                    <Text variant="micro" color="#FFFFFF" style={{ fontSize: 9 }}>GIF</Text>
                  </View>
                </View>
                <Text
                  variant="micro"
                  color={t.colors.textSecondary}
                  numberOfLines={1}
                  style={{ paddingHorizontal: 8, paddingVertical: 6 }}
                >
                  {item.title}
                </Text>
              </Pressable>
            )}
            ListEmptyComponent={
              !loading ? (
                <View style={{ alignItems: 'center', marginTop: 60, paddingHorizontal: 32 }}>
                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: t.colors.hairline,
                    }}
                  >
                    <Text variant="micro" color={t.colors.textTertiary}>
                      GIF
                    </Text>
                  </View>
                  <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 8 }}>
                    {tr('shared.noGifsFound')}
                  </Text>
                </View>
              ) : undefined
            }
          />
        )}

        <View
          style={{
            paddingVertical: 8,
            alignItems: 'center',
            borderTopWidth: 1,
            borderTopColor: t.colors.hairline,
            paddingBottom: Math.max(insets.bottom, 8),
          }}
        >
          <Text variant="micro" color={t.colors.textTertiary}>{tr('shared.poweredByGiphy')}</Text>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

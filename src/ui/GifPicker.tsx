import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/design/theme';
import { searchGifs, type GifResult } from '@/lib/media';
import { Text } from './Text';
import { Pressable } from './Pressable';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (gif: GifResult) => void;
};

export function GifPicker({ visible, onClose, onSelect }: Props) {
  const t = useTheme();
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
      setError(e?.message ?? 'Could not load GIFs.');
    } finally {
      setLoading(false);
    }
  }, []);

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
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 8,
            borderBottomWidth: 1,
            borderBottomColor: t.colors.hairline,
          }}
        >
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search GIFs"
            placeholderTextColor={t.colors.textTertiary}
            autoFocus
            returnKeyType="search"
            style={{
              flex: 1,
              minHeight: 40,
              paddingHorizontal: 12,
              borderRadius: 6,
              backgroundColor: t.colors.surface,
              color: t.colors.text,
              fontFamily: 'InstrumentSans',
              fontSize: 15,
            }}
          />
          <Pressable onPress={onClose} style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text variant="caption" color={t.colors.accent}>Close</Text>
          </Pressable>
        </View>

        {error ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
            <Text variant="caption" color={t.colors.danger}>{error}</Text>
          </View>
        ) : null}

        {loading && results.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator />
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(g) => g.id}
            numColumns={2}
            columnWrapperStyle={{ gap: 8 }}
            contentContainerStyle={{ padding: 8 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onSelect(item)}
                style={{
                  flex: 1,
                  borderRadius: 6,
                  overflow: 'hidden',
                  backgroundColor: t.colors.surface,
                  marginBottom: 4,
                }}
              >
                <Image source={item.previewUrl} style={{ width: '100%', height: 130 }} contentFit="cover" />
                <Text variant="micro" color={t.colors.textSecondary} numberOfLines={1} style={{ padding: 6 }}>
                  {item.title}
                </Text>
              </Pressable>
            )}
            ListEmptyComponent={
              !loading ? (
                <View style={{ alignItems: 'center', marginTop: 60 }}>
                  <Text variant="caption" color={t.colors.textTertiary}>No GIFs found</Text>
                </View>
              ) : undefined
            }
          />
        )}

        <View style={{ paddingVertical: 8, alignItems: 'center' }}>
          <Text variant="micro" color={t.colors.textTertiary}>Powered by GIPHY</Text>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

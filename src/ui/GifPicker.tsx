import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  useWindowDimensions,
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

/**
 * GIF search, sized for the surface it is on. A phone gets a page sheet; a
 * desktop browser gets a compact centred panel so the picker doesn't stretch a
 * two-column grid across the whole window. Column count follows the available
 * grid width and every tile gets an explicit width — `flex: 1` on the last row
 * of a two-column list made a lone GIF balloon to full width.
 */
export function GifPicker({ visible, onClose, onSelect }: Props) {
  const t = useTheme();
  const { t: tr } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gridWidth, setGridWidth] = useState(0);

  const desktop = Platform.OS === 'web' && windowWidth >= 768;
  const panelWidth = desktop ? Math.min(560, windowWidth - 64) : windowWidth;
  const panelHeight = desktop ? Math.min(680, windowHeight - 64) : windowHeight;
  const gutter = desktop ? 20 : 12;
  const measuredGrid = gridWidth || panelWidth - gutter * 2 - (desktop ? 0 : 16);
  const columns = desktop
    ? measuredGrid >= 470 ? 3 : 2
    : measuredGrid >= 520 ? 3 : 2;
  const tileGap = 10;
  const tileWidth = Math.max(80, (measuredGrid - tileGap * (columns - 1)) / columns);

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

  const content = (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={{
          paddingTop: (desktop ? 18 : insets.top) + 8,
          paddingHorizontal: 20,
          paddingBottom: 12,
          borderBottomWidth: StyleSheet.hairlineWidth,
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

      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const next = Math.round(e.nativeEvent.layout.width - gutter * 2);
          if (next > 0 && Math.abs(next - gridWidth) > 1) setGridWidth(next);
        }}
      >
        {loading && results.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={t.colors.accent} />
          </View>
        ) : (
          <FlatList
            key={`gif-grid-${columns}`}
            data={results}
            keyExtractor={(g) => g.id}
            numColumns={columns}
            columnWrapperStyle={{ gap: tileGap }}
            contentContainerStyle={{
              paddingHorizontal: gutter,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 12) + 12,
              gap: tileGap,
            }}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onSelect(item)}
                accessibilityRole="button"
                accessibilityLabel={tr('shared.sendGifTitleA11y', { title: item.title })}
                style={{
                  width: tileWidth,
                  borderRadius: 10,
                  overflow: 'hidden',
                  backgroundColor: t.colors.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: t.colors.hairline,
                }}
              >
                <View style={{ width: tileWidth, height: Math.round(tileWidth * 0.82), backgroundColor: t.colors.surfaceSunk }}>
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
      </View>

      <View
        style={{
          paddingVertical: 8,
          alignItems: 'center',
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: t.colors.hairline,
          paddingBottom: desktop ? 8 : Math.max(insets.bottom, 8),
        }}
      >
        <Text variant="micro" color={t.colors.textTertiary}>{tr('shared.poweredByGiphy')}</Text>
      </View>
    </KeyboardAvoidingView>
  );

  if (desktop) {
    return (
      <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Pressable
            onPress={onClose}
            accessibilityLabel={tr('shared.closeGifPickerA11y')}
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(19,16,13,0.46)' }]}
          />
          <View
            style={{
              width: panelWidth,
              height: panelHeight,
              borderRadius: 10,
              overflow: 'hidden',
              backgroundColor: t.colors.bg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: t.colors.hairline,
              shadowColor: '#000000',
              shadowOpacity: t.mode === 'dark' ? 0.45 : 0.18,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 12 },
            }}
          >
            {content}
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {content}
    </Modal>
  );
}

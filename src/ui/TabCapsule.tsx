import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';

export type CapsuleTab = {
  key: string;
  label: string;
  icon: IconName;
  badge?: number;
};

/** Height of the floating bar, before wrapper padding and the safe area. */
const BAR_HEIGHT = 58;

/** Height of a single tab hit target inside the bar. */
const TAB_HEIGHT = 46;

/**
 * Floating bottom navigation.
 *
 * Each tab is a capsule that carries *both* the icon and its label, so the
 * active destination is a single obvious pill rather than a disc floating
 * above a separate word. The bar is a solid surface with a hairline edge —
 * no blur, which keeps it legible on every Android GPU and in Expo Go.
 */
export function TabCapsule({
  tabs,
  activeKey,
  onSelect,
}: {
  tabs: CapsuleTab[];
  activeKey?: string;
  onSelect: (key: string) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: insets.bottom + 10,
      }}
    >
      <View
        style={{
          height: BAR_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          padding: 6,
          borderRadius: BAR_HEIGHT / 2,
          backgroundColor: t.colors.surface,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.colors.hairline,
          shadowColor: '#000000',
          shadowOpacity: t.mode === 'dark' ? 0.4 : 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 5 },
          elevation: 8,
        }}
      >
        {tabs.map((tab) => {
          const focused = tab.key === activeKey;
          const badge = tab.badge && tab.badge > 0 ? tab.badge : 0;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={badge ? `${tab.label}, ${badge}` : tab.label}
              accessibilityState={focused ? { selected: true } : {}}
              onPress={() => onSelect(tab.key)}
              haptic="selection"
              style={{
                flex: 1,
                height: TAB_HEIGHT,
                borderRadius: TAB_HEIGHT / 2,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                backgroundColor: focused ? t.colors.accentTint : 'transparent',
              }}
            >
              <View style={{ position: 'relative' }}>
                <Icon
                  name={tab.icon}
                  size={19}
                  color={focused ? t.colors.accentStrong : t.colors.textSecondary}
                  strokeWidth={focused ? 2 : 1.6}
                />
                {badge ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -6,
                      right: -7,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      paddingHorizontal: 4,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: t.colors.accentStrong,
                      borderWidth: 1.5,
                      borderColor: t.colors.surface,
                    }}
                  >
                    <Text
                      variant="micro"
                      color={t.colors.onAccent}
                      mono
                      style={{ fontSize: 9, lineHeight: 12 }}
                    >
                      {badge > 99 ? '99+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                variant="caption"
                color={focused ? t.colors.accentStrong : t.colors.textSecondary}
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: focused ? '600' : '500',
                  letterSpacing: 0.1,
                }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

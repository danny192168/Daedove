import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { RAIL_WIDTH } from '@/lib/layout';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';
import { Text } from './Text';

export type RailTab = {
  key: string;
  label: string;
  icon: IconName;
  badge?: number;
};

/** A single tab hit target in the rail. */
const ITEM = 46;

/**
 * Vertical navigation for the desktop layout.
 *
 * The same object as `TabCapsule`, stood on its side: one disc per
 * destination, the active one filled with the accent tint, never a second
 * colour. It sits flush against the window edge with a hairline seam, so the
 * conversation column beside it reads as the page and this as the spine.
 */
export function TabRail({
  tabs,
  activeKey,
  onSelect,
}: {
  tabs: RailTab[];
  activeKey?: string;
  onSelect: (key: string) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: RAIL_WIDTH,
        paddingTop: insets.top + 18,
        paddingBottom: insets.bottom + 18,
        alignItems: 'center',
        gap: 10,
        backgroundColor: t.colors.surface,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: t.colors.hairline,
      }}
    >
      {tabs.map((tab) => (
        <RailButton
          key={tab.key}
          tab={tab}
          focused={tab.key === activeKey}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}

/** One destination. A component so hover state stays local to a single disc. */
function RailButton({
  tab,
  focused,
  onSelect,
}: {
  tab: RailTab;
  focused: boolean;
  onSelect: (key: string) => void;
}) {
  const t = useTheme();
  const [hovered, setHovered] = React.useState(false);
  const badge = tab.badge && tab.badge > 0 ? tab.badge : 0;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={badge ? `${tab.label}, ${badge}` : tab.label}
      accessibilityState={focused ? { selected: true } : {}}
      onPress={() => onSelect(tab.key)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      haptic="selection"
      style={{
        width: ITEM,
        height: ITEM,
        borderRadius: ITEM / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused
          ? t.colors.accentTint
          : hovered
            ? t.colors.surfaceSunk
            : 'transparent',
      }}
    >
      <View style={{ position: 'relative' }}>
        <Icon
          name={tab.icon}
          size={21}
          color={focused ? t.colors.accentStrong : t.colors.textSecondary}
          strokeWidth={focused ? 2 : 1.6}
        />
        {badge ? (
          <View
            style={{
              position: 'absolute',
              top: -6,
              right: -8,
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
            <Text variant="micro" color={t.colors.onAccent} mono style={{ fontSize: 9, lineHeight: 12 }}>
              {badge > 99 ? '99+' : badge}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

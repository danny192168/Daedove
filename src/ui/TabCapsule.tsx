import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, { useSharedValue, withSpring } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/design/theme';
import { Text } from './Text';
import { Icon, type IconName } from './Icon';
import { Pressable } from './Pressable';

export type CapsuleTab = {
  key: string;
  label: string;
  icon: IconName;
  /** Unread count — renders as a count badge beside the icon. */
  badge?: number;
};

/** Diameter of the soft tinted disc behind the active icon. */
const INDICATOR = 34;

/**
 * Active tab: a soft tinted disc springs into place behind the icon (critically
 * damped, snappy — a commit, not a decoration). Only the active tab has one.
 */
function ActiveIndicator({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(0.6);
  useEffect(() => {
    s.value = withSpring(1, { damping: 12, stiffness: 320, mass: 0.8 });
  }, [s]);
  return (
    <Animated.View
      style={{
        width: INDICATOR,
        height: INDICATOR,
        borderRadius: INDICATOR / 2,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: s }],
      }}
    >
      {children}
    </Animated.View>
  );
}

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
        paddingTop: 8,
        paddingBottom: insets.bottom + 10,
      }}
    >
      <View
        style={{
          height: 76,
          borderRadius: 999,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: t.mode === 'dark' ? 'rgba(244,240,230,0.18)' : 'rgba(27,26,24,0.10)',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 6 },
          shadowRadius: 16,
          shadowOpacity: t.mode === 'dark' ? 0.35 : 0.12,
          elevation: t.mode === 'dark' ? 14 : 8,
        }}
      >
        <BlurView
          intensity={t.mode === 'dark' ? 90 : 80}
          tint={t.mode === 'dark' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: t.mode === 'dark' ? 'rgba(46,43,37,0.94)' : 'rgba(255,255,255,0.9)' },
          ]}
        />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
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
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  minHeight: 44,
                }}
              >
                <View
                  style={{
                    width: INDICATOR + 6,
                    height: INDICATOR,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {focused ? (
                    <ActiveIndicator>
                      <View style={{ position: 'relative' }}>
                        <Icon
                          name={tab.icon}
                          size={21}
                          active
                          color={t.colors.accentStrong}
                        />
                        {badge ? (
                          <View
                            style={{
                              position: 'absolute',
                              top: -8,
                              right: -11,
                              minWidth: 17,
                              height: 17,
                              borderRadius: 8.5,
                              paddingHorizontal: 4,
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: t.colors.accentStrong,
                              borderWidth: 1.5,
                              borderColor: t.mode === 'dark' ? 'rgba(46,43,37,1)' : 'rgba(255,255,255,1)',
                            }}
                          >
                            <Text
                              variant="micro"
                              color={t.colors.onAccent}
                              mono
                              style={{ fontSize: 9.5, lineHeight: 12 }}
                            >
                              {badge > 99 ? '99+' : badge}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </ActiveIndicator>
                  ) : (
                    <View style={{ position: 'relative' }}>
                      <Icon
                        name={tab.icon}
                        size={21}
                        color={t.colors.textSecondary}
                      />
                      {badge ? (
                        <View
                          style={{
                            position: 'absolute',
                            top: -8,
                            right: -11,
                            minWidth: 17,
                            height: 17,
                            borderRadius: 8.5,
                            paddingHorizontal: 4,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: t.colors.accentStrong,
                            borderWidth: 1.5,
                            borderColor: t.mode === 'dark' ? 'rgba(46,43,37,1)' : 'rgba(255,255,255,1)',
                          }}
                        >
                          <Text
                            variant="micro"
                            color={t.colors.onAccent}
                            mono
                            style={{ fontSize: 9.5, lineHeight: 12 }}
                          >
                            {badge > 99 ? '99+' : badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </View>
                <Text
                  variant="micro"
                  color={focused ? t.colors.accentStrong : t.colors.textSecondary}
                  numberOfLines={1}
                  style={{ fontSize: 10.5, letterSpacing: 0.1 }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
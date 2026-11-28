import React from 'react';
import { View } from 'react-native';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { useTheme } from '@/design/theme';
import { Avatar } from '@/ui/Avatar';

const DEMO = [
  { id: '1', name: 'Mika Tanaka', handle: 'mika', preview: 'did you see the new photos?', time: '2m', unread: 3 },
  { id: '2', name: 'Leo Ribeiro', handle: 'leo', preview: 'haha yeah', time: '1h', unread: 0 },
  { id: '3', name: 'Aisha Bello', handle: 'aisha', preview: 'sent a video', time: 'yesterday', unread: 1 },
];

export default function Chats() {
  const t = useTheme();
  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
        <Text variant="display">Chats</Text>
      </View>
      {DEMO.map((c, i) => (
        <View key={c.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 14 }}>
            <Avatar seed={c.handle} size={46} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text variant="title">{c.name}</Text>
                <Text variant="micro" color={t.colors.textTertiary}>{c.time}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                <Text variant="body" color={t.colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
                  {c.preview}
                </Text>
                {c.unread > 0 ? (
                  <View style={{
                    minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5,
                    backgroundColor: t.colors.accent, alignItems: 'center', justifyContent: 'center', marginLeft: 8,
                  }}>
                    <Text variant="micro" color={t.colors.onAccent} style={{ fontSize: 10 }}>{c.unread}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: t.colors.hairline, marginLeft: 80 }} />
        </View>
      ))}
      {DEMO.length === 0 ? (
        <Box style={{ alignItems: 'center', marginTop: 80 }}>
          <Text variant="heading" color={t.colors.textSecondary}>No chats yet</Text>
          <Text variant="caption" color={t.colors.textTertiary} style={{ marginTop: 6 }}>
            Find someone in People to start.
          </Text>
        </Box>
      ) : null}
    </Screen>
  );
}
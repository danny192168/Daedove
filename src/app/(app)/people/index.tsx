import React, { useState } from 'react';
import { View, TextInput } from 'react-native';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Box } from '@/ui/Box';
import { useTheme } from '@/design/theme';
import { Avatar } from '@/ui/Avatar';

const PEOPLE = [
  { handle: 'mika', name: 'Mika Tanaka' },
  { handle: 'leo', name: 'Leo Ribeiro' },
  { handle: 'aisha', name: 'Aisha Bello' },
  { handle: 'noor', name: 'Noor Haddad' },
];

export default function People() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const filtered = PEOPLE.filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase()) || p.handle.includes(q.toLowerCase())
  );
  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 }}>
        <Text variant="display">People</Text>
        <View style={{
          marginTop: 12, height: 40, borderRadius: 6, backgroundColor: t.colors.surface,
          borderWidth: 1, borderColor: t.colors.hairline, paddingHorizontal: 12,
          flexDirection: 'row', alignItems: 'center',
        }}>
          <TextInput
            value={q} onChangeText={setQ} placeholder="Search by name or @handle"
            placeholderTextColor={t.colors.textTertiary}
            style={{ flex: 1, color: t.colors.text, fontFamily: 'InstrumentSans', fontSize: 15 }}
            autoCapitalize="none"
          />
        </View>
      </View>
      {filtered.map((p) => (
        <View key={p.handle} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 14 }}>
          <Avatar seed={p.handle} size={42} />
          <View style={{ flex: 1 }}>
            <Text variant="title">{p.name}</Text>
            <Text variant="caption" color={t.colors.textTertiary}>@{p.handle}</Text>
          </View>
          <View style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: t.colors.hairline }}>
            <Text variant="caption" color={t.colors.text}>Connect</Text>
          </View>
        </View>
      ))}
      {filtered.length === 0 ? (
        <Box style={{ alignItems: 'center', marginTop: 60 }}>
          <Text variant="caption" color={t.colors.textTertiary}>No one found.</Text>
        </Box>
      ) : null}
    </Screen>
  );
}
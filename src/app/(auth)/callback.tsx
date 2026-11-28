import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

// Fallback for OS-routed deep links. openAuthSessionAsync usually handles this in-app.
export default function Callback() {
  const params = useLocalSearchParams();
  const router = useRouter();
  useEffect(() => {
    (async () => {
      const code = (params.code as string) ?? null;
      if (code) await supabase.auth.exchangeCodeForSession(code);
      router.replace('/');
    })();
  }, [params.code]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
}
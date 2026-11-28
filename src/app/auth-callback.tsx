import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

// Expo Go hands the OAuth redirect to the app as an OS deep link in addition to
// returning it from `openAuthSessionAsync`. `signInWithGoogle` normally redeems
// the code before this screen mounts, so this route exists mainly so that the
// second delivery has somewhere to land instead of hitting "Unmatched Route".
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session && code) {
        // Best effort only: the in-app flow may have redeemed this code already.
        await supabase.auth.exchangeCodeForSession(code).catch(() => {});
      }
      router.replace('/');
    })();
  }, [code, router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
}

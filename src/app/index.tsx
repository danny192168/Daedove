import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { getMyProfile, isProfileComplete } from '@/lib/profile';
import { useTheme } from '@/design/theme';
import { DoveMark } from '@/ui/EmptyState';

export default function Index() {
  const t = useTheme();
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = !!data.session;
      setHasSession(session);
      if (session) {
        try {
          const p = await getMyProfile();
          setProfileComplete(isProfileComplete(p));
        } catch {
          setProfileComplete(false);
        }
      }
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, s) => {
      setHasSession(!!s);
      if (s) {
        try {
          const p = await getMyProfile();
          setProfileComplete(isProfileComplete(p));
        } catch {
          setProfileComplete(false);
        }
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: t.colors.bg,
        }}
      >
        <DoveMark size={32} />
        <ActivityIndicator color={t.colors.accent} style={{ marginTop: 20 }} />
      </View>
    );
  }
  if (!hasSession) return <Redirect href="/(auth)/sign-in" />;
  if (!profileComplete) return <Redirect href="/(auth)/onboarding" />;
  return <Redirect href="/(app)/chats" />;
}

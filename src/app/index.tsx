import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { getMyProfile, isProfileComplete } from '@/lib/profile';

export default function Index() {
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
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!hasSession) return <Redirect href="/(auth)/sign-in" />;
  if (!profileComplete) return <Redirect href="/(auth)/onboarding" />;
  return <Redirect href="/(app)/chats" />;
}

import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

/**
 * Landing route for the OAuth redirect.
 *
 * On a phone the redirect arrives twice — once as the return value of
 * `openAuthSessionAsync`, once as an OS deep link — and `signInWithGoogle`
 * normally redeems the code before this screen mounts. In a browser the SDK
 * reads the code off the URL itself (`detectSessionInUrl`), but that exchange
 * is asynchronous and can finish after this route paints, so the screen waits
 * for the session instead of asking once and giving up. Whichever delivery
 * arrives second must not fail on an already-redeemed code.
 */
export default function AuthCallback() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const router = useRouter();

  useEffect(() => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      router.replace('/');
    };

    // The browser path settles here: the SDK redeems the code and emits the
    // session a moment after the page loads.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish();
    });

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        finish();
        return;
      }
      if (code) {
        // Best effort only: the in-app flow may have redeemed this code already.
        await supabase.auth.exchangeCodeForSession(code).catch(() => {});
        const after = await supabase.auth.getSession();
        if (after.data.session) {
          finish();
          return;
        }
      }
      // Never hang on this screen: index decides what an empty session means.
      timer = setTimeout(finish, 3000);
    })();

    return () => {
      if (timer) clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, [code, router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
}

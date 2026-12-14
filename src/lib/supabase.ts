import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { sessionStorage } from './storage';
import { env } from './env';

export const supabase = createClient(env.supabaseUrl, env.supabaseKey, {
  auth: {
    // Keychain/keystore on a phone, localStorage in a browser — see storage.ts.
    storage: sessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    // In a browser the OAuth code arrives in the page URL after a full
    // navigation, so the SDK has to read it itself. On a phone the redirect is
    // handed to us explicitly by the auth session, so it must not.
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

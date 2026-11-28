import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

// Expo Go does not register our custom scheme, so a `daedove://` redirect can
// never hand control back to the app. `Constants.linkingUri` is the one value
// that is correct in every environment (`exp://host:port/--/` in Expo Go,
// `daedove:///` in a development/standalone build), so derive from it instead
// of trusting `executionEnvironment` / `appOwnership`, which misreport.
function resolveRedirectUri() {
  const linkingUri = Constants.linkingUri ?? '';
  if (linkingUri.startsWith('exp://') || linkingUri.startsWith('exps://')) {
    return `${linkingUri.replace(/\/+$/, '')}/auth-callback`;
  }
  return AuthSession.makeRedirectUri({ scheme: 'daedove', path: 'auth-callback' });
}

export const redirectUri = resolveRedirectUri();

export async function signInWithGoogle() {
  console.log('[AUTH] redirectUri =', redirectUri);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: redirectUri, skipBrowserRedirect: true },
  });
  console.log('[AUTH] signInWithOAuth error =', error?.message);
  console.log('[AUTH] signInWithOAuth url =', data?.url);
  if (error) throw error;
  if (!data?.url) throw new Error('No auth URL returned');

  console.log('[AUTH] opening browser...');
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri) as { type: string; url?: string };
  console.log('[AUTH] openAuthSessionAsync result.type =', result.type);
  console.log('[AUTH] openAuthSessionAsync result.url =', result.url);
  if (result.type === 'dismiss' || result.type === 'cancel') {
    throw new Error('Sign-in was closed before finishing. If the browser got stuck, the redirect URL is not allowlisted in Supabase.');
  }
  if (result.type !== 'success' || !result.url) {
    throw new Error(`Sign-in failed (${result.type})`);
  }

  const url = new URL(result.url);
  const errParam = url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (errParam) throw new Error(errParam);

  const code = url.searchParams.get('code');
  console.log('[AUTH] code present =', !!code);
  if (code) {
    const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
    console.log('[AUTH] exchangeCodeForSession error =', exErr?.message);
    if (exErr) throw exErr;
    return;
  }

  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const access_token = hash.get('access_token');
  const refresh_token = hash.get('refresh_token');
  console.log('[AUTH] tokens present =', !!access_token, !!refresh_token);
  if (access_token && refresh_token) {
    const { error: sErr } = await supabase.auth.setSession({ access_token, refresh_token });
    console.log('[AUTH] setSession error =', sErr?.message);
    if (sErr) throw sErr;
    return;
  }
  throw new Error('No authorization code or tokens in redirect');
}

export async function signOut() {
  await supabase.auth.signOut();
}
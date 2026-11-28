export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  // Publishable key is the new standard (anon JWT is legacy, retires 2027).
  supabaseKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    '',
  tenorKey: process.env.EXPO_PUBLIC_TENOR_KEY ?? '',
  geminiKey: process.env.EXPO_PUBLIC_GEMINI_KEY ?? '',
};

export function assertEnv() {
  if (!env.supabaseUrl || !env.supabaseKey) {
    throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL / key. See .env.example.');
  }
}
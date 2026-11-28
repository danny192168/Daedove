export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  // Publishable key is the new standard (anon JWT is legacy, retires 2027).
  supabaseKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    '',
  // GIPHY's Tenor-compatible API uses the same `key` param; Tenor stopped onboarding in 2026.
  gifKey: process.env.EXPO_PUBLIC_GIF_KEY ?? '',
  geminiKey: process.env.EXPO_PUBLIC_GEMINI_KEY ?? '',
  // Public by design — uploads are signed server-side; the secret never ships in the app.
  cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? 'dxbpb73i3',
};

export function assertEnv() {
  if (!env.supabaseUrl || !env.supabaseKey) {
    throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL / key. See .env.example.');
  }
}
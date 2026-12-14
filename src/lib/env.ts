export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  // Publishable key is the new standard (anon JWT is legacy, retires 2027).
  supabaseKey:
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    '',
  // Public cloud name only. API secret lives in Supabase Edge Function secrets.
  cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? 'dxbpb73i3',
  // Browser push needs the public half of a VAPID pair. Empty means the web
  // build simply offers no notifications instead of failing to subscribe.
  vapidPublicKey: process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY ?? '',
};

export function assertEnv() {
  if (!env.supabaseUrl || !env.supabaseKey) {
    throw new Error('errors.envMissing');
  }
}
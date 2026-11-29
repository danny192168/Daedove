import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Screen } from '@/ui/Screen';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { Avatar } from '@/ui/Avatar';
import { Field } from '@/ui/Field';
import { Pressable } from '@/ui/Pressable';
import { useTheme } from '@/design/theme';
import {
  getMyProfile, updateMyProfile, validateHandle, isHandleAvailable,
  uploadAvatar, isProfileComplete, type Profile,
} from '@/lib/profile';

const SHUFFLE_SEEDS = ['pigeon', 'dove', 'sparrow', 'finch', 'wren', 'lark', 'swift', 'tern'];

export default function Onboarding() {
  const t = useTheme();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarSeed, setAvatarSeed] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const p = await getMyProfile();
        setProfile(p);
        if (p) {
          setHandle(p.handle.startsWith('user_') ? '' : p.handle);
          setDisplayName(p.display_name === 'New user' ? '' : p.display_name);
          setBio(p.bio ?? '');
          setAvatarSeed(p.avatar_seed);
          setAvatarUrl(p.avatar_url);
        }
      } catch (e: any) {
        setError(e?.message ?? 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Debounced handle availability check
  useEffect(() => {
    if (!handle) { void Promise.resolve().then(() => setHandleStatus('idle')); return; }
    const vErr = validateHandle(handle);
    if (vErr) { void Promise.resolve().then(() => setHandleStatus('invalid')); return; }
    void Promise.resolve().then(() => setHandleStatus('checking'));
    const timer = setTimeout(async () => {
      try {
        const ok = await isHandleAvailable(handle, profile?.id);
        setHandleStatus(ok ? 'ok' : 'taken');
      } catch {
        setHandleStatus('idle');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [handle, profile?.id]);

  function shuffleAvatar() {
    const seed = SHUFFLE_SEEDS[Math.floor(Math.random() * SHUFFLE_SEEDS.length)] + '-' + Math.random().toString(36).slice(2, 8);
    setAvatarSeed(seed);
    setAvatarUrl(null);
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to upload an avatar.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (res.canceled || !res.assets?.[0]) return;
    try {
      setSubmitting(true);
      const url = await uploadAvatar(res.assets[0].uri);
      setAvatarUrl(url);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Try again');
    } finally {
      setSubmitting(false);
    }
  }

  async function submit() {
    setError(null);
    const vErr = validateHandle(handle);
    if (vErr) { setError(vErr); return; }
    if (handleStatus !== 'ok' && handleStatus !== 'idle') {
      const unchanged = profile && handle === profile.handle;
      if (!unchanged) { setError('Pick an available handle.'); return; }
    }
    if (!displayName.trim()) { setError('Display name is required.'); return; }
    setSubmitting(true);
    try {
      const wasComplete = isProfileComplete(profile);
      await updateMyProfile({
        handle,
        display_name: displayName.trim(),
        bio: bio.trim() || null,
        avatar_seed: avatarSeed || profile?.avatar_seed || '',
        avatar_style: avatarUrl ? 'upload' : 'cats',
        avatar_url: avatarUrl,
      });
      router.replace(wasComplete ? '/(app)/settings' : '/(app)/chats');
    } catch (e: any) {
      setError(e?.message ?? 'Failed to save profile');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={t.colors.accent} />
        </View>
      </Screen>
    );
  }

  const previewSeed = avatarUrl ? (avatarSeed || 'seed') : (avatarSeed || profile?.avatar_seed || 'seed');
  const previewUrl = avatarUrl || null;
  const editing = isProfileComplete(profile);

  return (
    <Screen scroll>
      <View style={{ paddingTop: 12, paddingBottom: 32 }}>
        <Text
          variant="micro"
          color={t.colors.textTertiary}
          style={{ textTransform: 'uppercase', letterSpacing: 1.4 }}
        >
          {editing ? 'Your profile' : 'First flight'}
        </Text>
        <Text variant="display" style={{ marginTop: 6 }}>
          {editing ? 'Make it yours' : 'Set up your profile'}
        </Text>
        <Text variant="body" color={t.colors.textSecondary} style={{ marginTop: 6 }}>
          A handle, a name, and a face. You can change all of it later.
        </Text>

        {/* Avatar */}
        <View
          style={{
            marginTop: 28,
            alignItems: 'center',
            paddingVertical: 22,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.colors.hairline,
            backgroundColor: t.colors.surface,
          }}
        >
          <Avatar seed={previewSeed} url={previewUrl} name={displayName} size={96} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <Pressable
              onPress={shuffleAvatar}
              accessibilityRole="button"
              accessibilityLabel="Shuffle cat avatar"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 38,
                paddingHorizontal: 12,
                borderRadius: 6,
                borderWidth: 1,
                borderColor: t.colors.hairline,
              }}
            >
              <MaterialIcons name="casino" size={17} color={t.colors.accent} />
              <Text variant="caption" color={t.colors.accent}>Shuffle cat</Text>
            </Pressable>
            <Pressable
              onPress={pickPhoto}
              accessibilityRole="button"
              accessibilityLabel="Upload a photo avatar"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 38,
                paddingHorizontal: 12,
                borderRadius: 6,
                borderWidth: 1,
                borderColor: t.colors.hairline,
              }}
            >
              <MaterialIcons name="photo-camera" size={17} color={t.colors.accent} />
              <Text variant="caption" color={t.colors.accent}>Upload photo</Text>
            </Pressable>
          </View>
          {avatarUrl ? (
            <Pressable onPress={() => setAvatarUrl(null)} style={{ marginTop: 12, padding: 6 }}>
              <Text variant="micro" color={t.colors.textTertiary}>Use a cat instead</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={{ marginTop: 22, gap: 18 }}>
          <Field
            label="Handle"
            icon="alternate-email"
            value={handle}
            onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="your_handle"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            helper="3–20 chars: lowercase letters, numbers, underscores."
            error={
              handleStatus === 'taken' ? 'That handle is already taken.'
                : handleStatus === 'invalid' ? 'Handle must be 3–20 lowercase letters, numbers or underscores.'
                  : null
            }
            trailing={
              handleStatus === 'checking' ? (
                <ActivityIndicator size="small" color={t.colors.textTertiary} />
              ) : handleStatus === 'ok' ? (
                <MaterialIcons name="check-circle" size={18} color={t.colors.success} />
              ) : null
            }
          />

          <Field
            label="Display name"
            icon="badge"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
            maxLength={40}
          />

          <Field
            label="Bio"
            icon="notes"
            value={bio}
            onChangeText={setBio}
            placeholder="A short line about you (optional)"
            maxLength={160}
            multiline
            helper={`${bio.length}/160`}
            style={{ minHeight: 64, textAlignVertical: 'top' }}
          />
        </View>

        {error ? (
          <Text variant="caption" color={t.colors.danger} style={{ marginTop: 16, textAlign: 'center' }}>
            {error}
          </Text>
        ) : null}

        <View style={{ marginTop: 26 }}>
          <Button
            label={editing ? 'Save profile' : 'Continue'}
            icon={editing ? 'check' : 'arrow-forward'}
            onPress={submit}
            loading={submitting}
            full
          />
        </View>

        {editing ? (
          <View style={{ marginTop: 12 }}>
            <Button label="Cancel" variant="ghost" full onPress={() => router.back()} />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

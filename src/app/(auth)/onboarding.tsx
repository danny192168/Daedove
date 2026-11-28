import React, { useEffect, useState } from 'react';
import { View, TextInput, Pressable, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Screen } from '@/ui/Screen';
import { Box } from '@/ui/Box';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { Avatar, dicebearUrl } from '@/ui/Avatar';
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

  async function shuffleAvatar() {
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
      // allow idle only if handle unchanged from profile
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
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  const previewSeed = avatarUrl ? (avatarSeed || 'seed') : (avatarSeed || profile?.avatar_seed || 'seed');
  const previewUrl = avatarUrl || null;

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Text variant="display" style={{ marginBottom: 8 }}>Set up your profile</Text>
        <Text variant="body" color={t.colors.textSecondary} style={{ marginBottom: 24 }}>
          Pick a handle and an avatar. You can change these later.
        </Text>

        {/* Avatar picker */}
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Avatar seed={previewSeed} url={previewUrl} size={88} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <Pressable onPress={shuffleAvatar} style={{ paddingVertical: 8, paddingHorizontal: 14 }}>
              <Text variant="caption" color={t.colors.accent}>Shuffle cat</Text>
            </Pressable>
            <Pressable onPress={pickPhoto} style={{ paddingVertical: 8, paddingHorizontal: 14 }}>
              <Text variant="caption" color={t.colors.accent}>Upload photo</Text>
            </Pressable>
          </View>
          {avatarUrl ? (
            <Pressable onPress={() => { setAvatarUrl(null); }} style={{ marginTop: 4 }}>
              <Text variant="micro" color={t.colors.textTertiary}>Use cat instead</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Handle */}
        <Text variant="caption" color={t.colors.textSecondary} style={{ marginBottom: 6 }}>Handle</Text>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          borderWidth: 1, borderColor: t.colors.hairline, borderRadius: 6,
          paddingHorizontal: 12, height: 44, backgroundColor: t.colors.surface,
        }}>
          <Text variant="body" color={t.colors.textTertiary}>@</Text>
          <TextInput
            value={handle}
            onChangeText={(v) => setHandle(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
            placeholder="your_handle"
            placeholderTextColor={t.colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            style={{ flex: 1, marginLeft: 4, color: t.colors.text, fontSize: 15, fontFamily: 'InstrumentSans' }}
          />
          {handleStatus === 'checking' ? <ActivityIndicator size="small" /> : null}
          {handleStatus === 'ok' ? <Text variant="caption" color={t.colors.success}>✓</Text> : null}
          {handleStatus === 'taken' ? <Text variant="caption" color={t.colors.danger}>taken</Text> : null}
          {handleStatus === 'invalid' ? <Text variant="caption" color={t.colors.danger}>invalid</Text> : null}
        </View>
        <Text variant="micro" color={t.colors.textTertiary} style={{ marginTop: 4, marginBottom: 16 }}>
          3–20 chars: lowercase letters, numbers, underscores. Unique.
        </Text>

        {/* Display name */}
        <Text variant="caption" color={t.colors.textSecondary} style={{ marginBottom: 6 }}>Display name</Text>
        <TextInput
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Your name"
          placeholderTextColor={t.colors.textTertiary}
          maxLength={40}
          style={{
            borderWidth: 1, borderColor: t.colors.hairline, borderRadius: 6,
            paddingHorizontal: 12, height: 44, backgroundColor: t.colors.surface,
            color: t.colors.text, fontSize: 15, fontFamily: 'InstrumentSans', marginBottom: 16,
          }}
        />

        {/* Bio */}
        <Text variant="caption" color={t.colors.textSecondary} style={{ marginBottom: 6 }}>Bio (optional)</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="A short line about you"
          placeholderTextColor={t.colors.textTertiary}
          maxLength={160}
          multiline
          style={{
            borderWidth: 1, borderColor: t.colors.hairline, borderRadius: 6,
            paddingHorizontal: 12, paddingVertical: 10, minHeight: 60,
            backgroundColor: t.colors.surface, color: t.colors.text,
            fontSize: 15, fontFamily: 'InstrumentSans', marginBottom: 24,
            textAlignVertical: 'top',
          }}
        />

        {error ? (
          <Text variant="caption" color={t.colors.danger} style={{ marginBottom: 12, textAlign: 'center' }}>
            {error}
          </Text>
        ) : null}

        <Button label="Continue" onPress={submit} loading={submitting} full />
      </View>
    </Screen>
  );
}

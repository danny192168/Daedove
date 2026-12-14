import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { env } from './env';
import type { Message } from './chat';

export type PickedMedia = {
  uri: string;
  type: 'image' | 'video';
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number;
  width: number;
  height: number;
  duration?: number | null;
};

export type GifResult = {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  width: number;
  height: number;
};

type Signature = {
  timestamp: number;
  signature: string;
  public_id: string;
  api_key: string;
  cloud_name: string;
};

type CloudinaryResult = {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
  format?: string;
  error?: { message?: string };
};

const MAX_IMAGE_EDGE = 1600;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export async function pickMedia(preferred?: 'image' | 'video'): Promise<PickedMedia | null> {
  // In a browser the photo library is a file picker: there is no permission to
  // request, and the web implementation always reports granted anyway.
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) throw new Error('errors.permissionPhotoLibrary');
  }

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: preferred === 'image' ? ['images'] : preferred === 'video' ? ['videos'] : ['images', 'videos'],
    quality: 0.8,
    videoMaxDuration: 60,
  });
  if (res.canceled) return null;
  const asset = res.assets?.[0];
  if (!asset) return null;
  if (asset.type !== 'image' && asset.type !== 'video') {
    throw new Error('errors.unsupportedFileType');
  }
  if (asset.type === 'video' && (asset.fileSize ?? 0) > MAX_VIDEO_BYTES) {
    throw new Error('errors.videoTooLarge');
  }

  return {
    uri: asset.uri,
    type: asset.type,
    mimeType: asset.mimeType,
    fileName: asset.fileName,
    fileSize: asset.fileSize,
    width: asset.width,
    height: asset.height,
    duration: asset.duration,
  };
}

async function compressImage(media: PickedMedia): Promise<PickedMedia> {
  if (media.type !== 'image') return media;
  // Downsample on decode so large camera photos never occupy full resolution in memory.
  const context = ImageManipulator.manipulate(media.uri, {
    maxWidth: MAX_IMAGE_EDGE,
    maxHeight: MAX_IMAGE_EDGE,
  });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.75,
    format: SaveFormat.JPEG,
  });
  return { ...media, uri: saved.uri, mimeType: 'image/jpeg', width: saved.width, height: saved.height };
}

async function requestSignature(mediaType: 'image' | 'video'): Promise<Signature> {
  const { data, error } = await supabase.functions.invoke('sign-upload', {
    body: { mediaType },
  });
  if (error) throw new Error(error.message || 'errors.uploadSignatureFailed');
  if (!data?.signature) throw new Error('errors.uploadSignatureEmpty');
  return data as Signature;
}

async function uploadToCloudinary(media: PickedMedia, signal?: AbortSignal): Promise<CloudinaryResult> {
  const sig = await requestSignature(media.type);
  const cloudName = sig.cloud_name || env.cloudinaryCloudName;
  const body = new FormData();
  const fileName = media.fileName || `chat.${media.type === 'image' ? 'jpg' : 'mp4'}`;
  if (Platform.OS === 'web') {
    // The browser picker and the canvas compressor both hand back a `blob:`
    // URL, and expo-file-system has no web build — so read the bytes the
    // browser already holds instead of wrapping the URL in a File.
    const blob = await (await fetch(media.uri)).blob();
    body.append('file', blob, fileName);
  } else {
    // Expo SDK 58 fetch requires a Blob/File part — the old RN { uri } object is rejected.
    body.append('file', new File(media.uri), fileName);
  }
  body.append('api_key', sig.api_key);
  body.append('timestamp', String(sig.timestamp));
  body.append('public_id', sig.public_id);
  body.append('signature', sig.signature);

  const res = await expoFetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${media.type}/upload`,
    { method: 'POST', body, signal }
  );
  const result = (await res.json()) as CloudinaryResult;
  if (!res.ok || !result.secure_url) {
    throw new Error(result.error?.message || `Upload failed (${res.status})`);
  }
  return result;
}

export async function sendPickedMedia(
  convId: string,
  media: PickedMedia,
  opts?: { onProgress?: (p: number) => void; signal?: AbortSignal },
): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');

  const tick = (p: number) => { opts?.onProgress?.(p); };

  // The canvas compressor is best-effort in a browser: if a codec it needs is
  // missing, sending the original beats failing the send.
  const prepared =
    Platform.OS === 'web' ? await compressImage(media).catch(() => media) : await compressImage(media);
  tick(25);
  if (opts?.signal?.aborted) throw new Error('aborted');

  const uploaded = await uploadToCloudinary(prepared, opts?.signal);
  tick(60);
  if (opts?.signal?.aborted) throw new Error('aborted');
  const cloudName = env.cloudinaryCloudName;

  const metadata = {
    provider: 'cloudinary',
    public_id: uploaded.public_id,
    url: uploaded.secure_url,
    // Cloudinary can render a video poster by requesting a .jpg of the first frame.
    thumbnail_url:
      prepared.type === 'video'
        ? `https://res.cloudinary.com/${cloudName}/video/upload/so_0/${uploaded.public_id}.jpg`
        : uploaded.secure_url,
    width: uploaded.width ?? prepared.width,
    height: uploaded.height ?? prepared.height,
    duration: uploaded.duration ?? prepared.duration ?? null,
    bytes: uploaded.bytes ?? prepared.fileSize ?? null,
    format: uploaded.format ?? null,
    mime: prepared.mimeType ?? null,
  };

  tick(90);
  if (opts?.signal?.aborted) throw new Error('aborted');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convId,
      sender_id: user.id,
      kind: prepared.type,
      body: null,
      metadata,
    })
    .select()
    .single();
  if (error) throw error;
  tick(100);
  return data as Message;
}

export async function searchGifs(query: string): Promise<GifResult[]> {
  const q = query.trim();
  if (!q) return [];

  const { data, error } = await supabase.functions.invoke('search-gifs', {
    body: { query: q },
  });
  if (error) throw new Error('errors.gifSearchFailed');
  const results = (data as { results?: GifResult[] } | null)?.results ?? [];
  return results.filter((g) => !!g.url);
}

export async function sendGifMessage(convId: string, gif: GifResult): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convId,
      sender_id: user.id,
      kind: 'gif',
      body: null,
      metadata: {
        provider: 'giphy',
        giphy_id: gif.id,
        title: gif.title,
        url: gif.url,
        preview_url: gif.previewUrl,
        width: gif.width,
        height: gif.height,
      },
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}

export function mediaUrl(m: Message): string | null {
  const meta = m.metadata ?? {};
  const url = meta.url ?? meta.secure_url;
  return typeof url === 'string' && url ? url : null;
}

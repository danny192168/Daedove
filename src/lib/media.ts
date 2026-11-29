import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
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
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Photo library permission is required.');

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: preferred === 'image' ? ['images'] : preferred === 'video' ? ['videos'] : ['images', 'videos'],
    quality: 0.8,
    videoMaxDuration: 60,
  });
  if (res.canceled) return null;
  const asset = res.assets?.[0];
  if (!asset) return null;
  if (asset.type !== 'image' && asset.type !== 'video') {
    throw new Error('That file type is not supported.');
  }
  if (asset.type === 'video' && (asset.fileSize ?? 0) > MAX_VIDEO_BYTES) {
    throw new Error('Videos must be under 50 MB.');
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
  if (error) throw new Error(error.message || 'Could not get an upload signature.');
  if (!data?.signature) throw new Error('Upload signature was empty.');
  return data as Signature;
}

async function uploadToCloudinary(media: PickedMedia): Promise<CloudinaryResult> {
  const sig = await requestSignature(media.type);
  const cloudName = sig.cloud_name || env.cloudinaryCloudName;
  const body = new FormData();
  // Expo SDK 58 fetch requires a Blob/File part — the old RN { uri } object is rejected.
  const file = new File(media.uri);
  body.append(
    'file',
    file,
    media.fileName || `chat.${media.type === 'image' ? 'jpg' : 'mp4'}`
  );
  body.append('api_key', sig.api_key);
  body.append('timestamp', String(sig.timestamp));
  body.append('public_id', sig.public_id);
  body.append('signature', sig.signature);

  const res = await expoFetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${media.type}/upload`,
    { method: 'POST', body }
  );
  const result = (await res.json()) as CloudinaryResult;
  if (!res.ok || !result.secure_url) {
    throw new Error(result.error?.message || `Upload failed (${res.status})`);
  }
  return result;
}

export async function sendPickedMedia(convId: string, media: PickedMedia): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');

  const prepared = await compressImage(media);
  const uploaded = await uploadToCloudinary(prepared);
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
  return data as Message;
}

export async function searchGifs(query: string): Promise<GifResult[]> {
  if (!env.gifKey) throw new Error('Add EXPO_PUBLIC_GIF_KEY to .env.local to enable GIFs.');
  const q = query.trim();
  if (!q) return [];
  // GIPHY exposes a Tenor-compatible /v2/search, so the response shape stays the same.
  const url = `https://api.giphy.com/v2/search?q=${encodeURIComponent(q)}&key=${encodeURIComponent(
    env.gifKey
  )}&client_key=daedove&limit=16&media_filter=gif,tinygif`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('GIF search failed. Try again.');
  const json = await res.json();
  return (json.results ?? []).map((r: any) => {
    const gif = r.media_formats?.gif ?? r.media_formats?.tinygif;
    const tiny = r.media_formats?.tinygif ?? gif;
    return {
      id: r.id ?? gif?.url,
      title: r.title ?? 'GIF',
      url: gif?.url,
      previewUrl: tiny?.url,
      width: gif?.dimensions?.[0] ?? tiny?.dimensions?.[0] ?? 240,
      height: gif?.dimensions?.[1] ?? tiny?.dimensions?.[1] ?? 200,
    } as GifResult;
  }).filter((g: GifResult) => !!g.url);
}

export async function sendGifMessage(convId: string, gif: GifResult): Promise<Message> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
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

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
export const MAX_BATCH_MEDIA = 4;

export async function pickMediaBatch(
  preferred: 'image' | 'video' | undefined,
  limit = MAX_BATCH_MEDIA
): Promise<PickedMedia[]> {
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
    allowsMultipleSelection: true,
    selectionLimit: Math.max(1, limit),
  });
  if (res.canceled) return [];

  const out: PickedMedia[] = [];
  for (const asset of (res.assets ?? []).slice(0, limit)) {
    if (asset.type !== 'image' && asset.type !== 'video') {
      throw new Error('errors.unsupportedFileType');
    }
    if (asset.type === 'video' && (asset.fileSize ?? 0) > MAX_VIDEO_BYTES) {
      throw new Error('errors.videoTooLarge');
    }
    out.push({
      uri: asset.uri,
      type: asset.type,
      mimeType: asset.mimeType,
      fileName: asset.fileName,
      fileSize: asset.fileSize,
      width: asset.width,
      height: asset.height,
      duration: asset.duration,
    });
  }
  return out;
}

export async function pickMedia(preferred?: 'image' | 'video'): Promise<PickedMedia | null> {
  const [first] = await pickMediaBatch(preferred, 1);
  return first ?? null;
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

type UploadStage = 'preparing' | 'uploading' | 'sending';

export type UploadedMedia = {
  type: 'image' | 'video';
  metadata: {
    provider: 'cloudinary';
    public_id: string;
    url: string;
    thumbnail_url: string;
    width: number;
    height: number;
    duration: number | null;
    bytes: number | null;
    format: string | null;
    mime: string | null;
  };
};

type UploadOptions = {
  onStage?: (stage: UploadStage) => void;
  /** Real byte progress of the network upload, 0–100. */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
};

function uploadToCloudinary(
  media: PickedMedia,
  sig: Signature,
  opts: UploadOptions
): Promise<CloudinaryResult> {
  return new Promise((resolve, reject) => {
    const cloudName = sig.cloud_name || env.cloudinaryCloudName;
    const fileName = media.fileName || `chat.${media.type === 'image' ? 'jpg' : 'mp4'}`;
    const mime = media.mimeType || (media.type === 'image' ? 'image/jpeg' : 'video/mp4');
    const xhr = new XMLHttpRequest();
    let settled = false;
    let blobPromise: Promise<Blob> | null = null;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      opts.signal?.removeEventListener('abort', onAbort);
      fn();
    };
    const onAbort = () => {
      xhr.abort();
      finish(() => reject(new Error('aborted')));
    };

    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/${media.type}/upload`);
    xhr.timeout = 10 * 60 * 1000;
    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          opts.onProgress?.(Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100))));
        }
      };
    }
    xhr.onload = () => {
      let result = {} as CloudinaryResult;
      try {
        result = JSON.parse(xhr.responseText || '{}') as CloudinaryResult;
      } catch {
        // handled below as an invalid response
      }
      if (xhr.status >= 200 && xhr.status < 300 && result.secure_url) {
        opts.onProgress?.(100);
        finish(() => resolve(result));
      } else {
        finish(() => reject(new Error(result.error?.message || `Upload failed (${xhr.status})`)));
      }
    };
    xhr.onerror = () => finish(() => reject(new Error('Network request failed')));
    xhr.ontimeout = () => finish(() => reject(new Error('Upload timed out')));
    xhr.onabort = () => finish(() => reject(new Error('aborted')));

    if (opts.signal?.aborted) {
      finish(() => reject(new Error('aborted')));
      return;
    }
    opts.signal?.addEventListener('abort', onAbort, { once: true });

    if (Platform.OS === 'web') {
      // The browser picker and the canvas compressor both hand back a `blob:`
      // URL, so send the bytes the browser already holds. XMLHttpRequest is
      // used instead of fetch because only XHR exposes upload progress.
      blobPromise = fetch(media.uri).then((r) => r.blob());
      blobPromise.then((blob) => {
        if (settled) return;
        const body = new FormData();
        body.append('file', blob, fileName);
        body.append('api_key', sig.api_key);
        body.append('timestamp', String(sig.timestamp));
        body.append('public_id', sig.public_id);
        body.append('signature', sig.signature);
        xhr.send(body);
      }).catch((e) => finish(() => reject(e)));
    } else {
      const body = new FormData();
      // React Native's FormData understands this file descriptor and streams
      // the file without loading a 50 MB video into JS memory.
      body.append('file', { uri: media.uri, name: fileName, type: mime } as unknown as Blob);
      body.append('api_key', sig.api_key);
      body.append('timestamp', String(sig.timestamp));
      body.append('public_id', sig.public_id);
      body.append('signature', sig.signature);
      xhr.send(body);
    }
  });
}

/**
 * Compress (images only) and upload one picked file. Progress values are real
 * network bytes from XHR; compression is reported as an indeterminate stage.
 */
export async function uploadMedia(media: PickedMedia, opts: UploadOptions = {}): Promise<UploadedMedia> {
  opts.onStage?.('preparing');
  const prepared =
    Platform.OS === 'web' ? await compressImage(media).catch(() => media) : await compressImage(media);
  if (opts.signal?.aborted) throw new Error('aborted');

  opts.onStage?.('uploading');
  opts.onProgress?.(0);
  const sig = await requestSignature(prepared.type);
  if (opts.signal?.aborted) throw new Error('aborted');
  const uploaded = await uploadToCloudinary(prepared, sig, opts);
  const cloudName = sig.cloud_name || env.cloudinaryCloudName;

  return {
    type: prepared.type,
    metadata: {
      provider: 'cloudinary',
      public_id: uploaded.public_id,
      url: uploaded.secure_url,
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
    },
  };
}

/** Insert one media message, or a single album message for 2–4 uploaded items. */
export async function sendMediaMessage(
  convId: string,
  items: UploadedMedia[],
  opts: { body?: string | null; replyToId?: string | null } = {}
): Promise<Message> {
  if (!items.length) throw new Error('errors.unsupportedFileType');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('errors.notSignedIn');

  const row = items.length === 1
    ? {
        kind: items[0].type,
        body: opts.body ?? null,
        metadata: items[0].metadata,
      }
    : {
        kind: 'album',
        body: opts.body ?? null,
        metadata: {
          items: items.map((item) => ({ ...item.metadata, type: item.type })),
        },
      };

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: convId,
      sender_id: user.id,
      reply_to_id: opts.replyToId ?? null,
      ...row,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Message;
}

/** Kept for any single-media caller: uploads one file then posts it. */
export async function sendPickedMedia(
  convId: string,
  media: PickedMedia,
  opts?: { onProgress?: (p: number) => void; signal?: AbortSignal },
): Promise<Message> {
  const uploaded = await uploadMedia(media, {
    signal: opts?.signal,
    onProgress: opts?.onProgress,
  });
  return sendMediaMessage(convId, [uploaded]);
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

export type MessageMediaItem = {
  url: string;
  kind: 'image' | 'video' | 'gif';
  poster: string | null;
  duration: number | null;
};

/**
 * Every playable/viewable item in a message. Albums return their grid items in
 * order; a normal image/video/GIF returns one item. Used by both the bubble and
 * the full-screen gallery so their indices can never disagree.
 */
export function messageMediaItems(m: Message): MessageMediaItem[] {
  if (m.kind === 'album') {
    const items = Array.isArray(m.metadata?.items) ? m.metadata.items : [];
    const out: MessageMediaItem[] = [];
    for (const item of items) {
      const url = item?.url ?? item?.secure_url;
      if (typeof url !== 'string' || !url) continue;
      const isVideo = item?.type === 'video';
      out.push({
        url,
        kind: isVideo ? 'video' : 'image',
        poster: isVideo ? (item?.thumbnail_url ?? null) : null,
        duration: item?.duration ?? null,
      });
    }
    return out;
  }
  if (m.kind !== 'image' && m.kind !== 'video' && m.kind !== 'gif') return [];
  const url = mediaUrl(m);
  if (!url) return [];
  return [{
    url,
    kind: m.kind,
    poster: m.kind === 'video' ? (m.metadata?.thumbnail_url ?? null) : null,
    duration: m.metadata?.duration ?? null,
  }];
}

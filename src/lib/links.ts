import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export type TextPart = { type: 'text'; value: string } | { type: 'url'; value: string; href: string };

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"']+/gi;

function trimTrailing(raw: string): { value: string; trailing: string } {
  let value = raw;
  let trailing = '';
  while (value.length) {
    const last = value[value.length - 1];
    const opens = (value.match(/\(/g) ?? []).length;
    const closes = (value.match(/\)/g) ?? []).length;
    if (/[.,;:!?]/.test(last) || (last === ')' && closes > opens) || (last === ']' && (value.match(/\[/g)?.length ?? 0) < closes)) {
      trailing = last + trailing;
      value = value.slice(0, -1);
    } else {
      break;
    }
  }
  return { value, trailing };
}

/** Split message text into plain runs and clickable web links. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  URL_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = URL_RE.exec(text))) {
    const { value, trailing } = trimTrailing(match[0]);
    if (!value || value === 'www.' || value === 'http://' || value === 'https://') continue;
    if (match.index > last) parts.push({ type: 'text', value: text.slice(last, match.index) });
    const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    parts.push({ type: 'url', value, href });
    if (trailing) parts.push({ type: 'text', value: trailing });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) });
  return parts.length ? parts : [{ type: 'text', value: text }];
}

export function firstUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  for (const part of splitLinks(text)) {
    if (part.type === 'url') return part.href;
  }
  return null;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

/** Open links outside the app (browser tab on web, in-app browser sheet on phones). */
export async function openExternal(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url)) return;
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  await WebBrowser.openBrowserAsync(url, { enableBarCollapsing: true });
}

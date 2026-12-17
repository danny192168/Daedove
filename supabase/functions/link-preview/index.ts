// @ts-nocheck — Deno Edge Function runtime, not part of the Expo TypeScript project.
// Fetch + cache Open Graph metadata for chat links. The client never contacts
// the linked site: this function validates every URL/DNS answer/redirect,
// caps response sizes, and copies the preview image into our storage bucket.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const CACHE_DAYS = 7;
const MAX_HTML_BYTES = 600 * 1024;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isPrivateIpv4(ip: string): boolean {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0)
  );
}

function isPrivateIp(ip: string): boolean {
  const value = ip.trim().toLowerCase();
  if (!value) return true;
  if (value.includes('.')) return isPrivateIpv4(value);
  if (value === '::' || value === '::1') return true;
  if (value.startsWith('::ffff:')) {
    const mapped = value.slice(7);
    if (mapped.includes('.')) return isPrivateIpv4(mapped);
    // `::ffff:7f00:1` is the same address as `::ffff:127.0.0.1`.
    const groups = mapped.split(':');
    if (groups.length === 2) {
      const hi = parseInt(groups[0], 16);
      const lo = parseInt(groups[1], 16);
      if (Number.isFinite(hi) && Number.isFinite(lo)) {
        return isPrivateIpv4(`${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`);
      }
    }
    return true;
  }
  if (value.startsWith('fc') || value.startsWith('fd')) return true;
  if (value.startsWith('fe8') || value.startsWith('fe9') || value.startsWith('fea') || value.startsWith('feb')) return true;
  if (value.startsWith('ff')) return true;
  return false;
}

async function resolvePublicHost(hostname: string): Promise<void> {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Blocked host');
  }
  if (host.includes(':') || /^[0-9.]+$/.test(host)) {
    if (isPrivateIp(host)) throw new Error('Blocked address');
    return;
  }
  const ips: string[] = [];
  for (const type of ['A', 'AAAA']) {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
      { headers: { Accept: 'application/dns-json' }, signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) throw new Error('DNS lookup failed');
    const data = await res.json();
    for (const answer of data?.Answer ?? []) {
      if ((answer.type === 1 || answer.type === 28) && typeof answer.data === 'string') {
        ips.push(answer.data);
      }
    }
  }
  if (!ips.length) throw new Error('Host did not resolve');
  if (ips.some((ip) => isPrivateIp(ip))) throw new Error('Blocked address');
}

async function validateUrl(input: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(input);
  } catch {
    throw new Error('Invalid URL');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('Unsupported URL scheme');
  if (u.username || u.password) throw new Error('Credentials in URL are not allowed');
  await resolvePublicHost(u.hostname);
  return u;
}

async function readLimited(res: Response, maxBytes: number): Promise<Uint8Array> {
  const length = Number(res.headers.get('content-length') ?? 0);
  if (length > maxBytes) throw new Error('Response too large');
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error('Response too large');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

async function safeFetch(start: URL, accept: string, maxBytes: number): Promise<{ res: Response; finalUrl: URL }> {
  let current = start;
  for (let hop = 0; hop <= 3; hop++) {
    const res = await fetch(current.href, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Accept: accept,
        'User-Agent': 'DaedoveLinkPreview/1.0 (+https://daedove.app)',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || hop === 3) throw new Error('Too many redirects');
      current = await validateUrl(new URL(location, current).href);
      continue;
    }
    if (!res.ok) throw new Error(`Upstream responded ${res.status}`);
    return { res, finalUrl: current };
  }
  throw new Error('Too many redirects');
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function clean(value: string | null | undefined, max: number): string | null {
  if (!value) return null;
  const next = decodeEntities(value);
  return next ? next.slice(0, max) : null;
}

function parseMetadata(html: string, finalUrl: URL) {
  const meta: Record<string, string> = {};
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const attrs: Record<string, string> = {};
    const re = /([a-zA-Z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(tag))) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
    const key = (attrs.property || attrs.name || '').toLowerCase();
    if (key && attrs.content) meta[key] = attrs.content;
  }
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? null;
  const title = clean(meta['og:title'] || meta['twitter:title'] || titleTag, 180);
  const description = clean(
    meta['og:description'] || meta['twitter:description'] || meta['description'],
    360
  );
  const siteName = clean(meta['og:site_name'] || meta['application-name'], 80);
  const imageRaw = meta['og:image:secure_url'] || meta['og:image'] || meta['twitter:image'] || null;
  let imageSource: string | null = null;
  if (imageRaw) {
    try {
      const resolved = new URL(imageRaw, finalUrl);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') imageSource = resolved.href;
    } catch {
      imageSource = null;
    }
  }
  return { title, description, site_name: siteName, image_source: imageSource };
}

async function cacheImage(originalImage: string, supabaseUrl: string, serviceKey: string): Promise<string | null> {
  if (!originalImage || !serviceKey) return null;
  try {
    const imageUrl = await validateUrl(originalImage);
    const { res } = await safeFetch(imageUrl, 'image/*', MAX_IMAGE_BYTES);
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!type.startsWith('image/')) return null;
    const bytes = await readLimited(res, MAX_IMAGE_BYTES);
    if (!bytes.byteLength) return null;
    const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : type === 'image/gif' ? 'gif' : 'jpg';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(originalImage));
    const key = Array.from(new Uint8Array(digest)).slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('') + '.' + ext;
    const upload = await fetch(`${supabaseUrl}/storage/v1/object/link-previews/${key}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': type,
        'x-upsert': 'true',
        'Cache-Control': 'public, max-age=31536000',
      },
      body: bytes,
    });
    if (!upload.ok) return null;
    return `${supabaseUrl}/storage/v1/object/public/link-previews/${key}`;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return json({ error: 'Missing bearer token' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!supabaseUrl || !anonKey) return json({ error: 'Supabase is not configured' }, 500);

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey },
  });
  if (!userRes.ok) return json({ error: 'Invalid session' }, 401);
  const user = await userRes.json();
  if (!user?.id) return json({ error: 'Invalid session' }, 401);

  const { url: rawUrl } = await req.json().catch(() => ({}));
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) return json({ error: 'url must be a string' }, 400);

  let url: URL;
  try {
    url = await validateUrl(rawUrl.trim());
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Invalid URL' }, 400);
  }
  const cacheKey = url.href;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const restHeaders = serviceKey
    ? { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' }
    : null;

  let stale: any = null;
  if (restHeaders) {
    try {
      const lookup = await fetch(
        `${supabaseUrl}/rest/v1/link_previews?url=eq.${encodeURIComponent(cacheKey)}&select=*&limit=1`,
        { headers: restHeaders }
      );
      if (lookup.ok) {
        const rows = await lookup.json();
        const row = rows?.[0];
        if (row) {
          stale = row;
          if (new Date(row.expires_at).getTime() > Date.now()) {
            return json({
              preview: {
                url: cacheKey,
                title: row.title,
                description: row.description,
                site_name: row.site_name,
                image_url: row.image_url,
              },
            });
          }
        }
      }
    } catch {
      // Cache lookup is best-effort; a live fetch can still succeed.
    }
  }

  try {
    const { res, finalUrl } = await safeFetch(url, 'text/html,application/xhtml+xml', MAX_HTML_BYTES);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      throw new Error('Not an HTML page');
    }
    const html = new TextDecoder('utf-8').decode(await readLimited(res, MAX_HTML_BYTES));
    const meta = parseMetadata(html, finalUrl);
    if (!meta.title && !meta.description && !meta.image_source) throw new Error('No preview metadata');

    const cachedImageUrl = meta.image_source
      ? await cacheImage(meta.image_source, supabaseUrl, serviceKey)
      : null;
    const preview = {
      url: cacheKey,
      title: meta.title,
      description: meta.description,
      site_name: meta.site_name,
      image_url: cachedImageUrl,
    };

    if (restHeaders) {
      const expiresAt = new Date(Date.now() + CACHE_DAYS * 24 * 60 * 60 * 1000).toISOString();
      await fetch(`${supabaseUrl}/rest/v1/link_previews?on_conflict=url`, {
        method: 'POST',
        headers: { ...restHeaders, Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          url: cacheKey,
          title: preview.title,
          description: preview.description,
          site_name: preview.site_name,
          image_url: preview.image_url,
          image_source: meta.image_source,
          fetched_at: new Date().toISOString(),
          expires_at: expiresAt,
        }),
      }).catch(() => {});
    }

    return json({ preview });
  } catch (error) {
    if (stale) {
      return json({
        preview: {
          url: cacheKey,
          title: stale.title,
          description: stale.description,
          site_name: stale.site_name,
          image_url: stale.image_url,
        },
      });
    }
    return json({ error: error instanceof Error ? error.message : 'Could not fetch preview' }, 502);
  }
});

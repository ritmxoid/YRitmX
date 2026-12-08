const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_REDIRECTS = 5;
const RADIO_META_CACHE_TTL_MS = 8000;
const RADIO_META_EMPTY_CACHE_TTL_MS = 2000;
const RADIO_META_MAX_BYTES = 256 * 1024;

interface CachedRadioMeta {
  expiresAt: number;
  title: string | null;
  artist: string | null;
  stationName: string | null;
}

const radioMetaCache = new Map<string, CachedRadioMeta>();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function decodeIcyBytes(bytes: Uint8Array): string {
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) {
    end -= 1;
  }
  const trimmed = end === bytes.length ? bytes : bytes.subarray(0, end);
  if (trimmed.length === 0) return '';

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(trimmed);
  } catch {
    try {
      return new TextDecoder('windows-1251').decode(trimmed);
    } catch {
      return new TextDecoder('utf-8').decode(trimmed);
    }
  }
}

function cleanRadioTextFragment(raw: string): string {
  return raw
    .replace(/\0/g, '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitRadioStreamTitle(
  rawStreamTitle: string,
  stationName: string | null
): { title: string | null; artist: string | null } {
  const cleaned = cleanRadioTextFragment(rawStreamTitle);
  if (
    !cleaned ||
    cleaned === '-' ||
    cleaned.length < 2 ||
    /^https?:\/\//i.test(cleaned) ||
    /^(?:unknown|no title|live stream|stream|ad|advert|commercial)$/i.test(cleaned)
  ) {
    return { title: null, artist: null };
  }

  if (stationName && cleaned.toLowerCase() === stationName.toLowerCase()) {
    return { title: null, artist: null };
  }

  const sepMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (sepMatch) {
    const rawArtist = sepMatch[1].trim();
    const rawSong = sepMatch[2].trim();
    if (
      rawArtist &&
      rawSong &&
      rawArtist !== '-' &&
      rawSong !== '-' &&
      !/^(?:unknown|advert|commercial)$/i.test(rawArtist)
    ) {
      return {
        title: rawSong.slice(0, 140),
        artist: rawArtist.slice(0, 100),
      };
    }
  }

  return {
    title: cleaned.slice(0, 140),
    artist: stationName ? stationName.slice(0, 100) : null,
  };
}

function extractStreamTitleFromIcyBlock(
  metaText: string,
  stationName: string | null
): { title: string | null; artist: string | null } {
  if (!metaText) return { title: null, artist: null };

  const fullMatch =
    metaText.match(/StreamTitle='([\s\S]*?)';(?=\s*[A-Za-z0-9_-]+=|[\s;\r\n\0]*$)/i) ||
    metaText.match(/StreamTitle='([^']*)'/i);
  if (!fullMatch || !fullMatch[1]) {
    return { title: null, artist: null };
  }

  return splitRadioStreamTitle(fullMatch[1], stationName);
}

function concatUint8Arrays(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (a.length === 0) return b;
  if (b.length === 0) return a;
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

function mergeChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const chunk of chunks) {
    total += chunk.byteLength;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function isIpv4Literal(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateHostLiteral(host: string): boolean {
  const bare = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (isIpv4Literal(bare)) {
    return isPrivateIpv4(bare);
  }
  if (bare.includes(':')) {
    if (bare === '::' || bare === '::1') return true;
    if (bare.startsWith('::ffff:')) {
      const mapped = bare.slice('::ffff:'.length);
      if (isIpv4Literal(mapped)) return isPrivateIpv4(mapped);
    }
    if (
      bare.startsWith('fc') ||
      bare.startsWith('fd') ||
      bare.startsWith('fe8') ||
      bare.startsWith('fe9') ||
      bare.startsWith('fea') ||
      bare.startsWith('feb') ||
      bare.startsWith('ff')
    ) {
      return true;
    }
  }
  return false;
}

function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Unsupported protocol');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Credentials in URL are not allowed');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isPrivateHostLiteral(host)
  ) {
    throw new Error('Private or local hosts are not allowed');
  }

  return parsed;
}

async function fetchWithSafeRedirects(
  rawUrl: string,
  init: RequestInit & { signal?: AbortSignal }
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = assertSafePublicUrl(rawUrl).toString();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(currentUrl, {
      ...init,
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      void res.body?.cancel?.().catch(() => {});
      if (!location) {
        throw new Error(`Redirect (${res.status}) missing Location header`);
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = assertSafePublicUrl(nextUrl).toString();
      continue;
    }

    return { response: res, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects');
}

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  const rawUrl = (reqUrl.searchParams.get('url') || '').trim();
  if (!rawUrl || rawUrl.length > 2048) {
    return jsonResponse({ error: 'Invalid url parameter' }, 400);
  }

  const now = Date.now();
  const cached = radioMetaCache.get(rawUrl);
  if (cached && cached.expiresAt > now) {
    return jsonResponse({
      title: cached.title,
      artist: cached.artist,
      stationName: cached.stationName,
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  const writeCache = (entry: Omit<CachedRadioMeta, 'expiresAt'>) => {
    if (radioMetaCache.size >= 150) {
      const firstKey = radioMetaCache.keys().next().value;
      if (firstKey) radioMetaCache.delete(firstKey);
    }
    const ttl = entry.title ? RADIO_META_CACHE_TTL_MS : RADIO_META_EMPTY_CACHE_TTL_MS;
    radioMetaCache.set(rawUrl, {
      ...entry,
      expiresAt: Date.now() + ttl,
    });
  };

  try {
    const { response: upstream } = await fetchWithSafeRedirects(rawUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': CHROME_UA,
        'Icy-MetaData': '1',
        Accept: '*/*',
      },
    });

    const rawStationName = upstream.headers.get('icy-name');
    const stationName = rawStationName ? cleanRadioTextFragment(rawStationName) || null : null;

    if (!upstream.ok || !upstream.body) {
      void upstream.body?.cancel?.().catch(() => {});
      return jsonResponse({ title: null, artist: null, stationName });
    }

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    const metaintRaw = upstream.headers.get('icy-metaint');
    const metaint = metaintRaw ? Number.parseInt(metaintRaw, 10) : 0;

    // Case 1: HLS playlist metadata (#EXTINF title)
    if (!metaint && contentType.includes('mpegurl')) {
      const reader = upstream.body.getReader();
      let bytesRead = 0;
      const chunks: Uint8Array[] = [];
      try {
        while (bytesRead < 32768) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          chunks.push(value);
          bytesRead += value.byteLength;
        }
      } finally {
        void reader.cancel().catch(() => {});
      }
      const text = decodeIcyBytes(mergeChunks(chunks));
      let title: string | null = null;
      let artist: string | null = null;
      for (const line of text.split(/\r?\n/)) {
        if (!line.startsWith('#EXTINF:')) continue;
        const commaIdx = line.indexOf(',');
        if (commaIdx === -1) continue;
        const candidate = line.slice(commaIdx + 1).trim();
        if (candidate && !/^no title$/i.test(candidate)) {
          const parsed = splitRadioStreamTitle(candidate, stationName);
          if (parsed.title) {
            title = parsed.title;
            artist = parsed.artist;
            break;
          }
        }
      }
      writeCache({ title, artist, stationName });
      return jsonResponse({ title, artist, stationName });
    }

    // Case 2: Standard ICY stream without icy-metaint header (provider JSON fallbacks like Zaycev)
    if (!Number.isFinite(metaint) || metaint <= 0 || metaint > 262144) {
      void upstream.body.cancel().catch(() => {});
      let fallbackTitle: string | null = null;
      let fallbackArtist: string | null = null;
      let fallbackStation = stationName;
      try {
        const parsedUrl = new URL(rawUrl);
        if (/(^|\.)zaycev\.fm$/i.test(parsedUrl.hostname)) {
          const seg = parsedUrl.pathname.split('/').filter(Boolean)[0] || '';
          const channel = seg.replace(/(?:48|64|96|128|192|256|320)k$/i, '').toLowerCase();
          if (channel && /^[a-z0-9_-]+$/i.test(channel)) {
            const zRes = await fetch(
              `https://zaycev.fm/api/v1/recent?channel=${encodeURIComponent(channel)}&limit=1`,
              { signal: controller.signal }
            );
            if (zRes.ok) {
              const zJson = (await zRes.json()) as Array<{
                track?: { title?: unknown; artist?: unknown };
              }>;
              const first = Array.isArray(zJson) ? zJson[0] : undefined;
              if (typeof first?.track?.title === 'string' && first.track.title.trim()) {
                fallbackTitle = cleanRadioTextFragment(first.track.title).slice(0, 140);
                fallbackArtist =
                  typeof first.track.artist === 'string' && first.track.artist.trim()
                    ? cleanRadioTextFragment(first.track.artist).slice(0, 100)
                    : fallbackStation || 'Zaycev.FM';
                fallbackStation = fallbackStation || 'Zaycev.FM';
              }
            }
          }
        }
      } catch {
        // ignore provider JSON fallback errors
      }
      writeCache({ title: fallbackTitle, artist: fallbackArtist, stationName: fallbackStation });
      return jsonResponse({
        title: fallbackTitle,
        artist: fallbackArtist,
        stationName: fallbackStation,
      });
    }

    // Case 3: Read ICY audio+metadata frame
    const reader = upstream.body.getReader();
    let buffer: Uint8Array = new Uint8Array(0);
    let totalRead = 0;
    let blocksChecked = 0;
    const maxBlocks = metaint <= 32768 ? 4 : metaint <= 65536 ? 2 : 1;
    let parsedTitle: string | null = null;
    let parsedArtist: string | null = null;

    try {
      while (blocksChecked < maxBlocks && totalRead < RADIO_META_MAX_BYTES) {
        while (buffer.length <= metaint) {
          if (totalRead >= RADIO_META_MAX_BYTES) break;
          const { done, value } = await reader.read();
          if (done || !value) break;
          totalRead += value.byteLength;
          buffer = concatUint8Arrays(buffer, value);
        }

        if (buffer.length <= metaint) break;

        const metaLen = buffer[metaint] * 16;
        const blockEnd = metaint + 1 + metaLen;

        while (buffer.length < blockEnd) {
          if (totalRead >= RADIO_META_MAX_BYTES) break;
          const { done, value } = await reader.read();
          if (done || !value) break;
          totalRead += value.byteLength;
          buffer = concatUint8Arrays(buffer, value);
        }

        if (buffer.length < blockEnd) break;

        if (metaLen > 0) {
          const metaSlice = buffer.subarray(metaint + 1, blockEnd);
          const metaText = decodeIcyBytes(metaSlice);
          const extracted = extractStreamTitleFromIcyBlock(metaText, stationName);
          if (extracted.title) {
            parsedTitle = extracted.title;
            parsedArtist = extracted.artist;
            break;
          }
        }

        blocksChecked += 1;
        buffer = buffer.subarray(blockEnd);
      }
    } finally {
      void reader.cancel().catch(() => {});
    }

    if (!parsedTitle) {
      try {
        const parsedUrl = new URL(rawUrl);
        if (/(^|\.)somafm\.com$/i.test(parsedUrl.hostname)) {
          const seg = parsedUrl.pathname.split('/').filter(Boolean)[0] || '';
          const channel = seg.split('-')[0]?.trim().toLowerCase();
          if (channel && /^[a-z0-9]+$/i.test(channel)) {
            const somaRes = await fetch(`https://somafm.com/songs/${channel}.json`, {
              signal: controller.signal,
            });
            if (somaRes.ok) {
              const somaJson = (await somaRes.json()) as {
                songs?: Array<{ title?: unknown; artist?: unknown }>;
              };
              const first = Array.isArray(somaJson?.songs) ? somaJson.songs[0] : undefined;
              if (typeof first?.title === 'string' && first.title.trim()) {
                parsedTitle = cleanRadioTextFragment(first.title).slice(0, 140);
                parsedArtist =
                  typeof first?.artist === 'string' && first.artist.trim()
                    ? cleanRadioTextFragment(first.artist).slice(0, 100)
                    : stationName;
              }
            }
          }
        }
      } catch {
        // ignore SomaFM fallback errors
      }
    }

    writeCache({ title: parsedTitle, artist: parsedArtist, stationName });
    return jsonResponse({ title: parsedTitle, artist: parsedArtist, stationName });
  } catch {
    return jsonResponse({ title: null, artist: null, stationName: null });
  } finally {
    clearTimeout(timeoutId);
  }
}

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_REDIRECTS = 5;
const MAX_PLAYLIST_BYTES = 2 * 1024 * 1024;

function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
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
  if (!rawUrl) {
    return jsonError('Missing url parameter', 400);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const { response: upstream } = await fetchWithSafeRedirects(rawUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': CHROME_UA,
        Accept:
          'audio/x-mpegurl, application/vnd.apple.mpegurl, audio/x-scpls, application/json, application/rss+xml, application/xml, text/plain, */*',
      },
    });

    if (!upstream.ok) {
      void upstream.body?.cancel?.().catch(() => {});
      return jsonError(`Upstream HTTP ${upstream.status}`, upstream.status);
    }

    const contentType = upstream.headers.get('content-type') || 'text/plain; charset=utf-8';
    const lowerType = contentType.toLowerCase();
    const isPlaylistMime =
      lowerType.includes('mpegurl') ||
      lowerType.includes('scpls') ||
      lowerType.includes('playlist');

    if (
      !isPlaylistMime &&
      (lowerType.startsWith('audio/') || lowerType.startsWith('video/'))
    ) {
      void upstream.body?.cancel?.().catch(() => {});
      return new Response(JSON.stringify({ streamContentType: lowerType }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-YRitmX-Proxy': '1',
          'X-YRitmX-Stream-Type': lowerType,
          'Cache-Control': 'no-store',
        },
      });
    }

    const reader = upstream.body?.getReader();
    if (!reader) {
      const text = await upstream.text();
      return new Response(text.slice(0, MAX_PLAYLIST_BYTES), {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'X-YRitmX-Proxy': '1',
          'Cache-Control': 'no-store',
        },
      });
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_PLAYLIST_BYTES) {
          void reader.cancel().catch(() => {});
          return jsonError('Playlist payload too large', 413);
        }
        chunks.push(value);
      }
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return new Response(merged, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'X-YRitmX-Proxy': '1',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Proxy fetch failed';
    const status =
      message.includes('Invalid') ||
      message.includes('not allowed') ||
      message.includes('Unsupported')
        ? 400
        : 502;
    return jsonError(message, status);
  } finally {
    clearTimeout(timeoutId);
  }
}

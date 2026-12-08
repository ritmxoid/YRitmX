const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAX_REDIRECTS = 5;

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
    return new Response(JSON.stringify({ error: 'Missing url parameter' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  const controller = new AbortController();
  const connectTimeout = setTimeout(() => controller.abort(), 15000);

  try {
    const headers: Record<string, string> = {
      'User-Agent': CHROME_UA,
      Accept: '*/*',
    };
    const rangeHeader = context.request.headers.get('range');
    if (rangeHeader && /^bytes=\d*-\d*$/i.test(rangeHeader)) {
      headers.Range = rangeHeader;
    }

    const { response: upstream } = await fetchWithSafeRedirects(rawUrl, {
      signal: controller.signal,
      headers,
    });

    clearTimeout(connectTimeout);

    if (!upstream.ok || !upstream.body) {
      void upstream.body?.cancel?.().catch(() => {});
      return new Response(null, { status: upstream.status || 502 });
    }

    const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (upstreamType.includes('text/html')) {
      void upstream.body.cancel().catch(() => {});
      return new Response(
        JSON.stringify({ error: 'Upstream returned HTML instead of audio stream' }),
        {
          status: 502,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }

    const resHeaders = new Headers({
      'Content-Type': upstreamType || 'audio/mpeg',
      'Cache-Control': 'no-store, no-cache',
      'Access-Control-Allow-Origin': '*',
      'X-YRitmX-Proxy': '1',
    });

    const passthroughHeaders = ['content-length', 'content-range', 'accept-ranges'];
    for (const h of passthroughHeaders) {
      const val = upstream.headers.get(h);
      if (val) resHeaders.set(h, val);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    clearTimeout(connectTimeout);
    return new Response(null, { status: 502 });
  }
}

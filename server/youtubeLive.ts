// ============================================================================
// Detectare automată YouTube Live (server-side only, GRATUIT fără cheie API!)
// Verifică pagina oficială https://www.youtube.com/@robertbardan82/live
// (opțional suportă și YOUTUBE_API_KEY dacă este setat în mediul serverului).
// ============================================================================

export const DEFAULT_YOUTUBE_HANDLE = '@robertbardan82';
export const DEFAULT_YOUTUBE_CHANNEL_ID = 'UCdw0rRtSpPjebk-jSC7vMWQ';

export interface PublicLiveStatus {
  isLive: boolean;
  source: 'youtube_live' | 'external_tv';
  configured: boolean;
  channelHandle: string;
  channelUrl: string;
  title: string | null;
  permalinkUrl: string | null;
  embedUrl: string | null;
  startedAt: string | null;
  checkedAt: string;
}

export interface AdminYouTubeLiveStatus extends PublicLiveStatus {
  channelId: string;
  detectionMethod: 'public_page' | 'api_key';
  apiKeyConfigured: boolean;
  lastError: string | null;
  cacheTtlSeconds: number;
}

const CACHE_TTL_MS = 45 * 1000;
const ERROR_CACHE_TTL_MS = 20 * 1000;
const REQUEST_TIMEOUT_MS = 7000;

const SAFE_VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const SAFE_CHANNEL_ID_PATTERN = /^UC[a-zA-Z0-9_-]{22}$/;
const SAFE_HANDLE_PATTERN = /^@[a-zA-Z0-9._-]{3,40}$/;

let cachedAdminStatus: AdminYouTubeLiveStatus | null = null;
let cacheExpiresAt = 0;
let inFlightCheck: Promise<AdminYouTubeLiveStatus> | null = null;

function readCleanEnv(name: string): string {
  let raw = process.env[name];
  if (!raw) {
    const target = name.toUpperCase();
    const matched = Object.keys(process.env).find(
      (k) => k.trim().toUpperCase() === target
    );
    if (matched) raw = process.env[matched];
  }
  let value = (raw || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  const prefixPattern = new RegExp(`^${name}\\s*=\\s*`, 'i');
  value = value.replace(prefixPattern, '').trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function getConfig(): {
  handle: string;
  channelId: string;
  channelUrl: string;
  apiKey: string;
} {
  const rawHandle = readCleanEnv('YOUTUBE_LIVE_CHANNEL_HANDLE');
  const handle = SAFE_HANDLE_PATTERN.test(rawHandle)
    ? rawHandle
    : DEFAULT_YOUTUBE_HANDLE;

  const rawChannelId = readCleanEnv('YOUTUBE_LIVE_CHANNEL_ID');
  const channelId = SAFE_CHANNEL_ID_PATTERN.test(rawChannelId)
    ? rawChannelId
    : DEFAULT_YOUTUBE_CHANNEL_ID;

  const apiKey = readCleanEnv('YOUTUBE_API_KEY');
  return {
    handle,
    channelId,
    channelUrl: `https://www.youtube.com/${handle}`,
    apiKey,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

export function buildSafeYouTubeLiveEmbedUrl(videoId: string): string | null {
  if (!SAFE_VIDEO_ID_PATTERN.test(videoId)) return null;
  const embed = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
  embed.searchParams.set('autoplay', '1');
  embed.searchParams.set('rel', '0');
  embed.searchParams.set('playsinline', '1');
  embed.searchParams.set('hl', 'ro');
  embed.searchParams.set('cc_lang_pref', 'ro');
  return embed.toString();
}

export function parseYouTubeLiveHtml(html: string): {
  isLive: boolean;
  videoId: string | null;
  title: string | null;
  startedAt: string | null;
} {
  // YouTube redirecționează /@handle/live și /channel/UC.../live către /watch?v=ID
  // DOAR când există o transmisiune live activă sau programată.
  const canonicalMatch =
    html.match(/<link\s+rel="canonical"\s+href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/i) ||
    html.match(/<meta\s+property="og:url"\s+content="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/i);

  if (!canonicalMatch?.[1]) {
    return { isLive: false, videoId: null, title: null, startedAt: null };
  }

  const videoId = canonicalMatch[1];
  if (!SAFE_VIDEO_ID_PATTERN.test(videoId)) {
    return { isLive: false, videoId: null, title: null, startedAt: null };
  }

  // Verificăm strict că transmisiunea este chiar LIVE ACUM (nu reluare, nu programată în viitor)
  const isLiveNow = /"isLiveNow"\s*:\s*true/i.test(html);
  const isUpcoming = /"isUpcoming"\s*:\s*true/i.test(html);
  if (!isLiveNow || isUpcoming) {
    return { isLive: false, videoId: null, title: null, startedAt: null };
  }

  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]{1,240})"/i);
  const pageTitleMatch = html.match(/<title>([^<]{1,240})<\/title>/i);
  const rawTitle = ogTitleMatch?.[1] || pageTitleMatch?.[1] || '';
  const cleanedTitle = decodeHtmlEntities(rawTitle)
    .replace(/\s*-\s*YouTube\s*$/i, '')
    .trim()
    .slice(0, 140);

  const startMatch = html.match(/"startTimestamp"\s*:\s*"([^"]{10,40})"/i);

  return {
    isLive: true,
    videoId,
    title: cleanedTitle || 'Lumina Vie TV — LIVE pe YouTube',
    startedAt: startMatch?.[1] || null,
  };
}

function makeOfflineStatus(
  config: ReturnType<typeof getConfig>,
  lastError: string | null,
  detectionMethod: 'public_page' | 'api_key'
): AdminYouTubeLiveStatus {
  return {
    isLive: false,
    source: 'external_tv',
    configured: true,
    channelHandle: config.handle,
    channelUrl: config.channelUrl,
    title: null,
    permalinkUrl: null,
    embedUrl: null,
    startedAt: null,
    checkedAt: new Date().toISOString(),
    channelId: config.channelId,
    detectionMethod,
    apiKeyConfigured: Boolean(config.apiKey),
    lastError,
    cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
  };
}

async function queryViaApiKey(
  config: ReturnType<typeof getConfig>
): Promise<AdminYouTubeLiveStatus> {
  const endpoint = new URL('https://www.googleapis.com/youtube/v3/search');
  endpoint.searchParams.set('part', 'snippet');
  endpoint.searchParams.set('channelId', config.channelId);
  endpoint.searchParams.set('eventType', 'live');
  endpoint.searchParams.set('type', 'video');
  endpoint.searchParams.set('maxResults', '1');
  endpoint.searchParams.set('key', config.apiKey);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return makeOfflineStatus(
        config,
        `YouTube Data API a răspuns cu eroare HTTP ${res.status}.`,
        'api_key'
      );
    }

    const data = (await res.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: { title?: string; publishedAt?: string };
      }>;
    };

    const item = data.items?.[0];
    const videoId = item?.id?.videoId || '';
    const embedUrl = buildSafeYouTubeLiveEmbedUrl(videoId);
    if (!item || !embedUrl) {
      return makeOfflineStatus(config, null, 'api_key');
    }

    const title = decodeHtmlEntities((item.snippet?.title || '').trim()).slice(0, 140);
    return {
      isLive: true,
      source: 'youtube_live',
      configured: true,
      channelHandle: config.handle,
      channelUrl: config.channelUrl,
      title: title || 'Lumina Vie TV — LIVE pe YouTube',
      permalinkUrl: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl,
      startedAt:
        typeof item.snippet?.publishedAt === 'string'
          ? item.snippet.publishedAt
          : null,
      checkedAt: new Date().toISOString(),
      channelId: config.channelId,
      detectionMethod: 'api_key',
      apiKeyConfigured: true,
      lastError: null,
      cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return makeOfflineStatus(
      config,
      isTimeout
        ? 'Verificarea YouTube API a depășit timpul limită.'
        : 'Eroare de conexiune către YouTube API.',
      'api_key'
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function queryViaPublicChannelPage(
  config: ReturnType<typeof getConfig>
): Promise<AdminYouTubeLiveStatus> {
  // Hardcoded www.youtube.com origin + channelId validat strict (zero SSRF)
  const url = `https://www.youtube.com/channel/${encodeURIComponent(config.channelId)}/live`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'ro-RO,ro;q=0.9,en;q=0.8',
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return makeOfflineStatus(
        config,
        `YouTube a răspuns cu status HTTP ${res.status}.`,
        'public_page'
      );
    }

    const html = await res.text();
    const parsed = parseYouTubeLiveHtml(html);

    if (!parsed.isLive || !parsed.videoId) {
      return makeOfflineStatus(config, null, 'public_page');
    }

    const embedUrl = buildSafeYouTubeLiveEmbedUrl(parsed.videoId);
    if (!embedUrl) {
      return makeOfflineStatus(config, null, 'public_page');
    }

    return {
      isLive: true,
      source: 'youtube_live',
      configured: true,
      channelHandle: config.handle,
      channelUrl: config.channelUrl,
      title: parsed.title,
      permalinkUrl: `https://www.youtube.com/watch?v=${parsed.videoId}`,
      embedUrl,
      startedAt: parsed.startedAt,
      checkedAt: new Date().toISOString(),
      channelId: config.channelId,
      detectionMethod: 'public_page',
      apiKeyConfigured: false,
      lastError: null,
      cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return makeOfflineStatus(
      config,
      isTimeout
        ? 'Verificarea canalului YouTube a depășit timpul limită.'
        : 'Eroare de conexiune către YouTube.',
      'public_page'
    );
  } finally {
    clearTimeout(timeout);
  }
}

function toPublicStatus(admin: AdminYouTubeLiveStatus): PublicLiveStatus {
  return {
    isLive: admin.isLive,
    source: admin.source,
    configured: admin.configured,
    channelHandle: admin.channelHandle,
    channelUrl: admin.channelUrl,
    title: admin.title,
    permalinkUrl: admin.permalinkUrl,
    embedUrl: admin.embedUrl,
    startedAt: admin.startedAt,
    checkedAt: admin.checkedAt,
  };
}

export async function getAdminYouTubeLiveStatus(
  forceRefresh = false
): Promise<AdminYouTubeLiveStatus> {
  const config = getConfig();
  const now = Date.now();

  if (!forceRefresh && cachedAdminStatus && now < cacheExpiresAt) {
    if (
      cachedAdminStatus.channelId === config.channelId &&
      cachedAdminStatus.apiKeyConfigured === Boolean(config.apiKey)
    ) {
      return cachedAdminStatus;
    }
  }

  if (inFlightCheck && !forceRefresh) {
    return inFlightCheck;
  }

  const checkPromise = (
    config.apiKey ? queryViaApiKey(config) : queryViaPublicChannelPage(config)
  ).then((result) => {
    cachedAdminStatus = result;
    cacheExpiresAt = Date.now() + (result.lastError ? ERROR_CACHE_TTL_MS : CACHE_TTL_MS);
    inFlightCheck = null;
    return result;
  });

  inFlightCheck = checkPromise;
  return checkPromise;
}

export async function getPublicLiveStatus(): Promise<PublicLiveStatus> {
  const status = await getAdminYouTubeLiveStatus(false);
  return toPublicStatus(status);
}

// ============================================================================
// Detectare automată Facebook Live prin Meta Graph API (server-side only)
// Tokenul FACEBOOK_PAGE_ACCESS_TOKEN nu părăsește niciodată serverul.
// ============================================================================

export interface PublicLiveStatus {
  isLive: boolean;
  source: 'facebook_live' | 'external_tv';
  configured: boolean;
  title: string | null;
  permalinkUrl: string | null;
  embedUrl: string | null;
  startedAt: string | null;
  checkedAt: string;
}

export interface AdminFacebookLiveStatus extends PublicLiveStatus {
  apiVersion: string;
  pageIdConfigured: boolean;
  accessTokenConfigured: boolean;
  lastError: string | null;
  cacheTtlSeconds: number;
}

interface GraphLiveVideoNode {
  id?: string;
  status?: string;
  title?: string;
  description?: string;
  permalink_url?: string;
  creation_time?: string;
  video?: {
    id?: string;
    permalink_url?: string;
  };
}

interface GraphLiveVideosResponse {
  data?: GraphLiveVideoNode[];
  error?: {
    message?: string;
    type?: string;
    code?: number;
  };
}

const CACHE_TTL_MS = 45 * 1000;
const ERROR_CACHE_TTL_MS = 20 * 1000;
const REQUEST_TIMEOUT_MS = 7000;
const DEFAULT_GRAPH_VERSION = 'v22.0';
const SAFE_GRAPH_VERSION_PATTERN = /^v\d{1,2}\.\d{1,2}$/;
const SAFE_PAGE_ID_PATTERN = /^[a-zA-Z0-9._-]{1,80}$/;

const ALLOWED_FB_HOSTS = new Set([
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'web.facebook.com',
  'fb.watch',
]);

let cachedAdminStatus: AdminFacebookLiveStatus | null = null;
let cacheExpiresAt = 0;
let inFlightCheck: Promise<AdminFacebookLiveStatus> | null = null;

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
  pageId: string;
  accessToken: string;
  apiVersion: string;
  configured: boolean;
} {
  const pageId = readCleanEnv('FACEBOOK_PAGE_ID');
  const accessToken = readCleanEnv('FACEBOOK_PAGE_ACCESS_TOKEN');
  const rawVersion = readCleanEnv('FACEBOOK_GRAPH_API_VERSION');
  const apiVersion = SAFE_GRAPH_VERSION_PATTERN.test(rawVersion)
    ? rawVersion
    : DEFAULT_GRAPH_VERSION;

  const validPageId = SAFE_PAGE_ID_PATTERN.test(pageId);
  return {
    pageId: validPageId ? pageId : '',
    accessToken,
    apiVersion,
    configured: validPageId && accessToken.length > 0,
  };
}

export function buildSafeFacebookVideoUrl(
  permalinkRaw: string | undefined,
  pageId: string,
  videoId: string | undefined
): string | null {
  if (permalinkRaw) {
    const candidate = permalinkRaw.startsWith('/')
      ? `https://www.facebook.com${permalinkRaw}`
      : permalinkRaw.trim();
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' && ALLOWED_FB_HOSTS.has(parsed.hostname.toLowerCase())) {
        return parsed.toString();
      }
    } catch {
      // Continuă către fallback-ul construit din ID
    }
  }

  if (videoId && /^\d+$/.test(videoId) && SAFE_PAGE_ID_PATTERN.test(pageId)) {
    return `https://www.facebook.com/${encodeURIComponent(pageId)}/videos/${encodeURIComponent(videoId)}/`;
  }

  return null;
}

export function buildSafeFacebookEmbedUrl(videoUrl: string): string | null {
  try {
    const parsed = new URL(videoUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_FB_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    const embed = new URL('https://www.facebook.com/plugins/video.php');
    embed.searchParams.set('href', parsed.toString());
    embed.searchParams.set('show_text', 'false');
    embed.searchParams.set('autoplay', 'true');
    embed.searchParams.set('allowfullscreen', 'true');
    embed.searchParams.set('width', '1280');
    return embed.toString();
  } catch {
    return null;
  }
}

function toPublicStatus(admin: AdminFacebookLiveStatus): PublicLiveStatus {
  return {
    isLive: admin.isLive,
    source: admin.source,
    configured: admin.configured,
    title: admin.title,
    permalinkUrl: admin.permalinkUrl,
    embedUrl: admin.embedUrl,
    startedAt: admin.startedAt,
    checkedAt: admin.checkedAt,
  };
}

function makeOfflineStatus(
  config: ReturnType<typeof getConfig>,
  lastError: string | null
): AdminFacebookLiveStatus {
  return {
    isLive: false,
    source: 'external_tv',
    configured: config.configured,
    title: null,
    permalinkUrl: null,
    embedUrl: null,
    startedAt: null,
    checkedAt: new Date().toISOString(),
    apiVersion: config.apiVersion,
    pageIdConfigured: Boolean(config.pageId),
    accessTokenConfigured: Boolean(config.accessToken),
    lastError,
    cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
  };
}

async function queryMetaGraphLiveStatus(
  config: ReturnType<typeof getConfig>
): Promise<AdminFacebookLiveStatus> {
  if (!config.configured) {
    return makeOfflineStatus(config, null);
  }

  const endpoint = new URL(
    `https://graph.facebook.com/${config.apiVersion}/${encodeURIComponent(config.pageId)}/live_videos`
  );
  endpoint.searchParams.set(
    'fields',
    'id,status,title,description,permalink_url,creation_time,video{id,permalink_url}'
  );
  endpoint.searchParams.set('limit', '5');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as GraphLiveVideosResponse;

    if (!response.ok || data.error) {
      const code = data.error?.code ? ` (cod ${data.error.code})` : '';
      const safeError =
        response.status === 401 || data.error?.code === 190
          ? `Tokenul Meta Graph API este invalid sau a expirat${code}.`
          : `Meta Graph API a răspuns cu eroare HTTP ${response.status}${code}.`;
      return makeOfflineStatus(config, safeError);
    }

    const nodes = Array.isArray(data.data) ? data.data : [];
    const activeLive = nodes.find(
      (item) => typeof item?.status === 'string' && item.status.toUpperCase() === 'LIVE'
    );

    if (!activeLive) {
      return makeOfflineStatus(config, null);
    }

    const permalinkUrl = buildSafeFacebookVideoUrl(
      activeLive.permalink_url || activeLive.video?.permalink_url,
      config.pageId,
      activeLive.video?.id || activeLive.id
    );
    const embedUrl = permalinkUrl ? buildSafeFacebookEmbedUrl(permalinkUrl) : null;

    if (!permalinkUrl || !embedUrl) {
      return makeOfflineStatus(
        config,
        'Transmisiunea live a fost detectată, dar linkul video nu a putut fi validat.'
      );
    }

    const rawTitle = (activeLive.title || '').trim();
    const title = rawTitle ? rawTitle.slice(0, 140) : 'Lumina Vie TV — Transmisiune în direct';

    return {
      isLive: true,
      source: 'facebook_live',
      configured: true,
      title,
      permalinkUrl,
      embedUrl,
      startedAt:
        typeof activeLive.creation_time === 'string' ? activeLive.creation_time : null,
      checkedAt: new Date().toISOString(),
      apiVersion: config.apiVersion,
      pageIdConfigured: true,
      accessTokenConfigured: true,
      lastError: null,
      cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return makeOfflineStatus(
      config,
      isTimeout
        ? 'Verificarea Meta Graph API a depășit timpul limită.'
        : 'Eroare de conexiune către Meta Graph API.'
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAdminFacebookLiveStatus(
  forceRefresh = false
): Promise<AdminFacebookLiveStatus> {
  const config = getConfig();
  const now = Date.now();

  if (!forceRefresh && cachedAdminStatus && now < cacheExpiresAt) {
    // Dacă între timp s-au schimbat variabilele de configurare, invalidăm cache-ul
    if (
      cachedAdminStatus.configured === config.configured &&
      cachedAdminStatus.pageIdConfigured === Boolean(config.pageId) &&
      cachedAdminStatus.accessTokenConfigured === Boolean(config.accessToken)
    ) {
      return cachedAdminStatus;
    }
  }

  if (inFlightCheck && !forceRefresh) {
    return inFlightCheck;
  }

  const checkPromise = queryMetaGraphLiveStatus(config).then((result) => {
    cachedAdminStatus = result;
    cacheExpiresAt = Date.now() + (result.lastError ? ERROR_CACHE_TTL_MS : CACHE_TTL_MS);
    inFlightCheck = null;
    return result;
  });

  inFlightCheck = checkPromise;
  return checkPromise;
}

export async function getPublicLiveStatus(): Promise<PublicLiveStatus> {
  const status = await getAdminFacebookLiveStatus(false);
  return toPublicStatus(status);
}

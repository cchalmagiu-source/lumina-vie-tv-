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

export const DEFAULT_YOUTUBE_LIVE_HANDLE = '@robertbardan82';
export const DEFAULT_YOUTUBE_LIVE_CHANNEL_URL = 'https://www.youtube.com/@robertbardan82';

export const DEFAULT_OFFLINE_LIVE_STATUS: PublicLiveStatus = {
  isLive: false,
  source: 'external_tv',
  configured: true,
  channelHandle: DEFAULT_YOUTUBE_LIVE_HANDLE,
  channelUrl: DEFAULT_YOUTUBE_LIVE_CHANNEL_URL,
  title: null,
  permalinkUrl: null,
  embedUrl: null,
  startedAt: null,
  checkedAt: '',
};

const SAFE_YT_EMBED_PATTERN =
  /^https:\/\/www\.youtube-nocookie\.com\/embed\/[a-zA-Z0-9_-]{11}(\?|$)/;

export function isSafeYouTubeLiveEmbedUrl(
  url: string | null | undefined
): url is string {
  if (!url) return false;
  return SAFE_YT_EMBED_PATTERN.test(url);
}

export function isSafeYouTubeChannelOrWatchUrl(
  url: string | null | undefined
): url is string {
  if (!url) return false;
  return /^https:\/\/(www\.)?youtube\.com\//.test(url);
}

export async function fetchPublicLiveStatus(): Promise<PublicLiveStatus> {
  const res = await fetch('/api/live-status', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    return DEFAULT_OFFLINE_LIVE_STATUS;
  }
  const data = (await res.json()) as Partial<PublicLiveStatus>;
  const safeEmbed =
    data.isLive && isSafeYouTubeLiveEmbedUrl(data.embedUrl) ? data.embedUrl : null;
  const isLive = Boolean(data.isLive && safeEmbed);
  const channelHandle =
    typeof data.channelHandle === 'string' && data.channelHandle.trim()
      ? data.channelHandle.trim()
      : DEFAULT_YOUTUBE_LIVE_HANDLE;
  const channelUrl = isSafeYouTubeChannelOrWatchUrl(data.channelUrl)
    ? data.channelUrl
    : DEFAULT_YOUTUBE_LIVE_CHANNEL_URL;
  const permalinkUrl = isSafeYouTubeChannelOrWatchUrl(data.permalinkUrl)
    ? data.permalinkUrl
    : null;

  return {
    isLive,
    source: isLive ? 'youtube_live' : 'external_tv',
    configured: data.configured !== false,
    channelHandle,
    channelUrl,
    title: typeof data.title === 'string' ? data.title : null,
    permalinkUrl,
    embedUrl: safeEmbed,
    startedAt: typeof data.startedAt === 'string' ? data.startedAt : null,
    checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : '',
  };
}

export async function fetchAdminYouTubeLiveStatus(
  token: string
): Promise<AdminYouTubeLiveStatus> {
  const res = await fetch('/api/admin/youtube-live/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as AdminYouTubeLiveStatus & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Nu am putut verifica starea YouTube Live.');
  }
  return data;
}

export async function refreshAdminYouTubeLiveStatus(
  token: string
): Promise<AdminYouTubeLiveStatus> {
  const res = await fetch('/api/admin/youtube-live/refresh', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as AdminYouTubeLiveStatus & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Nu am putut reîmprospăta starea YouTube Live.');
  }
  return data;
}

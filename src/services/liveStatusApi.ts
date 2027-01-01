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

export const DEFAULT_OFFLINE_LIVE_STATUS: PublicLiveStatus = {
  isLive: false,
  source: 'external_tv',
  configured: false,
  title: null,
  permalinkUrl: null,
  embedUrl: null,
  startedAt: null,
  checkedAt: '',
};

const ALLOWED_FB_EMBED_PREFIX = 'https://www.facebook.com/plugins/video.php?';

export function isSafeFacebookEmbedUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return url.startsWith(ALLOWED_FB_EMBED_PREFIX);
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
    data.isLive && isSafeFacebookEmbedUrl(data.embedUrl) ? data.embedUrl : null;
  const isLive = Boolean(data.isLive && safeEmbed);
  return {
    isLive,
    source: isLive ? 'facebook_live' : 'external_tv',
    configured: Boolean(data.configured),
    title: typeof data.title === 'string' ? data.title : null,
    permalinkUrl: typeof data.permalinkUrl === 'string' ? data.permalinkUrl : null,
    embedUrl: safeEmbed,
    startedAt: typeof data.startedAt === 'string' ? data.startedAt : null,
    checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : '',
  };
}

export async function fetchAdminFacebookLiveStatus(
  token: string
): Promise<AdminFacebookLiveStatus> {
  const res = await fetch('/api/admin/facebook-live/status', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as AdminFacebookLiveStatus & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Nu am putut verifica starea Facebook Live.');
  }
  return data;
}

export async function refreshAdminFacebookLiveStatus(
  token: string
): Promise<AdminFacebookLiveStatus> {
  const res = await fetch('/api/admin/facebook-live/refresh', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as AdminFacebookLiveStatus & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Nu am putut reîmprospăta starea Facebook Live.');
  }
  return data;
}

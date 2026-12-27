export type BibleStudyCategoryId =
  | 'viata-si-invataturile-lui-isus'
  | 'vechiul-si-noul-testament'
  | 'familie-si-viata-crestina';

export interface BibleStudyCategory {
  id: BibleStudyCategoryId;
  label: string;
  description: string;
}

export interface BibleStudyItem {
  id: string;
  titleRo: string;
  descriptionRo: string;
  author: string;
  categoryId: BibleStudyCategoryId;
  sourceName: 'BibleTalk.tv';
  originalUrl: string;
  thumbnailUrl: string;
  embedUrl: string;
  embedAllowed: boolean;
  licenseName: string;
  licenseUrl: string;
  licenseVerified: boolean;
  published: boolean;
  featuredOnHome: boolean;
  languageNote: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface PublicBibleStudiesResponse {
  categories: BibleStudyCategory[];
  items: BibleStudyItem[];
  featured: BibleStudyItem[];
  updatedAt: string;
}

export interface AdminBibleStudiesResponse {
  categories: BibleStudyCategory[];
  items: BibleStudyItem[];
  stats: {
    total: number;
    published: number;
    featuredOnHome: number;
    maxHomeFeatured: number;
    publishedLast7Days: number;
    weeklyRecommendation: string;
  };
  updatedAt: string;
}

export interface AdminAuthStatusResponse {
  configured: boolean;
  mode: 'env' | 'claimed' | 'legacy_upgrade' | 'unclaimed';
  totpConfigured: boolean;
  authenticated: boolean;
}

export interface AdminSetupInitResponse {
  setupToken: string;
  qrCodeDataUrl: string;
  manualKey: string;
  username: string;
  mode: 'initial' | 'legacy_upgrade';
}

export interface AdminSetupConfirmResponse {
  token: string;
  recoveryCodes: string[];
}

export type AdminLoginStep1Response =
  | {
      requiresTwoFactor: true;
      enrollmentRequired: false;
      mfaToken: string;
    }
  | {
      requiresTwoFactor: true;
      enrollmentRequired: true;
      setupToken: string;
      qrCodeDataUrl: string;
      manualKey: string;
      username: string;
    };

export interface AdminVerify2FAResponse {
  token: string;
  method: 'totp' | 'recovery';
  remainingRecoveryCodes?: number;
}

export const FALLBACK_BIBLE_STUDY_CATEGORIES: BibleStudyCategory[] = [
  {
    id: 'viata-si-invataturile-lui-isus',
    label: 'Viața și învățăturile lui Isus',
    description:
      'Studii dedicate persoanei Domnului Isus Hristos, Evangheliilor și mesajului Său.',
  },
  {
    id: 'vechiul-si-noul-testament',
    label: 'Vechiul și Noul Testament',
    description:
      'Explicații sistematice din cărțile Sfintei Scripturi pentru o înțelegere clară a Bibliei.',
  },
  {
    id: 'familie-si-viata-crestina',
    label: 'Familie și viață creștină',
    description:
      'Principii biblice practice pentru căsătorie, familie și trăirea credinței zi de zi.',
  },
];

export const DEFAULT_LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';

export function isSafeExternalHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeOfficialEmbedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      ((host === 'www.youtube.com' ||
        host === 'youtube.com' ||
        host === 'www.youtube-nocookie.com') &&
        parsed.pathname.startsWith('/embed/')) ||
      (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/'))
    );
  } catch {
    return false;
  }
}

/**
 * Adaugă parametrii oficiali gratuiți YouTube / Vimeo pentru interfață și subtitrare
 * implicită în limba română (fără servicii plătite de traducere).
 */
export function buildRomanianEmbedUrl(
  rawEmbedUrl: string,
  captionsEnabled = true
): string {
  try {
    const parsed = new URL(rawEmbedUrl);
    const host = parsed.hostname.toLowerCase();

    if (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      parsed.searchParams.set('hl', 'ro');
      parsed.searchParams.set('cc_lang_pref', 'ro');
      parsed.searchParams.set('cc_load_policy', captionsEnabled ? '1' : '0');
      parsed.searchParams.set('rel', '0');
      parsed.searchParams.set('playsinline', '1');
      return parsed.toString();
    }

    if (host === 'player.vimeo.com') {
      if (captionsEnabled) {
        parsed.searchParams.set('texttrack', 'ro');
      } else {
        parsed.searchParams.delete('texttrack');
      }
      return parsed.toString();
    }

    return rawEmbedUrl;
  } catch {
    return rawEmbedUrl;
  }
}

export async function fetchPublicBibleStudies(): Promise<PublicBibleStudiesResponse> {
  const res = await fetch('/api/bible-studies');
  if (!res.ok) {
    throw new Error('Nu am putut încărca studiile biblice.');
  }
  return (await res.json()) as PublicBibleStudiesResponse;
}

export async function fetchAdminStatus(
  token?: string | null
): Promise<AdminAuthStatusResponse> {
  const res = await fetch('/api/admin/status', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    throw new Error('Nu am putut verifica starea panoului de administrare.');
  }
  return (await res.json()) as AdminAuthStatusResponse;
}

export async function initAdminSetup(params: {
  username: string;
  password: string;
  currentPassword?: string;
}): Promise<AdminSetupInitResponse> {
  const res = await fetch('/api/admin/setup/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminSetupInitResponse> & {
    error?: string;
  };
  if (!res.ok || !data.setupToken || !data.qrCodeDataUrl || !data.manualKey) {
    throw new Error(data.error || 'Inițializarea configurării 2FA a eșuat.');
  }
  return data as AdminSetupInitResponse;
}

export async function confirmAdminSetup(params: {
  setupToken: string;
  totpCode: string;
}): Promise<AdminSetupConfirmResponse> {
  const res = await fetch('/api/admin/setup/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminSetupConfirmResponse> & {
    error?: string;
  };
  if (!res.ok || !data.token || !Array.isArray(data.recoveryCodes)) {
    throw new Error(data.error || 'Confirmarea codului de verificare a eșuat.');
  }
  return data as AdminSetupConfirmResponse;
}

export async function loginAdminStep1(params: {
  username: string;
  password: string;
}): Promise<AdminLoginStep1Response> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminLoginStep1Response> & {
    error?: string;
  };
  if (!res.ok || !data.requiresTwoFactor) {
    throw new Error(data.error || 'Numele de utilizator sau parola este incorectă.');
  }
  return data as AdminLoginStep1Response;
}

export async function verifyAdminTwoFactor(params: {
  mfaToken: string;
  code: string;
  useRecoveryCode?: boolean;
}): Promise<AdminVerify2FAResponse> {
  const res = await fetch('/api/admin/verify-2fa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminVerify2FAResponse> & {
    error?: string;
  };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Codul de verificare este incorect.');
  }
  return data as AdminVerify2FAResponse;
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {
    // Ștergem sesiunea local chiar dacă cererea de rețea eșuează
  });
}

export async function fetchAdminBibleStudies(
  token: string
): Promise<AdminBibleStudiesResponse> {
  const res = await fetch('/api/admin/bible-studies', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Acces neautorizat.');
  }
  return (await res.json()) as AdminBibleStudiesResponse;
}

export async function createAdminBibleStudy(
  token: string,
  payload: Record<string, unknown>
): Promise<AdminBibleStudiesResponse> {
  const res = await fetch('/api/admin/bible-studies', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminBibleStudiesResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Nu am putut salva materialul.');
  }
  return data.data;
}

export async function updateAdminBibleStudy(
  token: string,
  id: string,
  payload: Record<string, unknown>
): Promise<AdminBibleStudiesResponse> {
  const res = await fetch(`/api/admin/bible-studies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminBibleStudiesResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Nu am putut actualiza materialul.');
  }
  return data.data;
}

export async function deleteAdminBibleStudy(
  token: string,
  id: string
): Promise<AdminBibleStudiesResponse> {
  const res = await fetch(`/api/admin/bible-studies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminBibleStudiesResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Nu am putut șterge materialul.');
  }
  return data.data;
}

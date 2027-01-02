export type VideoCategoryId =
  | 'filme-crestine-si-biblice'
  | 'povestiri-biblice-si-animatii'
  | 'documentare-si-istorie-crestina'
  | 'marturii-si-scurtmetraje'
  | 'predici-si-emisiuni-spirituale';

export type RightsStatus =
  | 'de_verificat'
  | 'asteapta_acordul'
  | 'aprobat_online'
  | 'aprobat_cablu';

export type VideoSourceKey =
  | 'open-bible-stories'
  | 'wikimedia-commons'
  | 'library-of-congress'
  | 'story-partners'
  | 'jesus-film-project'
  | 'gospel-films-library'
  | 'lumina-vie-tv'
  | 'alta-sursa';

export interface VideoCategoryMeta {
  id: VideoCategoryId;
  label: string;
  description: string;
}

export type VideoPlaybackMode = 'cloud_player' | 'official_embed' | 'blocked';

export interface PublicVideoLibraryItem {
  id: string;
  slug: string;
  titleOriginal: string;
  titleRo: string;
  descriptionRo: string;
  categoryId: VideoCategoryId;
  sourceName: string;
  author: string;
  bibleReference?: string;
  durationLabel: string;
  language: string;
  subtitleInfo: string;
  subtitleUrl: string | null;
  thumbnailUrl: string;
  thumbnailAttribution: string;
  officialUrl: string | null;
  officialEmbedUrl: string | null;
  licenseName: string;
  licenseUrl: string;
  territories: string;
  translationDubbingAllowed: boolean;
  rightsStatus: RightsStatus;
  rightsStatusLabel: string;
  playbackAllowed: boolean;
  playbackMode: VideoPlaybackMode;
  cloudMediaUrl: string | null;
  mediaFormat: 'none' | 'hls' | 'mp4' | 'webm';
  externalLinkAllowed: boolean;
  sourcePackageNote?: string;
  attributionNotice: string;
  accessTier: 'approved_player' | 'external_reference';
}

export interface PublicVideoLibraryResponse {
  categories: VideoCategoryMeta[];
  approvedItems: PublicVideoLibraryItem[];
  externalResources: PublicVideoLibraryItem[];
  counts: {
    approvedTotal: number;
    externalTotal: number;
  };
  updatedAt: string;
}

export interface VideoLibraryRecord {
  id: string;
  slug: string;
  titleOriginal: string;
  titleRo: string;
  descriptionRo: string;
  categoryId: VideoCategoryId;
  sourceKey: VideoSourceKey;
  sourceName: string;
  author: string;
  bibleReference?: string;
  durationLabel: string;
  language: string;
  subtitleInfo: string;
  subtitleUrl: string;
  thumbnailUrl: string;
  thumbnailAttribution: string;
  officialUrl: string;
  officialEmbedUrl: string;
  licenseName: string;
  licenseUrl: string;
  onlineRights: boolean;
  cableRights: boolean;
  territories: string;
  translationDubbingAllowed: boolean;
  rightsProofRef: string;
  rightsProofUrl: string;
  rightsStatus: RightsStatus;
  verificationNotes: string;
  cloudMediaUrl: string;
  mediaFormat: 'none' | 'hls' | 'mp4' | 'webm';
  externalLinkAllowed: boolean;
  published: boolean;
  isCollectionIndex?: boolean;
  sourcePackageNote?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt: string | null;
}

export interface CloudStorageStatus {
  configured: boolean;
  provider: string;
  baseUrlConfigured: boolean;
  allowedHosts: string[];
  supportedFormats: string[];
  bulkDownloadAutoStart: false;
  storedInGithub: false;
}

export interface AdminVideoLibraryResponse {
  categories: VideoCategoryMeta[];
  statusLabels: Record<RightsStatus, string>;
  items: VideoLibraryRecord[];
  stats: {
    total: number;
    deVerificat: number;
    asteaptaAcordul: number;
    aprobatOnline: number;
    aprobatCablu: number;
    publishedCount: number;
    withCloudMedia: number;
  };
  cloudStorage: CloudStorageStatus;
  updatedAt: string;
}

export const FALLBACK_VIDEO_CATEGORIES: VideoCategoryMeta[] = [
  {
    id: 'filme-crestine-si-biblice',
    label: 'Filme creștine și biblice',
    description:
      'Filme artistice și istorice cu tematică biblică, selectate numai după verificarea drepturilor de difuzare.',
  },
  {
    id: 'povestiri-biblice-si-animatii',
    label: 'Povestiri biblice și animații pentru copii',
    description:
      'Seria oficială Open Bible Stories (50 de povestiri biblice CC BY-SA 4.0) și materiale potrivite pentru familie.',
  },
  {
    id: 'documentare-si-istorie-crestina',
    label: 'Documentare și istorie creștină',
    description:
      'Documentare, filme de arhivă și mărturii istorice din surse oficiale cu drepturi verificate.',
  },
  {
    id: 'marturii-si-scurtmetraje',
    label: 'Mărturii și scurtmetraje',
    description:
      'Scurtmetraje moderne și povești reale de transformare, pregătite pe baza acordurilor scrise ale producătorilor.',
  },
  {
    id: 'predici-si-emisiuni-spirituale',
    label: 'Predici și emisiuni spirituale',
    description:
      'Învățături biblice, devoționale și emisiuni spirituale aprobate pentru difuzare online sau cablu.',
  },
];

export const RIGHTS_STATUS_LABEL_MAP: Record<RightsStatus, string> = {
  de_verificat: 'De verificat',
  asteapta_acordul: 'Așteaptă acordul',
  aprobat_online: 'Aprobat pentru online',
  aprobat_cablu: 'Aprobat pentru cablu',
};

export function isSafeExternalHttpsUrl(
  url: string | null | undefined
): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeOfficialEmbedUrl(
  url: string | null | undefined
): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'www.youtube-nocookie.com' || host === 'youtube-nocookie.com') {
      return /^\/embed\/[a-zA-Z0-9_-]{11}$/.test(parsed.pathname);
    }
    if (host === 'player.vimeo.com') {
      return /^\/video\/\d+$/.test(parsed.pathname);
    }
    return false;
  } catch {
    return false;
  }
}

export async function fetchPublicVideoLibrary(): Promise<PublicVideoLibraryResponse> {
  const res = await fetch('/api/video-library', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Nu am putut încărca biblioteca video.');
  }
  return (await res.json()) as PublicVideoLibraryResponse;
}

export async function fetchPublicVideoLibraryItem(
  slug: string
): Promise<PublicVideoLibraryItem | null> {
  const res = await fetch(`/api/video-library/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json' },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error('Nu am putut încărca detaliile materialului video.');
  }
  const data = (await res.json()) as { item?: PublicVideoLibraryItem };
  return data.item ?? null;
}

export async function fetchAdminVideoLibrary(
  token: string
): Promise<AdminVideoLibraryResponse> {
  const res = await fetch('/api/admin/video-library', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as AdminVideoLibraryResponse & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Nu am putut încărca registrul de drepturi.');
  }
  return data;
}

export async function createAdminVideoLibraryItem(
  token: string,
  payload: Record<string, unknown>
): Promise<AdminVideoLibraryResponse> {
  const res = await fetch('/api/admin/video-library', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminVideoLibraryResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Nu am putut adăuga înregistrarea.');
  }
  return data.data;
}

export async function updateAdminVideoLibraryItem(
  token: string,
  id: string,
  payload: Record<string, unknown>
): Promise<AdminVideoLibraryResponse> {
  const res = await fetch(`/api/admin/video-library/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminVideoLibraryResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Actualizarea registrului a eșuat.');
  }
  return data.data;
}

export async function deleteAdminVideoLibraryItem(
  token: string,
  id: string
): Promise<AdminVideoLibraryResponse> {
  const res = await fetch(`/api/admin/video-library/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    data?: AdminVideoLibraryResponse;
    error?: string;
  };
  if (!res.ok || !data.data) {
    throw new Error(data.error || 'Ștergerea înregistrării a eșuat.');
  }
  return data.data;
}

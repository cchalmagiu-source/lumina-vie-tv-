import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  OBS_LICENSE_NOTICE,
  OBS_OFFICIAL_CREATE_URL,
  OBS_OFFICIAL_PLAYLIST_ID,
  OBS_OFFICIAL_STORIES,
  OBS_OFFICIAL_WATCH_PAGE_URL,
} from './openBibleStoriesSeed.ts';

// ============================================================================
// Biblioteca Video Creștină & Registrul Drepturilor (server-side only)
// Nu stochează fișiere video în GitHub sau pe server; integrează playerul
// oficial autorizat (YouTube nocookie / Vimeo) sau stocare cloud externă (HLS/MP4).
// ============================================================================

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

export const VIDEO_LIBRARY_CATEGORIES: VideoCategoryMeta[] = [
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

export const RIGHTS_STATUS_LABELS: Record<RightsStatus, string> = {
  de_verificat: 'De verificat',
  asteapta_acordul: 'Așteaptă acordul',
  aprobat_online: 'Aprobat pentru online',
  aprobat_cablu: 'Aprobat pentru cablu',
};

const VALID_CATEGORY_IDS = new Set<VideoCategoryId>(
  VIDEO_LIBRARY_CATEGORIES.map((c) => c.id)
);
const VALID_RIGHTS_STATUSES = new Set<RightsStatus>([
  'de_verificat',
  'asteapta_acordul',
  'aprobat_online',
  'aprobat_cablu',
]);
const VALID_SOURCE_KEYS = new Set<VideoSourceKey>([
  'open-bible-stories',
  'wikimedia-commons',
  'library-of-congress',
  'story-partners',
  'jesus-film-project',
  'gospel-films-library',
  'lumina-vie-tv',
  'alta-sursa',
]);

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

export interface CloudStorageStatus {
  configured: boolean;
  provider: string;
  baseUrlConfigured: boolean;
  allowedHosts: string[];
  supportedFormats: string[];
  bulkDownloadAutoStart: false;
  storedInGithub: false;
}

interface VideoLibraryDb {
  version: number;
  updatedAt: string;
  items: VideoLibraryRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LIBRARY_FILE = path.join(DATA_DIR, 'video-library.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, payload: unknown): void {
  ensureDataDir();
  const tmpFile = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpFile, filePath);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function isApprovedStatus(status: RightsStatus): boolean {
  return status === 'aprobat_online' || status === 'aprobat_cablu';
}

function detectMediaFormat(url: string): 'none' | 'hls' | 'mp4' | 'webm' {
  if (!url) return 'none';
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    if (pathname.endsWith('.m3u8')) return 'hls';
    if (pathname.endsWith('.mp4') || pathname.endsWith('.m4v')) return 'mp4';
    if (pathname.endsWith('.webm')) return 'webm';
    return 'none';
  } catch {
    return 'none';
  }
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '169.254.169.254' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function getEnvClean(name: string): string {
  const raw = (process.env[name] || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!raw) return '';
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

export function getCloudStorageStatus(): CloudStorageStatus {
  const provider = getEnvClean('VIDEO_CLOUD_PROVIDER') || 'Neconfigurat (Cloudflare R2 / Bunny / S3 compatibil)';
  const baseUrl = getEnvClean('VIDEO_CLOUD_BASE_URL');
  const rawAllowed = getEnvClean('VIDEO_CLOUD_ALLOWED_HOSTS');
  const allowedHosts = rawAllowed
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter((h) => h.length > 0 && !isPrivateOrLoopbackHost(h));

  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      if (parsed.protocol === 'https:' && !isPrivateOrLoopbackHost(parsed.hostname)) {
        if (!allowedHosts.includes(parsed.hostname.toLowerCase())) {
          allowedHosts.unshift(parsed.hostname.toLowerCase());
        }
      }
    } catch {
      // ignore invalid base url
    }
  }

  return {
    configured: Boolean(baseUrl) || allowedHosts.length > 0,
    provider,
    baseUrlConfigured: Boolean(baseUrl),
    allowedHosts,
    supportedFormats: ['HLS (.m3u8)', 'MP4 (H.264)', 'WebM'],
    bulkDownloadAutoStart: false,
    storedInGithub: false,
  };
}

export function validateSafeHttpsUrl(
  rawInput: string,
  options?: { allowEmpty?: boolean; allowLocalAsset?: boolean; allowedHosts?: string[] }
): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return options?.allowEmpty ? '' : null;
  if (trimmed.length > 600) return null;

  if (options?.allowLocalAsset && trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (isPrivateOrLoopbackHost(host)) return null;
    if (options?.allowedHosts && options.allowedHosts.length > 0) {
      const matches = options.allowedHosts.some(
        (allowed) => host === allowed || host.endsWith(`.${allowed}`)
      );
      if (!matches) return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateOfficialEmbedUrl(
  rawInput: string,
  options?: { allowEmpty?: boolean }
): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return options?.allowEmpty ? '' : null;
  if (trimmed.length > 400) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();

    if (host === 'www.youtube-nocookie.com' || host === 'youtube-nocookie.com') {
      const match = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})$/);
      if (!match) return null;
      return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&playsinline=1&cc_load_policy=0`;
    }

    if (host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/^\/video\/(\d+)$/);
      if (!match) return null;
      return `https://player.vimeo.com/video/${match[1]}`;
    }

    return null;
  } catch {
    return null;
  }
}

function buildObsWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}&list=${OBS_OFFICIAL_PLAYLIST_ID}`;
}

function buildObsEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1&cc_load_policy=0`;
}

function buildInitialSeedItems(): VideoLibraryRecord[] {
  const now = '2027-01-02T10:00:00.000Z';

  // 1. Open Bible Stories — toate cele 50 de episoade video oficiale indicate pe openbiblestories.org/l/en/
  const obsRecords: VideoLibraryRecord[] = OBS_OFFICIAL_STORIES.map((story) => ({
    id: `obs-${story.numStr}`,
    slug: `open-bible-stories-${story.numStr}-${slugify(story.titleEn.replace(/^\d+\.\s*/, ''))}`,
    titleOriginal: story.titleEn,
    titleRo: story.titleRo,
    descriptionRo: story.descriptionRo,
    categoryId: 'povestiri-biblice-si-animatii',
    sourceKey: 'open-bible-stories',
    sourceName: 'Open Bible Stories',
    author: 'unfoldingWord',
    bibleReference: story.bibleRef,
    durationLabel: `${story.durationLabel} (video oficial)`,
    language: 'Engleză',
    subtitleInfo: 'Subtitrare română neconfirmată (audio original engleză)',
    subtitleUrl: '',
    thumbnailUrl: `https://cdn.door43.org/obs/jpg/360px/obs-en-${story.firstFrame}.jpg`,
    thumbnailAttribution: '© Sweet Publishing (CC BY-SA 3.0)',
    officialUrl: buildObsWatchUrl(story.youtubeVideoId),
    officialEmbedUrl: buildObsEmbedUrl(story.youtubeVideoId),
    licenseName: 'CC BY-SA 4.0 (ilustrații: CC BY-SA 3.0)',
    licenseUrl: 'https://openbiblestories.org/license/',
    onlineRights: true,
    cableRights: false,
    territories: 'Internațional (online, player oficial unfoldingWord nemodificat · CC BY-SA 4.0)',
    translationDubbingAllowed: true,
    rightsProofRef: `Colecția video oficială indicată pe ${OBS_OFFICIAL_WATCH_PAGE_URL} (canal unfoldingWord, oEmbed HTTP 200)`,
    rightsProofUrl: OBS_OFFICIAL_WATCH_PAGE_URL,
    rightsStatus: 'aprobat_online',
    verificationNotes: `${OBS_LICENSE_NOTICE} Difuzare aprobată exclusiv online prin playerul oficial YouTube (youtube-nocookie.com). Difuzarea prin cablu TV și versiunea narate/dublate în română necesită verificarea separată a fișierelor sursă originale HD 1080p de pe ${OBS_OFFICIAL_CREATE_URL} (nu descărcați de pe YouTube).`,
    cloudMediaUrl: '',
    mediaFormat: 'none',
    externalLinkAllowed: true,
    published: true,
    sourcePackageNote: `Pentru arhiva cloud viitoare a Lumina Vie TV, folosiți exclusiv pachetul original autorizat HD 1080p de pe ${OBS_OFFICIAL_CREATE_URL} (nu descărcați de pe YouTube). Stocarea cloud externă nu este activată automat pentru a evita costuri neaprobate.`,
    createdAt: now,
    updatedAt: now,
    verifiedAt: now,
  }));

  // 2–6. Celelalte surse oficiale păstrate strict în registrul administrativ până la confirmarea drepturilor
  const adminRecords: VideoLibraryRecord[] = [
    {
      id: 'wm-christus-1916',
      slug: 'christus-1916-wikimedia-commons',
      titleOriginal: 'Christus (1916)',
      titleRo: 'Christus (1916) — film mut italian',
      descriptionRo:
        'Ecranizare clasică italiană mută despre viața Domnului Isus Hristos (regia Giulio Antamoro, 1916). Păstrat în catalogul administrativ pentru verificarea individuală a versiunii, restaurării și eventualei coloane sonore.',
      categoryId: 'filme-crestine-si-biblice',
      sourceKey: 'wikimedia-commons',
      sourceName: 'Wikimedia Commons',
      author: 'Giulio Antamoro (Cines, 1916)',
      durationLabel: '88 min 12 sec',
      language: 'Film mut (intertitluri)',
      subtitleInfo: 'Necesită verificare și subtitrare RO',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_bible_study_1798273689700.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://commons.wikimedia.org/wiki/File:Christus_(1916).webm',
      officialEmbedUrl: '',
      licenseName: 'PD-old-70-expired / CC-PD-Mark (necesită verificare RO/coloană sonoră)',
      licenseUrl: 'https://commons.wikimedia.org/wiki/Commons:Video/en',
      onlineRights: false,
      cableRights: false,
      territories: 'De verificat pentru România și UE',
      translationDubbingAllowed: false,
      rightsProofRef: 'Fișă Wikimedia (399 MB, 480×360 WebM, marcat „Media from YouTube”)',
      rightsProofUrl: 'https://commons.wikimedia.org/wiki/File:Christus_(1916).webm',
      rightsStatus: 'de_verificat',
      verificationNotes:
        'Atenție: fișierul de pe Wikimedia Commons indică „Media from YouTube”. Verificați individual drepturile operei originale, ale restaurării, ale versiunii video și ale eventualei coloane sonore în România și în teritoriile de difuzare înainte de orice aprobare sau upload cloud.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      sourcePackageNote:
        'Fișier sursă Wikimedia: 480×360 WebM (~399 MB). Nu este importat automat.',
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'loc-nsr-collection',
      slug: 'library-of-congress-national-screening-room',
      titleOriginal: 'Library of Congress — National Screening Room',
      titleRo: 'Library of Congress — National Screening Room (catalog arhivă)',
      descriptionRo:
        'Colecție istorică digitală a Bibliotecii Congresului SUA. Nu întreaga colecție este liberă de drepturi; fiecare titlu relevant se verifică și se importă individual.',
      categoryId: 'documentare-si-istorie-crestina',
      sourceKey: 'library-of-congress',
      sourceName: 'Library of Congress',
      author: 'Library of Congress (diverse opere de arhivă)',
      durationLabel: 'Colecție de surse',
      language: 'Engleză / Filme mute',
      subtitleInfo: 'Variază în funcție de titlu',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_monastery_sunrise_1798273709901.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://www.loc.gov/collections/national-screening-room/',
      officialEmbedUrl: '',
      licenseName: 'Drepturi individuale per titlu (nu presupuneți domeniu public global)',
      licenseUrl: 'https://www.loc.gov/collections/national-screening-room/',
      onlineRights: false,
      cableRights: false,
      territories: 'De verificat individual pentru România / UE',
      translationDubbingAllowed: false,
      rightsProofRef: 'Index colecție oficială LOC',
      rightsProofUrl: 'https://www.loc.gov/collections/national-screening-room/',
      rightsStatus: 'de_verificat',
      verificationNotes:
        'Importați numai titlurile relevante cu declarație clară de drepturi confirmată pentru România și teritoriile de difuzare.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      isCollectionIndex: true,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'loc-judith-of-bethulia-1914',
      slug: 'judith-of-bethulia-1914-loc',
      titleOriginal: 'Judith of Bethulia (1914)',
      titleRo: 'Iudita din Betulia (1914) — candidat arhivă LOC',
      descriptionRo:
        'Film istoric mut cu tematică biblică produs de Biograph Company (regia D.W. Griffith). Inclus în registrul administrativ pentru verificarea individuală a drepturilor de difuzare și a restaurării.',
      categoryId: 'filme-crestine-si-biblice',
      sourceKey: 'library-of-congress',
      sourceName: 'Library of Congress',
      author: 'D.W. Griffith / Biograph Company',
      durationLabel: 'De verificat pe fișa LOC',
      language: 'Film mut (intertitluri EN)',
      subtitleInfo: 'Necesită subtitrare RO',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_bible_study_1798273689700.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://www.loc.gov/collections/national-screening-room/',
      officialEmbedUrl: '',
      licenseName: 'De verificat per ediție și coloană sonoră',
      licenseUrl: 'https://www.loc.gov/collections/national-screening-room/',
      onlineRights: false,
      cableRights: false,
      territories: 'De verificat pentru România și UE',
      translationDubbingAllowed: false,
      rightsProofRef: 'Candidat din colecția National Screening Room',
      rightsProofUrl: '',
      rightsStatus: 'de_verificat',
      verificationNotes:
        'Verificați pagina individuală a itemului pe loc.gov (Rights & Access), inclusiv drepturile restaurării și ale acompaniamentului muzical înainte de aprobare.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'loc-hell-bound-train-1930',
      slug: 'hell-bound-train-1930-loc',
      titleOriginal: 'Hell-Bound Train (1930)',
      titleRo: 'Hell-Bound Train (1930) — alegorie morală de arhivă',
      descriptionRo:
        'Film istoric independent mut cu tematică morală și religioasă realizat de James și Eloyce Gist (National Film Registry). Inclus strict pentru verificare administrativă.',
      categoryId: 'documentare-si-istorie-crestina',
      sourceKey: 'library-of-congress',
      sourceName: 'Library of Congress',
      author: 'James și Eloyce Gist',
      durationLabel: 'De verificat pe fișa LOC',
      language: 'Film mut (intertitluri EN)',
      subtitleInfo: 'Necesită subtitrare RO',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_monastery_sunrise_1798273709901.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://www.loc.gov/collections/national-screening-room/',
      officialEmbedUrl: '',
      licenseName: 'De verificat per ediție și restaurare',
      licenseUrl: 'https://www.loc.gov/collections/national-screening-room/',
      onlineRights: false,
      cableRights: false,
      territories: 'De verificat pentru România și UE',
      translationDubbingAllowed: false,
      rightsProofRef: 'Candidat din colecția National Screening Room / NFR',
      rightsProofUrl: '',
      rightsStatus: 'de_verificat',
      verificationNotes:
        'Nu presupuneți că întreaga colecție este liberă de drepturi. Confirmați juridic statutul în România/UE și drepturile coloanei sonore înainte de publicare.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'sp-catalog-reference',
      slug: 'story-partners-marturii-scurtmetraje',
      titleOriginal: 'Story Partners — Distribution Catalog',
      titleRo: 'Story Partners — mărturii, documentare și scurtmetraje',
      descriptionRo:
        'Documentare scurte și mărturii moderne de transformare spirituală. Distribuția poate fi gratuită, dar difuzarea TV necesită acord scris prealabil.',
      categoryId: 'marturii-si-scurtmetraje',
      sourceKey: 'story-partners',
      sourceName: 'Story Partners',
      author: 'Story Partners',
      durationLabel: 'Catalog sursă',
      language: 'Engleză',
      subtitleInfo: 'De verificat posibilitatea subtitrării RO',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_family_prayer_1798273691719.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://storypartners.org/distribution/',
      officialEmbedUrl: '',
      licenseName: 'Distribuție gratuită cu acord scris pentru TV',
      licenseUrl: 'https://storypartners.org/distribution/',
      onlineRights: false,
      cableRights: false,
      territories: 'De confirmat prin acord scris',
      translationDubbingAllowed: false,
      rightsProofRef: 'Așteaptă acordul scris Story Partners',
      rightsProofUrl: '',
      rightsStatus: 'asteapta_acordul',
      verificationNotes:
        'Păstrat strict în catalogul administrativ cu status „Așteaptă acordul”. Nu re-editați, nu descărcați și nu difuzați TV fără acordul scris al Story Partners.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      isCollectionIndex: true,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'jfp-catalog-reference',
      slug: 'jesus-film-project-catalog',
      titleOriginal: 'Jesus Film Project — Film Catalog',
      titleRo: 'Jesus Film Project — filme biblice multilingve',
      descriptionRo:
        'Filme biblice și producții video traduse în numeroase limbi. Păstrat strict în catalogul administrativ până la obținerea licenței scrise de difuzare online/TV.',
      categoryId: 'filme-crestine-si-biblice',
      sourceKey: 'jesus-film-project',
      sourceName: 'Jesus Film Project',
      author: 'Jesus Film Project (Cru)',
      durationLabel: 'Catalog sursă',
      language: 'Multilingv (inclusiv limba română, de verificat)',
      subtitleInfo: 'Disponibilitate per licență',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/hero_golden_fellowship_1797938614213.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://www.jesusfilm.org/about/faq/',
      officialEmbedUrl: '',
      licenseName: 'Necesită licență oficială de difuzare TV / online',
      licenseUrl: 'https://www.jesusfilm.org/about/faq/',
      onlineRights: false,
      cableRights: false,
      territories: 'De confirmat prin licență scrisă',
      translationDubbingAllowed: false,
      rightsProofRef: 'Așteaptă licența Jesus Film Project',
      rightsProofUrl: '',
      rightsStatus: 'asteapta_acordul',
      verificationNotes:
        'Păstrat în catalogul administrativ până la obținerea acordului scris / licenței de difuzare TV și online. Nu încărcați fișiere fără dovadă de acord.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      isCollectionIndex: true,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
    {
      id: 'gfl-research-source',
      slug: 'gospel-films-library-cercetare',
      titleOriginal: 'Gospel Films Library — Archive Research',
      titleRo: 'Gospel Films Library — sursă de cercetare filme clasice',
      descriptionRo:
        'Arhivă de filme biblice, istorice și creștine clasice. Vizionarea gratuită online nu implică automat dreptul de descărcare, încorporare sau redifuzare.',
      categoryId: 'documentare-si-istorie-crestina',
      sourceKey: 'gospel-films-library',
      sourceName: 'Gospel Films Library',
      author: 'Gospel Films Archive',
      durationLabel: 'Sursă de cercetare',
      language: 'Engleză',
      subtitleInfo: 'Fără drept confirmat de redifuzare',
      subtitleUrl: '',
      thumbnailUrl: '/src/assets/images/news_monastery_sunrise_1798273709901.jpg',
      thumbnailAttribution: 'Imagine reprezentativă editorială Lumina Vie TV',
      officialUrl: 'https://gospelfilmslibrary.com/about/',
      officialEmbedUrl: '',
      licenseName: 'Cercetare (fără licență automată de redifuzare)',
      licenseUrl: 'https://gospelfilmslibrary.com/about/',
      onlineRights: false,
      cableRights: false,
      territories: 'Doar cercetare editorială',
      translationDubbingAllowed: false,
      rightsProofRef: 'Sursă internă de cercetare — necesită contactare deținători drepturi',
      rightsProofUrl: '',
      rightsStatus: 'de_verificat',
      verificationNotes:
        'Vizionarea gratuită pe gospelfilmslibrary.com NU conferă drept de redifuzare pe Lumina Vie TV. Verificați fiecare film cu deținătorul legal al drepturilor.',
      cloudMediaUrl: '',
      mediaFormat: 'none',
      externalLinkAllowed: false,
      published: false,
      isCollectionIndex: true,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    },
  ];

  return [...obsRecords, ...adminRecords];
}

function migrateObsRecordsIfNeeded(db: VideoLibraryDb): boolean {
  const seedById = new Map(
    OBS_OFFICIAL_STORIES.map((story) => [`obs-${story.numStr}`, story])
  );
  let changed = false;
  const now = new Date().toISOString();

  db.items = db.items.map((record) => {
    const normalizedEmbed =
      typeof record.officialEmbedUrl === 'string' ? record.officialEmbedUrl : '';
    const obsSeed = seedById.get(record.id);

    if (!obsSeed) {
      if (record.officialEmbedUrl === undefined) {
        changed = true;
        return { ...record, officialEmbedUrl: '' };
      }
      return record;
    }

    const pointsToMarkdownText = record.officialUrl.includes('git.door43.org');
    const missingOfficialEmbed = !validateOfficialEmbedUrl(normalizedEmbed);

    if (pointsToMarkdownText || missingOfficialEmbed) {
      changed = true;
      return {
        ...record,
        titleOriginal: obsSeed.titleEn,
        titleRo: obsSeed.titleRo,
        author: 'unfoldingWord',
        durationLabel: `${obsSeed.durationLabel} (video oficial)`,
        language: 'Engleză',
        subtitleInfo: 'Subtitrare română neconfirmată (audio original engleză)',
        officialUrl: buildObsWatchUrl(obsSeed.youtubeVideoId),
        officialEmbedUrl: buildObsEmbedUrl(obsSeed.youtubeVideoId),
        onlineRights: true,
        cableRights: record.cableRights ?? false,
        territories:
          'Internațional (online, player oficial unfoldingWord nemodificat · CC BY-SA 4.0)',
        rightsProofRef: `Colecția video oficială indicată pe ${OBS_OFFICIAL_WATCH_PAGE_URL} (canal unfoldingWord, oEmbed HTTP 200)`,
        rightsProofUrl: OBS_OFFICIAL_WATCH_PAGE_URL,
        rightsStatus:
          record.rightsStatus === 'aprobat_cablu' ? 'aprobat_cablu' : 'aprobat_online',
        verificationNotes: `${OBS_LICENSE_NOTICE} Difuzare aprobată exclusiv online prin playerul oficial YouTube (youtube-nocookie.com). Difuzarea prin cablu TV și versiunea narate/dublate în română necesită verificarea separată a fișierelor sursă originale HD 1080p de pe ${OBS_OFFICIAL_CREATE_URL} (nu descărcați de pe YouTube).`,
        externalLinkAllowed: true,
        published: true,
        sourcePackageNote: `Pentru arhiva cloud viitoare a Lumina Vie TV, folosiți exclusiv pachetul original autorizat HD 1080p de pe ${OBS_OFFICIAL_CREATE_URL} (nu descărcați de pe YouTube). Stocarea cloud externă nu este activată automat pentru a evita costuri neaprobate.`,
        updatedAt: now,
        verifiedAt: record.verifiedAt ?? now,
      };
    }

    return record;
  });

  if (changed && db.version < 2) {
    db.version = 2;
  }
  return changed;
}

function loadDb(): VideoLibraryDb {
  ensureDataDir();
  if (!fs.existsSync(LIBRARY_FILE)) {
    const initial: VideoLibraryDb = {
      version: 2,
      updatedAt: new Date().toISOString(),
      items: buildInitialSeedItems(),
    };
    atomicWriteJson(LIBRARY_FILE, initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(LIBRARY_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<VideoLibraryDb>;
    if (!Array.isArray(parsed.items)) {
      throw new Error('Invalid video-library.json');
    }
    const db: VideoLibraryDb = {
      version: parsed.version ?? 1,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      items: parsed.items,
    };
    if (migrateObsRecordsIfNeeded(db)) {
      db.updatedAt = new Date().toISOString();
      atomicWriteJson(LIBRARY_FILE, db);
    }
    return db;
  } catch {
    const fallback: VideoLibraryDb = {
      version: 2,
      updatedAt: new Date().toISOString(),
      items: buildInitialSeedItems(),
    };
    atomicWriteJson(LIBRARY_FILE, fallback);
    return fallback;
  }
}

function saveDb(db: VideoLibraryDb): void {
  db.updatedAt = new Date().toISOString();
  atomicWriteJson(LIBRARY_FILE, db);
}

function toPublicItem(record: VideoLibraryRecord): PublicVideoLibraryItem {
  const isApproved = isApprovedStatus(record.rightsStatus) && record.published;
  const safeCloudUrl =
    isApproved && record.cloudMediaUrl
      ? validateSafeHttpsUrl(record.cloudMediaUrl)
      : null;
  const safeOfficialEmbedUrl =
    isApproved && record.officialEmbedUrl
      ? validateOfficialEmbedUrl(record.officialEmbedUrl)
      : null;
  const playbackMode: VideoPlaybackMode = safeCloudUrl
    ? 'cloud_player'
    : safeOfficialEmbedUrl
      ? 'official_embed'
      : 'blocked';
  const safeSubtitleUrl =
    isApproved && record.subtitleUrl
      ? validateSafeHttpsUrl(record.subtitleUrl)
      : null;
  const safeOfficialUrl = record.externalLinkAllowed
    ? validateSafeHttpsUrl(record.officialUrl)
    : null;

  return {
    id: record.id,
    slug: record.slug,
    titleOriginal: record.titleOriginal,
    titleRo: record.titleRo,
    descriptionRo: record.descriptionRo,
    categoryId: record.categoryId,
    sourceName: record.sourceName,
    author: record.author,
    bibleReference: record.bibleReference,
    durationLabel: record.durationLabel,
    language: record.language,
    subtitleInfo: record.subtitleInfo,
    subtitleUrl: safeSubtitleUrl,
    thumbnailUrl: record.thumbnailUrl,
    thumbnailAttribution: record.thumbnailAttribution,
    officialUrl: safeOfficialUrl,
    officialEmbedUrl: safeOfficialEmbedUrl,
    licenseName: record.licenseName,
    licenseUrl: record.licenseUrl,
    territories: record.territories,
    translationDubbingAllowed: record.translationDubbingAllowed,
    rightsStatus: record.rightsStatus,
    rightsStatusLabel: RIGHTS_STATUS_LABELS[record.rightsStatus],
    playbackAllowed: playbackMode !== 'blocked',
    playbackMode,
    cloudMediaUrl: safeCloudUrl,
    mediaFormat: safeCloudUrl ? detectMediaFormat(safeCloudUrl) : 'none',
    externalLinkAllowed: Boolean(record.externalLinkAllowed && safeOfficialUrl),
    sourcePackageNote: record.sourcePackageNote,
    attributionNotice:
      record.sourceKey === 'open-bible-stories'
        ? OBS_LICENSE_NOTICE
        : `Sursă oficială: ${record.sourceName}. Licență / statut: ${record.licenseName}.`,
    accessTier: isApproved ? 'approved_player' : 'external_reference',
  };
}

// ============================================================================
// Interogări publice (blochează strict materialele neverificate/nepublicate)
// ============================================================================

export function getPublicVideoLibrary(): {
  categories: VideoCategoryMeta[];
  approvedItems: PublicVideoLibraryItem[];
  externalResources: PublicVideoLibraryItem[];
  counts: {
    approvedTotal: number;
    externalTotal: number;
  };
  updatedAt: string;
} {
  const db = loadDb();
  const approvedItems = db.items
    .filter((item) => isApprovedStatus(item.rightsStatus) && item.published)
    .map(toPublicItem);

  // Separă strict resursele externe oficiale permise (nu se difuzează și nu se redau în playerul propriu)
  const externalResources = db.items
    .filter(
      (item) =>
        (!isApprovedStatus(item.rightsStatus) || !item.published) &&
        item.externalLinkAllowed &&
        Boolean(validateSafeHttpsUrl(item.officialUrl))
    )
    .map(toPublicItem);

  return {
    categories: VIDEO_LIBRARY_CATEGORIES,
    approvedItems,
    externalResources,
    counts: {
      approvedTotal: approvedItems.length,
      externalTotal: externalResources.length,
    },
    updatedAt: db.updatedAt,
  };
}

export function getPublicVideoLibraryItemBySlug(
  slug: string
): PublicVideoLibraryItem | null {
  const db = loadDb();
  const item = db.items.find((r) => r.slug === slug);
  if (!item) return null;

  const isApproved = isApprovedStatus(item.rightsStatus) && item.published;
  if (!isApproved && !item.externalLinkAllowed) {
    return null;
  }
  return toPublicItem(item);
}

// ============================================================================
// Interogări & mutații administrative (necesită 2FA admin)
// ============================================================================

export function getAdminVideoLibrary(): {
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
} {
  const db = loadDb();
  return {
    categories: VIDEO_LIBRARY_CATEGORIES,
    statusLabels: RIGHTS_STATUS_LABELS,
    items: db.items,
    stats: {
      total: db.items.length,
      deVerificat: db.items.filter((i) => i.rightsStatus === 'de_verificat').length,
      asteaptaAcordul: db.items.filter((i) => i.rightsStatus === 'asteapta_acordul')
        .length,
      aprobatOnline: db.items.filter((i) => i.rightsStatus === 'aprobat_online').length,
      aprobatCablu: db.items.filter((i) => i.rightsStatus === 'aprobat_cablu').length,
      publishedCount: db.items.filter(
        (i) => i.published && isApprovedStatus(i.rightsStatus)
      ).length,
      withCloudMedia: db.items.filter((i) => Boolean(i.cloudMediaUrl)).length,
    },
    cloudStorage: getCloudStorageStatus(),
    updatedAt: db.updatedAt,
  };
}

export interface VideoLibraryWritePayload {
  titleOriginal?: unknown;
  titleRo?: unknown;
  descriptionRo?: unknown;
  categoryId?: unknown;
  sourceKey?: unknown;
  sourceName?: unknown;
  author?: unknown;
  bibleReference?: unknown;
  durationLabel?: unknown;
  language?: unknown;
  subtitleInfo?: unknown;
  subtitleUrl?: unknown;
  thumbnailUrl?: unknown;
  thumbnailAttribution?: unknown;
  officialUrl?: unknown;
  officialEmbedUrl?: unknown;
  licenseName?: unknown;
  licenseUrl?: unknown;
  onlineRights?: unknown;
  cableRights?: unknown;
  territories?: unknown;
  translationDubbingAllowed?: unknown;
  rightsProofRef?: unknown;
  rightsProofUrl?: unknown;
  rightsStatus?: unknown;
  verificationNotes?: unknown;
  cloudMediaUrl?: unknown;
  externalLinkAllowed?: unknown;
  published?: unknown;
  sourcePackageNote?: unknown;
}

function validateText(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function validateRightsCompliance(record: {
  rightsStatus: RightsStatus;
  published: boolean;
  author: string;
  officialUrl: string;
  licenseUrl: string;
  onlineRights: boolean;
  cableRights: boolean;
  territories: string;
  rightsProofRef: string;
}): string | null {
  if (isApprovedStatus(record.rightsStatus)) {
    if (!record.author.trim()) {
      return 'Pentru aprobare, câmpul „Autor / deținător drepturi” este obligatoriu.';
    }
    if (!record.officialUrl.trim()) {
      return 'Pentru aprobare, câmpul „URL sursă oficială” este obligatoriu.';
    }
    if (!record.licenseUrl.trim()) {
      return 'Pentru aprobare, câmpul „URL licență” este obligatoriu.';
    }
    if (!record.territories.trim()) {
      return 'Pentru aprobare, specifică teritoriile permise (ex.: România / UE / Internațional).';
    }
    if (record.rightsStatus === 'aprobat_online' && !record.onlineRights) {
      return 'Pentru statusul „Aprobat pentru online”, bifează „Drepturi online confirmate”.';
    }
    if (record.rightsStatus === 'aprobat_cablu') {
      if (!record.cableRights) {
        return 'Pentru statusul „Aprobat pentru cablu”, bifează „Drepturi cablu confirmate”.';
      }
      if (!record.rightsProofRef.trim()) {
        return 'Pentru aprobarea difuzării prin cablu, menționează dovada de acord / referința licenței scrise.';
      }
    }
  }

  if (record.published && !isApprovedStatus(record.rightsStatus)) {
    return 'Nu poți publica un material cu status „De verificat” sau „Așteaptă acordul”. Confirmă mai întâi drepturile.';
  }

  return null;
}

export function createVideoLibraryItem(
  payload: VideoLibraryWritePayload
): { ok: true; item: VideoLibraryRecord } | { ok: false; error: string } {
  const titleOriginal = validateText(payload.titleOriginal, 180);
  const titleRo = validateText(payload.titleRo, 180);
  const descriptionRo = validateText(payload.descriptionRo, 600);
  const categoryId = payload.categoryId as VideoCategoryId;
  const sourceKey = VALID_SOURCE_KEYS.has(payload.sourceKey as VideoSourceKey)
    ? (payload.sourceKey as VideoSourceKey)
    : 'alta-sursa';
  const sourceName = validateText(payload.sourceName, 100) || 'Sursă externă';
  const author = validateText(payload.author, 160);
  const bibleReference = validateText(payload.bibleReference, 160);
  const durationLabel = validateText(payload.durationLabel, 80) || 'De completat';
  const language = validateText(payload.language, 80) || 'Engleză';
  const subtitleInfo = validateText(payload.subtitleInfo, 120) || 'De verificat';
  const thumbnailAttribution = validateText(payload.thumbnailAttribution, 160);
  const licenseName = validateText(payload.licenseName, 140) || 'De verificat';
  const territories = validateText(payload.territories, 160);
  const rightsProofRef = validateText(payload.rightsProofRef, 240);
  const verificationNotes = validateText(payload.verificationNotes, 1200);
  const sourcePackageNote = validateText(payload.sourcePackageNote, 400);
  const rightsStatus = (payload.rightsStatus || 'de_verificat') as RightsStatus;

  if (titleOriginal.length < 2) {
    return { ok: false, error: 'Titlul original trebuie să aibă cel puțin 2 caractere.' };
  }
  if (titleRo.length < 2) {
    return { ok: false, error: 'Titlul în limba română trebuie să aibă cel puțin 2 caractere.' };
  }
  if (descriptionRo.length < 10) {
    return { ok: false, error: 'Descrierea în română trebuie să aibă cel puțin 10 caractere.' };
  }
  if (!VALID_CATEGORY_IDS.has(categoryId)) {
    return { ok: false, error: 'Selectează o categorie validă.' };
  }
  if (!VALID_RIGHTS_STATUSES.has(rightsStatus)) {
    return { ok: false, error: 'Status de verificare invalid.' };
  }

  const officialUrl = validateSafeHttpsUrl(String(payload.officialUrl || ''));
  if (!officialUrl) {
    return { ok: false, error: 'URL-ul sursei oficiale trebuie să fie o adresă HTTPS validă.' };
  }
  const officialEmbedUrl = validateOfficialEmbedUrl(String(payload.officialEmbedUrl || ''), {
    allowEmpty: true,
  });
  if (officialEmbedUrl === null) {
    return {
      ok: false,
      error:
        'URL-ul playerului oficial trebuie să fie HTTPS de pe youtube-nocookie.com/embed/... sau player.vimeo.com/video/...',
    };
  }
  const licenseUrl = validateSafeHttpsUrl(String(payload.licenseUrl || ''), {
    allowEmpty: true,
  });
  if (licenseUrl === null) {
    return { ok: false, error: 'URL-ul licenței trebuie să fie o adresă HTTPS validă.' };
  }
  const thumbnailUrl = validateSafeHttpsUrl(String(payload.thumbnailUrl || ''), {
    allowEmpty: true,
    allowLocalAsset: true,
  });
  if (thumbnailUrl === null) {
    return { ok: false, error: 'Imaginea trebuie să fie un URL HTTPS valid.' };
  }
  const subtitleUrl = validateSafeHttpsUrl(String(payload.subtitleUrl || ''), {
    allowEmpty: true,
  });
  if (subtitleUrl === null) {
    return { ok: false, error: 'URL-ul subtitrării trebuie să fie HTTPS valid.' };
  }
  const rightsProofUrl = validateSafeHttpsUrl(String(payload.rightsProofUrl || ''), {
    allowEmpty: true,
  });
  if (rightsProofUrl === null) {
    return { ok: false, error: 'URL-ul dovezii de acord trebuie să fie HTTPS valid.' };
  }
  const cloudStatus = getCloudStorageStatus();
  const cloudMediaUrl = validateSafeHttpsUrl(String(payload.cloudMediaUrl || ''), {
    allowEmpty: true,
    allowedHosts:
      cloudStatus.allowedHosts.length > 0 ? cloudStatus.allowedHosts : undefined,
  });
  if (cloudMediaUrl === null) {
    return {
      ok: false,
      error:
        cloudStatus.allowedHosts.length > 0
          ? `Adresa fișierului cloud trebuie să fie HTTPS pe unul din domeniile permise: ${cloudStatus.allowedHosts.join(', ')}.`
          : 'Adresa fișierului cloud trebuie să fie o adresă HTTPS publică validă.',
    };
  }

  const onlineRights = Boolean(payload.onlineRights);
  const cableRights = Boolean(payload.cableRights);
  const translationDubbingAllowed = Boolean(payload.translationDubbingAllowed);
  const externalLinkAllowed = Boolean(payload.externalLinkAllowed);
  const published = Boolean(payload.published);

  const complianceError = validateRightsCompliance({
    rightsStatus,
    published,
    author,
    officialUrl,
    licenseUrl,
    onlineRights,
    cableRights,
    territories,
    rightsProofRef,
  });
  if (complianceError) {
    return { ok: false, error: complianceError };
  }

  const db = loadDb();
  const now = new Date().toISOString();
  const suffix = crypto.randomBytes(3).toString('hex');
  const id = `vl-${slugify(titleRo).slice(0, 28) || 'item'}-${suffix}`;
  const slug = `${slugify(titleRo).slice(0, 48) || 'video'}-${suffix}`;

  const item: VideoLibraryRecord = {
    id,
    slug,
    titleOriginal,
    titleRo,
    descriptionRo,
    categoryId,
    sourceKey,
    sourceName,
    author,
    bibleReference: bibleReference || undefined,
    durationLabel,
    language,
    subtitleInfo,
    subtitleUrl,
    thumbnailUrl: thumbnailUrl || '/src/assets/images/news_bible_study_1798273689700.jpg',
    thumbnailAttribution,
    officialUrl,
    officialEmbedUrl,
    licenseName,
    licenseUrl,
    onlineRights,
    cableRights,
    territories,
    translationDubbingAllowed,
    rightsProofRef,
    rightsProofUrl,
    rightsStatus,
    verificationNotes,
    cloudMediaUrl,
    mediaFormat: detectMediaFormat(cloudMediaUrl),
    externalLinkAllowed,
    published: isApprovedStatus(rightsStatus) ? published : false,
    sourcePackageNote: sourcePackageNote || undefined,
    createdAt: now,
    updatedAt: now,
    verifiedAt: isApprovedStatus(rightsStatus) ? now : null,
  };

  db.items.unshift(item);
  saveDb(db);
  return { ok: true, item };
}

export function updateVideoLibraryItem(
  id: string,
  payload: VideoLibraryWritePayload
): { ok: true; item: VideoLibraryRecord } | { ok: false; error: string; status?: number } {
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Înregistrarea nu a fost găsită.', status: 404 };
  }
  const existing = db.items[idx];

  const titleOriginal =
    payload.titleOriginal !== undefined
      ? validateText(payload.titleOriginal, 180)
      : existing.titleOriginal;
  const titleRo =
    payload.titleRo !== undefined ? validateText(payload.titleRo, 180) : existing.titleRo;
  const descriptionRo =
    payload.descriptionRo !== undefined
      ? validateText(payload.descriptionRo, 600)
      : existing.descriptionRo;

  if (titleOriginal.length < 2 || titleRo.length < 2) {
    return { ok: false, error: 'Titlurile trebuie să aibă cel puțin 2 caractere.' };
  }
  if (descriptionRo.length < 10) {
    return { ok: false, error: 'Descrierea trebuie să aibă cel puțin 10 caractere.' };
  }

  const categoryId =
    payload.categoryId !== undefined
      ? (payload.categoryId as VideoCategoryId)
      : existing.categoryId;
  if (!VALID_CATEGORY_IDS.has(categoryId)) {
    return { ok: false, error: 'Categorie invalidă.' };
  }

  const rightsStatus =
    payload.rightsStatus !== undefined
      ? (payload.rightsStatus as RightsStatus)
      : existing.rightsStatus;
  if (!VALID_RIGHTS_STATUSES.has(rightsStatus)) {
    return { ok: false, error: 'Status de verificare invalid.' };
  }

  const officialUrl =
    payload.officialUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.officialUrl || ''))
      : existing.officialUrl;
  if (!officialUrl) {
    return { ok: false, error: 'URL-ul sursei oficiale trebuie să fie HTTPS valid.' };
  }

  const officialEmbedUrl =
    payload.officialEmbedUrl !== undefined
      ? validateOfficialEmbedUrl(String(payload.officialEmbedUrl || ''), {
          allowEmpty: true,
        })
      : existing.officialEmbedUrl || '';
  if (officialEmbedUrl === null) {
    return {
      ok: false,
      error:
        'URL-ul playerului oficial trebuie să fie HTTPS de pe youtube-nocookie.com/embed/... sau player.vimeo.com/video/...',
    };
  }

  const licenseUrl =
    payload.licenseUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.licenseUrl || ''), { allowEmpty: true })
      : existing.licenseUrl;
  if (licenseUrl === null) {
    return { ok: false, error: 'URL-ul licenței trebuie să fie HTTPS valid.' };
  }

  const thumbnailUrl =
    payload.thumbnailUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.thumbnailUrl || ''), {
          allowEmpty: true,
          allowLocalAsset: true,
        })
      : existing.thumbnailUrl;
  if (thumbnailUrl === null) {
    return { ok: false, error: 'URL-ul imaginii trebuie să fie HTTPS valid.' };
  }

  const subtitleUrl =
    payload.subtitleUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.subtitleUrl || ''), { allowEmpty: true })
      : existing.subtitleUrl;
  if (subtitleUrl === null) {
    return { ok: false, error: 'URL-ul subtitrării trebuie să fie HTTPS valid.' };
  }

  const rightsProofUrl =
    payload.rightsProofUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.rightsProofUrl || ''), { allowEmpty: true })
      : existing.rightsProofUrl;
  if (rightsProofUrl === null) {
    return { ok: false, error: 'URL-ul dovezii de acord trebuie să fie HTTPS valid.' };
  }

  const cloudStatus = getCloudStorageStatus();
  const cloudMediaUrl =
    payload.cloudMediaUrl !== undefined
      ? validateSafeHttpsUrl(String(payload.cloudMediaUrl || ''), {
          allowEmpty: true,
          allowedHosts:
            cloudStatus.allowedHosts.length > 0 ? cloudStatus.allowedHosts : undefined,
        })
      : existing.cloudMediaUrl;
  if (cloudMediaUrl === null) {
    return {
      ok: false,
      error:
        cloudStatus.allowedHosts.length > 0
          ? `Adresa fișierului cloud trebuie să fie HTTPS pe unul din domeniile permise: ${cloudStatus.allowedHosts.join(', ')}.`
          : 'Adresa fișierului cloud trebuie să fie o adresă HTTPS publică validă.',
    };
  }

  const author =
    payload.author !== undefined ? validateText(payload.author, 160) : existing.author;
  const territories =
    payload.territories !== undefined
      ? validateText(payload.territories, 160)
      : existing.territories;
  const rightsProofRef =
    payload.rightsProofRef !== undefined
      ? validateText(payload.rightsProofRef, 240)
      : existing.rightsProofRef;
  const onlineRights =
    payload.onlineRights !== undefined
      ? Boolean(payload.onlineRights)
      : existing.onlineRights;
  const cableRights =
    payload.cableRights !== undefined
      ? Boolean(payload.cableRights)
      : existing.cableRights;

  // Dacă un material este retras înapoi în „De verificat” / „Așteaptă acordul”, dezactivăm publicarea automat
  let published =
    payload.published !== undefined ? Boolean(payload.published) : existing.published;
  if (!isApprovedStatus(rightsStatus)) {
    if (payload.published === true) {
      return {
        ok: false,
        error:
          'Nu poți publica un material neverificat. Setează mai întâi statusul la „Aprobat pentru online” sau „Aprobat pentru cablu”.',
      };
    }
    published = false;
  }

  const complianceError = validateRightsCompliance({
    rightsStatus,
    published,
    author,
    officialUrl,
    licenseUrl,
    onlineRights,
    cableRights,
    territories,
    rightsProofRef,
  });
  if (complianceError) {
    return { ok: false, error: complianceError };
  }

  const now = new Date().toISOString();
  const updated: VideoLibraryRecord = {
    ...existing,
    titleOriginal,
    titleRo,
    descriptionRo,
    categoryId,
    sourceKey:
      payload.sourceKey !== undefined &&
      VALID_SOURCE_KEYS.has(payload.sourceKey as VideoSourceKey)
        ? (payload.sourceKey as VideoSourceKey)
        : existing.sourceKey,
    sourceName:
      payload.sourceName !== undefined
        ? validateText(payload.sourceName, 100) || existing.sourceName
        : existing.sourceName,
    author,
    bibleReference:
      payload.bibleReference !== undefined
        ? validateText(payload.bibleReference, 160) || undefined
        : existing.bibleReference,
    durationLabel:
      payload.durationLabel !== undefined
        ? validateText(payload.durationLabel, 80) || existing.durationLabel
        : existing.durationLabel,
    language:
      payload.language !== undefined
        ? validateText(payload.language, 80) || existing.language
        : existing.language,
    subtitleInfo:
      payload.subtitleInfo !== undefined
        ? validateText(payload.subtitleInfo, 120) || existing.subtitleInfo
        : existing.subtitleInfo,
    subtitleUrl,
    thumbnailUrl: thumbnailUrl || '/src/assets/images/news_bible_study_1798273689700.jpg',
    thumbnailAttribution:
      payload.thumbnailAttribution !== undefined
        ? validateText(payload.thumbnailAttribution, 160)
        : existing.thumbnailAttribution,
    officialUrl,
    officialEmbedUrl,
    licenseName:
      payload.licenseName !== undefined
        ? validateText(payload.licenseName, 140) || existing.licenseName
        : existing.licenseName,
    licenseUrl,
    onlineRights,
    cableRights,
    territories,
    translationDubbingAllowed:
      payload.translationDubbingAllowed !== undefined
        ? Boolean(payload.translationDubbingAllowed)
        : existing.translationDubbingAllowed,
    rightsProofRef,
    rightsProofUrl,
    rightsStatus,
    verificationNotes:
      payload.verificationNotes !== undefined
        ? validateText(payload.verificationNotes, 1200)
        : existing.verificationNotes,
    cloudMediaUrl,
    mediaFormat: detectMediaFormat(cloudMediaUrl),
    externalLinkAllowed:
      payload.externalLinkAllowed !== undefined
        ? Boolean(payload.externalLinkAllowed)
        : existing.externalLinkAllowed,
    published,
    sourcePackageNote:
      payload.sourcePackageNote !== undefined
        ? validateText(payload.sourcePackageNote, 400) || undefined
        : existing.sourcePackageNote,
    updatedAt: now,
    verifiedAt: isApprovedStatus(rightsStatus) ? existing.verifiedAt ?? now : null,
  };

  db.items[idx] = updated;
  saveDb(db);
  return { ok: true, item: updated };
}

export function deleteVideoLibraryItem(
  id: string
): { ok: true } | { ok: false; error: string; status: number } {
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Înregistrarea nu a fost găsită.', status: 404 };
  }
  db.items.splice(idx, 1);
  saveDb(db);
  return { ok: true };
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type BibleStudyCategoryId =
  | 'viata-si-invataturile-lui-isus'
  | 'vechiul-si-noul-testament'
  | 'familie-si-viata-crestina';

export interface BibleStudyCategory {
  id: BibleStudyCategoryId;
  label: string;
  description: string;
}

export const BIBLE_STUDY_CATEGORIES: BibleStudyCategory[] = [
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

export const VALID_CATEGORY_IDS = new Set<BibleStudyCategoryId>(
  BIBLE_STUDY_CATEGORIES.map((c) => c.id)
);

export const MAX_HOME_FEATURED_STUDIES = 3;
export const DEFAULT_LICENSE_NAME = 'CC BY-NC-SA 4.0';
export const DEFAULT_LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';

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

interface BibleStudiesDb {
  version: number;
  updatedAt: string;
  items: BibleStudyItem[];
}

interface AdminAuthStore {
  salt: string;
  hash: string;
  claimedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STUDIES_FILE = path.join(DATA_DIR, 'bible-studies.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const ADMIN_SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const INITIAL_SEED_ITEMS: BibleStudyItem[] = [
  {
    id: 'bt-life-of-jesus',
    titleRo: 'Viața lui Isus în ordine cronologică',
    descriptionRo:
      'Un parcurs biblic clar prin cele patru Evanghelii, care urmărește lucrarea, minunile, învățăturile și jertfa Domnului Isus Hristos în succesiunea lor cronologică.',
    author: 'Mike Mazzalongo',
    categoryId: 'viata-si-invataturile-lui-isus',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/life-of-jesus',
    thumbnailUrl: 'https://bibletalk.tv/images/series/16x9/life-of-jesus.jpg',
    embedUrl: 'https://www.youtube.com/embed/videoseries?list=PLF9A71BB7687BC456',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: true,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    publishedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'bt-gospel-of-john',
    titleRo: 'Evanghelia după Ioan: Isus – Dumnezeu și Om',
    descriptionRo:
      'Studiu aprofundat al Evangheliei după Ioan, concentrat pe semnele care dovedesc divinitatea lui Hristos și pe chemarea la credință și viață veșnică.',
    author: 'Mike Mazzalongo',
    categoryId: 'viata-si-invataturile-lui-isus',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/gospel-of-john',
    thumbnailUrl: 'https://bibletalk.tv/images/series/16x9/gospel-of-john.jpg',
    embedUrl:
      'https://www.youtube.com/embed/videoseries?list=PLvYBAquZ0mOHaVpINRMLeL0P0DmK2c3M4',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: false,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
    publishedAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'bt-genesis',
    titleRo: 'Geneza: Cartea de temelie a Bibliei',
    descriptionRo:
      'O prezentare pe capitole a primei cărți a Scripturii — de la Creație și legământul cu Avraam până la istoria lui Iosif și providența lui Dumnezeu.',
    author: 'Mike Mazzalongo',
    categoryId: 'vechiul-si-noul-testament',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/genesis',
    thumbnailUrl: 'https://bibletalk.tv/images/series/16x9/genesis.jpg',
    embedUrl:
      'https://www.youtube.com/embed/videoseries?list=PLvYBAquZ0mOFtp6xHpjf2btZQOH_6eV4o',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: true,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-08T10:00:00.000Z',
    publishedAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'bt-psalms',
    titleRo: 'Psalmii pentru începători',
    descriptionRo:
      'Introducere practică în cartea Psalmilor: cum să citim și să ne rugăm cu psalmii de laudă, pocăință, încredere și mângâiere în vremuri de încercare.',
    author: 'Mike Mazzalongo',
    categoryId: 'vechiul-si-noul-testament',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/psalms',
    thumbnailUrl: 'https://bibletalk.tv/images/series/16x9/psalms.jpg',
    embedUrl:
      'https://www.youtube.com/embed/videoseries?list=PLvYBAquZ0mOGFk0xS4o4wcMD7vVU94JtS',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: false,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    publishedAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: 'bt-marriage-prep-101',
    titleRo: 'Pregătirea pentru căsătorie: Temelia familiei creștine',
    descriptionRo:
      'Învățături biblice esențiale despre legământul căsătoriei, comunicare, respect reciproc și zidirea unui cămin întemeiat pe principiile lui Hristos.',
    author: 'Mike Mazzalongo',
    categoryId: 'familie-si-viata-crestina',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/marriage-prep-101',
    thumbnailUrl: 'https://bibletalk.tv/images/series/16x9/marriage-prep-101.jpg',
    embedUrl:
      'https://www.youtube.com/embed/videoseries?list=PLvYBAquZ0mOEL1IzSUdnc81Hcy7hSDnyX',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: true,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
    publishedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    id: 'bt-christianity-for-beginners',
    titleRo: 'Creștinismul pentru începători',
    descriptionRo:
      'Răspunsuri biblice accesibile despre existența lui Dumnezeu, autoritatea Scripturii, persoana lui Isus și primii pași în viața de credință.',
    author: 'Mike Mazzalongo',
    categoryId: 'familie-si-viata-crestina',
    sourceName: 'BibleTalk.tv',
    originalUrl: 'https://bibletalk.tv/christianity-for-beginners',
    thumbnailUrl:
      'https://bibletalk.tv/images/series/16x9/christianity-for-beginners.jpg',
    embedUrl: 'https://www.youtube.com/embed/videoseries?list=PLCAD01C9C1681B441',
    embedAllowed: true,
    licenseName: DEFAULT_LICENSE_NAME,
    licenseUrl: DEFAULT_LICENSE_URL,
    licenseVerified: true,
    published: true,
    featuredOnHome: false,
    languageNote: 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: '2026-12-19T10:00:00.000Z',
    updatedAt: '2026-12-19T10:00:00.000Z',
    publishedAt: '2026-12-19T10:00:00.000Z',
  },
];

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

function loadDb(): BibleStudiesDb {
  ensureDataDir();
  if (!fs.existsSync(STUDIES_FILE)) {
    const initial: BibleStudiesDb = {
      version: 1,
      updatedAt: new Date().toISOString(),
      items: INITIAL_SEED_ITEMS,
    };
    atomicWriteJson(STUDIES_FILE, initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STUDIES_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<BibleStudiesDb>;
    if (!Array.isArray(parsed.items)) {
      throw new Error('Invalid bible-studies.json');
    }
    return {
      version: parsed.version ?? 1,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      items: parsed.items,
    };
  } catch {
    const fallback: BibleStudiesDb = {
      version: 1,
      updatedAt: new Date().toISOString(),
      items: INITIAL_SEED_ITEMS,
    };
    atomicWriteJson(STUDIES_FILE, fallback);
    return fallback;
  }
}

function saveDb(db: BibleStudiesDb): void {
  db.updatedAt = new Date().toISOString();
  atomicWriteJson(STUDIES_FILE, db);
}

// ============================================================================
// Validare strictă a URL-urilor (doar surse oficiale HTTPS, fără javascript:/data:)
// ============================================================================

export function validateOriginalBibleTalkUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'bibletalk.tv' && host !== 'www.bibletalk.tv') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeAndValidateEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.length > 500) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();

    // Acceptă link YouTube standard și îl normalizează în URL oficial de embed
    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.toString();
      }
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
          return `https://www.youtube.com/embed/${v}`;
        }
      }
      if (parsed.pathname === '/playlist') {
        const list = parsed.searchParams.get('list');
        if (list && /^[a-zA-Z0-9_-]{10,64}$/.test(list)) {
          return `https://www.youtube.com/embed/videoseries?list=${list}`;
        }
      }
      return null;
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}`;
      }
      return null;
    }

    if (host === 'www.youtube-nocookie.com' && parsed.pathname.startsWith('/embed/')) {
      return parsed.toString();
    }

    if (host === 'player.vimeo.com' && /^\/video\/\d+/.test(parsed.pathname)) {
      return parsed.toString();
    }

    if (host === 'vimeo.com' && /^\/\d+/.test(parsed.pathname)) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (/^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function validateThumbnailUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.length > 500) return null;
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateLicenseUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return DEFAULT_LICENSE_URL;
  if (trimmed.length > 300) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'creativecommons.org' && host !== 'bibletalk.tv' && host !== 'www.bibletalk.tv') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

// ============================================================================
// Interogări publice și de administrare
// ============================================================================

export function getPublicBibleStudies(): {
  categories: BibleStudyCategory[];
  items: BibleStudyItem[];
  featured: BibleStudyItem[];
  updatedAt: string;
} {
  const db = loadDb();
  const publishedItems = db.items.filter(
    (item) => item.published && item.licenseVerified
  );
  const featured = publishedItems
    .filter((item) => item.featuredOnHome)
    .slice(0, MAX_HOME_FEATURED_STUDIES);

  return {
    categories: BIBLE_STUDY_CATEGORIES,
    items: publishedItems,
    featured,
    updatedAt: db.updatedAt,
  };
}

export function getAdminBibleStudies(): {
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
} {
  const db = loadDb();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const publishedItems = db.items.filter((i) => i.published && i.licenseVerified);
  const publishedLast7Days = publishedItems.filter(
    (i) => i.publishedAt && Date.parse(i.publishedAt) >= sevenDaysAgo
  ).length;

  return {
    categories: BIBLE_STUDY_CATEGORIES,
    items: db.items,
    stats: {
      total: db.items.length,
      published: publishedItems.length,
      featuredOnHome: publishedItems.filter((i) => i.featuredOnHome).length,
      maxHomeFeatured: MAX_HOME_FEATURED_STUDIES,
      publishedLast7Days,
      weeklyRecommendation:
        'Recomandare editorială: publică maximum 1 material nou pe săptămână, după verificarea individuală a licenței.',
    },
    updatedAt: db.updatedAt,
  };
}

export interface BibleStudyWritePayload {
  titleRo?: unknown;
  descriptionRo?: unknown;
  author?: unknown;
  categoryId?: unknown;
  originalUrl?: unknown;
  thumbnailUrl?: unknown;
  embedUrl?: unknown;
  embedAllowed?: unknown;
  licenseName?: unknown;
  licenseUrl?: unknown;
  licenseVerified?: unknown;
  published?: unknown;
  featuredOnHome?: unknown;
  languageNote?: unknown;
}

export function createBibleStudy(
  payload: BibleStudyWritePayload
): { ok: true; item: BibleStudyItem } | { ok: false; error: string } {
  const titleRo = typeof payload.titleRo === 'string' ? payload.titleRo.trim() : '';
  const descriptionRo =
    typeof payload.descriptionRo === 'string' ? payload.descriptionRo.trim() : '';
  const author =
    typeof payload.author === 'string' ? payload.author.trim().slice(0, 100) : '';
  const categoryId = payload.categoryId as BibleStudyCategoryId;

  if (titleRo.length < 3 || titleRo.length > 160) {
    return { ok: false, error: 'Titlul în limba română trebuie să aibă între 3 și 160 de caractere.' };
  }
  if (descriptionRo.length < 10 || descriptionRo.length > 500) {
    return {
      ok: false,
      error: 'Descrierea scurtă trebuie să aibă între 10 și 500 de caractere.',
    };
  }
  if (!VALID_CATEGORY_IDS.has(categoryId)) {
    return { ok: false, error: 'Selectează una dintre cele 3 categorii disponibile.' };
  }

  const originalUrl =
    typeof payload.originalUrl === 'string'
      ? validateOriginalBibleTalkUrl(payload.originalUrl)
      : null;
  if (!originalUrl) {
    return {
      ok: false,
      error: 'Linkul original trebuie să fie o adresă HTTPS validă de pe bibletalk.tv.',
    };
  }

  const rawEmbed = typeof payload.embedUrl === 'string' ? payload.embedUrl : '';
  const embedUrl = normalizeAndValidateEmbedUrl(rawEmbed);
  if (embedUrl === null) {
    return {
      ok: false,
      error:
        'Linkul pentru playerul oficial trebuie să fie un URL HTTPS oficial YouTube sau Vimeo (sau lăsat gol).',
    };
  }

  const rawThumb = typeof payload.thumbnailUrl === 'string' ? payload.thumbnailUrl : '';
  const thumbnailUrl = validateThumbnailUrl(rawThumb);
  if (thumbnailUrl === null) {
    return {
      ok: false,
      error: 'Linkul imaginii reprezentative trebuie să fie o adresă HTTPS validă.',
    };
  }

  const licenseName =
    typeof payload.licenseName === 'string' && payload.licenseName.trim()
      ? payload.licenseName.trim().slice(0, 80)
      : DEFAULT_LICENSE_NAME;
  const licenseUrl = validateLicenseUrl(
    typeof payload.licenseUrl === 'string' ? payload.licenseUrl : DEFAULT_LICENSE_URL
  );
  if (!licenseUrl) {
    return {
      ok: false,
      error: 'Linkul licenței trebuie să fie de pe creativecommons.org sau bibletalk.tv.',
    };
  }

  const licenseVerified = Boolean(payload.licenseVerified);
  const published = Boolean(payload.published);
  const featuredOnHome = Boolean(payload.featuredOnHome);
  const embedAllowed = Boolean(payload.embedAllowed) && Boolean(embedUrl);

  if (published && !licenseVerified) {
    return {
      ok: false,
      error:
        'Nu poți publica materialul înainte de a verifica și confirma licența (CC BY-NC-SA 4.0).',
    };
  }

  const db = loadDb();

  if (featuredOnHome) {
    const currentFeatured = db.items.filter((i) => i.featuredOnHome).length;
    if (currentFeatured >= MAX_HOME_FEATURED_STUDIES) {
      return {
        ok: false,
        error: `Pe pagina principală pot apărea maximum ${MAX_HOME_FEATURED_STUDIES} materiale. Debifează mai întâi un alt studiu de pe prima pagină.`,
      };
    }
  }

  const now = new Date().toISOString();
  const slugPart = titleRo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const id = `bt-${slugPart || 'studiu'}-${crypto.randomBytes(3).toString('hex')}`;

  const newItem: BibleStudyItem = {
    id,
    titleRo,
    descriptionRo,
    author,
    categoryId,
    sourceName: 'BibleTalk.tv',
    originalUrl,
    thumbnailUrl:
      thumbnailUrl || '/src/assets/images/news_bible_study_1798273689700.jpg',
    embedUrl,
    embedAllowed,
    licenseName,
    licenseUrl,
    licenseVerified,
    published,
    featuredOnHome: published ? featuredOnHome : false,
    languageNote:
      typeof payload.languageNote === 'string' && payload.languageNote.trim()
        ? payload.languageNote.trim().slice(0, 120)
        : 'Lecții video în limba engleză · sursă oficială BibleTalk.tv',
    createdAt: now,
    updatedAt: now,
    publishedAt: published ? now : null,
  };

  db.items.unshift(newItem);
  saveDb(db);
  return { ok: true, item: newItem };
}

export function updateBibleStudy(
  id: string,
  payload: BibleStudyWritePayload
): { ok: true; item: BibleStudyItem } | { ok: false; error: string; status?: number } {
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Materialul nu a fost găsit.', status: 404 };
  }

  const existing = db.items[idx];

  const titleRo =
    payload.titleRo !== undefined
      ? typeof payload.titleRo === 'string'
        ? payload.titleRo.trim()
        : ''
      : existing.titleRo;
  if (titleRo.length < 3 || titleRo.length > 160) {
    return { ok: false, error: 'Titlul în limba română trebuie să aibă între 3 și 160 de caractere.' };
  }

  const descriptionRo =
    payload.descriptionRo !== undefined
      ? typeof payload.descriptionRo === 'string'
        ? payload.descriptionRo.trim()
        : ''
      : existing.descriptionRo;
  if (descriptionRo.length < 10 || descriptionRo.length > 500) {
    return {
      ok: false,
      error: 'Descrierea scurtă trebuie să aibă între 10 și 500 de caractere.',
    };
  }

  const author =
    payload.author !== undefined
      ? typeof payload.author === 'string'
        ? payload.author.trim().slice(0, 100)
        : ''
      : existing.author;

  const categoryId =
    payload.categoryId !== undefined
      ? (payload.categoryId as BibleStudyCategoryId)
      : existing.categoryId;
  if (!VALID_CATEGORY_IDS.has(categoryId)) {
    return { ok: false, error: 'Selectează una dintre cele 3 categorii disponibile.' };
  }

  let originalUrl = existing.originalUrl;
  if (payload.originalUrl !== undefined) {
    const validated =
      typeof payload.originalUrl === 'string'
        ? validateOriginalBibleTalkUrl(payload.originalUrl)
        : null;
    if (!validated) {
      return {
        ok: false,
        error: 'Linkul original trebuie să fie o adresă HTTPS validă de pe bibletalk.tv.',
      };
    }
    originalUrl = validated;
  }

  let embedUrl = existing.embedUrl;
  if (payload.embedUrl !== undefined) {
    const validated =
      typeof payload.embedUrl === 'string'
        ? normalizeAndValidateEmbedUrl(payload.embedUrl)
        : null;
    if (validated === null) {
      return {
        ok: false,
        error:
          'Linkul playerului oficial trebuie să fie un URL HTTPS oficial YouTube sau Vimeo (sau gol).',
      };
    }
    embedUrl = validated;
  }

  let thumbnailUrl = existing.thumbnailUrl;
  if (payload.thumbnailUrl !== undefined) {
    const validated =
      typeof payload.thumbnailUrl === 'string'
        ? validateThumbnailUrl(payload.thumbnailUrl)
        : null;
    if (validated === null) {
      return {
        ok: false,
        error: 'Linkul imaginii reprezentative trebuie să fie o adresă HTTPS validă.',
      };
    }
    thumbnailUrl = validated || '/src/assets/images/news_bible_study_1798273689700.jpg';
  }

  const licenseName =
    payload.licenseName !== undefined
      ? typeof payload.licenseName === 'string' && payload.licenseName.trim()
        ? payload.licenseName.trim().slice(0, 80)
        : DEFAULT_LICENSE_NAME
      : existing.licenseName;

  let licenseUrl = existing.licenseUrl;
  if (payload.licenseUrl !== undefined) {
    const validated =
      typeof payload.licenseUrl === 'string'
        ? validateLicenseUrl(payload.licenseUrl)
        : null;
    if (!validated) {
      return {
        ok: false,
        error: 'Linkul licenței trebuie să fie de pe creativecommons.org sau bibletalk.tv.',
      };
    }
    licenseUrl = validated;
  }

  const licenseVerified =
    payload.licenseVerified !== undefined
      ? Boolean(payload.licenseVerified)
      : existing.licenseVerified;

  let published =
    payload.published !== undefined ? Boolean(payload.published) : existing.published;

  if (!licenseVerified) {
    // Dacă licența este debifată, dezactivăm automat publicarea pentru siguranță juridică
    if (payload.published === true) {
      return {
        ok: false,
        error:
          'Nu poți activa publicarea fără confirmarea verificării licenței (CC BY-NC-SA 4.0).',
      };
    }
    published = false;
  }

  let featuredOnHome =
    payload.featuredOnHome !== undefined
      ? Boolean(payload.featuredOnHome)
      : existing.featuredOnHome;

  if (!published) {
    featuredOnHome = false;
  }

  if (featuredOnHome && !existing.featuredOnHome) {
    const otherFeatured = db.items.filter(
      (i) => i.id !== id && i.featuredOnHome && i.published
    ).length;
    if (otherFeatured >= MAX_HOME_FEATURED_STUDIES) {
      return {
        ok: false,
        error: `Pe pagina principală pot fi afișate maximum ${MAX_HOME_FEATURED_STUDIES} materiale. Debifează mai întâi unul dintre cele active.`,
      };
    }
  }

  const embedAllowed =
    payload.embedAllowed !== undefined
      ? Boolean(payload.embedAllowed) && Boolean(embedUrl)
      : existing.embedAllowed && Boolean(embedUrl);

  const now = new Date().toISOString();
  const updated: BibleStudyItem = {
    ...existing,
    titleRo,
    descriptionRo,
    author,
    categoryId,
    originalUrl,
    thumbnailUrl,
    embedUrl,
    embedAllowed,
    licenseName,
    licenseUrl,
    licenseVerified,
    published,
    featuredOnHome,
    languageNote:
      payload.languageNote !== undefined &&
      typeof payload.languageNote === 'string' &&
      payload.languageNote.trim()
        ? payload.languageNote.trim().slice(0, 120)
        : existing.languageNote,
    updatedAt: now,
    publishedAt: published ? existing.publishedAt ?? now : null,
  };

  db.items[idx] = updated;
  saveDb(db);
  return { ok: true, item: updated };
}

export function deleteBibleStudy(
  id: string
): { ok: true } | { ok: false; error: string; status: number } {
  const db = loadDb();
  const idx = db.items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Materialul nu a fost găsit.', status: 404 };
  }
  db.items.splice(idx, 1);
  saveDb(db);
  return { ok: true };
}

// ============================================================================
// Autentificare securizată pentru Panoul de Administrare
// - Prioritate 1: process.env.ADMIN_PASSCODE (suprascrie orice hash local)
// - Prioritate 2: configurare inițială unică cu scrypt + salt (data/admin-auth.json)
// - Prioritate 3: sesiune Google Admin deja verificată (în server.ts)
// ============================================================================

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function loadClaimedAdminAuth(): AdminAuthStore | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AdminAuthStore>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        claimedAt: parsed.claimedAt || '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getAdminAuthStatus(): {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
} {
  if (getEnvAdminPasscode().length > 0) {
    return { configured: true, mode: 'env' };
  }
  if (loadClaimedAdminAuth()) {
    return { configured: true, mode: 'claimed' };
  }
  return { configured: false, mode: 'unclaimed' };
}

function hashPasswordScrypt(password: string, saltHex: string): Buffer {
  return crypto.scryptSync(password, saltHex, 64);
}

export function claimInitialAdminPassword(
  password: string
): { ok: true; token: string } | { ok: false; error: string; status: number } {
  const status = getAdminAuthStatus();
  if (status.configured) {
    return {
      ok: false,
      error: 'Parola de administrare este deja configurată.',
      status: 409,
    };
  }

  const trimmed = password.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    return {
      ok: false,
      error: 'Parola de administrare trebuie să aibă cel puțin 8 caractere.',
      status: 400,
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasswordScrypt(trimmed, salt).toString('hex');
  const record: AdminAuthStore = {
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };

  ensureDataDir();
  try {
    // Scriere atomică exclusivă pentru a preveni condiții de cursă la prima configurare
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf-8',
      flag: 'wx',
    });
  } catch {
    return {
      ok: false,
      error: 'Parola de administrare a fost deja configurată.',
      status: 409,
    };
  }

  return { ok: true, token: createAdminBearerToken() };
}

export function verifyAdminPassword(password: string): boolean {
  const candidate = password.trim();
  if (!candidate || candidate.length > 128) return false;

  const envPass = getEnvAdminPasscode();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const stored = loadClaimedAdminAuth();
  if (!stored) return false;

  const expected = Buffer.from(stored.hash, 'hex');
  const actual = hashPasswordScrypt(candidate, stored.salt);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function createAdminBearerToken(): string {
  const payload = {
    role: 'admin',
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `adm.${encoded}.${sig}`;
}

export function verifyAdminBearerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer adm.')) return false;
  const raw = authHeader.slice('Bearer adm.'.length).trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return false;

  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as { role?: string; exp?: number };
    if (decoded.role !== 'admin' || !decoded.exp || decoded.exp < Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

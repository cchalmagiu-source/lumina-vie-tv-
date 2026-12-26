import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type InternalTradition = 'neoprotestant' | 'catholic' | 'orthodox';

export interface NewsComment {
  id: string;
  authorName: string;
  authorPicture?: string;
  text: string;
  createdAt: string;
  createdAtRo: string;
}

/**
 * Structura internă stocată pe server.
 * IMPORTANT: câmpul `internalTradition` NU este expus niciodată către frontend/API public!
 */
interface StoredNewsArticle {
  id: string;
  slug: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  dateLabel: string;
  imageUrl: string;
  imageAlt: string;
  summary: string;
  keyPoints: string[];
  commentaryParagraphs: string[];
  readingTimeMinutes: number;
  wordCount: number;
  internalTradition: InternalTradition;
  createdAt: string;
  audioReady: boolean;
  comments: NewsComment[];
}

export interface PublicNewsArticle {
  id: string;
  slug: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  dateLabel: string;
  imageUrl: string;
  imageAlt: string;
  summary: string;
  keyPoints: string[];
  commentaryParagraphs: string[];
  readingTimeMinutes: number;
  wordCount: number;
  audioUrl: string;
  audioReady: boolean;
  commentsCount: number;
}

export interface PublicNewsDetail extends PublicNewsArticle {
  comments: NewsComment[];
}

interface NewsDatabaseFile {
  version: number;
  lastRefreshAt: string | null;
  nextRefreshAt: string;
  articles: StoredNewsArticle[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUDIO_DIR = path.join(DATA_DIR, 'audio');
const DB_FILE = path.join(DATA_DIR, 'news-db.json');

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const MAX_ARCHIVE_ARTICLES = 48;
const DAILY_TARGET = { neoprotestant: 6, catholic: 3, orthodox: 3 } as const;
const BATCH_UPDATE = { neoprotestant: 2, catholic: 1, orthodox: 1 } as const;

const EDITORIAL_IMAGES: Record<string, { src: string; alt: string }> = {
  worship: {
    src: '/src/assets/images/news_worship_gathering_1798273689246.jpg',
    alt: 'Comunitate creștină adunată în închinare într-un lăcaș luminos',
  },
  bible: {
    src: '/src/assets/images/news_bible_study_1798273689700.jpg',
    alt: 'Biblie deschisă pe o masă de lemn în lumina dimineții',
  },
  aid: {
    src: '/src/assets/images/news_humanitarian_aid_1798273690310.jpg',
    alt: 'Voluntari pregătind pachete cu ajutoare umanitare pentru familii',
  },
  church: {
    src: '/src/assets/images/news_historic_church_1798273690194.jpg',
    alt: 'Interior liniștit al unei biserici istorice luminat de razele soarelui',
  },
  family: {
    src: '/src/assets/images/news_family_prayer_1798273691719.jpg',
    alt: 'Familie unită în rugăciune în jurul mesei',
  },
  charity: {
    src: '/src/assets/images/news_charity_food_1798273692995.jpg',
    alt: 'Voluntari oferind pâine proaspătă și alimente persoanelor vârstnice',
  },
  youth: {
    src: '/src/assets/images/news_youth_fellowship_1798273709093.jpg',
    alt: 'Tineri creștini discutând și citind împreună în aer liber',
  },
  candles: {
    src: '/src/assets/images/news_peace_candles_1798273708975.jpg',
    alt: 'Lumânări aprinse în semn de rugăciune și pace',
  },
  education: {
    src: '/src/assets/images/news_mission_education_1798273710543.jpg',
    alt: 'Copii și învățătoare într-un program educațional creștin',
  },
  conference: {
    src: '/src/assets/images/news_pastoral_conference_1798273709705.jpg',
    alt: 'Lideri creștini reuniți la o masă de dialog și reflecție',
  },
  sunrise: {
    src: '/src/assets/images/news_monastery_sunrise_1798273709901.jpg',
    alt: 'Biserică tradițională pe deal în lumina caldă a răsăritului',
  },
  choir: {
    src: '/src/assets/images/news_choir_music_1798273711092.jpg',
    alt: 'Cor creștin interpretând cântări sacre într-o sală luminoasă',
  },
};

const TRUSTED_SOURCES: Record<InternalTradition, string[]> = {
  neoprotestant: [
    'stiricrestine.ro',
    'alfaomega.tv',
    'christianitytoday.com',
    'evangelicalfocus.com',
    'premierchristian.news',
    'cbn.com',
    'christianpost.com',
    'crosswalk.com',
  ],
  catholic: [
    'vaticannews.va',
    'catholica.ro',
    'ercis.ro',
    'catholicnewsagency.com',
    'ewtn.com',
    'osvnews.com',
    'ncregister.com',
  ],
  orthodox: [
    'basilica.ro',
    'ziarullumina.ro',
    'doxologia.ro',
    'orthodoxtimes.com',
    'orthochristian.com',
    'oca.org',
  ],
};

// Elimină orice etichetă confesională accidentală din rezumat/titlu (fără tag religios)
const DENOMINATION_STRIP_RE =
  /\b(ortodox[aăeiu]?|catolic[aăeiu]?|neoprotestant[aăeiu]?|penticostal[aăeiu]?|baptist[aăeiu]?|evanghelic[aăeiu]?)\b/gi;

let textClientCache: { key: string; client: GoogleGenAI } | null = null;
let audioClientCache: { key: string; client: GoogleGenAI } | null = null;
let refreshInProgress = false;
let schedulerTimer: NodeJS.Timeout | null = null;
const pendingAudioMap = new Map<string, Promise<string>>();

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

function getTextClient(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  if (textClientCache && textClientCache.key === key) return textClientCache.client;
  const client = new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  textClientCache = { key, client };
  return client;
}

function getAudioClient(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  if (audioClientCache && audioClientCache.key === key) return audioClientCache.client;
  const client = new GoogleGenAI({
    apiKey: key,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  audioClientCache = { key, client };
  return client;
}

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

function loadDb(): NewsDatabaseFile {
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as Partial<NewsDatabaseFile>;
      if (Array.isArray(parsed.articles)) {
        return {
          version: Number(parsed.version) || 1,
          lastRefreshAt: typeof parsed.lastRefreshAt === 'string' ? parsed.lastRefreshAt : null,
          nextRefreshAt:
            typeof parsed.nextRefreshAt === 'string'
              ? parsed.nextRefreshAt
              : new Date(Date.now() + TWO_HOURS_MS).toISOString(),
          articles: parsed.articles,
        };
      }
    } catch {
      // Recreează fișierul dacă este invalid
    }
  }
  return {
    version: 1,
    lastRefreshAt: null,
    nextRefreshAt: new Date(Date.now() + TWO_HOURS_MS).toISOString(),
    articles: [],
  };
}

function saveDb(db: NewsDatabaseFile): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function slugifyRo(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  const hash = crypto.randomBytes(3).toString('hex');
  return `${base || 'stire-crestina'}-${hash}`;
}

function formatRoDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return new Intl.DateTimeFormat('ro-RO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Bucharest',
    }).format(new Date());
  }
  return new Intl.DateTimeFormat('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Bucharest',
  }).format(d);
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function secureShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toPublicArticle(item: StoredNewsArticle): PublicNewsArticle {
  const audioFile = path.join(AUDIO_DIR, `${item.slug}.wav`);
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    sourceName: item.sourceName,
    sourceUrl: item.sourceUrl,
    publishedAt: item.publishedAt,
    dateLabel: item.dateLabel,
    imageUrl: item.imageUrl,
    imageAlt: item.imageAlt,
    summary: item.summary,
    keyPoints: item.keyPoints,
    commentaryParagraphs: item.commentaryParagraphs,
    readingTimeMinutes: item.readingTimeMinutes,
    wordCount: item.wordCount,
    audioUrl: `/api/news/${item.slug}/audio`,
    audioReady: fs.existsSync(audioFile),
    commentsCount: item.comments.length,
  };
}

function extractCitationSources(interaction: { steps?: Array<{ type: string; content?: Array<{ type: string; annotations?: Array<{ type: string; url?: string; title?: string }> }> }> }): Array<{ url: string; title: string }> {
  const seen = new Set<string>();
  const out: Array<{ url: string; title: string }> = [];
  for (const step of interaction.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const block of step.content ?? []) {
      if (block.type !== 'text') continue;
      for (const ann of block.annotations ?? []) {
        if (ann.type === 'url_citation' && ann.url && ann.url.startsWith('https://')) {
          if (!seen.has(ann.url)) {
            seen.add(ann.url);
            out.push({ url: ann.url, title: ann.title || '' });
          }
        }
      }
    }
  }
  return out;
}

function stripDenominationWords(text: string): string {
  return text.replace(DENOMINATION_STRIP_RE, 'creștin').replace(/\s+/g, ' ').trim();
}

function safeSourceUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid
  }
  return '';
}

function chooseImage(imageKey: string | undefined, usedUrls: Set<string>): { src: string; alt: string } {
  const key = (imageKey || '').toLowerCase().trim();
  const preferred = EDITORIAL_IMAGES[key];
  if (preferred && !usedUrls.has(preferred.src)) {
    usedUrls.add(preferred.src);
    return preferred;
  }
  const unused = Object.values(EDITORIAL_IMAGES).find((img) => !usedUrls.has(img.src));
  if (unused) {
    usedUrls.add(unused.src);
    return unused;
  }
  const pool = Object.values(EDITORIAL_IMAGES);
  return pool[crypto.randomInt(0, pool.length)];
}

interface GeneratedRawArticle {
  title?: string;
  sourceName?: string;
  sourceUrl?: string;
  summary?: string;
  keyPoints?: string[];
  commentaryParagraphs?: string[];
  imageKey?: string;
}

async function generateArticlesForTradition(
  tradition: InternalTradition,
  count: number,
  existingUrls: Set<string>,
  existingTitles: Set<string>,
  usedImageUrls: Set<string>
): Promise<StoredNewsArticle[]> {
  const ai = getTextClient();
  if (!ai || count <= 0) return [];

  const domains = TRUSTED_SOURCES[tradition];
  const domainList = domains.join(', ');
  const availableKeys = Object.keys(EDITORIAL_IMAGES).join(', ');

  const avoidUrlsSample = Array.from(existingUrls).slice(0, 15).join('\n');

  const prompt = `Caută pe internet folosind Google Search știri creștine reale și recente (din ultimele zile/săptămâni) de pe următoarele site-uri creștine de încredere:
${domainList}

Selectează exact ${count} știri reale, distincte, verificabile și pozitive/edificatoare sau relevante pentru comunitatea creștină (NU repeta adresele deja folosite mai jos).
${avoidUrlsSample ? `Adrese de evitat (deja publicate):\n${avoidUrlsSample}\n` : ''}

Pentru FIECARE știre:
1. NU copia textul original! Extrage doar faptele și ideile principale și scrie un COMENTARIU EDITORIAL ORIGINAL în limba română, cald, echilibrat, respectuos și inspirat din valorile creștine.
2. Lungime TOTALĂ (rezumat + idei principale + comentariu) între **180 și 320 de cuvinte**, astfel încât știrea să se citească natural în **1–2 minute**.
3. NU menționa și NU pune niciun tag/etichetă confesională în titlu, rezumat sau comentariu (nu folosi etichete de tip „ortodox”, „catolic”, „neoprotestant”, „penticostal”, „baptist”). Tratează fiecare știre ca știre creștină universală.
4. Folosește strict adresa reală (https://...) a știrii originale găsite prin căutare în câmpul "sourceUrl" și numele simplu al publicației în "sourceName".
5. Alege cea mai potrivită cheie de imagine din lista: ${availableKeys}.

Răspunde STRICT cu un bloc JSON valid (fără explicații în afara JSON-ului), cu forma:
[
  {
    "title": "Titlu jurnalistic original în română (6-13 cuvinte)",
    "sourceName": "Nume publicație",
    "sourceUrl": "https://...",
    "summary": "Rezumat original în 1-2 propoziții (25-40 cuvinte)",
    "keyPoints": [
      "Prima idee principală (12-22 cuvinte)",
      "A doua idee principală (12-22 cuvinte)",
      "A treia idee principală (12-22 cuvinte)"
    ],
    "commentaryParagraphs": [
      "Primul paragraf de comentariu original în limba română (55-90 cuvinte).",
      "Al doilea paragraf de reflecție creștină și aplicare practică (55-95 cuvinte)."
    ],
    "imageKey": "worship"
  }
]`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
      generation_config: { thinking_level: 'medium' },
    });

    const rawText = interaction.output_text?.trim() || '';
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return [];
    }

    const citations = extractCitationSources(
      interaction as { steps?: Array<{ type: string; content?: Array<{ type: string; annotations?: Array<{ type: string; url?: string; title?: string }> }> }> }
    );

    const parsed = JSON.parse(jsonMatch[0]) as GeneratedRawArticle[];
    if (!Array.isArray(parsed)) return [];

    const created: StoredNewsArticle[] = [];
    for (const raw of parsed) {
      if (created.length >= count) break;
      const cleanTitle = stripDenominationWords(String(raw.title || '').trim());
      if (cleanTitle.length < 12) continue;

      const titleKey = cleanTitle.toLowerCase();
      if (existingTitles.has(titleKey)) continue;

      let sourceUrl = safeSourceUrl(String(raw.sourceUrl || '').trim());
      // Dacă modelul a returnat un URL nesigur/gol, preluăm unul real din citările Google Search
      if (!sourceUrl && citations.length > 0) {
        const unusedCitation = citations.find((c) => !existingUrls.has(c.url));
        if (unusedCitation) sourceUrl = unusedCitation.url;
      }
      if (!sourceUrl || existingUrls.has(sourceUrl)) continue;

      const keyPoints = Array.isArray(raw.keyPoints)
        ? raw.keyPoints
            .map((p) => stripDenominationWords(String(p || '').trim()))
            .filter((p) => p.length >= 10)
            .slice(0, 4)
        : [];
      const commentaryParagraphs = Array.isArray(raw.commentaryParagraphs)
        ? raw.commentaryParagraphs
            .map((p) => String(p || '').trim())
            .filter((p) => p.length >= 40)
            .slice(0, 4)
        : [];
      const summary = stripDenominationWords(String(raw.summary || '').trim());
      if (!summary || commentaryParagraphs.length === 0) continue;

      const fullText = [summary, ...keyPoints, ...commentaryParagraphs].join(' ');
      const wordCount = countWords(fullText);
      const readingTimeMinutes = Math.min(2, Math.max(1, Math.round(wordCount / 165)));

      const chosenImg = chooseImage(raw.imageKey, usedImageUrls);
      const nowIso = new Date().toISOString();
      const sourceName = stripDenominationWords(String(raw.sourceName || '').trim()) || (() => {
        try {
          return new URL(sourceUrl).hostname.replace(/^www\./, '');
        } catch {
          return 'Sursă creștină';
        }
      })();

      const slug = slugifyRo(cleanTitle);
      const article: StoredNewsArticle = {
        id: crypto.randomUUID(),
        slug,
        title: cleanTitle,
        sourceName,
        sourceUrl,
        publishedAt: nowIso,
        dateLabel: formatRoDate(nowIso),
        imageUrl: chosenImg.src,
        imageAlt: chosenImg.alt,
        summary,
        keyPoints,
        commentaryParagraphs,
        readingTimeMinutes,
        wordCount,
        internalTradition: tradition,
        createdAt: nowIso,
        audioReady: false,
        comments: [],
      };

      existingUrls.add(sourceUrl);
      existingTitles.add(titleKey);
      created.push(article);
    }

    return created;
  } catch (err) {
    console.error(`News generation error (${tradition}):`, err instanceof Error ? err.message : 'unknown');
    return [];
  }
}

export async function runNewsRefreshBatch(mode: 'daily_fill' | 'bi_hourly' = 'bi_hourly'): Promise<{
  added: number;
  total: number;
  status: string;
}> {
  if (!getGeminiApiKey()) {
    return { added: 0, total: loadDb().articles.length, status: 'needs_api_key' };
  }
  if (refreshInProgress) {
    return { added: 0, total: loadDb().articles.length, status: 'busy' };
  }

  refreshInProgress = true;
  try {
    const db = loadDb();
    const existingUrls = new Set(db.articles.map((a) => a.sourceUrl));
    const existingTitles = new Set(db.articles.map((a) => a.title.toLowerCase()));
    const usedImageUrls = new Set<string>();

    let targets: Record<InternalTradition, number>;
    if (mode === 'daily_fill') {
      const todayKey = new Date().toISOString().slice(0, 10);
      const todayCounts: Record<InternalTradition, number> = {
        neoprotestant: 0,
        catholic: 0,
        orthodox: 0,
      };
      for (const art of db.articles) {
        if (art.createdAt.slice(0, 10) === todayKey) {
          todayCounts[art.internalTradition] += 1;
        }
      }
      targets = {
        neoprotestant: Math.max(0, DAILY_TARGET.neoprotestant - todayCounts.neoprotestant),
        catholic: Math.max(0, DAILY_TARGET.catholic - todayCounts.catholic),
        orthodox: Math.max(0, DAILY_TARGET.orthodox - todayCounts.orthodox),
      };
    } else {
      targets = { ...BATCH_UPDATE };
    }

    const totalRequested = targets.neoprotestant + targets.catholic + targets.orthodox;
    if (totalRequested === 0) {
      db.lastRefreshAt = new Date().toISOString();
      db.nextRefreshAt = new Date(Date.now() + TWO_HOURS_MS).toISOString();
      saveDb(db);
      return { added: 0, total: db.articles.length, status: 'up_to_date' };
    }

    // Generăm paralel cele 3 surse (fără a dezvălui etichete confesionale public)
    const [neo, cath, orth] = await Promise.all([
      generateArticlesForTradition('neoprotestant', targets.neoprotestant, existingUrls, existingTitles, usedImageUrls),
      generateArticlesForTradition('catholic', targets.catholic, existingUrls, existingTitles, usedImageUrls),
      generateArticlesForTradition('orthodox', targets.orthodox, existingUrls, existingTitles, usedImageUrls),
    ]);

    // Amestecăm aleatoriu noile articole înainte de adăugare
    const freshShuffled = secureShuffle([...neo, ...cath, ...orth]);
    const combined = [...freshShuffled, ...db.articles];

    // Păstrăm maxim 48 de articole și curățăm fișierele audio vechi
    const kept = combined.slice(0, MAX_ARCHIVE_ARTICLES);
    const removed = combined.slice(MAX_ARCHIVE_ARTICLES);
    for (const old of removed) {
      const oldAudio = path.join(AUDIO_DIR, `${old.slug}.wav`);
      if (fs.existsSync(oldAudio)) {
        try {
          fs.unlinkSync(oldAudio);
        } catch {
          // ignoră
        }
      }
    }

    db.articles = kept;
    db.lastRefreshAt = new Date().toISOString();
    db.nextRefreshAt = new Date(Date.now() + TWO_HOURS_MS).toISOString();
    saveDb(db);

    return {
      added: freshShuffled.length,
      total: db.articles.length,
      status: freshShuffled.length > 0 ? 'updated' : 'no_new_items',
    };
  } finally {
    refreshInProgress = false;
  }
}

export function startNewsScheduler(): void {
  if (schedulerTimer) return;

  // Verificăm la pornire (non-blocant) dacă lipsesc știrile zilei
  const db = loadDb();
  if (getGeminiApiKey() && db.articles.length < 12) {
    setTimeout(() => {
      void runNewsRefreshBatch('daily_fill');
    }, 3000);
  }

  // Actualizare automată din 2 în 2 ore (2 neoprotestante + 1 ortodoxă + 1 catolică)
  schedulerTimer = setInterval(() => {
    void runNewsRefreshBatch('bi_hourly');
  }, TWO_HOURS_MS);
}

export function getPublicNewsFeed(): {
  articles: PublicNewsArticle[];
  status: 'ready' | 'initializing' | 'needs_api_key';
  lastRefreshAt: string | null;
  nextRefreshAt: string;
  isRefreshing: boolean;
} {
  const db = loadDb();
  const hasKey = Boolean(getGeminiApiKey());

  // Amestecăm aleatoriu articolele recente astfel încât să nu fie grupate pe sursă
  const shuffledPublic = secureShuffle(db.articles.slice(0, 24)).map(toPublicArticle);

  const status =
    shuffledPublic.length > 0
      ? 'ready'
      : hasKey
        ? 'initializing'
        : 'needs_api_key';

  return {
    articles: shuffledPublic,
    status,
    lastRefreshAt: db.lastRefreshAt,
    nextRefreshAt: db.nextRefreshAt,
    isRefreshing: refreshInProgress,
  };
}

export function getPublicArticleBySlug(slug: string): PublicNewsDetail | null {
  const db = loadDb();
  const found = db.articles.find((a) => a.slug === slug);
  if (!found) return null;
  return {
    ...toPublicArticle(found),
    comments: found.comments.slice(0, 100),
  };
}

export function addApprovedComment(slug: string, comment: NewsComment): NewsComment | null {
  const db = loadDb();
  const article = db.articles.find((a) => a.slug === slug);
  if (!article) return null;
  article.comments.unshift(comment);
  if (article.comments.length > 200) {
    article.comments = article.comments.slice(0, 200);
  }
  saveDb(db);
  return comment;
}

export function getArticleTitleBySlug(slug: string): string | null {
  const db = loadDb();
  const article = db.articles.find((a) => a.slug === slug);
  return article ? article.title : null;
}

function buildNaturalNarrationScript(article: StoredNewsArticle): string {
  const lines = [
    article.title,
    '',
    article.summary,
    '',
    ...article.keyPoints,
    '',
    ...article.commentaryParagraphs,
  ];
  return lines
    .join('\n')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`#]/g, '')
    .trim();
}

export async function generateOrGetArticleAudio(slug: string): Promise<string> {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error('Identificator articol invalid.');
  }

  ensureDirs();
  const targetPath = path.resolve(AUDIO_DIR, `${slug}.wav`);
  if (!targetPath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Cale audio invalidă.');
  }

  if (fs.existsSync(targetPath)) {
    return targetPath;
  }

  const existingPromise = pendingAudioMap.get(slug);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async () => {
    const db = loadDb();
    const article = db.articles.find((a) => a.slug === slug);
    if (!article) {
      throw new Error('Articolul nu a fost găsit.');
    }

    const audioAi = getAudioClient();
    if (!audioAi) {
      throw new Error('Serviciul de lectură audio AI nu este configurat momentan.');
    }

    const script = buildNaturalNarrationScript(article);
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: script,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Warm, calm, expressive natural Romanian female news narrator. Clear human breathing and gentle intonation, never robotic or mechanical.',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'ro-RO',
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('Nu am primit fișierul audio de la serviciul vocal.');
    }

    const wavBuffer = Buffer.from(audio.data, 'base64');
    const tmpPath = `${targetPath}.tmp`;
    fs.writeFileSync(tmpPath, wavBuffer);
    fs.renameSync(tmpPath, targetPath);

    article.audioReady = true;
    saveDb(db);
    return targetPath;
  })().finally(() => {
    pendingAudioMap.delete(slug);
  });

  pendingAudioMap.set(slug, promise);
  return promise;
}

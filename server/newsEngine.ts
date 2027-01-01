import { GoogleGenAI } from '@google/genai';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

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
  audioMixed?: boolean;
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

const DATA_DIR = path.resolve(process.env.LUMINA_DATA_DIR?.trim() || path.join(process.cwd(), 'data'));
const AUDIO_DIR = path.join(DATA_DIR, 'audio');
const DB_FILE = path.join(DATA_DIR, 'news-db.json');
const BG_MUSIC_PATH = path.resolve(process.cwd(), 'public/assets/aistudio/432_Hz_Resonance_bd6525b3.mp3');
const BG_MUSIC_VOLUME = 0.25;

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const MAX_ARCHIVE_ARTICLES = 48;
const DAILY_TARGET = { neoprotestant: 6, catholic: 3, orthodox: 3 } as const;
const BATCH_UPDATE = { neoprotestant: 2, catholic: 1, orthodox: 1 } as const;

const EDITORIAL_IMAGES: Record<string, { src: string; alt: string }> = {
  worship: {
    src: '/src/assets/images/banner_marturii_fellowship_1798403396227.jpg',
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

interface RssFeedSource {
  name: string;
  url: string;
}

const RSS_FEEDS: Record<InternalTradition, RssFeedSource[]> = {
  neoprotestant: [
    { name: 'Christianity Today', url: 'https://www.christianitytoday.com/feed/' },
    { name: 'CBN News', url: 'https://www2.cbn.com/cbnnews/world/feed' },
    { name: 'CBN News', url: 'https://www2.cbn.com/cbnnews/us/feed' },
    { name: 'ChurchLeaders', url: 'https://churchleaders.com/feed' },
    { name: 'Crosswalk', url: 'https://www.crosswalk.com/rss/' },
  ],
  catholic: [
    { name: 'Vatican News', url: 'https://www.vaticannews.va/ro.rss.xml' },
    { name: 'ERCIS', url: 'https://www.ercis.ro/rss.xml' },
    { name: 'Catholic News Agency', url: 'https://www.catholicnewsagency.com/rss/news.xml' },
  ],
  orthodox: [
    { name: 'Basilica.ro', url: 'https://basilica.ro/feed/' },
    { name: 'Orthodox Times', url: 'https://orthodoxtimes.com/feed/' },
  ],
};

// Elimină orice etichetă confesională accidentală din rezumat/titlu (fără tag religios)
const DENOMINATION_STRIP_RE =
  /\b(ortodox[aăeiu]?|catolic[aăeiu]?|neoprotestant[aăeiu]?|penticostal[aăeiu]?|baptist[aăeiu]?|evanghelic[aăeiu]?|catholic|orthodox|evangelical|baptist|pentecostal)\b/gi;

let textClientCache: { key: string; client: GoogleGenAI } | null = null;
let audioClientCache: { key: string; client: GoogleGenAI } | null = null;
let refreshInProgress = false;
let schedulerTimer: NodeJS.Timeout | null = null;
export interface ArticleAudioResult {
  filePath: string;
  contentType: 'audio/mpeg' | 'audio/wav';
  mixed: boolean;
}

const pendingAudioMap = new Map<string, Promise<ArticleAudioResult>>();
let ffmpegAvailableCache: boolean | null = null;
let prewarmInProgress = false;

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
  const mp3File = path.join(AUDIO_DIR, `${item.slug}.mp3`);
  const wavFile = path.join(AUDIO_DIR, `${item.slug}.wav`);
  const hasMp3 = fs.existsSync(mp3File);
  const hasWav = fs.existsSync(wavFile);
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
    audioUrl: `/api/news/${item.slug}/audio?v=2`,
    audioReady: hasMp3 || hasWav,
    audioMixed: hasMp3,
    commentsCount: item.comments.length,
  };
}

interface RssCandidateItem {
  title: string;
  link: string;
  sourceName: string;
  excerpt: string;
  publishedAt: string;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '—')
    .replace(/&hellip;/gi, '…');
}

function stripHtmlTags(input: string): string {
  return decodeXmlEntities(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTagText(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match?.[1] ? match[1].trim() : '';
}

function extractAtomLink(block: string): string {
  const hrefMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
  if (hrefMatch?.[1]) return hrefMatch[1].trim();
  return extractTagText(block, 'link');
}

function parseRssXml(xml: string, sourceName: string): RssCandidateItem[] {
  const items: RssCandidateItem[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];

  for (const rawBlock of itemMatches.slice(0, 20)) {
    const rawTitle = extractTagText(rawBlock, 'title');
    const title = stripHtmlTags(rawTitle).slice(0, 220);
    const rawLink = rawBlock.toLowerCase().startsWith('<entry')
      ? extractAtomLink(rawBlock)
      : extractTagText(rawBlock, 'link') || extractAtomLink(rawBlock);
    const link = safeSourceUrl(decodeXmlEntities(rawLink).trim());
    if (!title || title.length < 12 || !link) continue;

    const rawDesc =
      extractTagText(rawBlock, 'description') ||
      extractTagText(rawBlock, 'content:encoded') ||
      extractTagText(rawBlock, 'summary') ||
      extractTagText(rawBlock, 'content');
    const excerpt = stripHtmlTags(rawDesc).slice(0, 650);
    if (excerpt.length < 30) continue;

    const rawDate =
      extractTagText(rawBlock, 'pubDate') ||
      extractTagText(rawBlock, 'published') ||
      extractTagText(rawBlock, 'updated') ||
      extractTagText(rawBlock, 'dc:date');
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    items.push({
      title,
      link,
      sourceName,
      excerpt,
      publishedAt,
    });
  }

  return items;
}

async function fetchCandidatesForTradition(
  tradition: InternalTradition,
  existingUrls: Set<string>
): Promise<RssCandidateItem[]> {
  const feeds = RSS_FEEDS[tradition];
  const results = await Promise.allSettled(
    feeds.map(async (feed) => {
      const response = await fetch(feed.url, {
        headers: {
          'User-Agent': 'LuminaVieTV/1.0 (+https://luminavietv.ro)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return [] as RssCandidateItem[];
      const xml = await response.text();
      return parseRssXml(xml, feed.name);
    })
  );

  const seenLinks = new Set<string>(existingUrls);
  const candidates: RssCandidateItem[] = [];
  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      if (seenLinks.has(item.link)) continue;
      seenLinks.add(item.link);
      candidates.push(item);
    }
  }

  // Sortăm descrescător după dată, apoi amestecăm ușor între sursele din aceeași categorie
  candidates.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return secureShuffle(candidates.slice(0, 24));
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
  sourceIndex?: number;
  title?: string;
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

  const allCandidates = await fetchCandidatesForTradition(tradition, existingUrls);
  const candidates = allCandidates.slice(0, Math.min(allCandidates.length, Math.max(count * 3, 12)));
  if (candidates.length === 0) {
    return [];
  }

  const availableKeys = Object.keys(EDITORIAL_IMAGES).join(', ');
  const serializedCandidates = candidates
    .map(
      (item, idx) =>
        `[${idx}] Sursă: ${item.sourceName} | Titlu original: ${item.title}\nExcerpt: ${item.excerpt}`
    )
    .join('\n\n');

  const prompt = `Primești mai jos ${candidates.length} știri creștine REALE preluate direct din fluxuri RSS publice.
Selectează exact ${Math.min(count, candidates.length)} știri DISTINCTE, pozitive, edificatoare sau cu relevanță practică pentru comunitatea creștină (evită știrile politice tensionate, polemicile sau articolele pur promoționale).

LISTĂ ȘTIRI REALE (folosește exact numărul din paranteze ca "sourceIndex"):
${serializedCandidates}

REGULI OBLIGATORII pentru FIECARE știre selectată:
1. NU copia sau traduce cuvânt cu cuvânt textul original! Extrage doar faptele principale și scrie un COMENTARIU EDITORIAL ORIGINAL în limba română, cald, echilibrat, respectuos și inspirat din valorile creștine.
2. Lungime TOTALĂ (rezumat + idei principale + comentariu) între **190 și 310 de cuvinte**, astfel încât știrea să se citească natural în **1–2 minute**.
3. NU menționa și NU pune niciun tag/etichetă confesională în titlu, rezumat, idei principale sau comentariu (interzis: „ortodox”, „catolic”, „neoprotestant”, „penticostal”, „baptist”, „evanghelic”). Prezintă fiecare știre ca știre creștină universală.
4. Folosește "sourceIndex" exact din lista de mai sus pentru a păstra linkul real al articolului.
5. Alege cea mai potrivită cheie de imagine editorială din lista: ${availableKeys}.

Răspunde STRICT cu un array JSON valid (fără markdown, fără explicații în afara JSON-ului):
[
  {
    "sourceIndex": 0,
    "title": "Titlu jurnalistic original în română (6-13 cuvinte)",
    "summary": "Rezumat original în 1-2 propoziții (25-40 cuvinte)",
    "keyPoints": [
      "Prima idee principală (12-22 cuvinte)",
      "A doua idee principală (12-22 cuvinte)",
      "A treia idee principală (12-22 cuvinte)"
    ],
    "commentaryParagraphs": [
      "Primul paragraf de comentariu original în limba română (60-95 cuvinte).",
      "Al doilea paragraf de reflecție creștină și aplicare practică (60-95 cuvinte)."
    ],
    "imageKey": "worship"
  }
]`;

  try {
    // Apel direct fără unealta google_search (evită eroarea HTTP 429 pe cheia gratuită)
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
    });

    const rawText = interaction.output_text?.trim() || '';
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return [];
    }

    const parsed = JSON.parse(jsonMatch[0]) as GeneratedRawArticle[];
    if (!Array.isArray(parsed)) return [];

    const usedCandidateIdx = new Set<number>();
    const created: StoredNewsArticle[] = [];

    for (const raw of parsed) {
      if (created.length >= count) break;

      const idx = Number(raw.sourceIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= candidates.length || usedCandidateIdx.has(idx)) {
        continue;
      }
      const candidate = candidates[idx];

      const cleanTitle = stripDenominationWords(String(raw.title || '').trim());
      if (cleanTitle.length < 12) continue;

      const titleKey = cleanTitle.toLowerCase();
      if (existingTitles.has(titleKey)) continue;

      const sourceUrl = safeSourceUrl(candidate.link);
      if (!sourceUrl || existingUrls.has(sourceUrl)) continue;

      const keyPoints = Array.isArray(raw.keyPoints)
        ? raw.keyPoints
            .map((p) => stripDenominationWords(String(p || '').trim()))
            .filter((p) => p.length >= 10)
            .slice(0, 4)
        : [];
      const commentaryParagraphs = Array.isArray(raw.commentaryParagraphs)
        ? raw.commentaryParagraphs
            .map((p) => stripDenominationWords(String(p || '').trim()))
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
      const sourceName = candidate.sourceName || 'Sursă creștină';

      const slug = slugifyRo(cleanTitle);
      const article: StoredNewsArticle = {
        id: crypto.randomUUID(),
        slug,
        title: cleanTitle,
        sourceName,
        sourceUrl,
        publishedAt: candidate.publishedAt || nowIso,
        dateLabel: formatRoDate(candidate.publishedAt || nowIso),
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

      usedCandidateIdx.add(idx);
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
      for (const ext of ['mp3', 'wav']) {
        const oldAudio = path.join(AUDIO_DIR, `${old.slug}.${ext}`);
        if (fs.existsSync(oldAudio)) {
          try {
            fs.unlinkSync(oldAudio);
          } catch {
            // ignoră
          }
        }
      }
    }

    db.articles = kept;
    db.lastRefreshAt = new Date().toISOString();
    db.nextRefreshAt = new Date(Date.now() + TWO_HOURS_MS).toISOString();
    saveDb(db);

    if (freshShuffled.length > 0 && process.env.NEWS_SKIP_AUDIO_PREWARM !== '1') {
      setTimeout(() => {
        void prewarmMissingNewsAudio();
      }, 1500);
    }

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
  } else if (getGeminiApiKey() && db.articles.length > 0) {
    // Pre-generăm discret fișierele audio MP3 mixate pentru redare instantanee
    setTimeout(() => {
      void prewarmMissingNewsAudio();
    }, 5000);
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

async function isFfmpegAvailable(): Promise<boolean> {
  if (ffmpegAvailableCache !== null) return ffmpegAvailableCache;
  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 5000 });
    ffmpegAvailableCache = true;
  } catch {
    ffmpegAvailableCache = false;
  }
  return ffmpegAvailableCache;
}

async function getAudioDurationSeconds(filePath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
      { timeout: 5000 }
    );
    const val = Number.parseFloat(stdout.trim());
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

async function mixVoiceWithBackgroundMusic(wavPath: string, mp3Path: string): Promise<boolean> {
  if (!fs.existsSync(BG_MUSIC_PATH) || !(await isFfmpegAvailable())) {
    return false;
  }

  const tmpMp3Path = `${mp3Path}.tmp.mp3`;
  try {
    const duration = await getAudioDurationSeconds(wavPath);
    const fadeOutClause =
      duration && duration > 4
        ? `,afade=t=out:st=${Math.max(1.5, duration - 2.5).toFixed(2)}:d=2.5`
        : '';

    const filterComplex = [
      `[0:a]aresample=44100,aformat=channel_layouts=stereo[voice]`,
      `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${BG_MUSIC_VOLUME},afade=t=in:st=0:d=1.5${fadeOutClause}[bg]`,
      `[voice][bg]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95:attack=5:release=50[out]`,
    ].join(';');

    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-i',
        wavPath,
        '-stream_loop',
        '-1',
        '-i',
        BG_MUSIC_PATH,
        '-filter_complex',
        filterComplex,
        '-map',
        '[out]',
        '-vn',
        '-codec:a',
        'libmp3lame',
        '-b:a',
        '80k',
        '-ar',
        '44100',
        '-ac',
        '2',
        tmpMp3Path,
      ],
      { timeout: 45000 }
    );

    if (!fs.existsSync(tmpMp3Path) || fs.statSync(tmpMp3Path).size < 1024) {
      return false;
    }

    fs.renameSync(tmpMp3Path, mp3Path);
    return true;
  } catch (err) {
    console.error('Audio mix warning:', err instanceof Error ? err.message : 'unknown');
    if (fs.existsSync(tmpMp3Path)) {
      try {
        fs.unlinkSync(tmpMp3Path);
      } catch {
        // ignoră
      }
    }
    return false;
  }
}

export async function generateOrGetArticleAudio(slug: string): Promise<ArticleAudioResult> {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error('Identificator articol invalid.');
  }

  ensureDirs();
  const mp3Path = path.resolve(AUDIO_DIR, `${slug}.mp3`);
  const wavPath = path.resolve(AUDIO_DIR, `${slug}.wav`);
  if (!mp3Path.startsWith(AUDIO_DIR + path.sep) || !wavPath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Cale audio invalidă.');
  }

  if (fs.existsSync(mp3Path)) {
    return { filePath: mp3Path, contentType: 'audio/mpeg', mixed: true };
  }

  const existingPromise = pendingAudioMap.get(slug);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<ArticleAudioResult> => {
    const db = loadDb();
    const article = db.articles.find((a) => a.slug === slug);
    if (!article) {
      throw new Error('Articolul nu a fost găsit.');
    }

    // Dacă fișierul vocal WAV există deja, îl mixăm imediat în MP3 cu fondul muzical 25%
    if (fs.existsSync(wavPath)) {
      const mixedOk = await mixVoiceWithBackgroundMusic(wavPath, mp3Path);
      if (mixedOk) {
        try {
          fs.unlinkSync(wavPath);
        } catch {
          // ignoră
        }
        article.audioReady = true;
        saveDb(db);
        return { filePath: mp3Path, contentType: 'audio/mpeg', mixed: true };
      }
      return { filePath: wavPath, contentType: 'audio/wav', mixed: false };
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
    const tmpWavPath = `${wavPath}.tmp`;
    fs.writeFileSync(tmpWavPath, wavBuffer);
    fs.renameSync(tmpWavPath, wavPath);

    const mixedOk = await mixVoiceWithBackgroundMusic(wavPath, mp3Path);
    article.audioReady = true;
    saveDb(db);

    if (mixedOk) {
      try {
        fs.unlinkSync(wavPath);
      } catch {
        // ignoră
      }
      return { filePath: mp3Path, contentType: 'audio/mpeg', mixed: true };
    }

    return { filePath: wavPath, contentType: 'audio/wav', mixed: false };
  })().finally(() => {
    pendingAudioMap.delete(slug);
  });

  pendingAudioMap.set(slug, promise);
  return promise;
}

export async function prewarmMissingNewsAudio(maxItems = 12): Promise<number> {
  if (prewarmInProgress || !getGeminiApiKey()) return 0;
  prewarmInProgress = true;
  let warmed = 0;

  try {
    const db = loadDb();
    const candidates = db.articles.slice(0, maxItems).filter((article) => {
      const mp3Path = path.join(AUDIO_DIR, `${article.slug}.mp3`);
      return !fs.existsSync(mp3Path);
    });

    for (const article of candidates) {
      try {
        await generateOrGetArticleAudio(article.slug);
        warmed += 1;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        // Oprim discret pre-generarea dacă apare limită de cotă, pentru a nu afecta site-ul
        if (msg.includes('429') || msg.toLowerCase().includes('quota')) {
          break;
        }
      }
    }
  } finally {
    prewarmInProgress = false;
  }

  return warmed;
}


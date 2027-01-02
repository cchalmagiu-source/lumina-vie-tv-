import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Stripe from 'stripe';
import crypto from 'node:crypto';
import {
  checkCommentRateLimit,
  createSessionToken,
  getPublicGoogleClientId,
  isGoogleAuthConfigured,
  isModerationAdmin,
  moderateCommentWithAI,
  reportMaliciousComment,
  verifyGoogleCredential,
  verifySessionToken,
} from './server/authAndAlerts.ts';
import {
  addApprovedComment,
  generateOrGetArticleAudio,
  getArticleTitleBySlug,
  getPublicArticleBySlug,
  getPublicNewsFeed,
  runNewsRefreshBatch,
  startNewsScheduler,
} from './server/newsEngine.ts';
import { loadOffensiveTermsDb } from './server/offensiveTerms.ts';
import {
  getAdminAuthStatus,
  loginAdminStep1,
  revokeAdminBearerToken,
  verifyAdminBearerToken,
  verifyAdminTwoFactor,
} from './server/adminAuth.ts';
import {
  createBibleStudy,
  deleteBibleStudy,
  getAdminBibleStudies,
  getPublicBibleStudies,
  updateBibleStudy,
} from './server/bibleStudiesStore.ts';
import {
  createPublicSubmission,
  deleteAdminSubmission,
  getAdminSubmissions,
  getPublicApprovedTestimonies,
  updateAdminSubmission,
} from './server/prayerAndTestimoniesStore.ts';
import { buildDynamicSitemapXml, injectSeoIntoHtml } from './server/seoMetadata.ts';
import {
  DEFAULT_YOUTUBE_HANDLE,
  getAdminYouTubeLiveStatus,
  getPublicLiveStatus,
} from './server/youtubeLive.ts';
import {
  createVideoLibraryItem,
  deleteVideoLibraryItem,
  getAdminVideoLibrary,
  getPublicVideoLibrary,
  getPublicVideoLibraryItemBySlug,
  updateVideoLibraryItem,
} from './server/videoLibraryStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Sume minime în unități minore (bani / cenți), corespunzătoare minimului de 30 RON
const CURRENCY_MIN_MINOR_UNITS: Record<string, number> = {
  ron: 3000,
  eur: 600,
  usd: 700,
};
const MAX_DONATION_MINOR_UNITS = 50_000_000; // 500.000 RON / EUR / USD
const CHECKOUT_SESSION_ID_PATTERN = /^cs_(test|live)_[a-zA-Z0-9]+$/;
const SAFE_HOST_PATTERN = /^[a-zA-Z0-9.-]+(:\d+)?$/;

let cachedStripeKey: string | null = null;
let cachedStripeClient: Stripe | null = null;

function readEnvSecret(name: string): string {
  let raw = process.env[name];
  if (!raw) {
    const target = name.toUpperCase();
    const matchedKey = Object.keys(process.env).find(
      (k) => k.trim().toUpperCase() === target
    );
    if (matchedKey) {
      raw = process.env[matchedKey];
    }
  }

  let value = (raw || '').trim();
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

function extractStripeSecretKey(): string | null {
  const raw = readEnvSecret('STRIPE_SECRET_KEY');
  if (!raw) return null;
  const cleaned = raw.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  const embedded = cleaned.match(/\b((?:sk|rk)_(?:test|live)_[a-zA-Z0-9_]+)\b/);
  return embedded ? embedded[1] : null;
}

function getStripeClient(): Stripe | null {
  const key = extractStripeSecretKey();
  if (!key) {
    return null;
  }

  if (cachedStripeClient && cachedStripeKey === key) {
    return cachedStripeClient;
  }

  cachedStripeKey = key;
  cachedStripeClient = new Stripe(key);
  return cachedStripeClient;
}

function resolveBaseUrl(req: Request): string {
  const configuredAppUrl = process.env.APP_URL?.trim();
  if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Continuă către fallback-ul din cererea curentă
    }
  }

  const host = req.get('x-forwarded-host') || req.get('host') || '';
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const protocol = protoHeader === 'http' ? 'http' : 'https';

  if (SAFE_HOST_PATTERN.test(host)) {
    return `${protocol}://${host}`;
  }

  return 'https://luminavietv.ro';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  /**
   * 1. Webhook Stripe (corp RAW pentru verificarea criptografică a semnăturii).
   * Montat înainte de express.json().
   */
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = readEnvSecret('STRIPE_WEBHOOK_SECRET');
      const signature = req.headers['stripe-signature'];

      if (!stripe || !webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook nu este configurat.' });
        return;
      }

      if (typeof signature !== 'string' || !signature) {
        res.status(400).json({ error: 'Semnătură Stripe lipsă.' });
        return;
      }

      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
      } catch {
        res.status(400).json({ error: 'Semnătură Stripe invalidă.' });
        return;
      }

      switch (event.type) {
        case 'checkout.session.completed':
        case 'invoice.paid':
        case 'invoice.payment_failed':
          // Eveniment confirmat criptografic de Stripe (procesat în siguranță pe server)
          break;
        default:
          break;
      }

      res.json({ received: true });
    }
  );

  // Parser JSON pentru celelalte rute API
  app.use('/api', express.json({ limit: '32kb' }));

  /**
   * 2. Verificare disponibilitate Stripe (fără expunerea cheilor secrete).
   */
  app.get('/api/stripe/config', (_req: Request, res: Response) => {
    const stripe = getStripeClient();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      enabled: Boolean(stripe),
    });
  });

  /**
   * 3. Creare sesiune securizată Stripe Checkout (donație unică sau lunară).
   */
  app.post('/api/create-checkout-session', async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        status: 'not_configured',
        message:
          'Plata cu cardul va fi disponibilă în curând. Până atunci, poți susține lucrarea prin transfer bancar în conturile afișate mai jos.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({
        status: 'error',
        message: 'Datele cererii sunt invalide.',
      });
      return;
    }

    const currency =
      typeof body.currency === 'string' ? body.currency.trim().toLowerCase() : '';
    const frequency =
      typeof body.frequency === 'string' ? body.frequency.trim().toLowerCase() : '';
    const amount = typeof body.amount === 'number' ? Math.round(body.amount) : NaN;

    const minAmount = CURRENCY_MIN_MINOR_UNITS[currency];
    if (!minAmount) {
      res.status(400).json({
        status: 'error',
        message: 'Moneda selectată nu este suportată. Alege RON, EUR sau USD.',
      });
      return;
    }

    if (frequency !== 'once' && frequency !== 'monthly') {
      res.status(400).json({
        status: 'error',
        message: 'Tipul donației este invalid.',
      });
      return;
    }

    if (!Number.isInteger(amount) || amount < minAmount || amount > MAX_DONATION_MINOR_UNITS) {
      res.status(400).json({
        status: 'error',
        message: `Suma minimă pentru ${currency.toUpperCase()} este ${minAmount / 100} ${currency.toUpperCase()}.`,
      });
      return;
    }

    const baseUrl = resolveBaseUrl(req);
    const isMonthly = frequency === 'monthly';

    try {
      const session = await stripe.checkout.sessions.create({
        mode: isMonthly ? 'subscription' : 'payment',
        submit_type: isMonthly ? undefined : 'donate',
        locale: 'ro',
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency,
              unit_amount: amount,
              product_data: {
                name: isMonthly
                  ? 'Donație lunară – Lumina Vie TV'
                  : 'Donație – Lumina Vie TV',
                description:
                  'Susținere pentru Asociația Centru Creștin Hălmagiu (Lumina Vie TV)',
              },
              recurring: isMonthly ? { interval: 'month' } : undefined,
            },
          },
        ],
        metadata: {
          organization: 'Asociatia Centru Crestin Halmagiu',
          cui: '55999818',
          frequency,
        },
        success_url: `${baseUrl}/doneaza?stripe=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/doneaza?stripe=cancel`,
      });

      if (!session.url || !session.url.startsWith('https://')) {
        res.status(502).json({
          status: 'error',
          message:
            'Nu am putut genera linkul securizat de plată. Te rugăm să încerci din nou sau să folosești transferul bancar.',
        });
        return;
      }

      res.json({
        status: 'redirect_ready',
        url: session.url,
      });
    } catch (err) {
      const stripeErr = err as { type?: string; code?: string; statusCode?: number };
      const errType = typeof stripeErr?.type === 'string' ? stripeErr.type : 'unknown';
      const errCode = typeof stripeErr?.code === 'string' ? stripeErr.code : '';
      const isAuthErr =
        errType === 'StripeAuthenticationError' || stripeErr?.statusCode === 401;
      const isPermErr =
        errType === 'StripePermissionError' || stripeErr?.statusCode === 403;

      console.error('Stripe Checkout error:', errType, errCode);

      if (isPermErr) {
        res.status(502).json({
          status: 'error',
          message:
            'Cheia restricționată Stripe nu are permisiunea de scriere pentru Checkout Sessions. Activează permisiunea Checkout Sessions (Write) în contul Stripe sau folosește transferul bancar.',
        });
        return;
      }

      if (isAuthErr) {
        res.status(502).json({
          status: 'error',
          message:
            'Cheia Stripe configurată pe server nu a fost acceptată de Stripe. Verifică cheia secretă în Settings → Secrets sau folosește transferul bancar.',
        });
        return;
      }

      res.status(502).json({
        status: 'error',
        message:
          'A apărut o eroare la conectarea cu Stripe. Te rugăm să încerci din nou sau să folosești transferul bancar.',
      });
    }
  });

  /**
   * 4. Verificare pe server a stării unei sesiuni Checkout după întoarcerea de la Stripe.
   * Nu expune date personale (email, adresă, card).
   */
  app.get('/api/checkout-session-status', async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({ verified: false });
      return;
    }

    const sessionId =
      typeof req.query.session_id === 'string' ? req.query.session_id.trim() : '';

    if (!CHECKOUT_SESSION_ID_PATTERN.test(sessionId)) {
      res.status(400).json({ verified: false });
      return;
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const isPaid =
        session.payment_status === 'paid' ||
        session.payment_status === 'no_payment_required';

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        verified: isPaid,
        status: session.status,
        paymentStatus: session.payment_status,
        amountTotal: session.amount_total,
        currency: session.currency?.toUpperCase() || null,
        mode: session.mode,
      });
    } catch {
      res.status(404).json({ verified: false });
    }
  });

  /**
   * 5. Listă actualizată automat de episoade pentru emisiunea „De vorbă cu Iisus”.
   * Cache 10 minute pe server; expune doar metadate curate și rute interne pentru imagini.
   */
  const DE_VORBA_CHANNEL_ID = 'UChxFRIHs3AQsSdHnrRNutww';
  const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
  const FEED_CACHE_TTL_MS = 10 * 60 * 1000;

  interface CachedShowVideo {
    id: string;
    title: string;
    seriesLabel?: string;
    publishedAt: string;
    dateLabel: string;
    summary: string;
    thumbnailUrl: string;
  }

  let cachedVideos: { fetchedAt: number; items: CachedShowVideo[] } | null = null;

  const decodeXmlEntities = (value: string): string =>
    value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
        String.fromCodePoint(parseInt(hex, 16))
      )
      .replace(/&#(\d+);/g, (_m, num) => String.fromCodePoint(parseInt(num, 10)));

  const formatRomanianDate = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return '';
    return new Intl.DateTimeFormat('ro-RO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Europe/Bucharest',
    }).format(parsed);
  };

  const cleanEpisodeSummary = (rawDescription: string): string => {
    const cleaned = decodeXmlEntities(rawDescription)
      .replace(/#[^\s#]+/g, ' ')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length <= 240) return cleaned;
    const truncated = cleaned.slice(0, 240);
    const lastSpace = truncated.lastIndexOf(' ');
    return `${(lastSpace > 140 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
  };

  const splitEpisodeTitle = (rawTitle: string): { title: string; seriesLabel?: string } => {
    const decoded = decodeXmlEntities(rawTitle).replace(/\s+/g, ' ').trim();
    const parts = decoded.split(/\s+-\s+/).map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 3) {
      return {
        title: parts[0],
        seriesLabel: parts.slice(2).join(' · '),
      };
    }
    if (parts.length === 2) {
      return {
        title: parts[0],
        seriesLabel: parts[1],
      };
    }
    return { title: decoded };
  };

  app.get('/api/shows/de-vorba-cu-iisus/videos', async (_req: Request, res: Response) => {
    if (cachedVideos && Date.now() - cachedVideos.fetchedAt < FEED_CACHE_TTL_MS) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json({ videos: cachedVideos.items });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${DE_VORBA_CHANNEL_ID}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);

      if (!upstream.ok) {
        throw new Error(`Feed HTTP ${upstream.status}`);
      }

      const xml = await upstream.text();
      const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);

      const items: CachedShowVideo[] = [];
      for (const entry of entries) {
        const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1]?.trim() || '';
        if (!VIDEO_ID_PATTERN.test(id)) continue;

        const rawTitle = (entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
        const publishedAt = (entry.match(/<published>([^<]+)<\/published>/) || [])[1]?.trim() || '';
        const rawDesc =
          (entry.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '';

        const { title, seriesLabel } = splitEpisodeTitle(rawTitle);
        items.push({
          id,
          title,
          seriesLabel,
          publishedAt,
          dateLabel: formatRomanianDate(publishedAt),
          summary: cleanEpisodeSummary(rawDesc),
          thumbnailUrl: `/api/shows/de-vorba-cu-iisus/thumbnail/${id}`,
        });
      }

      if (items.length === 0) {
        throw new Error('Empty episode feed');
      }

      cachedVideos = { fetchedAt: Date.now(), items };
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json({ videos: items });
    } catch {
      if (cachedVideos) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.json({ videos: cachedVideos.items });
        return;
      }
      res.status(503).json({ error: 'Lista de episoade nu a putut fi actualizată momentan.' });
    }
  });

  app.get('/api/shows/de-vorba-cu-iisus/thumbnail/:videoId', async (req: Request, res: Response) => {
    const rawId = typeof req.params.videoId === 'string' ? req.params.videoId.trim() : '';
    if (!VIDEO_ID_PATTERN.test(rawId)) {
      res.status(400).end();
      return;
    }

    const candidates = [
      `https://i.ytimg.com/vi/${rawId}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${rawId}/hqdefault.jpg`,
    ];

    for (const url of candidates) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        const upstream = await fetch(url, { signal: controller.signal });
        clearTimeout(timeout);

        const contentType = upstream.headers.get('content-type') || '';
        if (!upstream.ok || !contentType.startsWith('image/')) {
          continue;
        }

        const buffer = Buffer.from(await upstream.arrayBuffer());
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(buffer);
        return;
      } catch {
        continue;
      }
    }

    res.status(404).end();
  });

  /**
   * 6. Știri creștine generate și comentate original de AI, cu lectură audio naturală,
   * autentificare Google pentru comentarii, moderare AI și alerte email.
   */
  const SAFE_SLUG_PATTERN = /^[a-z0-9-]{3,100}$/;

  // Inițializează baza de date cu termeni ofensatori în context religios
  loadOffensiveTermsDb();

  app.get('/api/news', (_req: Request, res: Response) => {
    const feed = getPublicNewsFeed();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...feed,
      googleAuthEnabled: isGoogleAuthConfigured(),
      googleClientId: getPublicGoogleClientId(),
    });
  });

  app.get('/api/news/:slug', (req: Request, res: Response) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SAFE_SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Articol invalid.' });
      return;
    }

    const article = getPublicArticleBySlug(slug);
    if (!article) {
      res.status(404).json({ error: 'Articolul nu a fost găsit.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      article,
      googleAuthEnabled: isGoogleAuthConfigured(),
      googleClientId: getPublicGoogleClientId(),
    });
  });

  app.get('/api/news/:slug/audio', async (req: Request, res: Response) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SAFE_SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Articol invalid.' });
      return;
    }

    try {
      const result = await generateOrGetArticleAudio(slug);
      res.setHeader('Content-Type', result.contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      res.setHeader('X-Audio-Mixed', result.mixed ? '1' : '0');
      res.sendFile(result.filePath);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Lectura audio nu a putut fi pregătită momentan.';
      res.status(503).json({ error: message });
    }
  });

  app.post('/api/auth/google', async (req: Request, res: Response) => {
    if (!isGoogleAuthConfigured()) {
      res.status(503).json({
        error: 'Autentificarea cu Google nu este configurată încă pe server.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
    if (!credential) {
      res.status(400).json({ error: 'Tokenul de autentificare Google lipsește.' });
      return;
    }

    const user = await verifyGoogleCredential(credential);
    if (!user) {
      res.status(401).json({ error: 'Contul Google nu a putut fi verificat.' });
      return;
    }

    const sessionToken = createSessionToken(user);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      token: sessionToken,
      user: {
        name: user.name,
        email: user.email,
        picture: user.picture,
        isAdmin: isModerationAdmin(user),
      },
    });
  });

  app.post('/api/news/:slug/comments', async (req: Request, res: Response) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SAFE_SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Articol invalid.' });
      return;
    }

    const user = verifySessionToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({
        error: 'Pentru a posta un comentariu este necesar să te conectezi cu contul Google.',
      });
      return;
    }

    const rate = checkCommentRateLimit(user.sub);
    if (!rate.allowed) {
      res.status(429).json({ error: rate.message });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    const rawText = typeof body?.text === 'string' ? body.text.replace(/\s+/g, ' ').trim() : '';
    if (rawText.length < 4) {
      res.status(400).json({ error: 'Comentariul este prea scurt.' });
      return;
    }
    if (rawText.length > 1000) {
      res.status(400).json({ error: 'Comentariul nu poate depăși 1000 de caractere.' });
      return;
    }

    const articleTitle = getArticleTitleBySlug(slug);
    if (!articleTitle) {
      res.status(404).json({ error: 'Articolul nu a fost găsit.' });
      return;
    }

    try {
      const moderation = await moderateCommentWithAI(rawText, articleTitle);

      if (moderation.decision === 'approve') {
        const createdAt = new Date().toISOString();
        const saved = addApprovedComment(slug, {
          id: crypto.randomUUID(),
          authorName: user.name,
          authorPicture: user.picture,
          text: rawText,
          createdAt,
          createdAtRo: new Intl.DateTimeFormat('ro-RO', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Bucharest',
          }).format(new Date(createdAt)),
        });
        res.status(201).json({
          status: 'approved',
          comment: saved,
          message: 'Comentariul tău a fost aprobat și publicat.',
        });
        return;
      }

      if (moderation.decision === 'reject_malicious') {
        await reportMaliciousComment({
          articleSlug: slug,
          articleTitle,
          user,
          commentText: rawText,
          moderation,
        });
        res.status(422).json({
          status: 'rejected',
          message:
            'Comentariul nu a fost acceptat deoarece conține expresii ofensatoare, necuviincioase sau neinteligibile în contextul comunității.',
        });
        return;
      }

      res.status(422).json({
        status: 'rejected_quality',
        message:
          'Mesajul nu a putut fi înțeles clar. Te rugăm să îl reformulezi respectuos în limba română.',
      });
    } catch (err) {
      res.status(503).json({
        error:
          err instanceof Error
            ? err.message
            : 'Moderarea comentariului nu este disponibilă momentan.',
      });
    }
  });

  app.post('/api/news/refresh', async (req: Request, res: Response) => {
    const user = verifySessionToken(req.headers.authorization);
    if (!user || !isModerationAdmin(user)) {
      res.status(403).json({ error: 'Acțiune permisă doar administratorilor.' });
      return;
    }

    const mode = req.body?.mode === 'daily_fill' ? 'daily_fill' : 'bi_hourly';
    const result = await runNewsRefreshBatch(mode);
    res.json(result);
  });

  // =========================================================================
  // Studii Biblice (BibleTalk.tv · CC BY-NC-SA 4.0) & Administrare securizată
  // =========================================================================

  // Accesul la /api/admin/* necesită EXCLUSIV sesiune admin trecută prin
  // username + parolă + verificare în 2 pași (2FA TOTP / cod de recuperare).
  const isRequestAdminAuthorized = (req: Request): boolean => {
    return verifyAdminBearerToken(req.headers.authorization);
  };

  const getClientIp = (req: Request): string =>
    req.ip || req.socket.remoteAddress || 'unknown';

  app.get('/api/bible-studies', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json(getPublicBibleStudies());
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const status = getAdminAuthStatus();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: status.configured,
      mode: status.mode,
      totpConfigured: status.totpConfigured,
      registrationClosed: true,
      authenticated: isRequestAdminAuthorized(req),
    });
  });

  // Înregistrarea / adăugarea de noi administratori este dezactivată permanent
  app.all('/api/admin/setup', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(403).json({
      error: 'Înregistrarea de noi administratori este dezactivată permanent.',
    });
  });

  app.all('/api/admin/setup/*splat', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(403).json({
      error: 'Înregistrarea de noi administratori este dezactivată permanent.',
    });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    try {
      const result = await loginAdminStep1({
        username,
        password,
        ip: getClientIp(req),
      });
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Eroare la verificarea datelor de autentificare.' });
    }
  });

  app.post('/api/admin/verify-2fa', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const mfaToken = typeof req.body?.mfaToken === 'string' ? req.body.mfaToken : '';
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const useRecoveryCode = Boolean(req.body?.useRecoveryCode);
    const result = verifyAdminTwoFactor({
      mfaToken,
      code,
      useRecoveryCode,
      ip: getClientIp(req),
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      token: result.token,
      method: result.method,
      remainingRecoveryCodes: result.remainingRecoveryCodes,
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    revokeAdminBearerToken(req.headers.authorization);
    res.json({ ok: true });
  });

  app.get('/api/admin/bible-studies', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminBibleStudies());
  });

  app.post('/api/admin/bible-studies', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const result = createBibleStudy(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ item: result.item, data: getAdminBibleStudies() });
  });

  app.patch('/api/admin/bible-studies/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 100 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = updateBibleStudy(id, req.body || {});
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.json({ item: result.item, data: getAdminBibleStudies() });
  });

  app.delete('/api/admin/bible-studies/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 100 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = deleteBibleStudy(id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, data: getAdminBibleStudies() });
  });

  // =========================================================================
  // Cereri de rugăciune (private implicit) și Mărturii (aprobare admin)
  // =========================================================================

  const submissionAttempts = new Map<string, number[]>();

  app.get('/api/prayer-testimonies/public', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=30');
    res.json(getPublicApprovedTestimonies());
  });

  app.post('/api/prayer-testimonies', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (submissionAttempts.get(ip) || []).filter(
      (ts) => now - ts < 15 * 60 * 1000
    );
    if (recent.length >= 6) {
      res.status(429).json({
        error: 'Ai trimis mai multe mesaje într-un timp scurt. Te rugăm să încerci din nou peste câteva minute.',
      });
      return;
    }

    const result = createPublicSubmission(req.body || {});
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    recent.push(now);
    submissionAttempts.set(ip, recent);
    res.status(201).json({
      id: result.id,
      type: result.type,
      message: result.messageRo,
    });
  });

  app.get('/api/admin/prayer-testimonies', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminSubmissions());
  });

  app.patch('/api/admin/prayer-testimonies/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 60 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = updateAdminSubmission(id, req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ item: result.item, data: getAdminSubmissions() });
  });

  app.delete('/api/admin/prayer-testimonies/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 60 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = deleteAdminSubmission(id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, data: getAdminSubmissions() });
  });

  // =========================================================================
  // Detectare automată YouTube Live (@robertbardan82, gratuit fără API key)
  // =========================================================================

  app.get('/api/live-status', async (_req: Request, res: Response) => {
    try {
      const status = await getPublicLiveStatus();
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.json(status);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        isLive: false,
        source: 'external_tv',
        configured: true,
        channelHandle: DEFAULT_YOUTUBE_HANDLE,
        channelUrl: `https://www.youtube.com/${DEFAULT_YOUTUBE_HANDLE}`,
        title: null,
        permalinkUrl: null,
        embedUrl: null,
        startedAt: null,
        checkedAt: new Date().toISOString(),
      });
    }
  });

  app.get('/api/admin/youtube-live/status', async (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    const status = await getAdminYouTubeLiveStatus(false);
    res.json(status);
  });

  app.post('/api/admin/youtube-live/refresh', async (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    const status = await getAdminYouTubeLiveStatus(true);
    res.json(status);
  });

  // =========================================================================
  // Biblioteca Video Creștină & Registrul Drepturilor (HLS/MP4 cloud extern)
  // =========================================================================

  app.get('/api/video-library', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json(getPublicVideoLibrary());
  });

  app.get('/api/video-library/:slug', (req: Request, res: Response) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    if (!SAFE_SLUG_PATTERN.test(slug)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const item = getPublicVideoLibraryItemBySlug(slug);
    if (!item) {
      res.status(404).json({
        error: 'Materialul nu există sau nu este disponibil public până la verificarea drepturilor.',
      });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ item });
  });

  app.get('/api/admin/video-library', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminVideoLibrary());
  });

  app.post('/api/admin/video-library', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const result = createVideoLibraryItem(req.body || {});
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ item: result.item, data: getAdminVideoLibrary() });
  });

  app.patch('/api/admin/video-library/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 80 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = updateVideoLibraryItem(id, req.body || {});
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }
    res.json({ item: result.item, data: getAdminVideoLibrary() });
  });

  app.delete('/api/admin/video-library/:id', (req: Request, res: Response) => {
    if (!isRequestAdminAuthorized(req)) {
      res.status(401).json({ error: 'Autentificare de administrator necesară.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 80 || !/^[a-z0-9-]+$/i.test(id)) {
      res.status(400).json({ error: 'Identificator invalid.' });
      return;
    }
    const result = deleteVideoLibraryItem(id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, data: getAdminVideoLibrary() });
  });

  // Sitemap dinamic (include automat toate paginile + articolele de știri)
  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.send(buildDynamicSitemapXml());
  });

  // Fișier llms.txt cu Content-Type explicit pentru asistenții și motoarele AI
  app.get('/llms.txt', (_req: Request, res: Response) => {
    const publicLlms = path.resolve(__dirname, 'public', 'llms.txt');
    const distLlms = path.resolve(__dirname, 'dist', 'llms.txt');
    const filePath = IS_PRODUCTION && fs.existsSync(distLlms) ? distLlms : publicLlms;
    if (fs.existsSync(filePath)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(filePath);
    } else {
      res.status(404).type('text/plain').send('Not found');
    }
  });

  // Previne indexarea panoului /admin de către motoarele de căutare
  app.use('/admin', (_req: Request, res: Response, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Fallback JSON pentru orice altă rută /api necunoscută
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint inexistent.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const seoHtml = injectSeoIntoHtml(rawHtml, req.path);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(seoHtml);
      } else {
        res.status(404).send('Aplicația nu a fost compilată încă.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lumina Vie TV server activ pe http://0.0.0.0:${PORT}`);
    startNewsScheduler();
  });
}

startServer().catch((err) => {
  console.error('Eroare la pornirea serverului:', err);
  process.exit(1);
});

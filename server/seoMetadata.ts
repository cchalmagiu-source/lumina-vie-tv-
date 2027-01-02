import { getPublicArticleBySlug, getPublicNewsFeed } from './newsEngine.ts';
import { getPublicVideoLibraryItemBySlug } from './videoLibraryStore.ts';

const SITE_ORIGIN = 'https://luminavietv.ro';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-lumina-vie-tv.jpg`;
const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

interface RouteSeoEntry {
  title: string;
  description: string;
  changefreq?: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority?: string;
  ogType?: 'website' | 'article';
  noindex?: boolean;
  imageUrl?: string;
}

const STATIC_ROUTE_SEO: Record<string, RouteSeoEntry> = {
  '/': {
    title: 'Lumina Vie TV – Televiziune creștină nondenominațională',
    description:
      'Lumina Vie TV este o televiziune creștină nondenominațională din România: emisiuni biblice, studii biblice cu subtitrare în română, mărturii, rugăciune privată și știri creștine.',
    changefreq: 'daily',
    priority: '1.0',
  },
  '/tv-live': {
    title: 'TV Live – Transmisiune creștină 24/7 | Lumina Vie TV',
    description:
      'Urmărește transmisiunea creștină live disponibilă pe Lumina Vie TV (Rapture Ready TV / Eternity Ready, din sursa oficială) pe durata construcției studioului propriu.',
    changefreq: 'daily',
    priority: '0.9',
  },
  '/studii-biblice': {
    title: 'Studii Biblice video în română – Lumina Vie TV',
    description:
      'Descoperă Biblia prin lecții video, explicații și studii tematice din BibleTalk.tv (CC BY-NC-SA 4.0), cu subtitrare în limba română, organizate pe 3 categorii.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  '/rugaciune-si-marturii': {
    title: 'Cereri de rugăciune și mărturii – Lumina Vie TV',
    description:
      'Trimite o cerere de rugăciune privată (confidențială implicit) sau împărtășește o mărturie verificată administrativ înainte de publicare, cu protecția datelor personale.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  '/emisiuni': {
    title: 'Emisiuni creștine – Lumina Vie TV',
    description:
      'Descoperă emisiunile Lumina Vie TV: De vorbă cu Iisus, Supranatural, Lumina Vie, Din întuneric la lumină, Calea Adevărul și Viața, Adevărul despre erezii și Mărturii și miracole.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  '/emisiuni/de-vorba-cu-iisus': {
    title: 'De vorbă cu Iisus – Devoționale zilnice | Lumina Vie TV',
    description:
      'Meditații și devoționale video zilnice bazate pe Sfânta Scriptură, pentru liniște, rugăciune și familie, la Lumina Vie TV.',
    changefreq: 'daily',
    priority: '0.9',
  },
  '/emisiuni/supranatural': {
    title: 'Supranatural – Mărturii reale de credință | Lumina Vie TV',
    description:
      'Mărturii reale ale oamenilor care au experimentat intervenția lui Dumnezeu în momente decisive, la Lumina Vie TV.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/emisiuni/lumina-vie': {
    title: 'Lumina Vie – Evanghelia lui Isus Hristos | Lumina Vie TV',
    description:
      'Emisiunea centrală Lumina Vie TV: mesajul curat al Evangheliei, întemeiat pe Sfânta Scriptură, transmis cu dragoste și claritate.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/emisiuni/din-intuneric-la-lumina': {
    title: 'Din întuneric la lumină – Vieți transformate | Lumina Vie TV',
    description:
      'Conversații autentice despre iertare, har și un nou început alături de Isus Hristos, la Lumina Vie TV.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/emisiuni/calea-adevarul-si-viata': {
    title: 'Calea, Adevărul și Viața – Minunile lui Isus | Lumina Vie TV',
    description:
      'O călătorie limpede prin Evanghelii: minunile Domnului Isus și pașii biblici simpli spre mântuire.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/emisiuni/adevarul-despre-erezii': {
    title: 'Adevărul despre erezii – Discernământ biblic | Lumina Vie TV',
    description:
      'Discernământ biblic și clarificare doctrinară pe baza Scripturii, prezentate cu echilibru și dragoste.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/emisiuni/marturii-si-miracole': {
    title: 'Mărturii și miracole – Interviuri creștine | Lumina Vie TV',
    description:
      'Interviuri cu oameni vindecați și salvați de Dumnezeu care mărturisesc purtarea Lui de grijă.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/stiri': {
    title: 'Știri creștine din România și din lume – Lumina Vie TV',
    description:
      'Actualitate creștină selectată și prezentată în limba română, cu comentarii moderate și redare audio opțională.',
    changefreq: 'hourly',
    priority: '0.8',
  },
  '/program-tv': {
    title: 'Program TV – Lumina Vie TV',
    description:
      'Reperele orientative ale emisiunilor aflate în pregătire la Lumina Vie TV, pe durata construcției studioului.',
    changefreq: 'weekly',
    priority: '0.8',
  },
  '/aplicatie': {
    title: 'Aplicația Android Lumina Vie TV (APK gratuit)',
    description:
      'Descarcă gratuit aplicația oficială Android Lumina Vie TV pentru TV Live, radio creștin și versetul zilei.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/despre-noi': {
    title: 'Despre noi – Asociația Centru Creștin Hălmagiu | Lumina Vie TV',
    description:
      'Află viziunea, misiunea și datele oficiale ale Lumina Vie TV, proiect media creștin nondenominațional realizat de Asociația Centru Creștin Hălmagiu.',
    changefreq: 'monthly',
    priority: '0.7',
  },
  '/implica-te': {
    title: 'Implică-te voluntar – Lumina Vie TV',
    description:
      'Fii parte din misiunea Lumina Vie TV ca voluntar în media, editare, producție, rugăciune sau promovare.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  '/doneaza': {
    title: 'Susține misiunea – Donează | Lumina Vie TV',
    description:
      'Susține televiziunea gratuită Lumina Vie TV prin donație online securizată Stripe (Visa/Mastercard) sau transfer bancar în RON, EUR, USD și GBP.',
    changefreq: 'monthly',
    priority: '0.9',
  },
  '/contact': {
    title: 'Contact – Lumina Vie TV',
    description:
      'Intră în legătură cu echipa Lumina Vie TV prin email (info@luminavietv.ro), telefon sau WhatsApp (+40 772 211 762).',
    changefreq: 'monthly',
    priority: '0.7',
  },
  '/legal': {
    title: 'Legal, Disclaimer și GDPR – Lumina Vie TV',
    description:
      'Informații legale complete pentru luminavietv.ro: operator de date, disclaimer, GDPR / ANSPDCP, drepturi de autor, procedură de retragere, cookie-uri și donații.',
    changefreq: 'monthly',
    priority: '0.5',
  },
  '/politica-de-confidentialitate': {
    title: 'Politica de confidențialitate – Lumina Vie TV',
    description:
      'Modul în care Asociația Centru Creștin Hălmagiu protejează datele personale ale vizitatorilor site-ului luminavietv.ro.',
    changefreq: 'yearly',
    priority: '0.3',
  },
  '/termeni-si-conditii': {
    title: 'Termeni și condiții – Lumina Vie TV',
    description:
      'Termenii și condițiile de utilizare ale site-ului luminavietv.ro și ale serviciilor Lumina Vie TV.',
    changefreq: 'yearly',
    priority: '0.3',
  },
  '/admin': {
    title: 'Administrare – Lumina Vie TV',
    description: 'Panou de administrare intern Lumina Vie TV.',
    noindex: true,
  },
};

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizePathname(rawPath: string): string {
  const cleaned = (rawPath || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function resolveRouteSeo(rawPath: string): RouteSeoEntry & { canonicalUrl: string } {
  const pathname = normalizePathname(rawPath);
  const canonicalUrl = `${SITE_ORIGIN}${pathname === '/' ? '/' : pathname}`;

  if (STATIC_ROUTE_SEO[pathname]) {
    return { ...STATIC_ROUTE_SEO[pathname], canonicalUrl };
  }

  if (pathname.startsWith('/stiri/')) {
    const slug = pathname.replace('/stiri/', '').split('/')[0];
    if (/^[a-z0-9-]+$/i.test(slug)) {
      const article = getPublicArticleBySlug(slug);
      if (article) {
        const rawSummary = article.summary || article.title;
        const cleanSummary = rawSummary.replace(/\s+/g, ' ').trim().slice(0, 160);
        return {
          title: `${article.title} – Știri | Lumina Vie TV`,
          description: cleanSummary,
          ogType: 'article',
          imageUrl:
            article.imageUrl && /^https:\/\//i.test(article.imageUrl)
              ? article.imageUrl
              : DEFAULT_OG_IMAGE,
          canonicalUrl,
        };
      }
    }
  }

  if (pathname.startsWith('/emisiuni/biblioteca/')) {
    const slug = pathname.replace('/emisiuni/biblioteca/', '').split('/')[0];
    if (/^[a-z0-9-]+$/i.test(slug)) {
      const item = getPublicVideoLibraryItemBySlug(slug);
      if (item) {
        const cleanSummary = item.descriptionRo.replace(/\s+/g, ' ').trim().slice(0, 160);
        return {
          title: `${item.titleRo} – Biblioteca Video | Lumina Vie TV`,
          description: cleanSummary,
          ogType: 'website',
          imageUrl:
            item.thumbnailUrl && /^https:\/\//i.test(item.thumbnailUrl)
              ? item.thumbnailUrl
              : DEFAULT_OG_IMAGE,
          canonicalUrl,
        };
      }
    }
  }

  return {
    ...STATIC_ROUTE_SEO['/'],
    canonicalUrl,
  };
}

export function injectSeoIntoHtml(html: string, rawPath: string): string {
  const seo = resolveRouteSeo(rawPath);
  const robots = seo.noindex ? 'noindex, nofollow' : DEFAULT_ROBOTS;
  const ogType = seo.ogType || 'website';
  const imageUrl = seo.imageUrl || DEFAULT_OG_IMAGE;

  const escapedTitle = escapeHtmlAttr(seo.title);
  const escapedDesc = escapeHtmlAttr(seo.description);
  const escapedUrl = escapeHtmlAttr(seo.canonicalUrl);
  const escapedImg = escapeHtmlAttr(imageUrl);

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapedDesc}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${robots}" />`
    )
    .replace(
      /<meta\s+name="googlebot"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="googlebot" content="${robots}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapedUrl}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapedTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapedDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapedUrl}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapedImg}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapedTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapedDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapedImg}" />`
    );
}

export function buildDynamicSitemapXml(): string {
  const urls: string[] = [];

  for (const [routePath, meta] of Object.entries(STATIC_ROUTE_SEO)) {
    if (meta.noindex) continue;
    const loc = `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}`;
    const changefreq = meta.changefreq
      ? `<changefreq>${meta.changefreq}</changefreq>`
      : '';
    const priority = meta.priority ? `<priority>${meta.priority}</priority>` : '';
    urls.push(`  <url><loc>${escapeXml(loc)}</loc>${changefreq}${priority}</url>`);
  }

  try {
    const feed = getPublicNewsFeed();
    for (const article of feed.articles.slice(0, 50)) {
      if (!article.slug || !/^[a-z0-9-]+$/i.test(article.slug)) continue;
      const loc = `${SITE_ORIGIN}/stiri/${article.slug}`;
      const lastmodDate = new Date(article.publishedAt);
      const lastmod = !Number.isNaN(lastmodDate.getTime())
        ? `<lastmod>${lastmodDate.toISOString().slice(0, 10)}</lastmod>`
        : '';
      urls.push(
        `  <url><loc>${escapeXml(loc)}</loc>${lastmod}<changefreq>monthly</changefreq><priority>0.6</priority></url>`
      );
    }
  } catch {
    // Dacă știrile nu sunt inițializate încă, păstrăm paginile statice
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

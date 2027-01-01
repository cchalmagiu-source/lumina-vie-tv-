import { getPublicArticleBySlug, getPublicNewsFeed } from './newsEngine.ts';

const SITE_ORIGIN = 'https://luminavietv.ro';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-lumina-vie-tv.jpg`;
const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

import { STATIC_ROUTE_SEO, type RouteSeoEntry } from './seoRoutes.ts';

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

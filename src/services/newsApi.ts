import { NewsArticle } from '../data/siteData';

export interface NewsFeedResponse {
  articles: NewsArticle[];
  status: 'not_configured' | 'loaded' | 'empty' | 'error';
  message?: string;
}

/**
 * Endpoint configurabil pentru integrarea ulterioară a unui API de știri creștine.
 * Nu returnează articole fictive sau conținut demonstrativ ca știri reale.
 */
export const NEWS_API_ENDPOINT = import.meta.env.VITE_NEWS_API_URL || '';

export async function fetchChristianNews(): Promise<NewsFeedResponse> {
  if (!NEWS_API_ENDPOINT) {
    return {
      articles: [],
      status: 'not_configured',
      message:
        'Fluxul de știri creștine din România și din lume va fi conectat în curând la surse verificate.',
    };
  }

  try {
    const response = await fetch(NEWS_API_ENDPOINT, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return {
        articles: [],
        status: 'error',
        message: 'Fluxul de știri nu a putut fi încărcat momentan. Încearcă din nou mai târziu.',
      };
    }

    const data = await response.json();
    const articles: NewsArticle[] = Array.isArray(data?.articles) ? data.articles : [];

    if (articles.length === 0) {
      return {
        articles: [],
        status: 'empty',
        message: 'Momentan nu sunt articole noi publicate în fluxul de știri.',
      };
    }

    return {
      articles,
      status: 'loaded',
    };
  } catch {
    return {
      articles: [],
      status: 'error',
      message: 'Nu s-a putut stabili conexiunea cu sursa de știri. Te rugăm să revii.',
    };
  }
}

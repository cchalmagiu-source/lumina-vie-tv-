export interface NewsComment {
  id: string;
  authorName: string;
  authorPicture?: string;
  text: string;
  createdAt: string;
  createdAtRo: string;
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

export interface NewsFeedResponse {
  articles: PublicNewsArticle[];
  status: 'ready' | 'initializing' | 'needs_api_key' | 'error';
  lastRefreshAt?: string | null;
  nextRefreshAt?: string;
  isRefreshing?: boolean;
  googleAuthEnabled?: boolean;
  googleClientId?: string | null;
  message?: string;
}

export interface NewsDetailResponse {
  article: PublicNewsDetail | null;
  googleAuthEnabled: boolean;
  googleClientId: string | null;
  error?: string;
}

export interface GoogleSessionUser {
  name: string;
  email: string;
  picture?: string;
  isAdmin?: boolean;
}

export interface GoogleAuthResponse {
  token: string;
  user: GoogleSessionUser;
}

export async function fetchChristianNews(): Promise<NewsFeedResponse> {
  try {
    const response = await fetch('/api/news', {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return {
        articles: [],
        status: 'error',
        message: 'Știrile nu au putut fi încărcate momentan. Te rugăm să revii.',
      };
    }

    const data = (await response.json()) as NewsFeedResponse;
    return {
      articles: Array.isArray(data.articles) ? data.articles : [],
      status: data.status || 'ready',
      lastRefreshAt: data.lastRefreshAt ?? null,
      nextRefreshAt: data.nextRefreshAt,
      isRefreshing: Boolean(data.isRefreshing),
      googleAuthEnabled: Boolean(data.googleAuthEnabled),
      googleClientId: data.googleClientId ?? null,
    };
  } catch {
    return {
      articles: [],
      status: 'error',
      message: 'Nu s-a putut stabili conexiunea cu serverul de știri. Verifică internetul.',
    };
  }
}

export async function fetchNewsArticle(slug: string): Promise<NewsDetailResponse> {
  try {
    const response = await fetch(`/api/news/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return {
        article: null,
        googleAuthEnabled: false,
        googleClientId: null,
        error: response.status === 404 ? 'Articolul nu a fost găsit.' : 'Nu am putut încărca articolul.',
      };
    }
    return (await response.json()) as NewsDetailResponse;
  } catch {
    return {
      article: null,
      googleAuthEnabled: false,
      googleClientId: null,
      error: 'Conexiunea a fost întreruptă. Verifică internetul și încearcă din nou.',
    };
  }
}

export async function signInWithGoogleCredential(credential: string): Promise<GoogleAuthResponse> {
  const response = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });

  const data = await response.json();
  if (!response.ok || !data?.token) {
    throw new Error(data?.error || 'Conectarea cu Google nu a reușit.');
  }
  return data as GoogleAuthResponse;
}

export async function postNewsComment(
  slug: string,
  text: string,
  bearerToken: string
): Promise<{ status: 'approved' | 'rejected' | 'rejected_quality'; comment?: NewsComment; message: string }> {
  const response = await fetch(`/api/news/${encodeURIComponent(slug)}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ text }),
  });

  const data = await response.json();
  if (!response.ok) {
    if (response.status === 422 && (data?.status === 'rejected' || data?.status === 'rejected_quality')) {
      return {
        status: data.status,
        message: data.message || 'Comentariul nu a putut fi acceptat.',
      };
    }
    throw new Error(data?.error || data?.message || 'Nu am putut trimite comentariul momentan.');
  }
  return {
    status: 'approved',
    comment: data.comment as NewsComment,
    message: data.message || 'Comentariul a fost publicat.',
  };
}

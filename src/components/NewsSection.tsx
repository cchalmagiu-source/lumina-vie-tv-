import { useEffect, useState } from 'react';
import { ArrowRight, Newspaper, RefreshCw } from 'lucide-react';
import { Link } from '../lib/router';
import { fetchChristianNews, NewsFeedResponse, PublicNewsArticle } from '../services/newsApi';
import { NewsCard } from './NewsCard';

interface NewsSectionProps {
  showAllLink?: boolean;
  limit?: number;
}

export function NewsSection({ showAllLink = false, limit }: NewsSectionProps) {
  const [feed, setFeed] = useState<NewsFeedResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadFeed = () => {
      fetchChristianNews().then((result) => {
        if (mounted) {
          setFeed(result);
          setLoading(false);
        }
      });
    };

    loadFeed();
    window.addEventListener('online', loadFeed);

    return () => {
      mounted = false;
      window.removeEventListener('online', loadFeed);
    };
  }, []);

  const articles: PublicNewsArticle[] =
    feed?.articles && limit ? feed.articles.slice(0, limit) : feed?.articles || [];

  if (loading) {
    return (
      <div className="rounded-lg border border-[#E6E3DC] bg-white p-10 text-center">
        <p className="text-[15px] text-[#5B6270]">Se încarcă știrile creștine...</p>
      </div>
    );
  }

  if (articles.length === 0) {
    const isInitializing = feed?.status === 'initializing' || feed?.isRefreshing;
    return (
      <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 sm:p-12">
        <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-[#F2F0EA] text-[#101D35]">
            {isInitializing ? (
              <RefreshCw className="h-5 w-5 animate-spin text-[#8E6F35]" />
            ) : (
              <Newspaper className="h-5 w-5" />
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-[19px] font-semibold text-[#101D35]">
              {isInitializing
                ? 'Pregătim ediția zilnică de știri creștine'
                : 'Fluxul de știri este pregătit'}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5B6270]">
              {isInitializing
                ? 'Redacția noastră automată caută acum știri reale de pe site-uri creștine de încredere și pregătește comentarii originale în limba română. Revino peste câteva momente.'
                : feed?.message ||
                  'Articolele vor fi generate automat pe server imediat ce serviciul AI este disponibil. Nu afișăm știri fictive.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-5">
              {showAllLink && (
                <Link
                  to="/stiri"
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors hover:text-[#8E6F35]"
                >
                  <span>Vezi pagina Știri</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                to="/implica-te"
                className="text-[14px] font-medium text-[#5B6270] underline-offset-4 transition-colors hover:text-[#101D35] hover:underline"
              >
                Vrei să contribui cu traduceri?
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <NewsCard key={article.id} article={article} />
        ))}
      </div>

      {showAllLink && (
        <div className="mt-8 flex justify-end">
          <Link
            to="/stiri"
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors hover:text-[#8E6F35]"
          >
            <span>Vezi toate știrile</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}

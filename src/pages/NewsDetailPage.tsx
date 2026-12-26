import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock, Copy, Newspaper } from 'lucide-react';
import { NewsAudioPlayer } from '../components/NewsAudioPlayer';
import { NewsCommentsSection } from '../components/NewsCommentsSection';
import { PageHeader } from '../components/PageHeader';
import { ShareBar } from '../components/SocialShare';
import { Link, usePageSeo } from '../lib/router';
import { fetchNewsArticle, NewsDetailResponse } from '../services/newsApi';

interface NewsDetailPageProps {
  slug: string;
}

export function NewsDetailPage({ slug }: NewsDetailPageProps) {
  const [data, setData] = useState<NewsDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchNewsArticle(slug).then((result) => {
      if (active) {
        setData(result);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const article = data?.article ?? null;

  usePageSeo(
    article ? article.title : 'Știre creștină',
    article?.summary || 'Comentariu editorial creștin pe Lumina Vie TV.',
    `/stiri/${slug}`
  );

  const handleCopyUrl = async () => {
    if (!article?.sourceUrl) return;
    try {
      await navigator.clipboard.writeText(article.sourceUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Nu deschidem linkul — utilizatorul îl poate selecta manual
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-[820px] px-4 py-20 sm:px-6">
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-10 text-center text-[15px] text-[#5B6270]">
          Se încarcă articolul...
        </div>
      </section>
    );
  }

  if (!article) {
    return (
      <section className="mx-auto max-w-[820px] px-4 py-20 sm:px-6">
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-10 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-[#5B6270]" />
          <h1 className="mt-4 font-serif text-[26px] font-medium text-[#101D35]">
            Articolul nu este disponibil
          </h1>
          <p className="mt-2 text-[15px] text-[#5B6270]">
            {data?.error || 'Acest articol a fost arhivat sau nu a putut fi găsit.'}
          </p>
          <Link
            to="/stiri"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1A2D4E]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Înapoi la știri</span>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div>
      <PageHeader
        kicker="Actualitate creștină"
        title={article.title}
        description={article.summary}
        breadcrumbLabel="Articol"
      />

      <article className="mx-auto max-w-[820px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#5B6270]">
          <Link
            to="/stiri"
            className="inline-flex items-center gap-1.5 font-medium text-[#101D35] transition-colors hover:text-[#8E6F35]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Toate știrile</span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-medium text-[#8E6F35]">{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt}>{article.dateLabel}</time>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.readingTimeMinutes} min citire
            </span>
          </div>
        </div>

        <figure className="overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#F2F0EA]">
          <img
            src={article.imageUrl}
            alt={article.imageAlt || article.title}
            className="aspect-[16/9] w-full object-cover"
          />
          <figcaption className="border-t border-[#E6E3DC] bg-white px-4 py-2.5 text-[12px] text-[#5B6270]">
            Ilustrație editorială realizată pentru Lumina Vie TV.
          </figcaption>
        </figure>

        {/* Player audio integrat cu voce feminină naturală */}
        <div className="mt-7">
          <NewsAudioPlayer
            audioUrl={article.audioUrl}
            title={article.title}
            audioReady={article.audioReady}
            audioMixed={article.audioMixed}
          />
        </div>

        {/* Idei principale */}
        {article.keyPoints.length > 0 && (
          <section className="mt-8 rounded-lg border border-[#E6E3DC] bg-white p-6">
            <h2 className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Idei principale
            </h2>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-[#2C323B]">
              {article.keyPoints.map((point, index) => (
                <li key={index} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8A96B]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Comentariul editorial original */}
        <section className="mt-8 space-y-5 text-[17px] leading-[1.75] text-[#2C323B]">
          {article.commentaryParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </section>

        {/* Adresa sursei originale — afișată informativ, NU se deschide ca link */}
        <div className="mt-10 rounded-lg border border-[#E6E3DC] bg-[#FAFAF8] p-5">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[#8E6F35] uppercase">
            Sursa originală (afișată informativ)
          </p>
          <p className="mt-1 text-[13px] text-[#5B6270]">
            Materialul de mai sus reprezintă un rezumat și un comentariu editorial original. Adresa
            publicației sursă ({article.sourceName}) este afișată doar informativ:
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="block flex-1 overflow-x-auto rounded border border-[#E6E3DC] bg-white px-3 py-2 font-mono text-[12px] break-all text-[#101D35] select-all">
              {article.sourceUrl}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#101D35] bg-white px-3.5 text-[12px] font-semibold text-[#101D35] transition-colors hover:bg-[#101D35] hover:text-white"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiat</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copiază adresa</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Distribuire articol pe rețele sociale */}
        <div className="mt-8">
          <ShareBar
            title={article.title}
            description={article.summary}
            canonicalPath={`/stiri/${article.slug}`}
            heading="Distribuie această știre"
          />
        </div>

        {/* Comentarii moderate cu autentificare Google */}
        <NewsCommentsSection
          slug={article.slug}
          initialComments={article.comments}
          googleAuthEnabled={Boolean(data?.googleAuthEnabled)}
          googleClientId={data?.googleClientId ?? null}
        />
      </article>
    </div>
  );
}

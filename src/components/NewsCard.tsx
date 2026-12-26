import { useRef, useState } from 'react';
import { ArrowRight, Clock, MessageSquare, Newspaper, Volume2 } from 'lucide-react';
import { Link } from '../lib/router';
import { PublicNewsArticle } from '../services/newsApi';

interface NewsCardProps {
  article: PublicNewsArticle;
}

export function NewsCard({ article }: NewsCardProps) {
  const [loaded, setLoaded] = useState(false);
  const mediaRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const node = mediaRef.current;
    if (!node) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.setProperty('--px', `${(-relX * 12).toFixed(2)}px`);
    node.style.setProperty('--py', `${(-relY * 8).toFixed(2)}px`);
  };

  const handlePointerLeave = () => {
    const node = mediaRef.current;
    if (!node) return;
    node.style.setProperty('--px', '0px');
    node.style.setProperty('--py', '0px');
  };

  return (
    <article
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#E6E3DC] bg-white transition-[border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C8A96B]/70 hover:shadow-[0_14px_34px_-18px_rgba(16,29,53,0.16)] active:scale-[0.992]"
    >
      <Link to={`/stiri/${article.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2F0EA]">
          {article.imageUrl ? (
            <div ref={mediaRef} className={`img-placeholder h-full w-full ${loaded ? 'is-loaded' : ''}`}>
              <img
                src={article.imageUrl}
                alt={article.imageAlt || article.title}
                loading="lazy"
                decoding="async"
                onLoad={() => setLoaded(true)}
                onError={() => setLoaded(true)}
                className={`cinema-media-inner h-full w-full object-cover transition-opacity duration-500 ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#101D35]/5 text-[#5B6270]">
              <Newspaper className="h-8 w-8 stroke-[1.5]" />
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101D35]/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100"
          />
        </div>

        <div className="flex flex-1 flex-col p-6">
          {/* Fără etichete/tag-uri religioase confesionale */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#5B6270]">
            <span className="font-medium text-[#8E6F35]">{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt} className="tabular-nums">
              {article.dateLabel}
            </time>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {article.readingTimeMinutes} min
            </span>
          </div>

          <h3 className="mt-2.5 font-serif text-[20px] font-medium leading-snug text-[#101D35] transition-colors group-hover:text-[#8E6F35]">
            {article.title}
          </h3>

          <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-[#5B6270]">
            {article.summary}
          </p>

          <div className="mt-6 flex items-center justify-between border-t border-[#E6E3DC]/80 pt-4 text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#101D35] transition-colors group-hover:text-[#CC6F3E]">
              <span>Citește și ascultă</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>

            <span className="flex items-center gap-3 text-[#5B6270]">
              <Volume2 className="h-3.5 w-3.5 text-[#8E6F35]" aria-label="Include lectură audio" />
              {article.commentsCount > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  {article.commentsCount}
                </span>
              )}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

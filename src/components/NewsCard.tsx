import { useRef, useState } from 'react';
import { ExternalLink, Newspaper } from 'lucide-react';
import { NewsArticle } from '../data/siteData';

interface NewsCardProps {
  article: NewsArticle;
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
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2F0EA]">
        {article.imageUrl ? (
          <div ref={mediaRef} className={`img-placeholder h-full w-full ${loaded ? 'is-loaded' : ''}`}>
            <img
              src={article.imageUrl}
              alt={article.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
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
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5B6270]">
          <span className="font-medium text-[#8E6F35]">{article.source}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt} className="tabular-nums">
            {article.publishedAt}
          </time>
        </div>

        <h3 className="mt-2.5 font-serif text-[20px] font-medium leading-snug text-[#101D35] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          {article.title}
        </h3>

        <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-[#5B6270] transition-[color,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:text-[#2C323B]">
          {article.summary}
        </p>

        <div className="mt-6 border-t border-[#E6E3DC]/80 pt-4">
          <a
            href={article.articleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors duration-300 group-hover:text-[#CC6F3E]"
          >
            <span>Citește știrea</span>
            <ExternalLink className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

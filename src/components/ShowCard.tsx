import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { ShowItem } from '../data/siteData';
import { Link } from '../lib/router';
import { ShowArtwork } from './ShowArtwork';

interface ShowCardProps {
  show: ShowItem;
}

export function ShowCard({ show }: ShowCardProps) {
  const mediaRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const node = mediaRef.current;
    if (!node) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;

    // Deplasare fină de parallax (±7px) direct prin CSS custom vars (0 re-render-uri)
    node.style.setProperty('--px', `${(-relX * 14).toFixed(2)}px`);
    node.style.setProperty('--py', `${(-relY * 10).toFixed(2)}px`);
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
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#E6E3DC] bg-white transition-[border-color,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C8A96B]/70 hover:shadow-[0_14px_38px_-18px_rgba(16,29,53,0.18)] active:scale-[0.992]"
    >
      <Link
        to={`/emisiuni/${show.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#101D35]"
        aria-label={`Descoperă emisiunea ${show.title}`}
      >
        <div ref={mediaRef} className="h-full w-full">
          <ShowArtwork show={show} />
        </div>

        {/* Overlay discret cinematic pentru contrast și adâncime */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101D35]/52 via-[#101D35]/10 to-transparent opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100"
        />

        {/* Indicator discret pe imagine la hover desktop (nu ascunde informații pe mobil) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-5 hidden items-center gap-1.5 text-[12px] font-semibold tracking-[0.06em] text-white/95 uppercase opacity-0 translate-y-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:translate-y-0 lg:inline-flex"
        >
          <span>Explorează</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#5B6270] tabular-nums">
          <span>Emisiunea {show.orderNumber}</span>
          {show.broadcastTime && (
            <>
              <span aria-hidden="true">·</span>
              <span>{show.broadcastTime}</span>
            </>
          )}
        </div>

        <h3 className="mt-2.5 font-serif text-[22px] font-medium leading-snug tracking-[-0.015em] text-[#101D35] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
          <Link
            to={`/emisiuni/${show.slug}`}
            className="transition-colors duration-300 hover:text-[#8E6F35]"
          >
            {show.title}
          </Link>
        </h3>

        <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-[#5B6270] transition-[opacity,transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:text-[#2C323B]">
          {show.shortDescription}
        </p>

        <div className="mt-6 border-t border-[#E6E3DC]/80 pt-5">
          <Link
            to={`/emisiuni/${show.slug}`}
            className="inline-flex min-h-[36px] items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-[color,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-[#CC6F3E]"
          >
            <span>Descoperă emisiunea</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
}

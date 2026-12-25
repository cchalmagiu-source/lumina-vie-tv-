import { ArrowRight, Play } from 'lucide-react';
import { ShowItem } from '../data/siteData';
import { Link } from '../lib/router';
import { ShowArtwork } from './ShowArtwork';

interface FeaturedShowSpotlightProps {
  show: ShowItem;
}

export function FeaturedShowSpotlight({ show }: FeaturedShowSpotlightProps) {
  return (
    <article className="group overflow-hidden rounded-lg border border-[#E6E3DC] bg-white transition-[border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C8A96B]/75 hover:shadow-[0_16px_42px_-20px_rgba(16,29,53,0.18)]">
      <div className="grid lg:grid-cols-12">
        <Link
          to={`/emisiuni/${show.slug}`}
          className="relative block aspect-[16/10] w-full overflow-hidden bg-[#101D35] lg:col-span-6 lg:aspect-auto lg:min-h-[340px]"
          aria-label={`Urmărește emisiunea ${show.title}`}
        >
          <ShowArtwork show={show} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101D35]/48 via-transparent to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-[#CC6F3E]/95 text-white shadow-[0_14px_30px_-10px_rgba(16,29,53,0.5)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </span>
          </span>
        </Link>

        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            <span>Emisiunea {show.orderNumber}</span>
            <span aria-hidden="true" className="text-[#E6E3DC]">
              ·
            </span>
            <span className="text-[#CC6F3E]">Episoade video disponibile</span>
          </div>

          <h3 className="mt-3 font-serif text-[clamp(1.65rem,2.6vw,2.2rem)] font-medium leading-[1.18] tracking-[-0.02em] text-[#101D35]">
            <Link
              to={`/emisiuni/${show.slug}`}
              className="transition-colors duration-300 hover:text-[#8E6F35]"
            >
              {show.title}
            </Link>
          </h3>

          <p className="mt-3.5 text-[16px] leading-relaxed text-[#5B6270]">
            {show.shortDescription}
          </p>

          <p className="mt-4 text-[14px] font-medium text-[#2C323B]">
            {show.themes.join(' · ')}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-[#E6E3DC] pt-6">
            <Link
              to={`/emisiuni/${show.slug}`}
              className="btn-premium inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white hover:bg-[#1A2D4E]"
            >
              <span>Urmărește episoadele</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

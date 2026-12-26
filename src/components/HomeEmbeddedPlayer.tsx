import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Play } from 'lucide-react';
import {
  FALLBACK_DE_VORBA_CU_IISUS_VIDEOS,
  ShowVideoItem,
} from '../data/deVorbaCuIisusVideos';
import { SHOWS } from '../data/siteData';
import { Link } from '../lib/router';

export function HomeEmbeddedPlayer() {
  const [videos, setVideos] = useState<ShowVideoItem[]>(
    FALLBACK_DE_VORBA_CU_IISUS_VIDEOS
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const fallbackCover = useMemo(
    () => SHOWS.find((show) => show.slug === 'de-vorba-cu-iisus')?.image ?? '',
    []
  );

  useEffect(() => {
    let active = true;

    const loadVideos = () => {
      fetch('/api/shows/de-vorba-cu-iisus/videos')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { videos?: ShowVideoItem[] } | null) => {
          if (!active || !data?.videos || data.videos.length === 0) return;
          setVideos(data.videos);
          setActiveIndex((prev) => (prev < data.videos!.length ? prev : 0));
        })
        .catch(() => {
          // Păstrăm lista locală verificată dacă API-ul este temporar indisponibil
        });
    };

    loadVideos();
    window.addEventListener('online', loadVideos);

    return () => {
      active = false;
      window.removeEventListener('online', loadVideos);
    };
  }, []);

  const activeVideo = videos[activeIndex] ?? videos[0];
  if (!activeVideo) return null;

  const thumbnailSrc = failedThumbIds[activeVideo.id]
    ? fallbackCover
    : activeVideo.thumbnailUrl;

  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
    activeVideo.id
  )}?autoplay=1&rel=0&iv_load_policy=3&playsinline=1&color=white&cc_load_policy=0`;

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + videos.length) % videos.length);
    setIsPlaying(true);
  };

  return (
    <section
      id="home-player"
      aria-label="Player video Lumina Vie TV"
      className="scroll-mt-[68px] border-b border-[#E6E3DC] bg-[#101D35]"
    >
      <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Player video încorporat 16:9 */}
          <div className="overflow-hidden rounded-lg border border-white/12 bg-black shadow-[0_24px_54px_-22px_rgba(0,0,0,0.58)] lg:col-span-8">
            <div className="relative aspect-video w-full overflow-hidden bg-[#0A1324]">
              {isPlaying ? (
                activeVideo.videoUrl ? (
                  <video
                    key={activeVideo.id}
                    src={activeVideo.videoUrl}
                    poster={thumbnailSrc}
                    controls
                    autoPlay
                    playsInline
                    controlsList="nodownload"
                    className="h-full w-full bg-black object-contain"
                    aria-label={`De vorbă cu Iisus — ${activeVideo.title}`}
                  />
                ) : (
                  <iframe
                    key={activeVideo.id}
                    src={embedUrl}
                    title={`De vorbă cu Iisus — ${activeVideo.title}`}
                    className="h-full w-full border-0"
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label={`Redă episodul: ${activeVideo.title}`}
                  className="group relative flex h-full w-full cursor-pointer items-center justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8A96B]"
                >
                  {thumbnailSrc && (
                    <img
                      src={thumbnailSrc}
                      alt={`De vorbă cu Iisus — ${activeVideo.title}`}
                      onError={() =>
                        setFailedThumbIds((prev) =>
                          prev[activeVideo.id] ? prev : { ...prev, [activeVideo.id]: true }
                        )
                      }
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/88 via-[#0A1324]/28 to-[#0A1324]/18 transition-opacity duration-300 group-hover:via-[#0A1324]/40"
                  />

                  <span
                    aria-hidden="true"
                    className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-[#CC6F3E] text-white shadow-[0_14px_34px_-8px_rgba(0,0,0,0.6)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:bg-[#B85F31] sm:h-20 sm:w-20"
                  >
                    <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                  </span>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-[#C8A96B] uppercase">
                      De vorbă cu Iisus · {activeVideo.dateLabel}
                    </p>
                    <p className="mt-1 font-serif text-[clamp(1.1rem,2vw,1.55rem)] font-medium leading-snug text-white">
                      {activeVideo.title}
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Informații și comenzi rapide lângă player */}
          <div className="flex flex-col justify-between text-white lg:col-span-4">
            <div>
              <p className="text-[12px] font-semibold tracking-[0.12em] text-[#C8A96B] uppercase">
                Urmărește acum
              </p>
              <h2 className="mt-2 font-serif text-[clamp(1.5rem,2.4vw,2rem)] font-medium leading-[1.2] tracking-[-0.015em] text-white">
                {activeVideo.title}
              </h2>
              <p className="mt-2 text-[13px] font-medium text-white/65">
                Episodul {activeIndex + 1} din {videos.length}
                {activeVideo.dateLabel ? ` · ${activeVideo.dateLabel}` : ''}
              </p>
              {activeVideo.summary && (
                <p className="mt-4 line-clamp-4 text-[14.5px] leading-[1.68] text-white/80">
                  {activeVideo.summary}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-4 border-t border-white/14 pt-5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Episodul anterior"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-md border border-white/25 bg-white/6 px-3 text-[13.5px] font-medium text-white transition-colors hover:border-white/55 hover:bg-white/12"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Episodul următor"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-md bg-[#CC6F3E] px-3 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
                >
                  <span>Următor</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <Link
                  to="/emisiuni/de-vorba-cu-iisus"
                  className="group inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#C8A96B] transition-colors hover:text-white"
                >
                  <span>Vezi toate episoadele</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/tv-live"
                  className="text-[13px] font-medium text-white/65 transition-colors hover:text-white whitespace-nowrap"
                >
                  TV Live
                </Link>
              </div>

              <p className="text-[12px] leading-relaxed text-white/65">
                Postul TV este în construcție — deocamdată nu emitem live, iar programul va
                urma. Între timp poți urmări episoadele înregistrate sau te poți{' '}
                <Link
                  to="/implica-te"
                  className="font-semibold text-[#C8A96B] underline underline-offset-2 hover:text-white"
                >
                  implica voluntar
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

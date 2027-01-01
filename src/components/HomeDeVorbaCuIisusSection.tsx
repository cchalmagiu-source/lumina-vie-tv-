import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Film, Play, X } from 'lucide-react';
import {
  FALLBACK_DE_VORBA_CU_IISUS_VIDEOS,
  ShowVideoItem,
} from '../data/deVorbaCuIisusVideos';
import { SHOWS } from '../data/siteData';
import { Link } from '../lib/router';
import { Reveal } from './Reveal';
import { RomanianYouTubePlayer } from './RomanianYouTubePlayer';

const MAX_HOME_EPISODES = 6;

export function HomeDeVorbaCuIisusSection() {
  const [videos, setVideos] = useState<ShowVideoItem[]>(
    FALLBACK_DE_VORBA_CU_IISUS_VIDEOS
  );
  const [activeVideo, setActiveVideo] = useState<ShowVideoItem | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const playerAnchorRef = useRef<HTMLDivElement | null>(null);

  const fallbackCover = useMemo(
    () => SHOWS.find((show) => show.slug === 'de-vorba-cu-iisus')?.image ?? '',
    []
  );

  useEffect(() => {
    let active = true;

    fetch('/api/shows/de-vorba-cu-iisus/videos')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { videos?: ShowVideoItem[] } | null) => {
        if (!active || !data?.videos || data.videos.length === 0) return;
        setVideos(data.videos);
      })
      .catch(() => {
        // Păstrăm lista verificată local dacă API-ul este temporar indisponibil
      });

    return () => {
      active = false;
    };
  }, []);

  const displayedVideos = videos.slice(0, MAX_HOME_EPISODES);

  const handleSelectEpisode = (video: ShowVideoItem) => {
    setActiveVideo(video);
    window.requestAnimationFrame(() => {
      playerAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const activeThumbSrc = activeVideo
    ? failedThumbIds[activeVideo.id]
      ? fallbackCover
      : activeVideo.thumbnailUrl
    : fallbackCover;

  const activeEmbedUrl = activeVideo
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        activeVideo.id
      )}?autoplay=1&rel=0&iv_load_policy=3&playsinline=1&color=white&hl=ro&cc_lang_pref=ro&cc_load_policy=1`
    : '';

  if (displayedVideos.length === 0) return null;

  return (
    <section
      id="de-vorba-cu-iisus"
      aria-label="Emisiunea De vorbă cu Iisus"
      className="scroll-mt-[68px] border-b border-[#E6E3DC] bg-[#FAFAF8]"
    >
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <Reveal className="flex flex-col justify-between gap-6 border-b border-[#E6E3DC] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              <Film className="h-4 w-4" />
              <span>Emisiune proprie · Învățătură &amp; părtășie</span>
            </p>
            <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Emisiunea „De vorbă cu Iisus”
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Ediții recente ale emisiunii „De vorbă cu Iisus”. Apasă pe orice episod
              pentru a-l urmări direct aici, deasupra listei.
            </p>
          </div>
          <Link
            to="/emisiuni/de-vorba-cu-iisus"
            className="btn-premium inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md border border-[#101D35] bg-[#101D35] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B2F54]"
          >
            <span>Vezi toate episoadele</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        {/* Playerul episodului selectat se deschide direct DEASUPRA cardurilor */}
        <div ref={playerAnchorRef} className="scroll-mt-[84px]">
          {activeVideo && (
            <div className="mt-8 overflow-hidden rounded-lg border border-[#D5CCB8] bg-[#101D35] shadow-[0_22px_48px_-24px_rgba(16,29,53,0.45)]">
              <div className="flex items-start justify-between gap-4 border-b border-white/12 px-4 py-3 sm:px-5">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold tracking-[0.1em] text-[#C8A96B] uppercase">
                    Emisiunea „De vorbă cu Iisus”
                    {activeVideo.dateLabel ? ` · ${activeVideo.dateLabel}` : ''}
                  </p>
                  <h3 className="mt-0.5 truncate font-serif text-[18px] font-medium text-white sm:text-[20px]">
                    {activeVideo.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Închide playerul episodului"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/20 bg-white/6 text-white/85 transition-colors hover:bg-white/14 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative aspect-video w-full bg-black">
                {activeVideo.videoUrl ? (
                  <video
                    key={activeVideo.id}
                    src={activeVideo.videoUrl}
                    poster={activeThumbSrc}
                    controls
                    autoPlay
                    playsInline
                    controlsList="nodownload"
                    className="h-full w-full bg-black object-contain"
                    aria-label={`De vorbă cu Iisus — ${activeVideo.title}`}
                  />
                ) : (
                  <RomanianYouTubePlayer
                    key={activeVideo.id}
                    embedUrl={activeEmbedUrl}
                    title={`De vorbă cu Iisus — ${activeVideo.title}`}
                    captionsEnabled
                    autoplay
                    translateOnlyNonRomanian
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Lista episoadelor */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedVideos.map((video, index) => {
            const isActive = activeVideo?.id === video.id;
            const thumbSrc = failedThumbIds[video.id]
              ? fallbackCover
              : video.thumbnailUrl || fallbackCover;

            return (
              <Reveal key={video.id} delay={(index % 3) * 70} variant="image">
                <article
                  className={`group flex h-full flex-col overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow] duration-300 ${
                    isActive
                      ? 'border-[#CC6F3E] shadow-[0_16px_34px_-20px_rgba(204,111,62,0.45)]'
                      : 'border-[#E6E3DC] hover:border-[#C8A96B] hover:shadow-[0_14px_30px_-20px_rgba(16,29,53,0.18)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectEpisode(video)}
                    aria-label={`Redă episodul: ${video.title}`}
                    className="relative aspect-video w-full cursor-pointer overflow-hidden bg-[#101D35] text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8A96B]"
                  >
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt={`De vorbă cu Iisus — ${video.title}`}
                        loading="lazy"
                        onError={() =>
                          setFailedThumbIds((prev) =>
                            prev[video.id] ? prev : { ...prev, [video.id]: true }
                          )
                        }
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/70 via-[#0A1324]/15 to-transparent"
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white shadow-lg transition-transform duration-300 group-hover:scale-110 ${
                        isActive ? 'bg-[#101D35]' : 'bg-[#CC6F3E]'
                      }`}
                    >
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                    {video.dateLabel && (
                      <span className="absolute bottom-2.5 left-3 rounded bg-[#0A1324]/80 px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-[#E5CFA0]">
                        {video.dateLabel}
                      </span>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                        Episodul {index + 1}
                      </p>
                      <h3 className="mt-1.5 font-serif text-[18px] font-medium leading-snug text-[#101D35]">
                        <button
                          type="button"
                          onClick={() => handleSelectEpisode(video)}
                          className="cursor-pointer text-left transition-colors hover:text-[#CC6F3E]"
                        >
                          {video.title}
                        </button>
                      </h3>
                      {video.summary && (
                        <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[#5B6270]">
                          {video.summary}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E6E3DC] pt-3.5">
                      <button
                        type="button"
                        onClick={() => handleSelectEpisode(video)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#101D35] transition-colors hover:text-[#CC6F3E]"
                      >
                        <Play className="h-3.5 w-3.5 text-[#CC6F3E]" />
                        <span>{isActive ? 'Se redă acum' : 'Urmărește episodul'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

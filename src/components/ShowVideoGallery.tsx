import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Search,
  X,
} from 'lucide-react';
import {
  FALLBACK_DE_VORBA_CU_IISUS_VIDEOS,
  ShowVideoItem,
} from '../data/deVorbaCuIisusVideos';

interface ShowVideoGalleryProps {
  showTitle: string;
  fallbackCoverImage?: string;
}

export function ShowVideoGallery({
  showTitle,
  fallbackCoverImage,
}: ShowVideoGalleryProps) {
  const [videos, setVideos] = useState<ShowVideoItem[]>(
    FALLBACK_DE_VORBA_CU_IISUS_VIDEOS
  );
  const [activeId, setActiveId] = useState<string>(
    FALLBACK_DE_VORBA_CU_IISUS_VIDEOS[0].id
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [query, setQuery] = useState('');
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const playerAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const loadVideos = () => {
      fetch('/api/shows/de-vorba-cu-iisus/videos')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { videos?: ShowVideoItem[] } | null) => {
          if (!active || !data?.videos || data.videos.length === 0) return;
          setVideos(data.videos);
          setActiveId((prev) =>
            data.videos!.some((item) => item.id === prev) ? prev : data.videos![0].id
          );
        })
        .catch(() => {
          // Păstrăm lista locală verificată dacă actualizarea automată e temporar indisponibilă
        });
    };

    loadVideos();
    window.addEventListener('online', loadVideos);

    return () => {
      active = false;
      window.removeEventListener('online', loadVideos);
    };
  }, []);

  const filteredVideos = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return videos;
    return videos.filter(
      (video) =>
        video.title.toLowerCase().includes(term) ||
        video.dateLabel.toLowerCase().includes(term) ||
        video.summary.toLowerCase().includes(term) ||
        (video.seriesLabel?.toLowerCase().includes(term) ?? false)
    );
  }, [query, videos]);

  const activeIndex = useMemo(
    () => Math.max(0, videos.findIndex((item) => item.id === activeId)),
    [videos, activeId]
  );

  const activeVideo = videos[activeIndex] || videos[0];

  const selectVideo = (videoId: string, autoPlay = true) => {
    setActiveId(videoId);
    setIsPlaying(autoPlay);
    playerAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStep = (delta: number) => {
    const nextIndex = (activeIndex + delta + videos.length) % videos.length;
    selectVideo(videos[nextIndex].id, true);
  };

  const getThumbnailSrc = (video: ShowVideoItem) => {
    if (failedThumbIds[video.id]) {
      return fallbackCoverImage || '';
    }
    return video.thumbnailUrl;
  };

  const markThumbFailed = (videoId: string) => {
    setFailedThumbIds((prev) => (prev[videoId] ? prev : { ...prev, [videoId]: true }));
  };

  if (!activeVideo) return null;

  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
    activeVideo.id
  )}?autoplay=1&rel=0&iv_load_policy=3&playsinline=1&color=white&hl=ro&cc_lang_pref=ro&cc_load_policy=1`;

  return (
    <div ref={playerAnchorRef} className="scroll-mt-[84px] space-y-12">
      {/* Player principal cu poster personalizat Lumina Vie TV */}
      <div className="overflow-hidden rounded-lg border border-[#E6E3DC] bg-white">
        <div className="relative aspect-video w-full overflow-hidden bg-[#101D35]">
          {isPlaying ? (
            activeVideo.videoUrl ? (
              <video
                key={activeVideo.id}
                src={activeVideo.videoUrl}
                poster={getThumbnailSrc(activeVideo)}
                controls
                autoPlay
                playsInline
                controlsList="nodownload"
                className="h-full w-full bg-black object-contain"
                aria-label={`${showTitle} — ${activeVideo.title}`}
              />
            ) : (
              <iframe
                key={activeVideo.id}
                src={embedUrl}
                title={`${showTitle} — ${activeVideo.title}`}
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
              <img
                src={getThumbnailSrc(activeVideo)}
                alt={`${showTitle} — ${activeVideo.title}`}
                onError={() => markThumbFailed(activeVideo.id)}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#101D35]/88 via-[#101D35]/28 to-[#101D35]/20 transition-opacity duration-300 group-hover:via-[#101D35]/38"
              />

              {/* Buton central curat de redare */}
              <span
                aria-hidden="true"
                className="relative z-10 flex h-18 w-18 items-center justify-center rounded-full border border-white/30 bg-[#CC6F3E] text-white shadow-[0_14px_34px_-8px_rgba(16,29,53,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:bg-[#B85F31] sm:h-22 sm:w-22"
              >
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
              </span>

              {/* Informații episod peste poster (doar identitatea Lumina Vie TV) */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-5 sm:p-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-semibold tracking-[0.08em] text-[#C8A96B] uppercase">
                  <span>{showTitle}</span>
                  {activeVideo.dateLabel && (
                    <>
                      <span aria-hidden="true" className="text-white/40">
                        ·
                      </span>
                      <span className="text-white/85">{activeVideo.dateLabel}</span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 max-w-3xl font-serif text-[clamp(1.25rem,2.6vw,2rem)] font-medium leading-snug text-white">
                  {activeVideo.title}
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Detaliile episodului selectat și navigare rapidă */}
        <div className="flex flex-col justify-between gap-6 border-t border-[#E6E3DC] p-6 sm:p-8 lg:flex-row lg:items-start">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-medium text-[#8E6F35]">
              <span>
                Episodul {activeIndex + 1} din {videos.length}
              </span>
              {activeVideo.dateLabel && (
                <>
                  <span aria-hidden="true" className="text-[#E6E3DC]">
                    ·
                  </span>
                  <span className="text-[#5B6270]">{activeVideo.dateLabel}</span>
                </>
              )}
              {activeVideo.seriesLabel && (
                <>
                  <span aria-hidden="true" className="text-[#E6E3DC]">
                    ·
                  </span>
                  <span className="text-[#5B6270]">{activeVideo.seriesLabel}</span>
                </>
              )}
            </div>
            <h2 className="mt-2 font-serif text-[24px] font-medium leading-snug text-[#101D35] sm:text-[28px]">
              {activeVideo.title}
            </h2>
            {activeVideo.summary && (
              <p className="mt-3 text-[15px] leading-relaxed text-[#2C323B]">
                {activeVideo.summary}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 text-[14px] font-medium text-[#101D35] transition-colors hover:border-[#101D35] hover:bg-white"
              aria-label="Episodul anterior"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#101D35] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
              aria-label="Episodul următor"
            >
              <span>Următor</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Lista de episoade */}
      <div>
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6E3DC] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Arhiva emisiunii
            </p>
            <h3 className="mt-1.5 font-serif text-[26px] font-medium tracking-[-0.015em] text-[#101D35]">
              Toate episoadele ({videos.length})
            </h3>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6270]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Caută după titlu, dată sau verset..."
              aria-label="Caută episoade"
              className="min-h-[42px] w-full rounded-md border border-[#E6E3DC] bg-white py-2 pr-9 pl-10 text-[14px] text-[#101D35] placeholder:text-[#5B6270]/75 focus:border-[#101D35] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#5B6270] hover:text-[#101D35]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {filteredVideos.length === 0 ? (
          <div className="mt-8 rounded-lg border border-[#E6E3DC] bg-white p-10 text-center">
            <p className="text-[15px] text-[#5B6270]">
              Nu am găsit niciun episod care să corespundă căutării „{query}”.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-md border border-[#101D35] px-4 text-[13px] font-semibold text-[#101D35] transition-colors hover:bg-[#101D35] hover:text-white"
            >
              Afișează toate episoadele
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => {
              const isSelected = video.id === activeVideo.id;
              return (
                <article
                  key={video.id}
                  className={`group flex h-full flex-col overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_14px_34px_-18px_rgba(16,29,53,0.18)] ${
                    isSelected
                      ? 'border-[#C8A96B] shadow-[0_10px_28px_-16px_rgba(16,29,53,0.2)]'
                      : 'border-[#E6E3DC] hover:border-[#C8A96B]/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectVideo(video.id, true)}
                    className="flex h-full w-full cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8A96B]"
                    aria-label={`Urmărește episodul ${video.title}`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#101D35]">
                      <img
                        src={getThumbnailSrc(video)}
                        alt={video.title}
                        loading="lazy"
                        decoding="async"
                        onError={() => markThumbFailed(video.id)}
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 transition-opacity duration-300 ${
                          isSelected
                            ? 'bg-[#101D35]/35 opacity-100'
                            : 'bg-[#101D35]/25 opacity-0 group-hover:opacity-100'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${
                          isSelected
                            ? 'opacity-100 scale-100'
                            : 'opacity-90 group-hover:opacity-100 group-hover:scale-105'
                        }`}
                      >
                        <span
                          className={`flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition-colors ${
                            isSelected
                              ? 'bg-[#CC6F3E] text-white'
                              : 'bg-[#101D35]/85 text-white group-hover:bg-[#CC6F3E]'
                          }`}
                        >
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#5B6270]">
                        <span>{video.dateLabel}</span>
                        {isSelected && (
                          <span className="font-semibold text-[#CC6F3E]">
                            Se redă
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2 font-serif text-[19px] font-medium leading-snug text-[#101D35] transition-colors group-hover:text-[#8E6F35]">
                        {video.title}
                      </h4>
                      <p className="mt-2 line-clamp-3 flex-1 text-[14px] leading-relaxed text-[#5B6270]">
                        {video.summary}
                      </p>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

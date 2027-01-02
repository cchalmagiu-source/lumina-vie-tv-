import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Play,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { ExternalLiveTvEmbed } from './ExternalLiveTvEmbed';
import { RomanianYouTubePlayer } from './RomanianYouTubePlayer';
import {
  FALLBACK_DE_VORBA_CU_IISUS_VIDEOS,
  ShowVideoItem,
} from '../data/deVorbaCuIisusVideos';
import { EXTERNAL_LIVE_TV, ORGANIZATION, SHOWS } from '../data/siteData';
import { useLiveTvPlayer } from '../context/LiveTvPlayerContext';
import { Link } from '../lib/router';
import {
  DEFAULT_YOUTUBE_LIVE_CHANNEL_URL,
  isSafeYouTubeLiveEmbedUrl,
} from '../services/liveStatusApi';

type PlayerMode = 'live' | 'episodes';

export function HomeEmbeddedPlayer() {
  const { liveStatus, activeSource } = useLiveTvPlayer();
  const isYtLive =
    activeSource === 'youtube_live' &&
    liveStatus.isLive &&
    isSafeYouTubeLiveEmbedUrl(liveStatus.embedUrl);
  const liveSourceUrl = isYtLive
    ? liveStatus.permalinkUrl || liveStatus.channelUrl || DEFAULT_YOUTUBE_LIVE_CHANNEL_URL
    : EXTERNAL_LIVE_TV.sourceUrl;
  const channelDisplay = `youtube.com/${liveStatus.channelHandle}`;

  const [mode, setMode] = useState<PlayerMode>('live');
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

  const thumbnailSrc = activeVideo
    ? failedThumbIds[activeVideo.id]
      ? fallbackCover
      : activeVideo.thumbnailUrl
    : fallbackCover;

  const embedUrl = activeVideo
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        activeVideo.id
      )}?autoplay=1&rel=0&iv_load_policy=3&playsinline=1&color=white&hl=ro&cc_lang_pref=ro&cc_load_policy=1`
    : '';

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + videos.length) % videos.length);
    setIsPlaying(true);
  };

  return (
    <section
      id="home-player"
      aria-label="Player TV Live și emisiuni Lumina Vie TV"
      className="scroll-mt-[68px] border-b border-[#E6E3DC] bg-[#101D35]"
    >
      <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        {/* Selector clar între transmisiunea externă TV Live și emisiunile proprii */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
          <div
            role="tablist"
            aria-label="Alege playerul video"
            className="inline-flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'live'}
              onClick={() => setMode('live')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                mode === 'live'
                  ? 'bg-[#CC6F3E] text-white'
                  : 'border border-white/18 bg-white/6 text-white/80 hover:bg-white/12 hover:text-white'
              }`}
            >
              <Radio className={`h-4 w-4 ${isYtLive ? 'animate-pulse' : ''}`} />
              <span>
                {isYtLive
                  ? 'LIVE · Lumina Vie TV'
                  : `TV Live · ${EXTERNAL_LIVE_TV.channelName}`}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'episodes'}
              onClick={() => setMode('episodes')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                mode === 'episodes'
                  ? 'bg-[#CC6F3E] text-white'
                  : 'border border-white/18 bg-white/6 text-white/80 hover:bg-white/12 hover:text-white'
              }`}
            >
              <Film className="h-4 w-4" />
              <span>Emisiunea „De vorbă cu Iisus”</span>
            </button>
          </div>

          {mode === 'live' && (
            <p className="text-[12px] text-white/65">
              {isYtLive ? 'Transmisiune în direct · ' : 'Transmisiune externă · Sursă: '}
              <a
                href={liveSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#C8A96B] underline underline-offset-2 hover:text-white"
              >
                {isYtLive ? channelDisplay : EXTERNAL_LIVE_TV.sourceDomain}
              </a>
            </p>
          )}
        </div>

        {mode === 'live' ? (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            <div className="lg:col-span-8">
              <ExternalLiveTvEmbed variant="compact" showFooterNotice={false} />
            </div>

            <div className="flex flex-col justify-between text-white lg:col-span-4">
              <div>
                <p className="text-[12px] font-semibold tracking-[0.12em] text-[#C8A96B] uppercase">
                  {isYtLive
                    ? 'Transmisiune live · YouTube'
                    : 'Transmisiune externă live · 24/7'}
                </p>
                <h2 className="mt-2 font-serif text-[clamp(1.5rem,2.4vw,2rem)] font-medium leading-[1.2] tracking-[-0.015em] text-white">
                  {isYtLive
                    ? liveStatus.title || 'Lumina Vie TV — În direct'
                    : EXTERNAL_LIVE_TV.channelName}
                </h2>
                <p className="mt-2 text-[13px] font-medium text-white/65">
                  {isYtLive
                    ? `Redat automat din canalul oficial ${channelDisplay}`
                    : `Sursă oficială: ${EXTERNAL_LIVE_TV.broadcasterName} (${EXTERNAL_LIVE_TV.sourceDomain})`}
                </p>
                <p className="mt-4 text-[14.5px] leading-[1.68] text-white/80">
                  {isYtLive ? (
                    <>
                      Urmărești acum transmisiunea în direct{' '}
                      <strong className="font-semibold text-white">Lumina Vie TV</strong>{' '}
                      preluată automat de pe YouTube. La încheierea live-ului, playerul
                      revine automat la canalul 24/7 {EXTERNAL_LIVE_TV.channelName}.
                    </>
                  ) : (
                    <>
                      Până la finalizarea studioului propriu{' '}
                      <strong className="font-semibold text-white">Lumina Vie TV</strong>,
                      poți urmări această transmisiune creștină internațională încărcată
                      direct de pe pagina publică oficială a canalului.
                    </>
                  )}
                </p>
              </div>

              <div className="mt-6 space-y-4 border-t border-white/14 pt-5">
                <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                  <a
                    href={liveSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
                  >
                    <span>
                      {isYtLive
                        ? 'Deschide pe YouTube'
                        : `Deschide pe ${EXTERNAL_LIVE_TV.sourceDomain}`}
                    </span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <Link
                    to="/tv-live"
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-white/25 bg-white/6 px-4 text-[13.5px] font-medium text-white transition-colors hover:border-white/55 hover:bg-white/12"
                  >
                    <span>Vezi pagina TV Live</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="rounded-md border border-white/12 bg-white/4 p-3.5 text-[12px] leading-relaxed text-white/70">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A96B]" />
                    <p>
                      <strong className="font-semibold text-white">Mențiune legală:</strong>{' '}
                      Încorporare directă din sursa publică oficială, fără copiere sau
                      retransmisie proprie. Toate drepturile aparțin{' '}
                      {EXTERNAL_LIVE_TV.broadcasterName}. Solicitări de eliminare:{' '}
                      <a
                        href={`mailto:${ORGANIZATION.email}`}
                        className="font-medium text-[#C8A96B] underline underline-offset-2 hover:text-white"
                      >
                        {ORGANIZATION.email}
                      </a>
                      .
                    </p>
                  </div>
                </div>

                <p className="text-[12px] leading-relaxed text-white/65">
                  Postul propriu Lumina Vie TV este în construcție — te poți{' '}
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
        ) : (
          activeVideo && (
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
                      <RomanianYouTubePlayer
                        key={activeVideo.id}
                        embedUrl={embedUrl}
                        title={`De vorbă cu Iisus — ${activeVideo.title}`}
                        captionsEnabled
                        autoplay
                        translateOnlyNonRomanian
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
                    Postul TV este în construcție — deocamdată nu emitem live propriu, iar
                    programul va urma. Între timp te poți{' '}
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
          )
        )}
      </div>
    </section>
  );
}


import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  Radio,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useLiveTvPlayer } from '../context/LiveTvPlayerContext';
import { EXTERNAL_LIVE_TV, ORGANIZATION } from '../data/siteData';
import { useRouter } from '../lib/router';
import {
  DEFAULT_YOUTUBE_LIVE_CHANNEL_URL,
  isSafeYouTubeLiveEmbedUrl,
} from '../services/liveStatusApi';

interface FullscreenElementLike extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface DocumentWithWebkitFullscreen extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface ExternalLiveTvEmbedProps {
  /** Compact variant for homepage split layout vs full-width /tv-live showcase */
  variant?: 'full' | 'compact';
  showFooterNotice?: boolean;
}

export function ExternalLiveTvEmbed({
  variant = 'full',
  showFooterNotice = true,
}: ExternalLiveTvEmbedProps) {
  const { path } = useRouter();
  const {
    mode,
    minimize,
    restore,
    keepScreenAwake,
    wakeLockSupported,
    wakeLockActive,
    wakeLockNotice,
    toggleKeepScreenAwake,
    liveStatus,
    activeSource,
    setPreferredSource,
  } = useLiveTvPlayer();

  const isYtAvailable =
    liveStatus.isLive && isSafeYouTubeLiveEmbedUrl(liveStatus.embedUrl);
  const isYtLive = isYtAvailable && activeSource === 'youtube_live';
  const currentEmbedUrl = isYtLive
    ? liveStatus.embedUrl!
    : EXTERNAL_LIVE_TV.embedUrl;
  const currentSourceUrl = isYtLive
    ? liveStatus.permalinkUrl || liveStatus.channelUrl || DEFAULT_YOUTUBE_LIVE_CHANNEL_URL
    : EXTERNAL_LIVE_TV.sourceUrl;
  const channelDisplay = `youtube.com/${liveStatus.channelHandle}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);

  useEffect(() => {
    const onFullscreenChange = () => {
      const doc = document as DocumentWithWebkitFullscreen;
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement || null;
      setIsFullscreen(Boolean(fsEl && containerRef.current && fsEl === containerRef.current));
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    setFullscreenNotice(null);
    const el = containerRef.current as FullscreenElementLike | null;
    const doc = document as DocumentWithWebkitFullscreen;
    if (!el) return;

    try {
      if (isFullscreen) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else {
        setFullscreenNotice(
          'Acest browser nu permite modul ecran complet pe cadru; poți folosi butonul de ecran complet din interiorul playerului video.'
        );
      }
    } catch {
      setFullscreenNotice(
        'Modul ecran complet nu a putut fi activat din browser; poți folosi butonul de ecran complet din interiorul playerului video.'
      );
    }
  };

  const frameHeightClass = isFullscreen
    ? 'flex-1 min-h-0'
    : variant === 'compact'
      ? 'aspect-video'
      : 'aspect-video max-h-[72vh]';

  const isMinimized = mode === 'minimized';

  return (
    <div
      ref={containerRef}
      className={`flex flex-col overflow-hidden border border-white/14 bg-[#0A1324] shadow-[0_24px_54px_-22px_rgba(0,0,0,0.58)] ${
        isFullscreen ? 'h-screen w-screen rounded-none' : 'rounded-lg'
      }`}
    >
      {/* Bară permanentă de identificare a sursei + controale legitime de container */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 bg-[#101D35] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
              isYtLive
                ? 'bg-red-600/25 text-red-400'
                : 'bg-[#CC6F3E]/20 text-[#CC6F3E]'
            }`}
          >
            <Radio className={`h-4 w-4 ${isYtLive ? 'animate-pulse' : ''}`} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-white sm:text-[14px]">
              {isYtLive ? (
                <>
                  <span className="mr-2 inline-flex items-center rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.06em] text-white uppercase">
                    LIVE
                  </span>
                  {liveStatus.title || 'Lumina Vie TV — În direct pe YouTube'}
                </>
              ) : (
                <>
                  {EXTERNAL_LIVE_TV.channelName}
                  <span className="ml-2 text-[11.5px] font-normal text-white/60">
                    · {EXTERNAL_LIVE_TV.languageLabel}
                  </span>
                </>
              )}
            </p>
            <p className="truncate text-[11.5px] text-white/65">
              {isYtLive ? (
                <>
                  Transmisiune directă oficială:{' '}
                  <a
                    href={currentSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C8A96B] underline underline-offset-2 transition-colors hover:text-white"
                  >
                    {channelDisplay}
                  </a>
                </>
              ) : (
                <>
                  Sursă oficială externă:{' '}
                  <a
                    href={EXTERNAL_LIVE_TV.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C8A96B] underline underline-offset-2 transition-colors hover:text-white"
                  >
                    {EXTERNAL_LIVE_TV.sourceDomain}
                  </a>{' '}
                  ({EXTERNAL_LIVE_TV.broadcasterName})
                </>
              )}
            </p>
          </div>
        </div>

        {/* Controale container: Comutare sursă (când YouTube e live), Minimizare, Ecran complet, Ecran activ, Sursă */}
        <div className="flex flex-wrap items-center gap-2">
          {isYtAvailable && (
            <button
              type="button"
              onClick={() => setPreferredSource(isYtLive ? 'external' : 'auto')}
              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-semibold transition-colors ${
                isYtLive
                  ? 'border-white/20 bg-white/8 text-white/90 hover:border-[#C8A96B] hover:bg-white/14'
                  : 'border-red-400/50 bg-red-600/20 text-red-100 hover:bg-red-600/35'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${!isYtLive ? 'animate-pulse text-red-300' : 'text-[#C8A96B]'}`} />
              <span>{isYtLive ? 'Vezi Rapture Ready TV' : 'Înapoi la LIVE YouTube'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleKeepScreenAwake}
            aria-pressed={keepScreenAwake}
            title={
              wakeLockSupported
                ? 'Solicită menținerea ecranului activ în timpul vizionării'
                : 'Menținerea automată a ecranului activ nu este suportată de acest browser'
            }
            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium transition-colors ${
              keepScreenAwake && wakeLockActive
                ? 'border-[#C8A96B] bg-[#C8A96B]/18 text-[#E5CFA0]'
                : 'border-white/20 bg-white/6 text-white/85 hover:border-[#C8A96B] hover:bg-white/12 hover:text-white'
            }`}
          >
            <Sun className="h-3.5 w-3.5 shrink-0" />
            <span>
              {keepScreenAwake && wakeLockActive
                ? 'Ecran activ: Pornit'
                : 'Menține ecranul activ'}
            </span>
          </button>

          {!isMinimized ? (
            <button
              type="button"
              onClick={() => {
                if (isFullscreen) {
                  void handleToggleFullscreen();
                }
                minimize(path);
              }}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border border-white/20 bg-white/6 px-2.5 text-[12px] font-medium text-white/90 transition-colors hover:border-[#C8A96B] hover:bg-white/12 hover:text-white"
            >
              <PictureInPicture2 className="h-3.5 w-3.5 shrink-0 text-[#C8A96B]" />
              <span>Minimizează</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={restore}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-[#CC6F3E] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              <span>Revenire la player</span>
            </button>
          )}

          {!isMinimized && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border border-white/20 bg-white/6 px-2.5 text-[12px] font-medium text-white/90 transition-colors hover:border-[#C8A96B] hover:bg-white/12 hover:text-white"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5 shrink-0 text-[#C8A96B]" />
                  <span>Ieși din ecran complet</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#C8A96B]" />
                  <span>Ecran complet</span>
                </>
              )}
            </button>
          )}

          <a
            href={currentSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-md border border-white/20 bg-white/6 px-2.5 text-[12px] font-semibold text-white transition-colors hover:border-[#C8A96B] hover:bg-white/12"
          >
            <span>{isYtLive ? 'Deschide pe YouTube' : 'Sursa oficială'}</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#C8A96B]" />
          </a>
        </div>
      </div>

      {/* Mesaj discret dacă browserul nu suportă Wake Lock sau container fullscreen */}
      {(wakeLockNotice || fullscreenNotice) && (
        <div className="border-b border-white/10 bg-[#0D182C] px-4 py-2 text-[12px] text-[#E5CFA0]/90 sm:px-5">
          {wakeLockNotice || fullscreenNotice}
        </div>
      )}

      {/* Încorporare directă a playerului oficial (?player=1), fără navigare în site-ul extern */}
      <div className={`relative w-full overflow-hidden bg-black ${frameHeightClass}`}>
        {isMinimized ? (
          <div className="flex h-full flex-col items-center justify-center bg-[#0A1324] px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#101D35] text-[#C8A96B]">
              <PictureInPicture2 className="h-5 w-5" />
            </span>
            <p className="mt-4 font-serif text-[20px] font-medium text-white">
              Playerul rulează în fereastra minimizată
            </p>
            <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-white/70">
              Poți naviga liber pe celelalte pagini ale site-ului în timp ce transmisiunea{' '}
              {isYtLive ? 'LIVE Lumina Vie TV (YouTube)' : EXTERNAL_LIVE_TV.channelName}{' '}
              rămâne vizibilă în colțul din stânga-jos.
            </p>
            <button
              type="button"
              onClick={restore}
              className="btn-premium mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md bg-[#CC6F3E] px-5 text-[13.5px] font-semibold text-white hover:bg-[#B85F31]"
            >
              <Maximize2 className="h-4 w-4" />
              <span>Revenire la player</span>
            </button>
          </div>
        ) : (
          <iframe
            key={currentEmbedUrl}
            src={currentEmbedUrl}
            title={
              isYtLive
                ? 'Lumina Vie TV — Transmisiune LIVE pe YouTube'
                : `${EXTERNAL_LIVE_TV.channelName} — Player oficial live (${EXTERNAL_LIVE_TV.sourceDomain})`
            }
            scrolling="no"
            className="h-full w-full overflow-hidden border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>

      {/* Notă legală și atribuire completă a sursei */}
      {showFooterNotice && !isFullscreen && (
        <div className="border-t border-white/12 bg-[#0E192E] px-4 py-4 text-[12.5px] leading-relaxed text-white/75 sm:px-5">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A96B]" />
            {isYtLive ? (
              <div className="space-y-1.5">
                <p>
                  <strong className="font-semibold text-white">Transmisiune în direct Lumina Vie TV:</strong>{' '}
                  Redată automat din canalul oficial de YouTube{' '}
                  <a
                    href={currentSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C8A96B] underline underline-offset-2 hover:text-white"
                  >
                    {channelDisplay}
                  </a>
                  . La încheierea transmisiei live, playerul revine automat la canalul 24/7{' '}
                  {EXTERNAL_LIVE_TV.channelName}.
                </p>
                <p className="text-white/60">
                  Dacă browserul blochează redarea automată cu sunet, apasă butonul Play din player sau deschide direct pe YouTube.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p>
                  <strong className="font-semibold text-white">Sursă &amp; Drepturi de autor:</strong>{' '}
                  {EXTERNAL_LIVE_TV.legalDisclaimer}{' '}
                  Sursă originală:{' '}
                  <a
                    href={EXTERNAL_LIVE_TV.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C8A96B] underline underline-offset-2 hover:text-white"
                  >
                    {EXTERNAL_LIVE_TV.sourceUrl}
                  </a>
                  .
                </p>
                <p className="text-white/60">
                  Traducere gratuită în română: din playerul video apasă pe{' '}
                  <strong className="text-white/80">CC / ⚙️ → Subtitrări → Traducere automată → Română</strong>.
                </p>
                <p className="text-white/60">
                  Dacă deținătorul drepturilor solicită eliminarea acestui cadru încorporat,
                  ne poate contacta la{' '}
                  <a
                    href={`mailto:${ORGANIZATION.email}?subject=Solicitare%20embed%20Rapture%20Ready%20TV`}
                    className="font-medium text-[#C8A96B] underline underline-offset-2 hover:text-white"
                  >
                    {ORGANIZATION.email}
                  </a>{' '}
                  pentru retragere imediată.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

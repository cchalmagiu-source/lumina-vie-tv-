import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ExternalLink,
  Maximize2,
  Radio,
  Sun,
  X,
} from 'lucide-react';
import { EXTERNAL_LIVE_TV } from '../data/siteData';
import { useRouter } from '../lib/router';
import {
  DEFAULT_OFFLINE_LIVE_STATUS,
  DEFAULT_YOUTUBE_LIVE_CHANNEL_URL,
  fetchPublicLiveStatus,
  isSafeYouTubeLiveEmbedUrl,
  PublicLiveStatus,
} from '../services/liveStatusApi';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

export type LivePlayerMode = 'inline' | 'minimized';
export type LiveSourcePreference = 'auto' | 'youtube' | 'external';
export type ActiveLiveSource = 'youtube_live' | 'external_tv';

const LIVE_STATUS_POLL_MS = 45 * 1000;

interface LiveTvPlayerContextValue {
  mode: LivePlayerMode;
  minimize: (returnPath?: string) => void;
  restore: () => void;
  closeMinimized: () => void;
  keepScreenAwake: boolean;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  wakeLockNotice: string | null;
  toggleKeepScreenAwake: () => void;
  releaseWakeLockNow: () => void;
  liveStatus: PublicLiveStatus;
  activeSource: ActiveLiveSource;
  preferredSource: LiveSourcePreference;
  setPreferredSource: (pref: LiveSourcePreference) => void;
  refreshLiveStatus: () => void;
}

const LiveTvPlayerContext = createContext<LiveTvPlayerContextValue | null>(null);

export function LiveTvPlayerProvider({ children }: { children: ReactNode }) {
  const { path, navigate } = useRouter();
  const [mode, setMode] = useState<LivePlayerMode>('inline');
  const [returnPath, setReturnPath] = useState<string>('/tv-live');

  const [keepScreenAwake, setKeepScreenAwake] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockNotice, setWakeLockNotice] = useState<string | null>(null);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const [liveStatus, setLiveStatus] = useState<PublicLiveStatus>(
    DEFAULT_OFFLINE_LIVE_STATUS
  );
  const [preferredSource, setPreferredSource] = useState<LiveSourcePreference>('auto');

  const refreshLiveStatus = useCallback(() => {
    fetchPublicLiveStatus()
      .then((next) => setLiveStatus(next))
      .catch(() => {
        // Păstrăm starea anterioară la erori temporare de rețea
      });
  }, []);

  // Polling automat către /api/live-status (se oprește cât timp fila e în fundal)
  useEffect(() => {
    refreshLiveStatus();

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshLiveStatus();
      }
    }, LIVE_STATUS_POLL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshLiveStatus();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshLiveStatus]);

  const isYouTubeAvailable =
    liveStatus.isLive && isSafeYouTubeLiveEmbedUrl(liveStatus.embedUrl);
  const activeSource: ActiveLiveSource =
    preferredSource === 'external'
      ? 'external_tv'
      : isYouTubeAvailable
        ? 'youtube_live'
        : 'external_tv';

  const wakeLockSupported =
    typeof navigator !== 'undefined' && Boolean(navigator.wakeLock?.request);

  const releaseWakeLock = useCallback(async () => {
    const current = sentinelRef.current;
    sentinelRef.current = null;
    setWakeLockActive(false);
    if (current && !current.released) {
      try {
        await current.release();
      } catch {
        // Ignorăm eventualele erori la eliberare
      }
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return;
    }
    if (!navigator.wakeLock?.request) {
      setWakeLockActive(false);
      setWakeLockNotice(
        'Browserul sau dispozitivul tău nu suportă menținerea automată a ecranului activ.'
      );
      return;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setWakeLockActive(true);
      setWakeLockNotice(null);
      sentinel.addEventListener?.('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
        setWakeLockActive(false);
      });
    } catch {
      setWakeLockActive(false);
      setWakeLockNotice(
        'Sistemul de operare sau modul de economisire a bateriei nu permite menținerea ecranului activ.'
      );
    }
  }, []);

  // Activează sau eliberează Screen Wake Lock strict la cererea utilizatorului
  useEffect(() => {
    if (!keepScreenAwake) {
      void releaseWakeLock();
      return;
    }

    // Dacă playerul nu este nici vizibil inline pe / sau /tv-live, nici minimizat, eliberăm Wake Lock
    const isPlayerPresent = mode === 'minimized' || path === '/' || path === '/tv-live';
    if (!isPlayerPresent) {
      setKeepScreenAwake(false);
      void releaseWakeLock();
      return;
    }

    void requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      } else {
        void releaseWakeLock();
      }
    };

    const handlePageHide = () => {
      void releaseWakeLock();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      void releaseWakeLock();
    };
  }, [keepScreenAwake, mode, path, requestWakeLock, releaseWakeLock]);

  const toggleKeepScreenAwake = useCallback(() => {
    if (!wakeLockSupported) {
      setKeepScreenAwake(false);
      setWakeLockNotice(
        'Browserul sau dispozitivul tău nu suportă menținerea automată a ecranului activ.'
      );
      return;
    }
    setWakeLockNotice(null);
    setKeepScreenAwake((prev) => !prev);
  }, [wakeLockSupported]);

  const releaseWakeLockNow = useCallback(() => {
    setKeepScreenAwake(false);
    setWakeLockNotice(null);
    void releaseWakeLock();
  }, [releaseWakeLock]);

  const minimize = useCallback(
    (sourcePath?: string) => {
      setReturnPath(sourcePath || (path === '/' || path === '/tv-live' ? path : '/tv-live'));
      setMode('minimized');
    },
    [path]
  );

  const restore = useCallback(() => {
    setMode('inline');
    if (path !== returnPath && path !== '/tv-live' && path !== '/') {
      navigate(returnPath || '/tv-live');
    }
  }, [navigate, path, returnPath]);

  const closeMinimized = useCallback(() => {
    setMode('inline');
    setKeepScreenAwake(false);
    setWakeLockNotice(null);
    void releaseWakeLock();
  }, [releaseWakeLock]);

  return (
    <LiveTvPlayerContext.Provider
      value={{
        mode,
        minimize,
        restore,
        closeMinimized,
        keepScreenAwake,
        wakeLockSupported,
        wakeLockActive,
        wakeLockNotice,
        toggleKeepScreenAwake,
        releaseWakeLockNow,
        liveStatus,
        activeSource,
        preferredSource,
        setPreferredSource,
        refreshLiveStatus,
      }}
    >
      {children}
    </LiveTvPlayerContext.Provider>
  );
}

export function useLiveTvPlayer() {
  const ctx = useContext(LiveTvPlayerContext);
  if (!ctx) {
    throw new Error('useLiveTvPlayer trebuie folosit în interiorul LiveTvPlayerProvider.');
  }
  return ctx;
}

/**
 * Player minimizat persistent în timpul navigării pe site.
 * Poziționat în stânga-jos, deasupra barei mobile și la distanță de meniul principal
 * și de butonul de distribuire din dreapta-jos.
 */
export function FloatingLiveMiniPlayer() {
  const {
    mode,
    restore,
    closeMinimized,
    keepScreenAwake,
    wakeLockActive,
    wakeLockNotice,
    toggleKeepScreenAwake,
    liveStatus,
    activeSource,
  } = useLiveTvPlayer();

  if (mode !== 'minimized') return null;

  const isYtLive =
    activeSource === 'youtube_live' && isSafeYouTubeLiveEmbedUrl(liveStatus.embedUrl);
  const frameSrc = isYtLive ? liveStatus.embedUrl! : EXTERNAL_LIVE_TV.embedUrl;
  const sourceLink = isYtLive
    ? liveStatus.permalinkUrl || liveStatus.channelUrl || DEFAULT_YOUTUBE_LIVE_CHANNEL_URL
    : EXTERNAL_LIVE_TV.sourceUrl;

  return (
    <aside
      aria-label={
        isYtLive
          ? 'Player live minimizat Lumina Vie TV pe YouTube'
          : 'Player live minimizat Rapture Ready TV'
      }
      className="fixed bottom-[max(6.75rem,calc(env(safe-area-inset-bottom)+6rem))] left-3 z-40 w-[min(320px,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-white/18 bg-[#101D35] text-white shadow-[0_22px_50px_-14px_rgba(10,19,36,0.72)] sm:bottom-6 sm:left-6 sm:w-[360px]"
    >
      {/* Antet compact cu Revenire, Ecran activ și Închidere */}
      <div className="flex items-center justify-between gap-2 border-b border-white/12 bg-[#0D182C] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Radio
            className={`h-3.5 w-3.5 shrink-0 ${
              isYtLive ? 'animate-pulse text-red-400' : 'text-[#CC6F3E]'
            }`}
          />
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-white">
              {isYtLive ? 'LIVE · Lumina Vie TV' : EXTERNAL_LIVE_TV.channelName}
            </p>
            <p className="truncate text-[10.5px] text-white/60">
              {isYtLive
                ? liveStatus.title || `YouTube Live · ${liveStatus.channelHandle}`
                : `Sursă: ${EXTERNAL_LIVE_TV.sourceDomain}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={toggleKeepScreenAwake}
            title={
              keepScreenAwake
                ? 'Oprește menținerea ecranului activ'
                : 'Menține ecranul activ'
            }
            aria-pressed={keepScreenAwake}
            aria-label="Menține ecranul activ"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border transition-colors ${
              keepScreenAwake && wakeLockActive
                ? 'border-[#C8A96B] bg-[#C8A96B]/20 text-[#E5CFA0]'
                : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/12 hover:text-white'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={restore}
            title="Revenire la player"
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-white/20 bg-white/8 px-2 text-[11px] font-semibold text-white transition-colors hover:border-[#C8A96B] hover:bg-white/15"
          >
            <Maximize2 className="h-3 w-3 text-[#C8A96B]" />
            <span>Revenire</span>
          </button>

          <button
            type="button"
            onClick={closeMinimized}
            title="Închide fereastra minimizată"
            aria-label="Închide playerul minimizat"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/5 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Player oficial încorporat (YouTube Live sau Rapture Ready TV ?player=1) */}
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        <iframe
          key={frameSrc}
          src={frameSrc}
          title={
            isYtLive
              ? 'Lumina Vie TV — Transmisiune LIVE pe YouTube (minimizat)'
              : `${EXTERNAL_LIVE_TV.channelName} — Player minimizat (${EXTERNAL_LIVE_TV.sourceDomain})`
          }
          scrolling="no"
          className="h-full w-full overflow-hidden border-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      {/* Bară discretă de atribuire + notă Wake Lock dacă nu e suportat */}
      <div className="border-t border-white/10 bg-[#0D182C] px-3 py-1.5 text-[10.5px] text-white/65">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">
            {isYtLive
              ? `YouTube Live · ${liveStatus.channelHandle}`
              : EXTERNAL_LIVE_TV.broadcasterName}
          </span>
          <a
            href={sourceLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-[#C8A96B] hover:text-white"
          >
            <span>{isYtLive ? 'Vezi pe YouTube' : 'Sursa oficială'}</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
        {wakeLockNotice && (
          <p className="mt-1 text-[10px] leading-snug text-[#E5CFA0]/85">
            {wakeLockNotice}
          </p>
        )}
      </div>
    </aside>
  );
}

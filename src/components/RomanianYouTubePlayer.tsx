import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { buildRomanianEmbedUrl } from '../services/bibleStudiesApi';

interface YTCaptionTrack {
  languageCode?: string;
  vssId?: string;
  kind?: string;
  name?: string;
  is_translateable?: boolean;
  isTranslatable?: boolean;
  translationLanguage?: {
    languageCode: string;
    languageName?: string;
  };
}

interface YTPlayerInstance {
  destroy: () => void;
  loadModule?: (moduleName: string) => void;
  unloadModule?: (moduleName: string) => void;
  getOptions?: (moduleName?: string) => string[] | undefined;
  getOption?: (moduleName: string, option: string) => unknown;
  setOption?: (moduleName: string, option: string, value: unknown) => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onApiChange?: (event: { target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    PLAYING: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    __lvYoutubeApiPromise?: Promise<YTNamespace>;
  }
}

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (window.__lvYoutubeApiPromise) {
    return window.__lvYoutubeApiPromise;
  }

  window.__lvYoutubeApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existingPrev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        existingPrev?.();
      } catch {
        // ignore
      }
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API indisponibil.'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => reject(new Error('Nu am putut încărca YouTube IFrame API.'));
      document.head.appendChild(script);
    }

    // Fallback polling în caz că API-ul era deja gata înainte de atașarea callback-ului
    const poll = window.setInterval(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        window.clearInterval(poll);
        resolve(window.YT);
      }
    }, 150);

    window.setTimeout(() => {
      window.clearInterval(poll);
      if (!window.YT || typeof window.YT.Player !== 'function') {
        reject(new Error('Timeout la încărcarea YouTube IFrame API.'));
      }
    }, 10000);
  });

  return window.__lvYoutubeApiPromise;
}

function parseYouTubeSource(embedUrl: string): {
  isYouTube: boolean;
  videoId?: string;
  playlistId?: string;
  host: string;
} {
  try {
    const parsed = new URL(embedUrl);
    const hostname = parsed.hostname.toLowerCase();
    const isYouTube =
      hostname === 'www.youtube.com' ||
      hostname === 'youtube.com' ||
      hostname === 'www.youtube-nocookie.com';
    if (!isYouTube) {
      return { isYouTube: false, host: '' };
    }

    const host =
      hostname === 'www.youtube-nocookie.com'
        ? 'https://www.youtube-nocookie.com'
        : 'https://www.youtube.com';

    const listParam = parsed.searchParams.get('list') || undefined;
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    // /embed/<videoId> sau /embed/videoseries?list=<playlistId>
    const second = pathParts[1];
    const videoId =
      second && second !== 'videoseries' && /^[a-zA-Z0-9_-]{11}$/.test(second)
        ? second
        : undefined;

    return { isYouTube: true, videoId, playlistId: listParam, host };
  } catch {
    return { isYouTube: false, host: '' };
  }
}

function applyRomanianCaptionsToPlayer(
  player: YTPlayerInstance,
  enabled: boolean,
  translateOnlyNonRomanian: boolean
): boolean {
  try {
    if (!enabled) {
      player.setOption?.('captions', 'track', {});
      player.setOption?.('cc', 'track', {});
      player.unloadModule?.('captions');
      player.unloadModule?.('cc');
      return true;
    }

    player.loadModule?.('captions');
    player.loadModule?.('cc');

    const moduleName =
      Array.isArray(player.getOptions?.()) &&
      player.getOptions?.()?.includes('captions')
        ? 'captions'
        : 'cc';

    const rawTracks =
      (player.getOption?.(moduleName, 'tracklist') as YTCaptionTrack[] | undefined) ||
      (player.getOption?.('captions', 'tracklist') as YTCaptionTrack[] | undefined) ||
      [];

    if (!Array.isArray(rawTracks) || rawTracks.length === 0) {
      // Forțăm preferința de limbă chiar înainte să apară lista completă
      player.setOption?.(moduleName, 'track', {
        languageCode: 'en',
        translationLanguage: {
          languageCode: 'ro',
          languageName: 'Română',
        },
      });
      return false;
    }

    const romanianTrack = rawTracks.find(
      (t) => (t.languageCode || '').toLowerCase().startsWith('ro')
    );

    // Dacă clipul este deja vorbit în română (ex. De vorbă cu Iisus) și nu cerem subtitrări forțate
    if (
      translateOnlyNonRomanian &&
      romanianTrack &&
      rawTracks.length === 1
    ) {
      return true;
    }

    if (romanianTrack) {
      player.setOption?.(moduleName, 'track', romanianTrack);
      player.setOption?.(moduleName, 'reload', true);
      return true;
    }

    // Clip în engleză (sau altă limbă) -> activăm traducerea automată gratuită YouTube în Română
    const baseTrack =
      rawTracks.find((t) => (t.languageCode || '').toLowerCase().startsWith('en')) ||
      rawTracks[0];

    const translatedTrack: YTCaptionTrack = {
      ...baseTrack,
      languageCode: baseTrack.languageCode || 'en',
      translationLanguage: {
        languageCode: 'ro',
        languageName: 'Română',
      },
    };

    player.setOption?.(moduleName, 'track', translatedTrack);
    player.setOption?.('captions', 'track', translatedTrack);
    player.setOption?.(moduleName, 'fontSize', 0);
    return true;
  } catch {
    return false;
  }
}

interface RomanianYouTubePlayerProps {
  embedUrl: string;
  title: string;
  captionsEnabled?: boolean;
  autoplay?: boolean;
  /** Când true, lasă clipurile deja în română fără subtitrare forțată, traducând doar engleza/alte limbi */
  translateOnlyNonRomanian?: boolean;
  className?: string;
}

/**
 * Player oficial YouTube (via YouTube IFrame Player API) care activează automat
 * și gratuit subtitrarea tradusă în limba română (`translationLanguage: ro`),
 * fără servicii plătite și fără a modifica sau descărca fluxul video.
 */
export function RomanianYouTubePlayer({
  embedUrl,
  title,
  captionsEnabled = true,
  autoplay = true,
  translateOnlyNonRomanian = false,
  className = 'h-full w-full',
}: RomanianYouTubePlayerProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const captionsEnabledRef = useRef(captionsEnabled);
  captionsEnabledRef.current = captionsEnabled;

  const [fallbackToIframe, setFallbackToIframe] = useState(false);

  const source = parseYouTubeSource(embedUrl);

  const scheduleCaptionSync = useCallback(
    (player: YTPlayerInstance) => {
      const delays = [0, 600, 1600, 3200, 5500];
      const timers: number[] = [];
      delays.forEach((delay) => {
        const timer = window.setTimeout(() => {
          if (playerRef.current !== player) return;
          applyRomanianCaptionsToPlayer(
            player,
            captionsEnabledRef.current,
            translateOnlyNonRomanian
          );
        }, delay);
        timers.push(timer);
      });
      return () => {
        timers.forEach((t) => window.clearTimeout(t));
      };
    },
    [translateOnlyNonRomanian]
  );

  // Reaplică instant atunci când utilizatorul apasă butonul „Subtitrare RO: Pornită / Oprită”
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    applyRomanianCaptionsToPlayer(player, captionsEnabled, translateOnlyNonRomanian);
  }, [captionsEnabled, translateOnlyNonRomanian]);

  useEffect(() => {
    if (!source.isYouTube || (!source.videoId && !source.playlistId)) {
      setFallbackToIframe(true);
      return;
    }

    setFallbackToIframe(false);
    let cancelled = false;
    let cancelTimers: (() => void) | null = null;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) return;

        // Curățăm containerul pentru a crea o instanță curată YT.Player
        containerRef.current.innerHTML = '';
        const mountDiv = document.createElement('div');
        mountDiv.id = `yt-ro-player-${reactId}`;
        mountDiv.style.width = '100%';
        mountDiv.style.height = '100%';
        containerRef.current.appendChild(mountDiv);

        const playerVars: Record<string, string | number> = {
          autoplay: autoplay ? 1 : 0,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          hl: 'ro',
          cc_lang_pref: 'ro',
          cc_load_policy: captionsEnabledRef.current ? 1 : 0,
          iv_load_policy: 3,
          modestbranding: 1,
          origin: window.location.origin,
        };

        if (source.playlistId) {
          playerVars.listType = 'playlist';
          playerVars.list = source.playlistId;
        }

        const player = new YT.Player(mountDiv, {
          width: '100%',
          height: '100%',
          videoId: source.videoId,
          host: source.host,
          playerVars,
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              const iframe = containerRef.current?.querySelector('iframe');
              if (iframe) {
                iframe.title = title;
                iframe.referrerPolicy = 'strict-origin-when-cross-origin';
                iframe.setAttribute(
                  'allow',
                  'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
                );
              }
              cancelTimers?.();
              cancelTimers = scheduleCaptionSync(ev.target);
            },
            onApiChange: (ev) => {
              if (cancelled) return;
              applyRomanianCaptionsToPlayer(
                ev.target,
                captionsEnabledRef.current,
                translateOnlyNonRomanian
              );
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              // La pornirea redării sau trecerea la următorul episod din playlist
              if (ev.data === 1 || ev.data === 3 || ev.data === 5) {
                cancelTimers?.();
                cancelTimers = scheduleCaptionSync(ev.target);
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) setFallbackToIframe(true);
      });

    return () => {
      cancelled = true;
      cancelTimers?.();
      const current = playerRef.current;
      playerRef.current = null;
      if (current) {
        try {
          current.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [
    autoplay,
    embedUrl,
    reactId,
    scheduleCaptionSync,
    source.host,
    source.isYouTube,
    source.playlistId,
    source.videoId,
    title,
    translateOnlyNonRomanian,
  ]);

  if (fallbackToIframe || !source.isYouTube) {
    return (
      <iframe
        src={buildRomanianEmbedUrl(embedUrl, captionsEnabled)}
        title={title}
        className={`border-0 ${className}`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`[&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0 ${className}`}
    />
  );
}

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { AlertCircle, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import {
  isSafeExternalHttpsUrl,
  isSafeOfficialEmbedUrl,
  PublicVideoLibraryItem,
} from '../services/videoLibraryApi';

interface CloudVideoPlayerProps {
  item: PublicVideoLibraryItem;
}

/**
 * Player video unificat pentru biblioteca Lumina Vie TV:
 * 1) Flux HLS (.m3u8) / MP4 / WebM din stocare cloud externă aprobată.
 * 2) Player oficial autorizat încorporat (youtube-nocookie.com / player.vimeo.com)
 *    cu atribuire completă și link către videoclipul oficial.
 * 3) Blocaj strict pentru orice material neverificat sau fără sursă video validă.
 */
export function CloudVideoPlayer({ item }: CloudVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const isStatusApproved =
    item.rightsStatus === 'aprobat_online' || item.rightsStatus === 'aprobat_cablu';

  const isCloudPlayable =
    item.playbackAllowed &&
    item.playbackMode === 'cloud_player' &&
    isStatusApproved &&
    isSafeExternalHttpsUrl(item.cloudMediaUrl);

  const isOfficialEmbedPlayable =
    item.playbackAllowed &&
    item.playbackMode === 'official_embed' &&
    isStatusApproved &&
    isSafeOfficialEmbedUrl(item.officialEmbedUrl);

  useEffect(() => {
    setPlaybackError(null);
    if (!isCloudPlayable || !item.cloudMediaUrl) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const isHls =
      item.mediaFormat === 'hls' ||
      item.cloudMediaUrl.toLowerCase().split('?')[0].endsWith('.m3u8');

    if (!isHls) {
      videoEl.src = item.cloudMediaUrl;
      return;
    }

    if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = item.cloudMediaUrl;
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
      });
      hls.loadSource(item.cloudMediaUrl);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setPlaybackError(
            'Fluxul HLS nu a putut fi încărcat momentan din stocarea cloud externă.'
          );
          hls.destroy();
        }
      });
      return () => {
        hls.destroy();
      };
    }

    setPlaybackError(
      'Acest browser nu suportă redarea fluxului HLS (.m3u8).'
    );
  }, [isCloudPlayable, item.cloudMediaUrl, item.mediaFormat]);

  if (isOfficialEmbedPlayable && item.officialEmbedUrl) {
    return (
      <div className="overflow-hidden rounded-lg border border-white/15 bg-black shadow-[0_24px_54px_-22px_rgba(16,29,53,0.45)]">
        <div className="relative aspect-video w-full bg-black">
          <iframe
            src={item.officialEmbedUrl}
            title={`${item.titleRo} — ${item.author}`}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="eager"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#101D35] px-4 py-2.5 text-[12px] text-white/75">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C8A96B]" />
            <span>
              Player oficial <strong className="text-white">{item.author}</strong> ·{' '}
              {item.licenseName} · Limba: <strong className="text-white">{item.language}</strong>
            </span>
          </span>
          {item.externalLinkAllowed && isSafeExternalHttpsUrl(item.officialUrl) && (
            <a
              href={item.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#E5CFA0] underline decoration-[#C8A96B]/60 underline-offset-2 transition-colors hover:text-white"
            >
              <span>Deschide videoclipul oficial</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (!isCloudPlayable) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#101D35] px-6 py-10 text-center text-white">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/8 text-[#C8A96B]">
          <Lock className="h-5 w-5" />
        </span>
        <p className="mt-4 font-serif text-[20px] font-medium text-white">
          Redarea în player este blocată momentan
        </p>
        <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-white/75">
          Acest material are statusul{' '}
          <strong className="font-semibold text-[#E5CFA0]">
            „{item.rightsStatusLabel}”
          </strong>{' '}
          și nu are încă un player oficial aprobat sau un fișier încărcat în stocarea
          cloud externă. Lumina Vie TV blochează redarea neautorizată până la confirmarea
          completă a drepturilor.
        </p>
        {item.externalLinkAllowed && isSafeExternalHttpsUrl(item.officialUrl) && (
          <a
            href={item.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#C8A96B] bg-[#C8A96B]/15 px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#C8A96B]/28"
          >
            <span>Deschide sursa video oficială</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-white/15 bg-black shadow-[0_24px_54px_-22px_rgba(16,29,53,0.45)]">
      <div className="relative aspect-video w-full bg-black">
        <video
          ref={videoRef}
          poster={item.thumbnailUrl}
          controls
          playsInline
          crossOrigin="anonymous"
          controlsList="nodownload"
          onError={() =>
            setPlaybackError(
              'Fișierul video nu a putut fi redat din stocarea cloud externă.'
            )
          }
          className="h-full w-full bg-black object-contain"
          aria-label={item.titleRo}
        >
          {item.subtitleUrl && isSafeExternalHttpsUrl(item.subtitleUrl) && (
            <track
              kind="subtitles"
              src={item.subtitleUrl}
              srcLang="ro"
              label="Română"
              default
            />
          )}
        </video>

        {playbackError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A1324]/92 px-6 text-center text-white">
            <AlertCircle className="h-7 w-7 text-[#E5CFA0]" />
            <p className="mt-3 max-w-md text-[14.5px] text-white/85">{playbackError}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 bg-[#101D35] px-4 py-2.5 text-[12px] text-white/70">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#C8A96B]" />
          <span>
            {item.rightsStatusLabel} · Format:{' '}
            <strong className="text-white/90 uppercase">{item.mediaFormat}</strong>
          </span>
        </span>
        <span className="text-white/60">Sursă: {item.sourceName}</span>
      </div>
    </div>
  );
}

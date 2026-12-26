import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX, X } from 'lucide-react';
import { useWakeLock } from '../hooks/useWakeLock';

interface HomeIntroVideoPopupProps {
  videoUrl: string;
  mandatorySeconds?: number;
}

/**
 * Popup video fullscreen pe pagina de pornire:
 * - Redare obligatorie timp de 5 secunde înainte să apară butonul de închidere.
 * - Dacă utilizatorul nu apasă închiderea, rulează fullscreen până la final.
 * - Rămâne complet ascuns cât timp `videoUrl` nu este încă configurat.
 */
export function HomeIntroVideoPopup({
  videoUrl,
  mandatorySeconds = 5,
}: HomeIntroVideoPopupProps) {
  const cleanUrl = videoUrl.trim();
  const [isOpen, setIsOpen] = useState(() => Boolean(cleanUrl));
  const [isMuted, setIsMuted] = useState(true);
  const [needsUserPlay, setNeedsUserPlay] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [progressRatio, setProgressRatio] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const canClose = elapsedSeconds >= mandatorySeconds;
  const remainingSeconds = Math.max(0, Math.ceil(mandatorySeconds - elapsedSeconds));

  useWakeLock(isOpen && Boolean(cleanUrl));

  const closePopup = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setIsOpen(false);
  }, []);

  // Re-deschide dacă se schimbă URL-ul clipului în timpul rulării
  useEffect(() => {
    if (cleanUrl) {
      setIsOpen(true);
      setElapsedSeconds(0);
      setProgressRatio(0);
      setNeedsUserPlay(false);
    } else {
      setIsOpen(false);
    }
  }, [cleanUrl]);

  // Blochează scroll-ul paginii cât timp popup-ul fullscreen este deschis
  useEffect(() => {
    if (!isOpen || !cleanUrl) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, cleanUrl]);

  // Încearcă pornirea automată și ține pasul cu cronometrul obligatoriu de 5s
  useEffect(() => {
    if (!isOpen || !cleanUrl) return;
    const video = videoRef.current;
    if (!video) return;

    const tryAutoplay = async () => {
      try {
        await video.play();
        setNeedsUserPlay(false);
      } catch {
        setNeedsUserPlay(true);
      }
    };

    void tryAutoplay();
  }, [isOpen, cleanUrl]);

  // Cronometru de siguranță în paralel cu evenimentul timeupdate
  useEffect(() => {
    if (!isOpen || !cleanUrl || needsUserPlay) return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.paused || video.ended) return;
      setElapsedSeconds((prev) => Math.max(prev, video.currentTime));
      if (video.duration > 0 && Number.isFinite(video.duration)) {
        setProgressRatio(Math.min(1, video.currentTime / video.duration));
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [isOpen, cleanUrl, needsUserPlay]);

  // Permite închiderea cu tasta Escape doar după cele 5 secunde obligatorii
  useEffect(() => {
    if (!isOpen || !canClose) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePopup();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, canClose, closePopup]);

  if (!cleanUrl || !isOpen) {
    return null;
  }

  const handleToggleMute = () => {
    const video = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused) {
        void video.play().catch(() => {});
      }
    }
  };

  const handleManualPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    void video
      .play()
      .then(() => setNeedsUserPlay(false))
      .catch(() => {});
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setElapsedSeconds((prev) => Math.max(prev, video.currentTime));
    if (video.duration > 0 && Number.isFinite(video.duration)) {
      setProgressRatio(Math.min(1, video.currentTime / video.duration));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clip video de prezentare Lumina Vie TV"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black"
    >
      <video
        ref={videoRef}
        src={cleanUrl}
        autoPlay
        playsInline
        muted={isMuted}
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => setNeedsUserPlay(false)}
        onEnded={closePopup}
        onError={closePopup}
        className="h-full w-full object-contain sm:object-cover"
      />

      {/* Gradient subtil sus/jos pentru contrastul controalelor */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/65 to-transparent"
      />

      {/* Control sunet (stânga sus) */}
      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={isMuted ? 'Activează sunetul' : 'Dezactivează sunetul'}
        className="fixed top-[max(1rem,env(safe-area-inset-top))] left-4 z-10 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/30 bg-black/50 px-4 text-[13px] font-medium text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-black/75 sm:left-6"
      >
        {isMuted ? (
          <>
            <VolumeX className="h-4 w-4 text-[#C8A96B]" />
            <span>Activează sunetul</span>
          </>
        ) : (
          <>
            <Volume2 className="h-4 w-4 text-[#C8A96B]" />
            <span>Sunet activ</span>
          </>
        )}
      </button>

      {/* Numărătoare inversă de 5s -> Buton de închidere (dreapta sus) */}
      <div className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 sm:right-6">
        {canClose ? (
          <button
            type="button"
            onClick={closePopup}
            aria-label="Închide clipul video"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/60 bg-black/65 px-4 text-[13.5px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-[#CC6F3E]"
          >
            <span>Închide</span>
            <X className="h-4 w-4" />
          </button>
        ) : (
          <div
            aria-live="polite"
            className="inline-flex min-h-[42px] items-center rounded-full border border-white/25 bg-black/55 px-4 text-[13px] font-medium text-white/90 tabular-nums backdrop-blur-sm"
          >
            Poți închide în {remainingSeconds}s
          </div>
        )}
      </div>

      {/* Fallback dacă browserul blochează autoplay-ul chiar și fără sunet */}
      {needsUserPlay && (
        <button
          type="button"
          onClick={handleManualPlay}
          aria-label="Pornește clipul video"
          className="fixed z-20 inline-flex items-center gap-2.5 rounded-full bg-[#CC6F3E] px-7 py-4 text-[15px] font-semibold text-white shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition-transform hover:scale-105 hover:bg-[#B85F31]"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Pornește clipul</span>
        </button>
      )}

      {/* Bară discretă de progres la baza ecranului */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-1 bg-white/15"
      >
        <div
          className="h-full bg-[#C8A96B] transition-[width] duration-200 ease-linear"
          style={{ width: `${(progressRatio * 100).toFixed(1)}%` }}
        />
      </div>
    </div>
  );
}

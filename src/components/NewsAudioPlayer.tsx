import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2 } from 'lucide-react';

interface NewsAudioPlayerProps {
  audioUrl: string;
  title: string;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function NewsAudioPlayer({ audioUrl, title }: NewsAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  const ensureAudioElement = async (): Promise<HTMLAudioElement | null> => {
    if (audioRef.current && isLoaded) {
      return audioRef.current;
    }

    setErrorMsg(null);
    setIsLoading(true);
    try {
      const response = await fetch(audioUrl);
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(
          errData?.error || 'Lectura audio nu este disponibilă momentan. Încearcă din nou mai târziu.'
        );
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const audio = new Audio(objectUrl);
      audio.preload = 'metadata';

      audio.addEventListener('loadedmetadata', () => {
        setDuration(audio.duration || 0);
      });
      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime || 0);
      });
      audio.addEventListener('ended', () => {
        setIsPlaying(false);
        setCurrentTime(0);
      });
      audio.addEventListener('pause', () => {
        setIsPlaying(false);
      });
      audio.addEventListener('play', () => {
        setIsPlaying(true);
      });

      audioRef.current = audio;
      setIsLoaded(true);
      return audio;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Lectura audio nu a putut fi încărcată momentan.'
      );
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async () => {
    if (isLoading) return;
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      return;
    }
    const audio = await ensureAudioElement();
    if (!audio) return;
    try {
      await audio.play();
    } catch {
      setErrorMsg('Apasă din nou butonul pentru a porni redarea audio.');
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    if (audioRef.current && Number.isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  return (
    <div className="rounded-lg border border-[#E6E3DC] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => void handleToggle()}
          disabled={isLoading}
          aria-label={isPlaying ? `Oprește lectura: ${title}` : `Ascultă știrea: ${title}`}
          className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2.5 rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#B85F31] disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Se pregătește…</span>
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Pauză</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Ascultă știrea</span>
            </>
          )}
        </button>

        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-[13px] text-[#5B6270]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#101D35]">
              <Volume2 className="h-4 w-4 text-[#8E6F35]" aria-hidden="true" />
              <span>Lectură audio naturală</span>
            </span>
            <span className="font-mono text-[12px] tabular-nums">
              {formatSeconds(currentTime)} / {formatSeconds(duration)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.5}
            value={Math.min(currentTime, duration || 100)}
            onChange={handleSeek}
            disabled={!isLoaded || duration <= 0}
            aria-label="Poziție în lectura audio"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#E6E3DC] accent-[#101D35] disabled:cursor-default disabled:opacity-50"
          />
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="mt-3 text-[13px] text-[#9A3412]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}

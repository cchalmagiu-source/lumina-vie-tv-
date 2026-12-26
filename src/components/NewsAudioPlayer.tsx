import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2 } from 'lucide-react';

const BG_MUSIC_URL = '/assets/aistudio/432_Hz_Resonance_bd6525b3.mp3';
const BG_MUSIC_VOLUME = 0.25;

interface NewsAudioPlayerProps {
  audioUrl: string;
  title: string;
  audioReady?: boolean;
  audioMixed?: boolean;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function NewsAudioPlayer({
  audioUrl,
  title,
  audioReady = false,
  audioMixed = true,
}: NewsAudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bgCtxRef = useRef<AudioContext | null>(null);
  const bgBufferRef = useRef<AudioBuffer | null>(null);
  const bgSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bgGainRef = useRef<GainNode | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopSilentFallbackBg = () => {
    try {
      bgSourceRef.current?.stop();
    } catch {
      // deja oprit
    }
    bgSourceRef.current = null;
  };

  const startSilentFallbackBg = async () => {
    if (audioMixed) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!bgCtxRef.current) {
        bgCtxRef.current = new AudioCtx();
      }
      const ctx = bgCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      if (!bgGainRef.current) {
        const gain = ctx.createGain();
        gain.gain.value = BG_MUSIC_VOLUME;
        gain.connect(ctx.destination);
        bgGainRef.current = gain;
      }

      if (!bgBufferRef.current) {
        const res = await fetch(BG_MUSIC_URL);
        if (!res.ok) return;
        const raw = await res.arrayBuffer();
        bgBufferRef.current = await ctx.decodeAudioData(raw);
      }

      stopSilentFallbackBg();
      const source = ctx.createBufferSource();
      source.buffer = bgBufferRef.current;
      source.loop = true;
      source.connect(bgGainRef.current);
      source.start(0);
      bgSourceRef.current = source;
    } catch {
      // Continuă lectura vocală fără întreruperi
    }
  };

  useEffect(() => {
    return () => {
      stopSilentFallbackBg();
      if (bgCtxRef.current) {
        void bgCtxRef.current.close().catch(() => {});
        bgCtxRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, [audioUrl]);

  // Preîncărcare discretă a metadatelor când fișierul audio este deja generat pe server
  useEffect(() => {
    if (!audioReady) return;
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = audioUrl;

    const onLoadedMeta = () => {
      setDuration(audio.duration || 0);
      setIsLoaded(true);
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => {
      stopSilentFallbackBg();
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onPause = () => {
      stopSilentFallbackBg();
      setIsPlaying(false);
    };
    const onPlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
      void startSilentFallbackBg();
    };
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => setIsLoading(false);
    const onError = () => {
      stopSilentFallbackBg();
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMsg('Lectura audio nu a putut fi încărcată momentan.');
    };

    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('error', onError);

    audioRef.current = audio;

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.src = '';
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioUrl, audioReady, audioMixed]);

  const ensureAudioElement = (): HTMLAudioElement => {
    if (audioRef.current) {
      return audioRef.current;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = audioUrl;

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration || 0);
      setIsLoaded(true);
    });
    audio.addEventListener('canplay', () => {
      setIsLoaded(true);
      setIsLoading(false);
    });
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime || 0);
    });
    audio.addEventListener('ended', () => {
      stopSilentFallbackBg();
      setIsPlaying(false);
      setCurrentTime(0);
    });
    audio.addEventListener('pause', () => {
      stopSilentFallbackBg();
      setIsPlaying(false);
    });
    audio.addEventListener('play', () => {
      setIsPlaying(true);
      setIsLoading(false);
      void startSilentFallbackBg();
    });
    audio.addEventListener('waiting', () => {
      setIsLoading(true);
    });
    audio.addEventListener('playing', () => {
      setIsLoading(false);
    });
    audio.addEventListener('error', () => {
      stopSilentFallbackBg();
      setIsLoading(false);
      setIsPlaying(false);
      setErrorMsg('Lectura audio nu este disponibilă momentan. Încearcă din nou mai târziu.');
    });

    audioRef.current = audio;
    return audio;
  };

  const handleToggle = async () => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    const audio = ensureAudioElement();
    try {
      await audio.play();
    } catch {
      stopSilentFallbackBg();
      setIsLoading(false);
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
          disabled={isLoading && !isPlaying}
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

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Play,
  ShieldCheck,
  Subtitles,
  User,
  X,
} from 'lucide-react';
import {
  BibleStudyItem,
  DEFAULT_LICENSE_URL,
  isSafeExternalHttpsUrl,
  isSafeOfficialEmbedUrl,
} from '../services/bibleStudiesApi';
import { RomanianYouTubePlayer } from './RomanianYouTubePlayer';

const FALLBACK_STUDY_IMAGE = '/src/assets/images/news_bible_study_1798273689700.jpg';

interface BibleStudyCardProps {
  study: BibleStudyItem;
  categoryLabel: string;
  isActive?: boolean;
  onPlay?: (study: BibleStudyItem) => void;
}

export function BibleStudyCard({
  study,
  categoryLabel,
  isActive = false,
  onPlay,
}: BibleStudyCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const canEmbed =
    study.embedAllowed &&
    Boolean(study.embedUrl) &&
    isSafeOfficialEmbedUrl(study.embedUrl);
  const safeOriginalUrl = isSafeExternalHttpsUrl(study.originalUrl)
    ? study.originalUrl
    : 'https://bibletalk.tv/';
  const safeLicenseUrl = isSafeExternalHttpsUrl(study.licenseUrl)
    ? study.licenseUrl
    : DEFAULT_LICENSE_URL;
  const imgSrc =
    imgFailed || !study.thumbnailUrl ? FALLBACK_STUDY_IMAGE : study.thumbnailUrl;

  return (
    <article
      className={`editorial-card group flex h-full flex-col overflow-hidden rounded-lg border bg-white transition-all duration-300 hover:shadow-[0_18px_38px_-26px_rgba(16,29,53,0.28)] ${
        isActive
          ? 'border-[#CC6F3E] ring-1 ring-[#CC6F3E]/35'
          : 'border-[#E6E3DC] hover:border-[#D5CCB8]'
      }`}
    >
      {/* Imagine reprezentativă 16:9 */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#101D35]">
        <img
          src={imgSrc}
          alt={study.titleRo}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#101D35]/70 via-[#101D35]/15 to-transparent"
        />

        {canEmbed && onPlay && (
          <button
            type="button"
            onClick={() => onPlay(study)}
            aria-label={`Urmărește lecția video: ${study.titleRo}`}
            className="absolute inset-0 flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8A96B]"
          >
            <span className="flex h-13 w-13 items-center justify-center rounded-full border border-white/35 bg-[#CC6F3E]/95 text-white shadow-[0_12px_28px_-6px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:bg-[#B85F31]">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </button>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-4 py-2.5 text-[11px] font-semibold tracking-[0.06em] text-white/92 uppercase">
          <span className="truncate">{categoryLabel}</span>
          <span className="shrink-0 text-[#E5CFA0]">BibleTalk.tv</span>
        </div>
      </div>

      {/* Conținut editorial + atribuire clară a sursei și licenței */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="font-serif text-[20px] font-medium leading-snug text-[#101D35] transition-colors group-hover:text-[#CC6F3E]">
          {study.titleRo}
        </h3>

        {study.author && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8E6F35]">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span>Autor: {study.author}</span>
          </p>
        )}

        <p className="mt-3 flex-1 text-[14.5px] leading-[1.68] text-[#5B6270]">
          {study.descriptionRo}
        </p>

        {/* Acțiuni: player oficial (dacă este permis) + link sursă originală */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {canEmbed && onPlay ? (
            <button
              type="button"
              onClick={() => onPlay(study)}
              className={`btn-premium inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-[13.5px] font-semibold text-white transition-colors ${
                isActive
                  ? 'bg-[#CC6F3E] hover:bg-[#B85F31]'
                  : 'bg-[#101D35] hover:bg-[#1B2F54]'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{isActive ? 'Se redă deasupra' : 'Urmărește video'}</span>
            </button>
          ) : null}

          <a
            href={safeOriginalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3.5 text-[13px] font-semibold text-[#101D35] transition-colors hover:border-[#C8A96B] hover:bg-white ${
              canEmbed && onPlay ? '' : 'w-full'
            }`}
          >
            <span>Material original</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#8E6F35]" />
          </a>
        </div>

        {/* Atribuire obligatorie CC BY-NC-SA 4.0 */}
        <div className="mt-4 space-y-1 border-t border-[#ECE9E2] pt-3.5 text-[12px] text-[#5B6270]">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span>
              Sursa:{' '}
              <a
                href={safeOriginalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#101D35] underline decoration-[#C8A96B]/70 underline-offset-2 hover:text-[#CC6F3E]"
              >
                {study.sourceName}
              </a>
            </span>
            <span>
              Licență:{' '}
              <a
                href={safeLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#8E6F35] underline decoration-[#C8A96B]/70 underline-offset-2 hover:text-[#101D35]"
              >
                {study.licenseName || 'CC BY-NC-SA 4.0'}
              </a>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

interface BibleStudyInlinePlayerProps {
  study: BibleStudyItem | null;
  categoryLabel: string;
  onClose: () => void;
}

/**
 * Player video deschis direct DEASUPRA grilei de studii biblice,
 * cu derulare automată lină la player, redare imediată și subtitrare
 * tradusă gratuit în limba română (YouTube IFrame API).
 */
export function BibleStudyInlinePlayer({
  study,
  categoryLabel,
  onClose,
}: BibleStudyInlinePlayerProps) {
  const playerAnchorRef = useRef<HTMLDivElement | null>(null);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);

  useEffect(() => {
    if (!study) return;
    setCaptionsEnabled(true);
    // Derulează imediat la playerul deschis deasupra studiilor biblice
    const frameId = window.requestAnimationFrame(() => {
      playerAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [study?.id]);

  useEffect(() => {
    if (!study) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [study, onClose]);

  if (!study) return null;

  const canEmbed =
    study.embedAllowed &&
    Boolean(study.embedUrl) &&
    isSafeOfficialEmbedUrl(study.embedUrl);
  const safeOriginalUrl = isSafeExternalHttpsUrl(study.originalUrl)
    ? study.originalUrl
    : 'https://bibletalk.tv/';
  const safeLicenseUrl = isSafeExternalHttpsUrl(study.licenseUrl)
    ? study.licenseUrl
    : DEFAULT_LICENSE_URL;

  return (
    <div
      ref={playerAnchorRef}
      aria-label={`Player studiu biblic: ${study.titleRo}`}
      className="mb-10 scroll-mt-[84px] overflow-hidden rounded-lg border border-[#101D35]/15 bg-[#101D35] text-white shadow-[0_24px_56px_-22px_rgba(16,29,53,0.45)]"
    >
      {/* Antet player */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/12 px-4 py-3.5 sm:px-6">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.1em] text-[#C8A96B] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{categoryLabel}</span>
          </p>
          <h3 className="mt-1 font-serif text-[19px] font-medium leading-snug text-white sm:text-[23px]">
            {study.titleRo}
          </h3>
          {study.author && (
            <p className="mt-0.5 text-[12.5px] text-white/70">Autor: {study.author}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {canEmbed && (
            <button
              type="button"
              onClick={() => setCaptionsEnabled((prev) => !prev)}
              aria-pressed={captionsEnabled}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-[12px] font-semibold transition-colors ${
                captionsEnabled
                  ? 'border-[#C8A96B] bg-[#C8A96B]/20 text-[#E5CFA0]'
                  : 'border-white/20 bg-white/8 text-white/80 hover:bg-white/16'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span>Subtitrare RO: {captionsEnabled ? 'Pornită' : 'Oprită'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide playerul"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-white/20 bg-white/8 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-white/16"
          >
            <X className="h-4 w-4" />
            <span>Închide</span>
          </button>
        </div>
      </div>

      {/* Player oficial încorporat direct de la sursă, cu redare imediată și traducere RO automată */}
      <div className="relative aspect-video w-full bg-black">
        {canEmbed ? (
          <RomanianYouTubePlayer
            key={study.id}
            embedUrl={study.embedUrl}
            title={`${study.titleRo} — Sursa: ${study.sourceName}`}
            captionsEnabled={captionsEnabled}
            autoplay
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="max-w-md text-[15px] text-white/85">
              Acest material se vizionează direct pe pagina oficială BibleTalk.tv.
            </p>
            <a
              href={safeOriginalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#CC6F3E] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#B85F31]"
            >
              <span>Deschide pe BibleTalk.tv</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>

      {/* Atribuire sursă, licență și informație subtitrare gratuită */}
      <div className="space-y-2 border-t border-white/12 bg-[#0D182C] px-4 py-3.5 text-[12.5px] text-white/75 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A96B]" />
            <p>
              Redat din sursa originală ·{' '}
              <strong className="text-white">Sursa: {study.sourceName}</strong> ·{' '}
              <strong className="text-white">Licență:</strong>{' '}
              <a
                href={safeLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#C8A96B] underline underline-offset-2 hover:text-white"
              >
                {study.licenseName || 'CC BY-NC-SA 4.0'}
              </a>
            </p>
          </div>
          <a
            href={safeOriginalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#C8A96B] hover:text-white"
          >
            <span>Deschide lecția pe BibleTalk.tv</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        {canEmbed && (
          <p className="text-[11.5px] text-white/55">
            Traducerea automată în română este activată gratuit prin playerul YouTube. Dacă
            browserul o resetează pe telefon, apasă ⚙️ → Subtitrări → Traducere automată →
            Română.
          </p>
        )}
      </div>
    </div>
  );
}

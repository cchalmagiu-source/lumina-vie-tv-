import { useEffect, useState } from 'react';
import { Check, Copy, Mail, MessageSquare, MoreHorizontal, Share2, X } from 'lucide-react';
import { ORGANIZATION } from '../data/siteData';
import { useRouter } from '../lib/router';

interface ShareData {
  url: string;
  title: string;
  text?: string;
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

function supportsNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export function buildCanonicalShareUrl(pathname: string): string {
  const cleanPath = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  const normalized = cleanPath === '' ? '/' : cleanPath;
  return `https://luminavietv.ro${normalized}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuă cu fallback
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'true');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/* ==========================================================================
   Iconițe vectoriale discrete și clare pentru rețelele sociale
   ========================================================================== */
function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.1-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.3 0-.5.1-.6l.5-.5c.1-.1.2-.3.1-.5l-.7-1.8c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3a2.7 2.7 0 0 0-.8 2c0 1.2.9 2.4 1 2.5.1.2 1.8 2.7 4.3 3.8 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M16.6 5.8A4.8 4.8 0 0 1 15.2 2h-3.4v13.2a2.9 2.9 0 1 1-2-2.7V9.1a6.3 6.3 0 1 0 5.4 6.2V8.8a8.1 8.1 0 0 0 4.8 1.5V6.9a4.8 4.8 0 0 1-3.4-1.1z" />
    </svg>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M21.4 4.3 2.9 11.4c-1.3.5-1.3 1.2-.2 1.6l4.7 1.5 1.8 5.5c.2.6.1.9.8.9.5 0 .8-.2 1.1-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.3-.5-1.9-1.5-1.8zM8.5 13.7l9.8-6.2c.5-.3.9-.1.6.2l-8.1 7.3-.3 3.4-2-4.7z" />
    </svg>
  );
}

function MessengerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M12 2C6.5 2 2 6.1 2 11.2c0 2.9 1.4 5.5 3.7 7.2V22l3.4-1.9c.9.3 1.9.4 2.9.4 5.5 0 10-4.1 10-9.3S17.5 2 12 2zm1 12.5-2.5-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7-5.5 5.8z" />
    </svg>
  );
}

function XSocialIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M18.2 2h3.3l-7.2 8.2L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.2 2H8l4.7 6.2L18.2 2zm-1.2 18h1.8L7 3.9H5L17 20z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M6.9 8.5v11H3.4v-11h3.5zM5.2 3.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm15.3 10.3v5.7H17v-5.3c0-1.4-.5-2.3-1.7-2.3-.9 0-1.5.6-1.7 1.2-.1.2-.1.5-.1.8v5.6H10s0-9.1 0-11h3.5v1.6c.5-.7 1.3-1.8 3.2-1.8 2.3 0 3.8 1.5 3.8 4.5z" />
    </svg>
  );
}

function PinterestIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 .1-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5.9 0 1.3.6 1.3 1.4 0 .9-.5 2.1-.8 3.3-.2 1 .5 1.8 1.5 1.8 1.8 0 3.1-1.9 3.1-4.6 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.5 2.1-4.5 4.3 0 .9.3 1.8.8 2.3.1.1.1.2.1.3l-.3 1.2c0 .2-.2.2-.4.1-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2-.5-2.4-1.2l-.6 2.5c-.2.9-.9 2.1-1.3 2.8A10 10 0 1 0 12 2z" />
    </svg>
  );
}

function ViberIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M12.2 2C7.3 2 3.5 5 3.5 9.8c0 2.6 1.1 4.6 2.9 6v3.7l3.2-1.8c.8.2 1.7.3 2.6.3 4.9 0 8.8-3.1 8.8-8.2S17.1 2 12.2 2zm3.7 11.4c-.3.7-1.5 1.4-2.1 1.4-.5 0-1.1-.1-3.1-1-2.4-1-3.9-3.4-4-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2.1.3 0 .5l-.4.5c-.2.2-.3.3-.1.6a6.4 6.4 0 0 0 2.9 2.5c.3.1.4.1.6-.1l.6-.7c.2-.2.3-.2.5-.1l1.5.7c.2.1.4.2.4.4s0 .8-.1 1.2z" />
    </svg>
  );
}

function RedditIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
      <path d="M22 11.8a2.3 2.3 0 0 0-3.9-1.7 11.2 11.2 0 0 0-5.7-1.7l1-4.7 3.3.7a1.6 1.6 0 1 0 .2-1.1l-3.8-.8a.6.6 0 0 0-.7.5l-1.2 5.4a11.3 11.3 0 0 0-5.8 1.7A2.3 2.3 0 1 0 3 13.9c0 .3 0 .6.1.8 0 3.3 4 6 8.9 6s8.9-2.7 8.9-6c.1-.2.1-.5.1-.8a2.3 2.3 0 0 0 1-2.1zM8.5 13a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm7.4 4.1a4.7 4.7 0 0 1-7.8 0 .5.5 0 0 1 .7-.6 3.7 3.7 0 0 0 6.4 0 .5.5 0 0 1 .7.6zm-.4-1.3a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z" />
    </svg>
  );
}

function buildShareActions(data: ShareData, onFeedback: (msg: string) => void) {
  const encodedUrl = encodeURIComponent(data.url);
  const fullText = data.text ? `${data.title} — ${data.text}` : data.title;
  const encodedTitle = encodeURIComponent(data.title);
  const encodedCombined = encodeURIComponent(`${fullText}\n${data.url}`);
  const mobile = isMobileDevice();

  const copyWithMessage = async (msg: string) => {
    const ok = await copyTextToClipboard(`${data.title}\n${data.url}`);
    if (ok) {
      onFeedback(msg);
    } else {
      onFeedback('Selectează și copiază linkul afișat mai jos.');
    }
  };

  return [
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <FacebookIcon />,
      accent: 'hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2]',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodedCombined}`,
      icon: <WhatsAppIcon />,
      accent: 'hover:bg-[#1F8A4C] hover:text-white hover:border-[#1F8A4C]',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      onClick: () =>
        void copyWithMessage(
          'Link copiat! Deschide aplicația Instagram și lipește-l în Story (sticker Link), mesaj direct sau profil.'
        ),
      icon: <InstagramIcon />,
      accent: 'hover:bg-[#C13584] hover:text-white hover:border-[#C13584]',
    },
    {
      id: 'tiktok',
      label: 'TikTok',
      onClick: () =>
        void copyWithMessage(
          'Link copiat! Deschide aplicația TikTok și lipește-l în mesaj, comentariu sau profil.'
        ),
      icon: <TikTokIcon />,
      accent: 'hover:bg-[#101D35] hover:text-white hover:border-[#101D35]',
    },
    {
      id: 'messenger',
      label: 'Messenger',
      ...(mobile
        ? { href: `fb-messenger://share/?link=${encodedUrl}` }
        : {
            onClick: () =>
              void copyWithMessage('Link copiat! Lipește-l direct într-o conversație pe Messenger.'),
          }),
      icon: <MessengerIcon />,
      accent: 'hover:bg-[#0084FF] hover:text-white hover:border-[#0084FF]',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      icon: <TelegramIcon />,
      accent: 'hover:bg-[#229ED9] hover:text-white hover:border-[#229ED9]',
    },
    {
      id: 'x',
      label: 'X (Twitter)',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: <XSocialIcon />,
      accent: 'hover:bg-[#101D35] hover:text-white hover:border-[#101D35]',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <LinkedInIcon />,
      accent: 'hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2]',
    },
    {
      id: 'viber',
      label: 'Viber',
      ...(mobile
        ? { href: `viber://forward?text=${encodedCombined}` }
        : {
            onClick: () =>
              void copyWithMessage('Link copiat! Lipește-l într-o conversație pe Viber.'),
          }),
      icon: <ViberIcon />,
      accent: 'hover:bg-[#7360F2] hover:text-white hover:border-[#7360F2]',
    },
    {
      id: 'pinterest',
      label: 'Pinterest',
      href: `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`,
      icon: <PinterestIcon />,
      accent: 'hover:bg-[#BD081C] hover:text-white hover:border-[#BD081C]',
    },
    {
      id: 'reddit',
      label: 'Reddit',
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      icon: <RedditIcon />,
      accent: 'hover:bg-[#CC4B24] hover:text-white hover:border-[#CC4B24]',
    },
    {
      id: 'email',
      label: 'Email',
      href: `mailto:?subject=${encodedTitle}&body=${encodedCombined}`,
      icon: <Mail className="h-4.5 w-4.5" aria-hidden="true" />,
      accent: 'hover:bg-[#8E6F35] hover:text-white hover:border-[#8E6F35]',
    },
    {
      id: 'sms',
      label: 'SMS / Mesaje',
      ...(mobile
        ? { href: `sms:?&body=${encodedCombined}` }
        : {
            onClick: () =>
              void copyWithMessage('Link copiat! Îl poți trimite direct prin SMS sau mesaje.'),
          }),
      icon: <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />,
      accent: 'hover:bg-[#101D35] hover:text-white hover:border-[#101D35]',
    },
  ];
}

/* ==========================================================================
   Fereastră completă de distribuire
   ========================================================================== */
interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
  text?: string;
}

export function ShareModal({ open, onClose, url, title, text }: ShareModalProps) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      setCopiedUrl(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const showFeedback = (msg: string) => {
    setFeedback(msg);
  };

  const actions = buildShareActions({ url, title, text }, showFeedback);

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title,
        text: text || title,
        url,
      });
    } catch {
      // Utilizatorul a anulat fereastra nativă de distribuire
    }
  };

  const handleCopyOnlyUrl = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedUrl(true);
      setFeedback('Linkul paginii a fost copiat.');
      window.setTimeout(() => setCopiedUrl(false), 2600);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Distribuie pagina"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#101D35]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-[0_24px_64px_rgba(16,29,53,0.28)] sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E3DC] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#8E6F35] uppercase">
              Distribuie
            </p>
            <h2 className="mt-0.5 truncate font-serif text-[20px] font-medium text-[#101D35]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide fereastra de distribuire"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E6E3DC] text-[#5B6270] transition-colors hover:border-[#101D35] hover:text-[#101D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[76svh] overflow-y-auto px-5 py-5 sm:px-6">
          {supportsNativeShare() && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="mb-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Alte aplicații (TikTok, Instagram, Mesaje…)</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {actions.map((action) => {
              const baseClass = `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3 py-2 text-[13px] font-medium text-[#101D35] transition-colors ${action.accent}`;
              if (action.href) {
                return (
                  <a
                    key={action.id}
                    href={action.href}
                    target={action.href.startsWith('http') ? '_blank' : undefined}
                    rel={action.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className={baseClass}
                  >
                    {action.icon}
                    <span className="truncate">{action.label}</span>
                  </a>
                );
              }
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={baseClass}
                >
                  {action.icon}
                  <span className="truncate">{action.label}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 rounded-md border border-[#C8A96B]/55 bg-[#FAFAF8] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#101D35]"
            >
              {feedback}
            </p>
          )}

          <div className="mt-5 border-t border-[#E6E3DC] pt-4">
            <p className="text-[12px] font-medium text-[#5B6270]">Link direct către pagină</p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <code className="block flex-1 overflow-x-auto rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3 py-2.5 font-mono text-[12px] break-all text-[#101D35] select-all">
                {url}
              </code>
              <button
                type="button"
                onClick={() => void handleCopyOnlyUrl()}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#101D35] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-4 w-4 text-[#C8A96B]" aria-hidden="true" />
                    <span>Copiat!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copiază link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Bară inline de distribuire (pentru articole de știri și pagini de emisiuni)
   ========================================================================== */
interface ShareBarProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  heading?: string;
}

export function ShareBar({
  title,
  description,
  canonicalPath,
  heading = 'Distribuie această pagină',
}: ShareBarProps) {
  const { path } = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = buildCanonicalShareUrl(canonicalPath ?? path);
  const allActions = buildShareActions({ url: shareUrl, title, text: description }, (msg) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 5000);
  });

  const quickIds = new Set(['facebook', 'whatsapp', 'instagram', 'tiktok', 'telegram']);
  const quickActions = allActions.filter((item) => quickIds.has(item.id));

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setFeedback('Linkul a fost copiat.');
      window.setTimeout(() => {
        setCopied(false);
        setFeedback(null);
      }, 2800);
    }
  };

  return (
    <div className="rounded-lg border border-[#E6E3DC] bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[13px] font-semibold tracking-[0.06em] text-[#101D35] uppercase">
          <Share2 className="h-4 w-4 text-[#8E6F35]" aria-hidden="true" />
          <span>{heading}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickActions.map((action) => {
            const cls = `inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3 text-[12.5px] font-medium text-[#101D35] transition-colors ${action.accent}`;
            if (action.href) {
              return (
                <a
                  key={action.id}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Distribuie pe ${action.label}`}
                  className={cls}
                >
                  {action.icon}
                  <span>{action.label}</span>
                </a>
              );
            }
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                aria-label={`Distribuie pe ${action.label}`}
                className={cls}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copiază linkul"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3 text-[12.5px] font-medium text-[#101D35] transition-colors hover:border-[#101D35] hover:bg-[#101D35] hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copiat</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copiază link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-label="Mai multe opțiuni de distribuire"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#101D35] px-3.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Mai multe</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 rounded-md border border-[#C8A96B]/50 bg-[#FAFAF8] px-3 py-2 text-[12.5px] text-[#101D35]"
        >
          {feedback}
        </p>
      )}

      <ShareModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        url={shareUrl}
        title={title}
        text={description}
      />
    </div>
  );
}

/* ==========================================================================
   Buton flotant discret disponibil pe ORICE pagină din site
   ========================================================================== */
export function FloatingShareButton() {
  const { path } = useRouter();
  const [open, setOpen] = useState(false);

  const shareUrl = buildCanonicalShareUrl(path);
  const currentTitle =
    typeof document !== 'undefined' && document.title
      ? document.title
      : ORGANIZATION.brandName;
  const currentDesc =
    typeof document !== 'undefined'
      ? document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content || ''
      : '';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Distribuie această pagină"
        title="Distribuie această pagină"
        className="group fixed right-4 bottom-[max(6.75rem,calc(env(safe-area-inset-bottom)+6rem))] z-30 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C8A96B]/60 bg-[#101D35]/95 px-4 text-[13px] font-semibold text-white shadow-[0_10px_28px_-8px_rgba(16,29,53,0.45)] backdrop-blur-sm transition-colors hover:border-[#CC6F3E] hover:bg-[#CC6F3E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] sm:right-6 sm:bottom-6"
      >
        <Share2 className="h-4 w-4 text-[#C8A96B] transition-colors group-hover:text-white" aria-hidden="true" />
        <span className="hidden sm:inline">Distribuie</span>
      </button>

      <ShareModal
        open={open}
        onClose={() => setOpen(false)}
        url={shareUrl}
        title={currentTitle}
        text={currentDesc}
      />
    </>
  );
}

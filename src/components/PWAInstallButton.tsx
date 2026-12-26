import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  className?: string;
}

/**
 * Buton discret de instalare ca aplicație rapidă pe ecranul principal.
 * Apare doar când browserul suportă instalarea și nu este deja rulat ca aplicație instalată.
 */
export function PWAInstallButton({ className = '' }: PWAInstallButtonProps) {
  const { canInstall, showIOSHint, promptInstall } = usePWAInstall();
  const [iosModalOpen, setIosModalOpen] = useState(false);

  if (!canInstall && !showIOSHint) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstall) {
            void promptInstall();
          } else {
            setIosModalOpen(true);
          }
        }}
        className={`inline-flex items-center gap-2 rounded-md border border-[#C8A96B]/55 px-3.5 py-2 text-[13px] font-medium text-[#C8A96B] transition-colors hover:border-[#C8A96B] hover:bg-[#C8A96B]/10 hover:text-white ${className}`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Adaugă pe ecran</span>
      </button>

      {iosModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D35]/70 px-4 backdrop-blur-xs"
          onClick={() => setIosModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-[#E6E3DC] bg-[#FAFAF8] p-6 text-[#2C323B] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 id="ios-install-title" className="font-serif text-[20px] font-medium text-[#101D35]">
                Adaugă Lumina Vie TV pe ecran
              </h3>
              <button
                type="button"
                onClick={() => setIosModalOpen(false)}
                aria-label="Închide"
                className="rounded p-1 text-[#5B6270] hover:bg-[#E6E3DC]/60 hover:text-[#101D35]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-[#5B6270]">
              Pe iPhone sau iPad, apasă pictograma{' '}
              <span className="inline-flex items-center gap-1 font-medium text-[#101D35]">
                <Share className="h-3.5 w-3.5" aria-hidden="true" />
                Partajare
              </span>{' '}
              din bara Safari, apoi alege <strong className="font-semibold text-[#101D35]">„Adaugă la ecranul principal”</strong>.
            </p>
            <button
              type="button"
              onClick={() => setIosModalOpen(false)}
              className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center rounded-md bg-[#101D35] px-4 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
            >
              Am înțeles
            </button>
          </div>
        </div>
      )}
    </>
  );
}

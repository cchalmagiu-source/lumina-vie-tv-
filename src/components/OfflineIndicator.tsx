import { CheckCircle2, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

/**
 * Afișează discreet starea conexiunii: offline informează onest că se afișează
 * versiunea salvată local, iar la revenire semnalează sincronizarea automată.
 */
export function OfflineIndicator() {
  const { isOnline, justReconnected } = useOnlineStatus();

  if (isOnline && !justReconnected) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-50 px-4 pb-4 pointer-events-none"
    >
      <div
        className={`pointer-events-auto mx-auto flex max-w-2xl items-center gap-3 rounded-lg border px-4 py-3 text-[13px] leading-snug shadow-[0_14px_34px_-12px_rgba(16,29,53,0.45)] ${
          isOnline
            ? 'border-[#C8A96B]/50 bg-[#101D35] text-white'
            : 'border-[#C8A96B]/40 bg-[#101D35] text-white'
        }`}
      >
        {isOnline ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A96B]" aria-hidden="true" />
        ) : (
          <WifiOff className="h-4 w-4 shrink-0 text-[#C8A96B]" aria-hidden="true" />
        )}
        <p className="text-white/92">
          {isOnline
            ? 'Conexiunea a revenit. Actualizăm conținutul disponibil.'
            : 'Ești offline — afișăm ultima versiune salvată local. Emisia live, redarea video și donațiile cu cardul necesită internet.'}
        </p>
      </div>
    </div>
  );
}

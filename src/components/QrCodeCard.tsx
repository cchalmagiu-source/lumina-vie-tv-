import { useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Smartphone } from 'lucide-react';
import { copyToClipboard } from '../lib/clipboard';

interface QrCodeCardProps {
  url: string;
  caption?: string;
  subcaption?: string;
  compact?: boolean;
}

function buildQrSvgPath(text: string): { size: number; pathData: string } | null {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const parts: string[] = [];

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (qr.modules.get(row, col)) {
          parts.push(`M${col},${row}h1v1h-1z`);
        }
      }
    }

    return { size, pathData: parts.join('') };
  } catch {
    return null;
  }
}

export function QrCodeCard({
  url,
  caption = 'Scanează cu camera telefonului Android',
  subcaption = 'Deschide rapid descărcarea pe telefon atunci când ești pe PC.',
  compact = false,
}: QrCodeCardProps) {
  const [copied, setCopied] = useState(false);

  const qrMatrix = useMemo(() => buildQrSvgPath(url), [url]);

  const handleCopyUrl = async () => {
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const margin = 3;
  const viewBoxSize = qrMatrix ? qrMatrix.size + margin * 2 : 33;

  return (
    <div
      className={`rounded-lg border border-[#E6E3DC] bg-white ${
        compact ? 'p-6 sm:p-7' : 'p-6 sm:p-8'
      }`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] pb-4">
        <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#101D35]">
          <Smartphone className="h-4 w-4 text-[#8E6F35]" />
          <span>Cod QR rapid</span>
        </div>
        <span className="font-mono text-[11px] text-[#5B6270] uppercase">Android</span>
      </div>

      <div className="mt-6 flex flex-col items-center text-center">
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-3.5 shadow-[0_6px_22px_-16px_rgba(16,29,53,0.18)]">
          {qrMatrix ? (
            <svg
              viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
              className={compact ? 'h-40 w-40 sm:h-44 sm:w-44' : 'h-44 w-44 sm:h-52 sm:w-52'}
              role="img"
              aria-label={`Cod QR către ${url}`}
              shapeRendering="crispEdges"
            >
              <rect width={viewBoxSize} height={viewBoxSize} fill="#FFFFFF" />
              <g transform={`translate(${margin}, ${margin})`}>
                <path d={qrMatrix.pathData} fill="#101D35" />
              </g>
            </svg>
          ) : (
            <div className="flex h-44 w-44 items-center justify-center bg-[#FAFAF8] text-[13px] text-[#5B6270]">
              Cod QR indisponibil
            </div>
          )}
        </div>

        <p className="mt-5 text-[15px] font-semibold text-[#101D35]">{caption}</p>
        <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-[#5B6270]">
          {subcaption}
        </p>

        <button
          type="button"
          onClick={handleCopyUrl}
          className="btn-premium mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 text-[13px] font-semibold text-[#101D35] hover:border-[#101D35] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B]"
        >
          {copied ? (
            <>
              <Check className="icon-pop h-4 w-4 text-[#8E6F35]" />
              <span>Link copiat</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copiază linkul aplicației</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { ArrowRight, BookOpen, Download, Info, Radio, Tv } from 'lucide-react';
import { ANDROID_APP } from '../data/siteData';
import { Link } from '../lib/router';
import { QrCodeCard } from './QrCodeCard';
import { Reveal } from './Reveal';

const FEATURE_ICONS = {
  tv: Tv,
  radio: Radio,
  verse: BookOpen,
};

export function AndroidAppPromoSection() {
  const [showPendingInfo, setShowPendingInfo] = useState(false);

  const hasApk = Boolean(ANDROID_APP.downloadUrl);
  const qrTargetUrl = hasApk
    ? ANDROID_APP.downloadUrl.startsWith('http')
      ? ANDROID_APP.downloadUrl
      : `https://luminavietv.ro${ANDROID_APP.downloadUrl}`
    : ANDROID_APP.canonicalUrl;

  return (
    <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Coloana stângă: Prezentare & Funcții */}
        <Reveal className="lg:col-span-7">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            Aplicația Android
          </p>
          <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
            Lumina Vie TV, mereu cu tine pe telefon.
          </h2>
          <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#5B6270]">
            Instalează aplicația oficială pentru Android direct de pe site. Urmărești
            emisiunile, asculți radioul și citești Versetul zilei oriunde te afli.
          </p>

          {/* Cele 3 funcții cheie */}
          <div className="mt-8 grid gap-5 border-y border-[#E6E3DC] py-6 sm:grid-cols-3">
            {ANDROID_APP.features.map((feature) => {
              const Icon = FEATURE_ICONS[feature.id];
              return (
                <div key={feature.id} className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101D35]">
                    <Icon className="h-4 w-4 text-[#CC6F3E] shrink-0" />
                    <span>{feature.title}</span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#5B6270]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Acțiuni */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {hasApk ? (
              <a
                href={ANDROID_APP.downloadUrl}
                target={ANDROID_APP.downloadUrl.startsWith('http') ? '_blank' : undefined}
                rel={ANDROID_APP.downloadUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                download={ANDROID_APP.downloadUrl.startsWith('http') ? undefined : ANDROID_APP.fileName}
                className="btn-premium inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-[#CC6F3E] px-6 text-[15px] font-semibold text-white hover:bg-[#B85F31] hover:shadow-[0_10px_24px_-10px_rgba(204,111,62,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Descarcă aplicația (APK)</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setShowPendingInfo((prev) => !prev)}
                className="btn-premium inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-md bg-[#CC6F3E] px-6 text-[15px] font-semibold text-white hover:bg-[#B85F31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Descarcă aplicația (APK)</span>
              </button>
            )}

            <Link
              to={ANDROID_APP.pagePath}
              className="btn-premium group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-[#101D35] bg-white px-6 text-[14px] font-semibold text-[#101D35] hover:bg-[#101D35] hover:text-white whitespace-nowrap"
            >
              <span>Ghid instalare și Cod QR</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
            </Link>
          </div>

          <p className="mt-4 text-[13px] text-[#5B6270] tabular-nums">
            {ANDROID_APP.minAndroid} · {ANDROID_APP.priceLabel} · {ANDROID_APP.sizeLabel} · Fișier oficial APK
          </p>

          {showPendingInfo && !hasApk && (
            <div
              role="status"
              className="mt-5 flex items-start gap-3 rounded-md border border-[#C8A96B]/55 bg-white px-4 py-3.5 text-[14px] leading-relaxed text-[#101D35]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
              <div>
                <p>{ANDROID_APP.pendingNotice}</p>
                <Link
                  to={ANDROID_APP.pagePath}
                  className="mt-1.5 inline-block font-semibold underline decoration-[#C8A96B] underline-offset-4 hover:text-[#CC6F3E]"
                >
                  Vezi pagina aplicației și ghidul de instalare
                </Link>
              </div>
            </div>
          )}
        </Reveal>

        {/* Coloana dreaptă: Cod QR rapid */}
        <Reveal delay={95} className="lg:col-span-5">
          <QrCodeCard
            url={qrTargetUrl}
            compact
            caption={
              hasApk
                ? 'Scanează pentru descărcare pe Android'
                : 'Scanează pentru a deschide pagina pe telefon'
            }
            subcaption="Ești pe laptop sau PC? Îndreaptă camera telefonului spre codul QR pentru acces instant."
          />
        </Reveal>
      </div>
    </section>
  );
}

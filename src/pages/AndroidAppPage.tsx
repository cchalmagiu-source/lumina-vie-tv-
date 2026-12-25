import { useRef, useState } from 'react';
import {
  ArrowDown,
  BookOpen,
  CheckCircle2,
  Download,
  Info,
  MessageCircle,
  Radio,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { QrCodeCard } from '../components/QrCodeCard';
import { Reveal } from '../components/Reveal';
import { ANDROID_APP, ORGANIZATION } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

const FEATURE_ICONS = {
  tv: Tv,
  radio: Radio,
  verse: BookOpen,
};

export function AndroidAppPage() {
  const guideRef = useRef<HTMLElement>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<'started' | 'pending' | null>(null);

  usePageSeo(
    'Aplicația Android',
    'Descarcă aplicația oficială Lumina Vie TV pentru Android (APK). TV Live, Radio creștin și Versetul zilei direct pe telefon, cu ghid pas cu pas de instalare.',
    '/aplicatie'
  );

  const hasApk = Boolean(ANDROID_APP.downloadUrl);
  const qrTargetUrl = hasApk
    ? ANDROID_APP.downloadUrl.startsWith('http')
      ? ANDROID_APP.downloadUrl
      : `https://luminavietv.ro${ANDROID_APP.downloadUrl}`
    : ANDROID_APP.canonicalUrl;

  const scrollToGuide = () => {
    guideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <PageHeader
        kicker="Aplicația mobilă"
        title="Aplicația Lumina Vie TV pentru Android"
        description="Descarcă și instalează aplicația oficială direct pe telefonul tău Android. Gratuită, rapidă și pregătită să îți fie aproape în fiecare zi."
        breadcrumbLabel="Aplicația Android"
      />

      {/* 1. Descărcare directă + Cod QR */}
      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <Reveal className="lg:col-span-7">
            <div className="rounded-lg border border-[#E6E3DC] bg-white p-7 sm:p-9">
              <p className="text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                Instalare directă (APK)
              </p>

              <h2 className="mt-2.5 text-[clamp(1.65rem,2.8vw,2.25rem)] font-medium leading-[1.18] tracking-[-0.02em] text-[#101D35]">
                Ia Lumina Vie TV cu tine oriunde mergi.
              </h2>

              <p className="mt-4 text-[16px] leading-relaxed text-[#5B6270]">
                Aplicația este distribuită gratuit sub formă de pachet oficial Android
                (fișier <span className="font-mono text-[14px] text-[#101D35]">.apk</span>),
                astfel încât să o poți instala simplu și sigur pe orice dispozitiv compatibil.
              </p>

              {/* Metadate curate, fără pastile */}
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-[#E6E3DC] py-4 text-[13px] text-[#5B6270] tabular-nums">
                <span>{ANDROID_APP.minAndroid}</span>
                <span aria-hidden="true">·</span>
                <span>{ANDROID_APP.priceLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{ANDROID_APP.sizeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[12px] text-[#101D35]">APK oficial</span>
              </div>

              {/* Butoane principale */}
              <div className="mt-7 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                {hasApk ? (
                  <a
                    href={ANDROID_APP.downloadUrl}
                    target={ANDROID_APP.downloadUrl.startsWith('http') ? '_blank' : undefined}
                    rel={ANDROID_APP.downloadUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                    download={ANDROID_APP.downloadUrl.startsWith('http') ? undefined : ANDROID_APP.fileName}
                    onClick={() => setDownloadFeedback('started')}
                    className="btn-premium inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-md bg-[#CC6F3E] px-7 text-[15px] font-semibold text-white hover:bg-[#B85F31] hover:shadow-[0_10px_24px_-10px_rgba(204,111,62,0.55)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    <span>Descarcă aplicația (APK)</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDownloadFeedback('pending')}
                    className="btn-premium inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-md bg-[#CC6F3E] px-7 text-[15px] font-semibold text-white hover:bg-[#B85F31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    <span>Descarcă aplicația (APK)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={scrollToGuide}
                  className="btn-premium inline-flex min-h-[50px] items-center justify-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-6 text-[14px] font-semibold text-[#101D35] hover:border-[#101D35] hover:bg-white whitespace-nowrap"
                >
                  <span>Vezi ghidul de instalare</span>
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>

              {/* Feedback vizual la apăsarea butonului */}
              {downloadFeedback === 'started' && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-3 rounded-md border border-[#14532D]/25 bg-[#14532D]/5 px-4 py-3.5 text-[14px] leading-relaxed text-[#14532D]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Descărcarea fișierului <strong>{ANDROID_APP.fileName}</strong> a început.
                    Urmează pașii de mai jos pentru a finaliza instalarea pe telefon.
                  </p>
                </div>
              )}

              {downloadFeedback === 'pending' && !hasApk && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-3 rounded-md border border-[#C8A96B]/55 bg-[#F2F0EA]/75 px-4 py-3.5 text-[14px] leading-relaxed text-[#101D35]"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                  <div>
                    <p>{ANDROID_APP.pendingNotice}</p>
                    <p className="mt-1.5 text-[13px] text-[#5B6270]">
                      Dacă ai nevoie de asistență sau dorești să primești linkul direct, ne poți
                      scrie oricând pe{' '}
                      <a
                        href={ORGANIZATION.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-4 hover:text-[#CC6F3E]"
                      >
                        WhatsApp ({ORGANIZATION.whatsappDisplay})
                      </a>
                      .
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Reveal>

          {/* Card Cod QR pentru PC */}
          <Reveal delay={90} className="lg:col-span-5">
            <QrCodeCard
              url={qrTargetUrl}
              caption={
                hasApk
                  ? 'Scanează cu camera telefonului Android'
                  : 'Scanează pentru a deschide această pagină pe Android'
              }
              subcaption="Dacă vizitezi luminavietv.ro de pe laptop sau desktop, scanează codul QR cu telefonul pentru a ajunge direct la descărcare."
            />
          </Reveal>
        </div>
      </section>

      {/* 2. Ce găsești în aplicație (TV, Radio, Versetul zilei) */}
      <section className="border-y border-[#E6E3DC] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-22">
          <Reveal className="mb-10 max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Funcționalități
            </p>
            <h2 className="mt-2.5 text-[clamp(1.75rem,3vw,2.45rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Ce găsești în aplicație
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Tot conținutul esențial al postului, organizat simplu pentru utilizare zilnică pe
              telefonul tău.
            </p>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-3 lg:gap-8">
            {ANDROID_APP.features.map((feature, index) => {
              const Icon = FEATURE_ICONS[feature.id];
              return (
                <Reveal key={feature.id} delay={index * 85}>
                  <div className="flex h-full flex-col rounded-lg border border-[#E6E3DC] bg-[#FAFAF8] p-7 transition-[border-color,box-shadow] duration-300 hover:border-[#C8A96B]/70 hover:bg-white hover:shadow-[0_12px_30px_-18px_rgba(16,29,53,0.14)]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 font-serif text-[21px] font-medium text-[#101D35]">
                      {feature.title}
                    </h3>
                    <p className="mt-3 flex-1 text-[15px] leading-relaxed text-[#5B6270]">
                      {feature.description}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Ghid pas cu pas de instalare APK pe Android */}
      <section
        ref={guideRef}
        id="ghid-instalare"
        className="scroll-mt-20 mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      >
        <Reveal className="mb-12 max-w-2xl">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            Instrucțiuni simple
          </p>
          <h2 className="mt-2.5 text-[clamp(1.75rem,3vw,2.45rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
            Cum instalezi fișierul APK pe Android
          </h2>
          <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
            Deoarece aplicația este descărcată direct de pe website-ul nostru oficial, Android îți
            va cere o confirmare rapidă de securitate. Urmează acești patru pași simpli:
          </p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 lg:gap-7">
          {ANDROID_APP.installSteps.map((step, index) => (
            <Reveal key={step.stepNumber} delay={index * 75}>
              <div className="flex h-full gap-5 rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#101D35] font-mono text-[13px] font-medium text-[#C8A96B] tabular-nums">
                  {step.stepNumber}
                </span>
                <div>
                  <h3 className="font-serif text-[20px] font-medium leading-snug text-[#101D35]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#5B6270]">
                    {step.description}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Notă de încredere & suport */}
        <Reveal delay={100} className="mt-12">
          <div className="flex flex-col justify-between gap-6 rounded-lg bg-[#101D35] p-7 text-white sm:p-10 md:flex-row md:items-center">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-white/10 text-[#C8A96B]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[19px] font-semibold text-white">
                  Aplicație oficială, oferită gratuit
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-white/78">
                  Aplicația este dezvoltată pentru comunitatea {ORGANIZATION.brandName} sub egida{' '}
                  {ORGANIZATION.legalName}. Ai nevoie de ajutor la instalare? Scrie-ne direct și te
                  ghidăm cu drag.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={ORGANIZATION.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-premium inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white hover:bg-[#B85F31] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Ajutor pe WhatsApp</span>
              </a>
              <Link
                to="/contact"
                className="btn-premium inline-flex min-h-[46px] items-center justify-center rounded-md border border-white/30 bg-white/8 px-5 text-[14px] font-medium text-white hover:bg-white/16 whitespace-nowrap"
              >
                Pagina Contact
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

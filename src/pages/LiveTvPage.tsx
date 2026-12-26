import { ArrowRight, Calendar, Radio } from 'lucide-react';
import { ExternalLiveTvEmbed } from '../components/ExternalLiveTvEmbed';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { ScheduleSection } from '../components/ScheduleSection';
import { EXTERNAL_LIVE_TV, STUDIO_IMAGE } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

export function LiveTvPage() {
  usePageSeo(
    'TV Live',
    'Urmărește transmisiunea creștină live de la sursa externă Rapture Ready TV, în timp ce postul Lumina Vie TV este în construcție.',
    '/tv-live'
  );

  return (
    <div>
      <PageHeader
        kicker="Transmisiune Live"
        title="TV Live"
        description={`Postul propriu Lumina Vie TV este în construcție. Până la lansare, poți urmări transmisiunea externă ${EXTERNAL_LIVE_TV.channelName}, încorporată direct din sursa oficială ${EXTERNAL_LIVE_TV.sourceDomain}.`}
        breadcrumbLabel="TV Live"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-18">
        {/* Transmisiune live externă cu atribuire completă și mențiune legală */}
        <Reveal variant="image">
          <ExternalLiveTvEmbed variant="full" showFooterNotice />
        </Reveal>

        {/* Statutul postului propriu Lumina Vie TV + invitație voluntariat */}
        <Reveal delay={60} className="mt-12 sm:mt-14">
          <div className="group relative overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#101D35]">
            <div className="relative min-h-[280px] w-full">
              <img
                src={STUDIO_IMAGE.src}
                alt={STUDIO_IMAGE.alt}
                decoding="async"
                referrerPolicy="no-referrer"
                className="cinema-media-inner absolute inset-0 h-full w-full object-cover opacity-32"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#101D35] via-[#101D35]/88 to-[#101D35]/72"
              />

              <div className="relative flex flex-col justify-between gap-6 px-6 py-8 sm:px-8 sm:py-10 lg:flex-row lg:items-center lg:px-10">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-[#C8A96B] uppercase">
                    <Radio className="h-4 w-4" />
                    <span>Studioul Lumina Vie TV · În construcție</span>
                  </div>

                  <h2 className="mt-3 font-serif text-[clamp(1.35rem,2.6vw,2rem)] leading-snug text-white">
                    Postul nostru TV este în construcție. Emisia proprie va urma.
                  </h2>

                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/80 sm:text-[15.5px]">
                    Transmisiunea de mai sus aparține sursei externe{' '}
                    <strong className="font-semibold text-white">
                      {EXTERNAL_LIVE_TV.channelName}
                    </strong>{' '}
                    ({EXTERNAL_LIVE_TV.broadcasterName}). Studioul propriu Lumina Vie TV
                    este estimat pentru februarie–martie 2027 — te invităm să fii parte din
                    echipă și să te implici personal voluntar.
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                  <Link
                    to="/implica-te"
                    className="btn-premium inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white hover:bg-[#B85F31] whitespace-nowrap"
                  >
                    <span>Implică-te voluntar</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/doneaza"
                    className="btn-premium inline-flex min-h-[44px] items-center justify-center rounded-md border border-white/30 bg-white/10 px-5 text-[14px] font-medium text-white backdrop-blur-[2px] hover:bg-white/18 whitespace-nowrap"
                  >
                    Susține finalizarea studioului
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Programul zilnic de bază */}
        <Reveal delay={90} className="mt-14 sm:mt-16">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                <Calendar className="h-4 w-4" />
                <span>Repere orientative Lumina Vie TV</span>
              </p>
              <h2 className="mt-2 text-[28px] font-medium tracking-[-0.02em] text-[#101D35]">
                Programul propriu va urma
              </h2>
            </div>
          </div>
          <ScheduleSection compact />
        </Reveal>
      </section>
    </div>
  );
}


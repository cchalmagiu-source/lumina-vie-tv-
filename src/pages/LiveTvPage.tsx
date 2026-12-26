import { ArrowRight, Calendar, Radio } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { ScheduleSection } from '../components/ScheduleSection';
import { STUDIO_IMAGE } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

export function LiveTvPage() {
  usePageSeo(
    'TV Live',
    'Postul Lumina Vie TV este în construcție. Deocamdată nu emitem live, iar programul va urma. Implică-te voluntar alături de noi.',
    '/tv-live'
  );

  return (
    <div>
      <PageHeader
        kicker="Transmisiune"
        title="TV Live"
        description="Postul TV este în construcție — deocamdată nu emitem live, iar programul va urma."
        breadcrumbLabel="TV Live"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        {/* Zonă vizuală dedicată transmisiunii — fără stream video fals */}
        <Reveal variant="image">
          <div className="group relative overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#101D35]">
            <div className="relative min-h-[340px] w-full aspect-[4/3] sm:aspect-[16/9] sm:max-h-[560px]">
              <img
                src={STUDIO_IMAGE.src}
                alt={STUDIO_IMAGE.alt}
                decoding="async"
                referrerPolicy="no-referrer"
                className="cinema-media-inner h-full w-full object-cover opacity-38"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#101D35] via-[#101D35]/72 to-[#101D35]/55"
              />

              <div className="absolute inset-0 flex flex-col items-center justify-center px-5 py-8 text-center sm:px-8">
                <div className="inline-flex items-center gap-2.5 text-[13px] font-semibold tracking-[0.14em] text-[#C8A96B] uppercase">
                  <Radio className="h-4 w-4" />
                  <span>În construcție</span>
                </div>

                <h2 className="mt-4 max-w-2xl font-serif text-[clamp(1.45rem,3vw,2.35rem)] leading-snug text-white sm:mt-5">
                  Postul TV este în construcție. Deocamdată nu emitem live.
                </h2>

                <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-white/82 sm:mt-4 sm:text-[16px]">
                  Programul va urma odată cu finalizarea studioului (estimat februarie–martie
                  2027). Până atunci, te invităm să fii parte din echipă și să te implici
                  personal voluntar.
                </p>

                <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:gap-4">
                  <Link
                    to="/implica-te"
                    className="btn-premium inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-6 text-[14px] font-semibold text-white hover:bg-[#B85F31] sm:w-auto"
                  >
                    <span>Implică-te voluntar</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/doneaza"
                    className="btn-premium inline-flex min-h-[46px] w-full items-center justify-center rounded-md border border-white/35 bg-white/10 px-6 text-[14px] font-medium text-white backdrop-blur-[2px] hover:bg-white/18 sm:w-auto"
                  >
                    Susține finalizarea studioului
                  </Link>
                </div>

                <Link
                  to="/emisiuni"
                  className="mt-5 text-[13px] font-medium text-white/75 underline-offset-4 transition-colors hover:text-white hover:underline"
                >
                  Vezi emisiunile în pregătire
                </Link>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Programul zilnic de bază */}
        <Reveal delay={80} className="mt-16 sm:mt-18">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                <Calendar className="h-4 w-4" />
                <span>Repere orientative</span>
              </p>
              <h2 className="mt-2 text-[28px] font-medium tracking-[-0.02em] text-[#101D35]">
                Programul va urma
              </h2>
            </div>
          </div>
          <ScheduleSection compact />
        </Reveal>
      </section>
    </div>
  );
}

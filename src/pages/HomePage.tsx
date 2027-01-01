import { ArrowRight, HeartHandshake, Radio } from 'lucide-react';
import { AndroidAppPromoSection } from '../components/AndroidAppPromoSection';
import { FeaturedShowSpotlight } from '../components/FeaturedShowSpotlight';
import { HeroSection } from '../components/HeroSection';
import { HomeBibleStudiesSection } from '../components/HomeBibleStudiesSection';
import { HomeDeVorbaCuIisusSection } from '../components/HomeDeVorbaCuIisusSection';
import { HomeEmbeddedPlayer } from '../components/HomeEmbeddedPlayer';
import { HomeIntroVideoPopup } from '../components/HomeIntroVideoPopup';
import { NewsSection } from '../components/NewsSection';
import { Reveal } from '../components/Reveal';
import { ScheduleSection } from '../components/ScheduleSection';
import { ShowCard } from '../components/ShowCard';
import { VisionTimeline } from '../components/VisionTimeline';
import {
  HOME_INTRO_VIDEO_URL,
  ORGANIZATION,
  SHOWS,
  VOLUNTEER_AREAS,
} from '../data/siteData';
import { useWakeLock } from '../hooks/useWakeLock';
import { Link, usePageSeo } from '../lib/router';

export function HomePage() {
  usePageSeo(
    'Lumina Vie TV – Televiziune creștină nondenominațională',
    'Lumina care aduce speranță în fiecare casă. Evanghelia Domnului Isus Hristos, emisiuni creștine, program TV, știri și susținerea misiunii.',
    '/'
  );

  // Menține ecranul telefonului activ cât timp pagina principală este deschisă
  useWakeLock(true);

  return (
    <div>
      {/* Popup video fullscreen (5s redare obligatorie înainte de închidere) */}
      <HomeIntroVideoPopup videoUrl={HOME_INTRO_VIDEO_URL} />

      {/* 1. Bannere rotative (schimbare la 5 secunde) */}
      <HeroSection />

      {/* 1b. Player video încorporat imediat sub banner */}
      <HomeEmbeddedPlayer />

      {/* 1c. Categoria Emisiunea „De vorbă cu Iisus” listată imediat sub player */}
      <HomeDeVorbaCuIisusSection />

      {/* 2. Studii Biblice (maximum 3 materiale + Vezi toate studiile) */}
      <HomeBibleStudiesSection />

      {/* Bandă liniștită pentru starea postului TV */}
      <section
        id="live-notice"
        className="scroll-mt-[68px] border-b border-[#E6E3DC] bg-[#FAFAF8]"
      >
        <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] text-[#CC6F3E] uppercase">
              <Radio className="h-4 w-4" />
              <span>În construcție</span>
            </span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-[#E6E3DC] sm:block" />
            <p className="text-[15px] font-medium text-[#101D35]">
              {ORGANIZATION.livePendingMessage}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-4 sm:gap-5">
            <Link
              to="/implica-te"
              className="btn-premium inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md bg-[#CC6F3E] px-4 text-[13.5px] font-semibold text-white hover:bg-[#B85F31] whitespace-nowrap"
            >
              <span>Implică-te voluntar</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/emisiuni"
              className="text-[14px] font-medium text-[#5B6270] transition-colors duration-200 hover:text-[#101D35] whitespace-nowrap"
            >
              Vezi emisiunile
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Emisiuni (prima emisiune: De vorbă cu Iisus) */}
      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-26">
        <Reveal className="flex flex-col justify-between gap-6 border-b border-[#E6E3DC] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Grila editorială
            </p>
            <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Emisiuni
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Programe dedicate mărturiilor reale, învățăturii biblice și adevărului
              Evangheliei, pregătite cu sobrietate și căldură.
            </p>
          </div>
          <Link
            to="/emisiuni"
            className="group inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors duration-200 hover:text-[#CC6F3E]"
          >
            <span>Vezi toate emisiunile</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
          </Link>
        </Reveal>

        {(() => {
          const featuredVideoShow =
            SHOWS.find((show) => show.slug === 'de-vorba-cu-iisus') ??
            SHOWS.find((show) => show.hasVideoGallery);
          const gridShows = SHOWS.filter((show) => show.id !== featuredVideoShow?.id);
          return (
            <div className="mt-10 space-y-8">
              {featuredVideoShow && (
                <Reveal variant="image">
                  <FeaturedShowSpotlight show={featuredVideoShow} />
                </Reveal>
              )}
              <div className="grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
                {gridShows.map((show, index) => (
                  <Reveal key={show.id} delay={(index % 3) * 75} variant="image">
                    <ShowCard show={show} />
                  </Reveal>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* 4. Program TV */}
      <section className="border-y border-[#E6E3DC] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <Reveal className="mb-10 max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Program TV
            </p>
            <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Programul va urma
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Postul TV este în construcție și deocamdată nu emitem live. Mai jos găsești
              doar reperele orientative ale emisiunilor aflate în pregătire.
            </p>
          </Reveal>

          <Reveal delay={90}>
            <ScheduleSection compact />
          </Reveal>
        </div>
      </section>

      {/* 4. Viziunea noastră */}
      <section className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-26">
        <Reveal className="mb-14 max-w-2xl">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            Viziunea noastră
          </p>
          <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
            Construim împreună o televiziune care duce lumina mai departe.
          </h2>
        </Reveal>

        <VisionTimeline />
      </section>

      {/* 5. Știri creștine */}
      <section className="border-y border-[#E6E3DC] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <Reveal className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                Actualitate
              </p>
              <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
                Știri creștine
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
                Știri din România și din lume, adunate și prezentate în limba română.
              </p>
            </div>
            <Link
              to="/stiri"
              className="group inline-flex shrink-0 items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors duration-200 hover:text-[#CC6F3E]"
            >
              <span>Mergi la secțiunea Știri</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
            </Link>
          </Reveal>

          <Reveal delay={80}>
            <NewsSection showAllLink limit={3} />
          </Reveal>
        </div>
      </section>

      {/* 6. Aplicația Android (APK) */}
      <AndroidAppPromoSection />

      {/* 7. Implică-te & Susținere */}
      <section className="border-t border-[#E6E3DC] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-26">
          <div className="grid gap-7 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Card Implică-te */}
          <Reveal className="flex lg:col-span-7">
            <div className="flex w-full flex-col justify-between rounded-lg border border-[#E6E3DC] bg-white p-7 transition-[border-color,box-shadow] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#C8A96B]/60 hover:shadow-[0_12px_34px_-18px_rgba(16,29,53,0.14)] sm:p-10">
              <div>
                <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                  Voluntariat
                </p>
                <h2 className="mt-3 text-[clamp(1.7rem,2.8vw,2.25rem)] font-medium leading-[1.18] tracking-[-0.02em] text-[#101D35]">
                  Fii parte din misiunea Lumina Vie.
                </h2>
                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#5B6270]">
                  Avem nevoie de oameni care să ducă mai departe mesajul speranței.
                  Timpul tău, talentul tău și dorința de a ajuta pot face o diferență reală.
                </p>

                <p className="mt-6 text-[14px] leading-relaxed text-[#2C323B]">
                  {VOLUNTEER_AREAS.map((item) => item.label).join(' · ')}
                </p>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-[#E6E3DC] pt-6">
                <Link
                  to="/implica-te"
                  className="btn-premium group inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md border border-[#101D35] bg-white px-6 text-[14px] font-semibold text-[#101D35] hover:bg-[#101D35] hover:text-white"
                >
                  <span>Completează înscrierea</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </Reveal>

          {/* Card Donații */}
          <Reveal delay={95} className="flex lg:col-span-5">
            <div className="flex w-full flex-col justify-between rounded-lg bg-[#101D35] p-7 text-white sm:p-10">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white/10 text-[#C8A96B]">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <h2 className="mt-5 text-[clamp(1.6rem,2.4vw,2.1rem)] font-medium leading-[1.2] tracking-[-0.02em] text-white">
                  Ajută Lumina să ajungă în mai multe case.
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-white/78">
                  {ORGANIZATION.brandName} este gratuită pentru toată lumea și va rămâne gratuită.
                  Emisia, studioul și echipamentele necesită susținere. Fiecare ajutor contează.
                </p>
              </div>

              <div className="mt-9 border-t border-white/14 pt-6">
                <Link
                  to="/doneaza"
                  className="btn-premium group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-6 text-[15px] font-semibold text-white hover:bg-[#B85F31] hover:shadow-[0_10px_26px_-10px_rgba(204,111,62,0.55)]"
                >
                  <span>Susține misiunea</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                </Link>
                <p className="mt-3 text-center text-[12px] text-white/62">
                  Transfer bancar RON, EUR, USD, GBP · {ORGANIZATION.bankName}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
        </div>
      </section>
    </div>
  );
}

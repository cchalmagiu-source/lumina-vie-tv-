import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { VisionTimeline } from '../components/VisionTimeline';
import { ORGANIZATION, STUDIO_IMAGE } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

export function AboutPage() {
  usePageSeo(
    'Despre noi',
    'Lumina Vie TV este o televiziune creștină nondenominațională inițiată de Asociația Centru Creștin Hălmagiu, dedicată Evangheliei Domnului Isus Hristos.',
    '/despre-noi'
  );

  return (
    <div>
      <PageHeader
        kicker="Identitate și misiune"
        title="Despre noi"
        description="Evanghelia Domnului Isus Hristos, transmisă cu adevăr, dragoste și credință. O televiziune creștină nondenominațională, pentru toți oamenii."
        breadcrumbLabel="Despre noi"
      />

      {/* Povestea și scopul */}
      <section className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-22">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <h2 className="text-[clamp(1.75rem,2.8vw,2.25rem)] font-semibold leading-[1.18] tracking-[-0.02em] text-[#101D35]">
              Lumina care aduce speranță în fiecare casă.
            </h2>
            <p className="mt-5 text-[16px] leading-[1.78] text-[#2C323B]">
              Lumina Vie TV este un proiect media creștin nondenominațional, inițiat sub
              egida <strong>{ORGANIZATION.legalName}</strong>. Scopul nostru este simplu și
              clar: să ducem mesajul Evangheliei și mărturii reale ale oamenilor schimbați
              de Dumnezeu în casele cât mai multor privitori.
            </p>
            <p className="mt-4 text-[16px] leading-[1.78] text-[#5B6270]">
              Televiziunea este gratuită pentru toată lumea și va rămâne gratuită. Credem că
              adevărul spus cu dragoste, respect și claritate biblică zidește, aduce alinare
              și oferă repere durabile în vremuri nesigure.
            </p>

            <div className="mt-8 grid gap-5 border-t border-[#E6E3DC] pt-6 sm:grid-cols-2">
              <div>
                <p className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                  Asociație
                </p>
                <p className="mt-1 text-[15px] font-semibold text-[#101D35]">
                  {ORGANIZATION.legalName}
                </p>
              </div>
              <div>
                <p className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                  CUI
                </p>
                <p className="mt-1 font-mono text-[15px] font-medium text-[#101D35] tabular-nums">
                  {ORGANIZATION.cui}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="group aspect-[16/11] w-full overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#101D35]">
              <img
                src={STUDIO_IMAGE.src}
                alt={STUDIO_IMAGE.alt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="cinema-media-inner h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Viziunea noastră */}
      <section className="border-y border-[#E6E3DC] bg-white">
        <div className="mx-auto max-w-[1320px] px-5 py-18 sm:px-8 lg:py-24">
          <div className="mb-12 max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Viziunea noastră
            </p>
            <h2 className="mt-2.5 text-[clamp(1.75rem,3vw,2.4rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Construim împreună o televiziune care duce lumina mai departe.
            </h2>
          </div>

          <VisionTimeline />
        </div>
      </section>

      {/* Invitație */}
      <section className="mx-auto max-w-[1320px] px-5 py-18 sm:px-8 lg:py-22">
        <div className="flex flex-col justify-between gap-8 rounded-lg bg-[#101D35] p-8 text-white sm:p-12 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-[clamp(1.6rem,2.5vw,2.1rem)] font-semibold text-white">
              Fii parte din această lucrare
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/78">
              Ne poți sprijini prin implicare ca voluntar, prin rugăciune sau prin susținerea
              financiară a studioului și echipamentelor.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/implica-te"
              className="inline-flex min-h-[46px] items-center justify-center rounded-md border border-white/30 bg-white/8 px-6 text-[14px] font-semibold text-white transition-colors hover:bg-white/16"
            >
              Implică-te
            </Link>
            <Link
              to="/doneaza"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md bg-[#C8A96B] px-6 text-[14px] font-semibold text-[#101D35] transition-colors hover:bg-[#d6ba80]"
            >
              <span>Donează</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

import { PageHeader } from '../components/PageHeader';
import { ScheduleSection } from '../components/ScheduleSection';
import { Link, usePageSeo } from '../lib/router';

export function SchedulePage() {
  usePageSeo(
    'Program TV',
    'Programul TV Lumina Vie TV în fusul orar al României: Lumina Vie, Mărturii și miracole, Calea, Adevărul și Viața, Din întuneric la lumină și Supranatural.',
    '/program-tv'
  );

  return (
    <div>
      <PageHeader
        kicker="Grilă zilnică"
        title="Program TV"
        description="Programul de bază al postului Lumina Vie TV, afișat în fusul orar al României și structurat pe dimineață, după-amiază și seară."
        breadcrumbLabel="Program TV"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <ScheduleSection />

        <div className="mt-14 rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-[20px] font-semibold text-[#101D35]">
                Grila pe zile va fi extinsă treptat
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#5B6270]">
                Momentan este afișat programul de bază confirmat. Pe măsură ce ne apropiem de
                lansarea emisiei 24/7, aici va fi disponibil programul complet pentru fiecare zi
                a săptămânii.
              </p>
            </div>
            <Link
              to="/tv-live"
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
            >
              Mergi la TV Live
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

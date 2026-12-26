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
        kicker="Grilă în pregătire"
        title="Program TV"
        description="Postul TV este în construcție — deocamdată nu emitem live. Programul complet va urma."
        breadcrumbLabel="Program TV"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <ScheduleSection />

        <div className="mt-14 rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-[20px] font-semibold text-[#101D35]">
                Programul complet va urma
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#5B6270]">
                Deocamdată postul TV este în construcție și nu emitem live. Mai sus vezi
                doar structura orientativă a emisiunilor pregătite. Dacă dorești să ajuți
                la construcția acestui proiect, te invităm să te implici personal voluntar.
              </p>
            </div>
            <Link
              to="/implica-te"
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-md bg-[#CC6F3E] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
            >
              Implică-te voluntar
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

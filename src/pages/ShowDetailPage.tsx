import { ArrowLeft, ArrowRight, Clock, Radio } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { ShowArtwork } from '../components/ShowArtwork';
import { ShowCard } from '../components/ShowCard';
import { ShowVideoGallery } from '../components/ShowVideoGallery';
import { ShareBar } from '../components/SocialShare';
import { ORGANIZATION, SHOWS } from '../data/siteData';
import { Link, usePageSeo } from '../lib/router';

interface ShowDetailPageProps {
  slug: string;
}

export function ShowDetailPage({ slug }: ShowDetailPageProps) {
  const show = SHOWS.find((item) => item.slug === slug);

  usePageSeo(
    show ? show.title : 'Emisiune negăsită',
    show
      ? `${show.title} – ${show.shortDescription}`
      : 'Descoperă toate emisiunile Lumina Vie TV.',
    show ? `/emisiuni/${show.slug}` : '/emisiuni'
  );

  if (!show) {
    return (
      <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
        <h1 className="text-[32px] font-semibold text-[#101D35]">
          Emisiunea nu a fost găsită
        </h1>
        <p className="mt-4 max-w-xl text-[16px] text-[#5B6270]">
          Pagina căutată nu există sau adresa a fost modificată. Poți reveni la lista
          completă de emisiuni Lumina Vie TV.
        </p>
        <Link
          to="/emisiuni"
          className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Înapoi la emisiuni</span>
        </Link>
      </section>
    );
  }

  const otherShows = SHOWS.filter((item) => item.slug !== show.slug).slice(0, 3);

  return (
    <div>
      <PageHeader
        kicker={`Emisiunea ${show.orderNumber}`}
        title={show.title}
        description={show.shortDescription}
        breadcrumbLabel={show.title}
        parentBreadcrumb={{ label: 'Emisiuni', path: '/emisiuni' }}
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        {show.hasVideoGallery ? (
          <div className="space-y-14">
            <ShowVideoGallery
              showTitle={show.title}
              fallbackCoverImage={show.image}
            />

            <div className="grid gap-8 rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-8">
                <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
                  Despre emisiune
                </h2>
                <p className="mt-3 text-[15px] leading-[1.75] text-[#2C323B]">
                  {show.editorialOverview}
                </p>
                <p className="mt-4 text-[14px] font-medium text-[#8E6F35]">
                  {show.themes.join(' · ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                <Link
                  to="/doneaza"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#B85F31]"
                >
                  Susține misiunea
                </Link>
                <Link
                  to="/emisiuni"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-5 text-[14px] font-medium text-[#101D35] transition-colors hover:border-[#101D35]"
                >
                  Toate emisiunile
                </Link>
              </div>
            </div>

            <ShareBar
              title={`${show.title} – Lumina Vie TV`}
              description={show.shortDescription}
              canonicalPath={`/emisiuni/${show.slug}`}
              heading="Distribuie această emisiune"
            />
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Imagine / Artwork principală */}
            <Reveal variant="image" className="lg:col-span-7">
              <div className="group aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#101D35]">
                <ShowArtwork show={show} priority />
              </div>
            </Reveal>

            {/* Detalii editoriale */}
            <div className="lg:col-span-5">
              <div className="space-y-8">
                <div>
                  <h2 className="text-[22px] font-semibold text-[#101D35]">
                    Despre emisiune
                  </h2>
                  <p className="mt-4 text-[16px] leading-[1.75] text-[#2C323B]">
                    {show.editorialOverview}
                  </p>
                </div>

                {/* Informații de difuzare */}
                <div className="divide-y divide-[#E6E3DC] border-y border-[#E6E3DC]">
                  {show.broadcastTime && (
                    <div className="flex items-center justify-between py-4 text-[15px]">
                      <span className="inline-flex items-center gap-2 text-[#5B6270]">
                        <Clock className="h-4 w-4 text-[#8E6F35]" />
                        <span>Oră difuzare (România)</span>
                      </span>
                      <span className="font-mono font-medium text-[#101D35] tabular-nums">
                        {show.broadcastTime}
                      </span>
                    </div>
                  )}

                  {show.periodLabel && (
                    <div className="flex items-center justify-between py-4 text-[15px]">
                      <span className="text-[#5B6270]">Interval</span>
                      <span className="font-medium text-[#101D35]">{show.periodLabel}</span>
                    </div>
                  )}

                  <div className="py-4">
                    <span className="block text-[13px] font-medium text-[#5B6270]">
                      Teme abordate
                    </span>
                    <p className="mt-2 text-[15px] font-medium text-[#101D35]">
                      {show.themes.join(' · ')}
                    </p>
                  </div>
                </div>

                {/* Notă stare difuzare */}
                <div className="rounded-lg border border-[#E6E3DC] bg-white p-6">
                  <div className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                    <Radio className="h-3.5 w-3.5" />
                    <span>Stare transmisie</span>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#5B6270]">
                    {ORGANIZATION.livePendingMessage}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      to="/program-tv"
                      className="inline-flex min-h-[42px] items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
                    >
                      Vezi programul TV
                    </Link>
                    <Link
                      to="/doneaza"
                      className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-5 text-[14px] font-medium text-[#101D35] transition-colors hover:border-[#101D35]"
                    >
                      Susține misiunea
                    </Link>
                  </div>
                </div>

                <ShareBar
                  title={`${show.title} – Lumina Vie TV`}
                  description={show.shortDescription}
                  canonicalPath={`/emisiuni/${show.slug}`}
                  heading="Distribuie această emisiune"
                />
              </div>
            </div>
          </div>
        )}

        {/* Alte emisiuni */}
        <div className="mt-22 border-t border-[#E6E3DC] pt-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[#101D35]">
              Descoperă și alte emisiuni
            </h2>
            <Link
              to="/emisiuni"
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors hover:text-[#8E6F35]"
            >
              <span>Toate emisiunile</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
            {otherShows.map((item, index) => (
              <Reveal key={item.id} delay={index * 75} variant="image">
                <ShowCard show={item} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

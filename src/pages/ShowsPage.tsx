import { FeaturedShowSpotlight } from '../components/FeaturedShowSpotlight';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { ShowCard } from '../components/ShowCard';
import { SHOWS } from '../data/siteData';
import { usePageSeo } from '../lib/router';

export function ShowsPage() {
  usePageSeo(
    'Emisiuni',
    'Descoperă emisiunile Lumina Vie TV: De vorbă cu Iisus, Supranatural, Lumina Vie, Din întuneric la lumină, Calea, Adevărul și Viața, Adevărul despre erezii și Mărturii și miracole.',
    '/emisiuni'
  );

  const featuredVideoShow = SHOWS.find((show) => show.hasVideoGallery);
  const gridShows = SHOWS.filter((show) => show.id !== featuredVideoShow?.id);

  return (
    <div>
      <PageHeader
        kicker="Grila editorială"
        title="Emisiunile noastre"
        description="Fiecare emisiune este gândită să aducă lumină, discernământ biblic și speranță autentică prin mărturii reale și mesajul Evangheliei."
        breadcrumbLabel="Emisiuni"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        {featuredVideoShow && (
          <Reveal className="mb-10" variant="image">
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
      </section>
    </div>
  );
}

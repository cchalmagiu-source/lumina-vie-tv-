import { NewsSection } from '../components/NewsSection';
import { PageHeader } from '../components/PageHeader';
import { usePageSeo } from '../lib/router';

export function NewsPage() {
  usePageSeo(
    'Știri creștine',
    'Știri din România și din lume, adunate și prezentate în limba română pe Lumina Vie TV.',
    '/stiri'
  );

  return (
    <div>
      <PageHeader
        kicker="Actualitate"
        title="Știri creștine"
        description="Știri din România și din lume, adunate și prezentate în limba română."
        breadcrumbLabel="Știri"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <NewsSection />
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, ShieldCheck } from 'lucide-react';
import { BibleStudyCard, BibleStudyInlinePlayer } from '../components/BibleStudyCard';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { usePageSeo } from '../lib/router';
import {
  BibleStudyCategory,
  BibleStudyCategoryId,
  BibleStudyItem,
  DEFAULT_LICENSE_URL,
  FALLBACK_BIBLE_STUDY_CATEGORIES,
  fetchPublicBibleStudies,
} from '../services/bibleStudiesApi';

export function BibleStudiesPage() {
  usePageSeo(
    'Studii Biblice',
    'Descoperă Biblia prin lecții video, explicații și studii tematice care te ajută să aprofundezi Cuvântul lui Dumnezeu.',
    '/studii-biblice'
  );

  const [categories, setCategories] = useState<BibleStudyCategory[]>(
    FALLBACK_BIBLE_STUDY_CATEGORIES
  );
  const [items, setItems] = useState<BibleStudyItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | BibleStudyCategoryId>(
    'all'
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStudy, setActiveStudy] = useState<BibleStudyItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchPublicBibleStudies()
      .then((data) => {
        if (!active) return;
        setCategories(data.categories);
        setItems(data.items);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Studiile biblice nu au putut fi încărcate momentan.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat])),
    [categories]
  );

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    return items.filter((item) => item.categoryId === selectedCategory);
  }, [items, selectedCategory]);

  const activeCategoryMeta =
    selectedCategory === 'all' ? null : categoryMap.get(selectedCategory) ?? null;

  return (
    <div>
      <PageHeader
        kicker="Cuvântul lui Dumnezeu"
        title="Studii Biblice"
        description="Descoperă Biblia prin lecții video, explicații și studii tematice care te ajută să aprofundezi Cuvântul lui Dumnezeu."
        breadcrumbLabel="Studii Biblice"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        {/* Filtre pentru cele 3 categorii tematice */}
        <Reveal>
          <div className="flex flex-col gap-5 border-b border-[#E6E3DC] pb-7 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                <BookOpen className="h-4 w-4" />
                <span>Categorii tematice</span>
              </p>
              <div
                role="tablist"
                aria-label="Filtrează studiile biblice după categorie"
                className="mt-3 flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`min-h-[40px] cursor-pointer rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[#101D35] text-white'
                      : 'border border-[#E6E3DC] bg-white text-[#5B6270] hover:border-[#C8A96B] hover:text-[#101D35]'
                  }`}
                >
                  Toate studiile ({items.length})
                </button>

                {categories.map((category) => {
                  const count = items.filter(
                    (item) => item.categoryId === category.id
                  ).length;
                  const active = selectedCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`min-h-[40px] cursor-pointer rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#101D35] text-white'
                          : 'border border-[#E6E3DC] bg-white text-[#5B6270] hover:border-[#C8A96B] hover:text-[#101D35]'
                      }`}
                    >
                      {category.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            <a
              href="https://bibletalk.tv/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 text-[13.5px] font-semibold text-[#8E6F35] transition-colors hover:text-[#101D35]"
            >
              <span>Sursa principală: BibleTalk.tv</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </Reveal>

        {activeCategoryMeta && (
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-[#5B6270]">
            {activeCategoryMeta.description}
          </p>
        )}

        {/* Playerul se deschide direct DEASUPRA studiilor biblice */}
        <div className="mt-8">
          <BibleStudyInlinePlayer
            study={activeStudy}
            categoryLabel={
              activeStudy
                ? categoryMap.get(activeStudy.categoryId)?.label || 'Studii Biblice'
                : 'Studii Biblice'
            }
            onClose={() => setActiveStudy(null)}
          />
        </div>

        {/* Listă materiale */}
        {loading ? (
          <div className="mt-2 grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="overflow-hidden rounded-lg border border-[#E6E3DC] bg-white"
              >
                <div className="aspect-[16/9] animate-pulse bg-[#EAE6DD]" />
                <div className="space-y-3 p-6">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[#EAE6DD]" />
                  <div className="h-4 w-full animate-pulse rounded bg-[#F1EEE7]" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-[#F1EEE7]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-2 rounded-lg border border-[#E6E3DC] bg-white p-8 text-center">
            <p className="text-[15px] text-[#5B6270]">{error}</p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="mt-2 rounded-lg border border-[#E6E3DC] bg-white p-8 text-center">
            <p className="text-[15px] text-[#5B6270]">
              Nu există încă materiale publicate în această categorie.
            </p>
          </div>
        ) : (
          <div className="mt-2 grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((study, index) => (
              <Reveal key={study.id} delay={(index % 3) * 70} variant="image">
                <BibleStudyCard
                  study={study}
                  categoryLabel={
                    categoryMap.get(study.categoryId)?.label || 'Studii Biblice'
                  }
                  isActive={activeStudy?.id === study.id}
                  onPlay={setActiveStudy}
                />
              </Reveal>
            ))}
          </div>
        )}

        {/* Notă editorială transparentă privind sursa și licența Creative Commons */}
        <Reveal delay={80} className="mt-14">
          <div className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
              <div className="space-y-2 text-[14px] leading-relaxed text-[#5B6270]">
                <p className="font-semibold text-[#101D35]">
                  Sursă, atribuire și respectarea drepturilor de autor
                </p>
                <p>
                  Materialele selectate din această secțiune provin din sursa publică{' '}
                  <a
                    href="https://bibletalk.tv/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                  >
                    BibleTalk.tv
                  </a>{' '}
                  și sunt redate exclusiv din sursa originală, fără descărcare, stocare sau
                  re-găzduire pe serverele Lumina Vie TV. Fiecare studiu este selectat și
                  verificat individual înainte de publicare, sub licența{' '}
                  <a
                    href={DEFAULT_LICENSE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#8E6F35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#101D35]"
                  >
                    Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (CC BY-NC-SA 4.0)
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

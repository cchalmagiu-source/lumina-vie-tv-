import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Link } from '../lib/router';
import {
  BibleStudyCategory,
  BibleStudyItem,
  FALLBACK_BIBLE_STUDY_CATEGORIES,
  fetchPublicBibleStudies,
} from '../services/bibleStudiesApi';
import { BibleStudyCard, BibleStudyInlinePlayer } from './BibleStudyCard';
import { Reveal } from './Reveal';

export function HomeBibleStudiesSection() {
  const [categories, setCategories] = useState<BibleStudyCategory[]>(
    FALLBACK_BIBLE_STUDY_CATEGORIES
  );
  const [featured, setFeatured] = useState<BibleStudyItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeStudy, setActiveStudy] = useState<BibleStudyItem | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchPublicBibleStudies()
      .then((data) => {
        if (!mounted) return;
        setCategories(data.categories);
        setFeatured(data.featured.slice(0, 3));
        setLoaded(true);
      })
      .catch(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const categoryMap = useMemo(
    () => new Map(categories.map((cat) => [cat.id, cat.label])),
    [categories]
  );

  if (!loaded || featured.length === 0) return null;

  return (
    <section
      aria-label="Studii Biblice"
      className="border-y border-[#E6E3DC] bg-white"
    >
      <div className="mx-auto max-w-[1380px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <Reveal className="flex flex-col justify-between gap-6 border-b border-[#E6E3DC] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              <BookOpen className="h-4 w-4" />
              <span>Resurse biblice selectate</span>
            </p>
            <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.6rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Studii Biblice
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Descoperă Biblia prin lecții video, explicații și studii tematice care te
              ajută să aprofundezi Cuvântul lui Dumnezeu.
            </p>
          </div>
          <Link
            to="/studii-biblice"
            className="btn-premium inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md border border-[#101D35] bg-[#101D35] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B2F54]"
          >
            <span>Vezi toate studiile</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        {/* Playerul se deschide direct DEASUPRA studiilor biblice */}
        <div className="mt-8">
          <BibleStudyInlinePlayer
            study={activeStudy}
            categoryLabel={
              activeStudy
                ? categoryMap.get(activeStudy.categoryId) || 'Studii Biblice'
                : 'Studii Biblice'
            }
            onClose={() => setActiveStudy(null)}
          />
        </div>

        <div className="mt-2 grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
          {featured.slice(0, 3).map((study, index) => (
            <Reveal key={study.id} delay={index * 75} variant="image">
              <BibleStudyCard
                study={study}
                categoryLabel={categoryMap.get(study.categoryId) || 'Studii Biblice'}
                isActive={activeStudy?.id === study.id}
                onPlay={setActiveStudy}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

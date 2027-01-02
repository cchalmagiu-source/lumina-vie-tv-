import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Film,
  Globe,
  Lock,
  Play,
  Search,
  ShieldCheck,
  Subtitles,
} from 'lucide-react';
import { Link } from '../lib/router';
import {
  FALLBACK_VIDEO_CATEGORIES,
  fetchPublicVideoLibrary,
  isSafeExternalHttpsUrl,
  PublicVideoLibraryItem,
  VideoCategoryId,
  VideoCategoryMeta,
} from '../services/videoLibraryApi';

type AvailabilityFilter = 'all' | 'approved' | 'external';

const PAGE_SIZE = 12;

export function VideoLibrarySection() {
  const [categories, setCategories] = useState<VideoCategoryMeta[]>(
    FALLBACK_VIDEO_CATEGORIES
  );
  const [approvedItems, setApprovedItems] = useState<PublicVideoLibraryItem[]>([]);
  const [externalResources, setExternalResources] = useState<PublicVideoLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<VideoCategoryId | 'all'>('all');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleApprovedCount, setVisibleApprovedCount] = useState(PAGE_SIZE);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    fetchPublicVideoLibrary()
      .then((data) => {
        if (!active) return;
        setCategories(data.categories);
        setApprovedItems(data.approvedItems);
        setExternalResources(data.externalResources);
      })
      .catch(() => {
        if (!active) return;
        setError('Nu am putut încărca momentan biblioteca video. Încearcă din nou.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setVisibleApprovedCount(PAGE_SIZE);
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategory, availability, searchQuery]);

  const categoryLabelMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.label])),
    [categories]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilters = (item: PublicVideoLibraryItem): boolean => {
    if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.titleRo,
      item.titleOriginal,
      item.descriptionRo,
      item.author,
      item.sourceName,
      item.bibleReference || '',
      categoryLabelMap.get(item.categoryId) || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const filteredApproved = useMemo(
    () =>
      availability === 'external' ? [] : approvedItems.filter(matchesFilters),
    [approvedItems, availability, selectedCategory, normalizedQuery, categoryLabelMap]
  );

  const filteredExternal = useMemo(
    () =>
      availability === 'approved' ? [] : externalResources.filter(matchesFilters),
    [externalResources, availability, selectedCategory, normalizedQuery, categoryLabelMap]
  );

  const visibleApproved = filteredApproved.slice(0, visibleApprovedCount);
  const remainingApproved = Math.max(0, filteredApproved.length - visibleApproved.length);
  const visibleExternal = filteredExternal.slice(0, visibleCount);
  const remainingExternal = Math.max(0, filteredExternal.length - visibleExternal.length);

  const renderCard = (item: PublicVideoLibraryItem) => {
    const isApproved = item.accessTier === 'approved_player' && item.playbackAllowed;
    const imgSrc = failedImages[item.id]
      ? '/src/assets/images/news_bible_study_1798273689700.jpg'
      : item.thumbnailUrl;

    return (
      <article
        key={item.id}
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#E6E3DC] bg-white transition-[border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#D5CCB8] hover:shadow-[0_18px_40px_-28px_rgba(16,29,53,0.32)]"
      >
        <Link
          to={`/emisiuni/biblioteca/${item.slug}`}
          className="relative block aspect-video w-full overflow-hidden bg-[#101D35]"
        >
          <img
            src={imgSrc}
            alt={item.titleRo}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedImages((prev) =>
                prev[item.id] ? prev : { ...prev, [item.id]: true }
              )
            }
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0A1324]/75 via-transparent to-[#0A1324]/18"
          />

          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.04em] uppercase ${
                isApproved
                  ? 'bg-emerald-700/92 text-white'
                  : 'bg-[#101D35]/88 text-[#E5CFA0]'
              }`}
            >
              {isApproved ? (
                <>
                  <Play className="h-2.5 w-2.5 fill-current" />
                  <span>{item.rightsStatusLabel}</span>
                </>
              ) : (
                <>
                  <Lock className="h-2.5 w-2.5" />
                  <span>{item.rightsStatusLabel}</span>
                </>
              )}
            </span>
          </div>

          <span
            aria-hidden="true"
            className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#101D35]/80 text-white backdrop-blur-xs transition-colors group-hover:bg-[#CC6F3E]"
          >
            {isApproved ? (
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-5">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            {categoryLabelMap.get(item.categoryId) || 'Bibliotecă video'}
          </p>

          <Link to={`/emisiuni/biblioteca/${item.slug}`} className="mt-1.5">
            <h3 className="font-serif text-[18px] font-medium leading-[1.3] text-[#101D35] transition-colors group-hover:text-[#CC6F3E]">
              {item.titleRo}
            </h3>
          </Link>

          {item.titleOriginal !== item.titleRo && (
            <p className="mt-0.5 text-[12px] text-[#5B6270]/85 italic">
              {item.titleOriginal}
            </p>
          )}

          <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-[1.6] text-[#5B6270]">
            {item.descriptionRo}
          </p>

          <dl className="mt-4 space-y-1.5 border-t border-[#E6E3DC]/80 pt-3 text-[12px] text-[#5B6270]">
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8E6F35]" />
              <dd className="min-w-0 truncate">{item.durationLabel}</dd>
            </div>
            <div className="flex items-start gap-2">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8E6F35]" />
              <dd className="min-w-0 truncate">{item.language}</dd>
            </div>
            <div className="flex items-start gap-2">
              <Subtitles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8E6F35]" />
              <dd className="min-w-0 truncate">{item.subtitleInfo}</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
            <Link
              to={`/emisiuni/biblioteca/${item.slug}`}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#101D35] transition-colors hover:text-[#CC6F3E]"
            >
              <span>{isApproved ? 'Vizionează episodul' : 'Vezi detalii & licență'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {item.externalLinkAllowed && isSafeExternalHttpsUrl(item.officialUrl) && (
              <a
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#8E6F35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#101D35]"
              >
                <span>{isApproved ? 'YouTube oficial' : 'Sursă video oficială'}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="biblioteca-video"
      aria-label="Biblioteca video creștină"
      className="scroll-mt-[72px] border-t border-[#E6E3DC] bg-[#F4F2EC]/70 py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* Antet secțiune */}
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.12em] text-[#8E6F35] uppercase">
              <Film className="h-3.5 w-3.5" />
              <span>Bibliotecă video cu verificare a drepturilor</span>
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.75rem,3vw,2.45rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Biblioteca video creștină
            </h2>
            <p className="mt-3 text-[15px] leading-[1.7] text-[#5B6270]">
              Explorează seria video oficială Open Bible Stories (50 de episoade redabile
              prin playerul oficial unfoldingWord, CC BY-SA 4.0) și categoriile tematice
              Lumina Vie TV. Materialele neverificate rămân blocate până la confirmarea
              drepturilor de difuzare.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#5B6270]">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 py-2 font-medium text-[#101D35]">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>{approvedItems.length} disponibile în player</span>
            </span>
            {externalResources.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 py-2 font-medium text-[#5B6270]">
                <Lock className="h-3.5 w-3.5 text-[#8E6F35]" />
                <span>{externalResources.length} surse externe în verificare</span>
              </span>
            )}
          </div>
        </div>

        {/* Filtre: Căutare + Disponibilitate + 5 categorii */}
        <div className="mt-8 space-y-4 rounded-lg border border-[#E6E3DC] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5B6270]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Caută după titlu, referință biblică, autor sau sursă..."
                aria-label="Caută în biblioteca video"
                className="min-h-[44px] w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] py-2 pr-4 pl-10 text-[14px] text-[#101D35] placeholder:text-[#5B6270]/75 focus:border-[#101D35] focus:bg-white focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="Filtrare disponibilitate"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'all', label: 'Toate' },
                  { id: 'approved', label: 'În player' },
                  { id: 'external', label: 'Surse oficiale externe' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailability(opt.id)}
                  className={`min-h-[40px] cursor-pointer rounded-md px-3.5 text-[13px] font-semibold transition-colors ${
                    availability === opt.id
                      ? 'bg-[#101D35] text-white'
                      : 'border border-[#E6E3DC] bg-[#FAFAF8] text-[#5B6270] hover:border-[#101D35]/40 hover:text-[#101D35]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Categorii bibliotecă video"
            className="flex flex-wrap gap-2 border-t border-[#E6E3DC]/80 pt-3.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[38px] cursor-pointer rounded-md px-3.5 text-[12.5px] font-semibold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#CC6F3E] text-white'
                  : 'border border-[#E6E3DC] bg-[#FAFAF8] text-[#5B6270] hover:text-[#101D35]'
              }`}
            >
              Toate categoriile
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[38px] cursor-pointer rounded-md px-3.5 text-[12.5px] font-semibold transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#CC6F3E] text-white'
                    : 'border border-[#E6E3DC] bg-[#FAFAF8] text-[#5B6270] hover:text-[#101D35]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conținut */}
        {loading ? (
          <div className="mt-8 rounded-lg border border-[#E6E3DC] bg-white p-10 text-center text-[15px] text-[#5B6270]">
            Se încarcă biblioteca video...
          </div>
        ) : error ? (
          <div className="mt-8 rounded-lg border border-amber-200 bg-amber-50 p-6 text-center text-[14.5px] text-amber-900">
            {error}
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {/* 1. Materiale aprobate pentru redare în playerul propriu */}
            {availability !== 'external' && (
              <div>
                <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="font-serif text-[22px] font-medium text-[#101D35]">
                      Disponibile în playerul Lumina Vie TV
                    </h3>
                    <p className="mt-1 text-[13.5px] text-[#5B6270]">
                      Redare directă prin playerul oficial unfoldingWord (CC BY-SA 4.0 ·
                      ilustrații © Sweet Publishing, CC BY-SA 3.0) în limba engleză.
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] font-medium text-[#5B6270]">
                    {filteredApproved.length}{' '}
                    {filteredApproved.length === 1 ? 'episod video' : 'episoade video'}
                  </span>
                </div>

                {filteredApproved.length > 0 ? (
                  <>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {visibleApproved.map(renderCard)}
                    </div>
                    {remainingApproved > 0 && (
                      <div className="mt-8 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleApprovedCount((prev) => prev + PAGE_SIZE)
                          }
                          className="btn-premium inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-[#101D35] bg-white px-6 text-[13.5px] font-semibold text-[#101D35] hover:bg-[#101D35] hover:text-white"
                        >
                          Afișează încă {Math.min(PAGE_SIZE, remainingApproved)} din{' '}
                          {remainingApproved} episoade rămase
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-lg border border-[#E6E3DC] bg-white p-6 text-[14.5px] leading-relaxed text-[#5B6270]">
                    <p className="font-semibold text-[#101D35]">
                      Niciun titlu aprobat pentru redare în această categorie momentan.
                    </p>
                    <p className="mt-1.5">
                      Materialele intră în player numai după verificarea drepturilor de
                      difuzare. Până atunci, poți urmări seria video{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('povestiri-biblice-si-animatii');
                          setAvailability('approved');
                        }}
                        className="cursor-pointer font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                      >
                        Open Bible Stories (50 episoade)
                      </button>
                      , emisiunile din{' '}
                      <Link
                        to="/emisiuni/de-vorba-cu-iisus"
                        className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                      >
                        „De vorbă cu Iisus”
                      </Link>{' '}
                      și lecțiile din{' '}
                      <Link
                        to="/studii-biblice"
                        className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                      >
                        Studii Biblice
                      </Link>
                      .
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 2. Surse externe oficiale (STRICT separate de playerul propriu) */}
            {availability !== 'approved' && filteredExternal.length > 0 && (
              <div className="border-t border-[#E6E3DC] pt-10">
                <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="font-serif text-[22px] font-medium text-[#101D35]">
                      Surse oficiale externe (în pregătire · fără redare în player)
                    </h3>
                    <p className="mt-1 text-[13.5px] text-[#5B6270]">
                      Catalogul oficial Open Bible Stories (50 de povestiri biblice, CC BY-SA 4.0 ·
                      ilustrații © Sweet Publishing). Clipurile sursă necesită asamblare, narare și
                      aprobare înainte de difuzare.
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] font-medium text-[#5B6270]">
                    {filteredExternal.length} înregistrări oficiale
                  </span>
                </div>

                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {visibleExternal.map(renderCard)}
                </div>

                {remainingExternal > 0 && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                      className="btn-premium inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-[#101D35] bg-white px-6 text-[13.5px] font-semibold text-[#101D35] hover:bg-[#101D35] hover:text-white"
                    >
                      Afișează încă {Math.min(PAGE_SIZE, remainingExternal)} din{' '}
                      {remainingExternal} rămase
                    </button>
                  </div>
                )}
              </div>
            )}

            {filteredApproved.length === 0 && filteredExternal.length === 0 && (
              <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 text-center text-[14.5px] text-[#5B6270]">
                Nu au fost găsite materiale pentru căutarea și filtrele selectate.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

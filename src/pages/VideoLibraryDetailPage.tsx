import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  ExternalLink,
  Globe,
  ShieldCheck,
  Subtitles,
} from 'lucide-react';
import { CloudVideoPlayer } from '../components/CloudVideoPlayer';
import { PageHeader } from '../components/PageHeader';
import { ShareBar } from '../components/SocialShare';
import { Link, usePageSeo } from '../lib/router';
import {
  FALLBACK_VIDEO_CATEGORIES,
  fetchPublicVideoLibraryItem,
  isSafeExternalHttpsUrl,
  PublicVideoLibraryItem,
} from '../services/videoLibraryApi';

interface VideoLibraryDetailPageProps {
  slug: string;
}

export function VideoLibraryDetailPage({ slug }: VideoLibraryDetailPageProps) {
  const [item, setItem] = useState<PublicVideoLibraryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  usePageSeo(
    item ? `${item.titleRo} – Biblioteca Video` : 'Material video',
    item
      ? item.descriptionRo
      : 'Biblioteca video creștină Lumina Vie TV cu verificarea drepturilor de autor.',
    `/emisiuni/biblioteca/${slug}`
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setImgFailed(false);
    fetchPublicVideoLibraryItem(slug)
      .then((result) => {
        if (!active) return;
        if (!result) setNotFound(true);
        else setItem(result);
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="mx-auto max-w-[1320px] px-5 py-24 text-center text-[15px] text-[#5B6270] sm:px-8">
        Se încarcă detaliile materialului video...
      </section>
    );
  }

  if (notFound || !item) {
    return (
      <section className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
        <h1 className="font-serif text-[32px] font-medium text-[#101D35]">
          Materialul nu este disponibil public
        </h1>
        <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#5B6270]">
          Această înregistrare nu există sau se află încă în verificare administrativă.
          Materialele neverificate nu pot fi difuzate sau redate public pe Lumina Vie TV.
        </p>
        <Link
          to="/emisiuni"
          className="mt-8 inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1A2D4E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Înapoi la Emisiuni și Bibliotecă</span>
        </Link>
      </section>
    );
  }

  const categoryLabel =
    FALLBACK_VIDEO_CATEGORIES.find((c) => c.id === item.categoryId)?.label ||
    'Bibliotecă video';

  return (
    <div>
      <PageHeader
        kicker={categoryLabel}
        title={item.titleRo}
        description={
          item.titleOriginal !== item.titleRo
            ? `Titlu oficial: ${item.titleOriginal}`
            : item.descriptionRo
        }
        breadcrumbLabel={item.titleRo}
        parentBreadcrumb={{ label: 'Emisiuni', path: '/emisiuni' }}
      />

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Player sau blocaj legal */}
          <div className="space-y-6 lg:col-span-8">
            <CloudVideoPlayer item={item} />

            {/* Previzualizare imagine autorizată pentru resursele externe */}
            {!item.playbackAllowed && (
              <div className="overflow-hidden rounded-lg border border-[#E6E3DC] bg-white">
                <img
                  src={
                    imgFailed
                      ? '/src/assets/images/news_bible_study_1798273689700.jpg'
                      : item.thumbnailUrl
                  }
                  alt={item.titleRo}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="aspect-video w-full object-cover"
                />
                {item.thumbnailAttribution && (
                  <p className="border-t border-[#E6E3DC] px-4 py-2 text-[12px] text-[#5B6270]">
                    Imagine: {item.thumbnailAttribution}
                  </p>
                )}
              </div>
            )}

            <div className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-7">
              <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
                Descriere
              </h2>
              <p className="mt-3 text-[15.5px] leading-[1.75] text-[#2C323B]">
                {item.descriptionRo}
              </p>

              {item.sourcePackageNote && (
                <div className="mt-5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-4 text-[13.5px] leading-relaxed text-[#5B6270]">
                  <strong className="font-semibold text-[#101D35]">
                    Notă sursă și pregătire cloud:
                  </strong>{' '}
                  {item.sourcePackageNote}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#D5CCB8] bg-[#FAFAF8] p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
                <div className="space-y-2 text-[13.5px] leading-relaxed text-[#2C323B]">
                  <p className="font-semibold text-[#101D35]">
                    Atribuire și condiții de licență ({item.licenseName})
                  </p>
                  <p>{item.attributionNotice}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                    {isSafeExternalHttpsUrl(item.licenseUrl) && (
                      <a
                        href={item.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                      >
                        <span>Vezi licența oficială</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {item.externalLinkAllowed &&
                      isSafeExternalHttpsUrl(item.officialUrl) && (
                        <a
                          href={item.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#8E6F35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#101D35]"
                        >
                          <span>
                            {item.playbackMode === 'official_embed'
                              ? 'Urmărește videoclipul oficial (YouTube)'
                              : 'Deschide sursa oficială'}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fișă tehnică și drepturi */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-lg border border-[#E6E3DC] bg-white p-6">
              <h2 className="font-serif text-[20px] font-medium text-[#101D35]">
                Informații material
              </h2>
              <dl className="mt-4 divide-y divide-[#E6E3DC] text-[13.5px]">
                <div className="py-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Status drepturi
                  </dt>
                  <dd className="mt-1 font-semibold text-[#101D35]">
                    {item.rightsStatusLabel}
                  </dd>
                </div>
                <div className="py-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Sursă / Autor
                  </dt>
                  <dd className="mt-1 text-[#2C323B]">
                    {item.sourceName} — {item.author}
                  </dd>
                </div>
                {item.bibleReference && (
                  <div className="flex items-start gap-2 py-3">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                    <div>
                      <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                        Referință biblică
                      </dt>
                      <dd className="mt-0.5 text-[#2C323B]">{item.bibleReference}</dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2 py-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                  <div>
                    <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                      Durată / Format sursă
                    </dt>
                    <dd className="mt-0.5 text-[#2C323B]">{item.durationLabel}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2 py-3">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                  <div>
                    <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                      Limbă
                    </dt>
                    <dd className="mt-0.5 text-[#2C323B]">{item.language}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2 py-3">
                  <Subtitles className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
                  <div>
                    <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                      Subtitrare
                    </dt>
                    <dd className="mt-0.5 text-[#2C323B]">{item.subtitleInfo}</dd>
                  </div>
                </div>
                <div className="py-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Teritorii
                  </dt>
                  <dd className="mt-1 text-[#2C323B]">{item.territories}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Traducere / dublaj
                  </dt>
                  <dd className="mt-1 text-[#2C323B]">
                    {item.translationDubbingAllowed
                      ? 'Permis (cu respectarea licenței și atribuirii)'
                      : 'Necesită acord scris'}
                  </dd>
                </div>
              </dl>

              <Link
                to="/emisiuni"
                className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 text-[13.5px] font-semibold text-[#101D35] transition-colors hover:border-[#101D35]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Înapoi la bibliotecă</span>
              </Link>
            </div>

            <ShareBar
              title={`${item.titleRo} – Lumina Vie TV`}
              description={item.descriptionRo}
              canonicalPath={`/emisiuni/biblioteca/${item.slug}`}
              heading="Distribuie această pagină"
            />
          </aside>
        </div>
      </section>
    </div>
  );
}

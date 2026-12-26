import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_BANNERS } from '../data/siteData';
import { Link } from '../lib/router';

const ROTATE_INTERVAL_MS = 5000;

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const imageLayerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const count = HERO_BANNERS.length;
  const activeBanner = HERO_BANNERS[activeIndex] ?? HERO_BANNERS[0];

  const goTo = useCallback(
    (nextIndex: number) => {
      const normalized = ((nextIndex % count) + count) % count;
      setActiveIndex(normalized);
      setProgressKey((prev) => prev + 1);
    },
    [count]
  );

  const handleNext = useCallback(() => {
    goTo(activeIndex + 1);
  }, [activeIndex, goTo]);

  const handlePrev = useCallback(() => {
    goTo(activeIndex - 1);
  }, [activeIndex, goTo]);

  // Schimbare automată a bannerelor la fiecare 5 secunde
  useEffect(() => {
    if (isPaused || count <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
      setProgressKey((prev) => prev + 1);
    }, ROTATE_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPaused, count, progressKey]);

  // Parallax discret la scroll pentru stratul de imagini
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const layer = imageLayerRef.current;
      if (!layer) return;
      const offset = Math.min(window.scrollY, 760);
      layer.style.transform = `translate3d(0, ${(offset * 0.14).toFixed(1)}px, 0) scale(1.045)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 48) {
      if (delta < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  const scrollToPlayer = () => {
    const target = document.getElementById('home-player');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-roledescription="carusel"
      aria-label="Bannere Lumina care aduce speranță"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex min-h-[460px] h-[58svh] max-h-[620px] w-full items-center justify-center overflow-hidden bg-[#1D1814] sm:min-h-[520px] sm:h-[62svh]"
    >
      {/* Imagini suprapuse cu crossfade lin la fiecare 5 secunde */}
      <div
        ref={imageLayerRef}
        className="absolute inset-0 overflow-hidden will-change-transform"
        style={{ transform: 'translate3d(0, 0, 0) scale(1.045)' }}
      >
        {HERO_BANNERS.map((banner, index) => {
          const isCurrent = index === activeIndex;
          return (
            <img
              key={banner.id}
              src={banner.image}
              alt={isCurrent ? banner.imageAlt : ''}
              aria-hidden={!isCurrent}
              decoding="async"
              loading={index === 0 ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                banner.objectPosition || 'object-center'
              } ${isCurrent ? 'opacity-100' : 'opacity-0'}`}
            />
          );
        })}

        {/* Scrim cald subtil pentru lizibilitate clară pe toate fotografiile */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#16120E]/34 via-[#16120E]/48 to-[#16120E]/74"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 72% 58% at 50% 48%, rgba(20, 15, 11, 0.56) 0%, rgba(20, 15, 11, 0.18) 72%, rgba(20, 15, 11, 0.1) 100%)',
          }}
        />
      </div>

      {/* Săgeți discrete stânga/dreapta pe ecrane medii și mari */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Bannerul anterior"
        className="absolute top-1/2 left-3 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-black/22 text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] sm:left-5 sm:inline-flex"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={handleNext}
        aria-label="Bannerul următor"
        className="absolute top-1/2 right-3 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-black/22 text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] sm:right-5 sm:inline-flex"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Compoziție centrală */}
      <div
        key={activeBanner.id}
        className="relative z-10 mx-auto flex w-full max-w-[920px] flex-col items-center px-5 pt-10 pb-20 text-center sm:px-14 sm:pt-12 sm:pb-20"
      >
        <h1 className="hero-rise max-w-4xl font-serif text-[clamp(2rem,4.9vw,3.9rem)] font-medium leading-[1.1] tracking-[-0.02em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.38)]">
          {activeBanner.title}
        </h1>

        <p
          className="hero-rise mt-4 font-serif text-[clamp(1rem,1.7vw,1.3rem)] font-normal leading-snug text-white/95 drop-shadow-[0_1px_10px_rgba(0,0,0,0.42)]"
          style={{ animationDelay: '70ms' }}
        >
          {activeBanner.subtitle}
        </p>

        <p
          className="hero-rise mt-3 max-w-xl text-[14.5px] leading-[1.65] text-white/88 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)] sm:text-[15.5px]"
          style={{ animationDelay: '130ms' }}
        >
          {activeBanner.description}
        </p>

        <div
          className="hero-rise mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:gap-4"
          style={{ animationDelay: '190ms' }}
        >
          <Link
            to={activeBanner.primaryCtaTo}
            className="btn-premium inline-flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#CC6F3E] px-6 py-2.5 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-[#B85F31] hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap sm:w-auto"
          >
            {activeBanner.primaryCtaLabel}
          </Link>

          <Link
            to={activeBanner.secondaryCtaTo}
            className="btn-premium inline-flex min-h-[46px] w-full items-center justify-center rounded-md border border-white/60 bg-black/18 px-6 py-2.5 text-[15px] font-medium text-white backdrop-blur-[3px] hover:border-white hover:bg-white/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap sm:w-auto"
          >
            {activeBanner.secondaryCtaLabel}
          </Link>
        </div>
      </div>

      {/* Indicatori de progres + salt direct la playerul de dedesubt */}
      <div className="absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8">
        <div
          className="flex items-center gap-2"
          role="tablist"
          aria-label="Selectează bannerul"
        >
          {HERO_BANNERS.map((banner, index) => {
            const isCurrent = index === activeIndex;
            return (
              <button
                key={banner.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Banner ${index + 1}: ${banner.title}`}
                onClick={() => goTo(index)}
                className="group relative flex h-6 items-center py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B]"
              >
                <span
                  className={`relative block h-[3px] overflow-hidden rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'w-10 bg-white/35 sm:w-12'
                      : 'w-5 bg-white/40 group-hover:bg-white/70 sm:w-6'
                  }`}
                >
                  {isCurrent && (
                    <span
                      key={`${banner.id}-${progressKey}`}
                      className="hero-banner-progress block h-full w-full origin-left bg-[#C8A96B]"
                      style={{
                        animationDuration: `${ROTATE_INTERVAL_MS}ms`,
                        animationPlayState: isPaused ? 'paused' : 'running',
                      }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={scrollToPlayer}
          aria-label="Coboară la playerul video"
          className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-white/88 uppercase transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="hidden sm:inline">Player video</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-black/20 backdrop-blur-[2px]">
            <ArrowDown className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>
    </section>
  );
}

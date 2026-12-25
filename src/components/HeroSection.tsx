import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import { HERO_IMAGE } from '../data/siteData';
import { Link } from '../lib/router';

export function HeroSection() {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const img = imageRef.current;
      if (!img) return;
      const offset = Math.min(window.scrollY, 900);
      img.style.transform = `translate3d(0, ${(offset * 0.14).toFixed(1)}px, 0) scale(1.045)`;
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

  const scrollToContent = () => {
    const target = document.getElementById('live-notice');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative flex min-h-[calc(100svh-68px)] max-h-[840px] w-full items-center justify-center overflow-hidden bg-[#1D1814]">
      {/* Fotografie full-bleed la apus cu parallax discret la scroll */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          ref={imageRef}
          src={HERO_IMAGE.src}
          alt={HERO_IMAGE.alt}
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center will-change-transform"
          style={{ transform: 'translate3d(0, 0, 0) scale(1.045)' }}
        />
        {/* Scrim cald subtil pentru lizibilitate fără a întuneca lumina aurie */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#16120E]/28 via-[#16120E]/44 to-[#16120E]/68"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 55% at 50% 48%, rgba(20, 15, 11, 0.52) 0%, rgba(20, 15, 11, 0.16) 72%, rgba(20, 15, 11, 0.08) 100%)',
          }}
        />
      </div>

      {/* Compoziție centrală cu intrare progresivă naturală */}
      <div className="relative z-10 mx-auto flex w-full max-w-[940px] flex-col items-center px-4 py-14 text-center sm:px-8 sm:py-20">
        <h1 className="hero-rise max-w-4xl font-serif text-[clamp(2.15rem,5.4vw,4.35rem)] font-medium leading-[1.09] tracking-[-0.02em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.38)]">
          Lumina care aduce speranță în fiecare casă.
        </h1>

        <p
          className="hero-rise mt-5 font-serif text-[clamp(1.05rem,1.8vw,1.38rem)] font-normal leading-snug text-white/95 drop-shadow-[0_1px_10px_rgba(0,0,0,0.42)]"
          style={{ animationDelay: '90ms' }}
        >
          O televiziune creștină nondenominațională, pentru toți oamenii
        </p>

        <p
          className="hero-rise mt-4 max-w-xl text-[15px] leading-[1.7] text-white/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)] sm:text-[16px]"
          style={{ animationDelay: '160ms' }}
        >
          Evanghelia Domnului Isus Hristos, transmisă cu adevăr, dragoste și credință.
        </p>

        {/* Cele două butoane centrale */}
        <div
          className="hero-rise mt-9 flex w-full flex-col items-center justify-center gap-3.5 sm:w-auto sm:flex-row sm:gap-4"
          style={{ animationDelay: '230ms' }}
        >
          <Link
            to="/tv-live"
            className="btn-premium inline-flex min-h-[48px] w-full items-center justify-center rounded-md bg-[#CC6F3E] px-7 py-3 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-[#B85F31] hover:shadow-[0_12px_30px_rgba(0,0,0,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap sm:w-auto"
          >
            Urmărește TV Live
          </Link>

          <Link
            to="/doneaza"
            className="btn-premium inline-flex min-h-[48px] w-full items-center justify-center rounded-md border border-white/60 bg-black/15 px-7 py-3 text-[15px] font-medium text-white backdrop-blur-[3px] hover:border-white hover:bg-white/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] whitespace-nowrap sm:w-auto"
          >
            Susține misiunea
          </Link>
        </div>

        {/* Indicator discret de scroll */}
        <button
          type="button"
          onClick={scrollToContent}
          aria-label="Descoperă mai mult"
          className="hero-rise group mt-12 inline-flex flex-col items-center gap-2.5 text-white/88 transition-colors duration-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:mt-16"
          style={{ animationDelay: '320ms' }}
        >
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            Descoperă mai mult
          </span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/55 bg-black/15 backdrop-blur-[2px] transition-[transform,border-color,background-color] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-1 group-hover:border-white group-hover:bg-white/15">
            <ArrowDown className="h-4 w-4" />
          </span>
        </button>
      </div>
    </section>
  );
}

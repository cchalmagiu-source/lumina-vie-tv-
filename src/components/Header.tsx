import { useEffect, useState } from 'react';
import { HeartHandshake, Menu, X } from 'lucide-react';
import { NAV_LINKS, ORGANIZATION } from '../data/siteData';
import { Link, useRouter } from '../lib/router';
import { Logo } from './Logo';

export function Header() {
  const { path } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isActive = (linkPath: string) => {
    if (linkPath === '/') return path === '/';
    return path === linkPath || path.startsWith(`${linkPath}/`);
  };

  const isDonateActive = isActive('/doneaza');

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled || mobileOpen
          ? 'border-b border-[#E6E3DC] bg-[#FAFAF8]/96 shadow-[0_6px_24px_-18px_rgba(16,29,53,0.22)] backdrop-blur-md'
          : 'border-b border-[#E6E3DC]/70 bg-[#FAFAF8]/92 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1380px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:gap-4 lg:px-6 xl:gap-6 xl:px-8">
        {/* Logo + Buton fixat „Susține și tu · Donează” imediat lângă Logo */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3.5 lg:gap-3 xl:gap-4">
          <Link
            to="/"
            aria-label={`${ORGANIZATION.brandName} – Acasă`}
            className="shrink-0 rounded-sm transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96B]"
          >
            <Logo />
          </Link>

          <Link
            to="/doneaza"
            aria-label="Susține și tu – Donează pentru Lumina Vie TV"
            className={`btn-premium inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#CC6F3E] px-2.5 py-1.5 text-white shadow-[0_4px_14px_-6px_rgba(204,111,62,0.7)] transition-all hover:bg-[#B85F31] hover:shadow-[0_6px_18px_-6px_rgba(204,111,62,0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] sm:min-h-[39px] sm:px-3.5 sm:py-2 lg:px-3 xl:px-4 ${
              isDonateActive ? 'ring-2 ring-[#C8A96B]/80 ring-offset-1 ring-offset-[#FAFAF8]' : ''
            }`}
          >
            <HeartHandshake className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="flex flex-col leading-none sm:hidden">
              <span className="text-[9.5px] font-medium tracking-[0.01em] text-white/92">
                Susține și tu
              </span>
              <span className="mt-0.5 text-[12px] font-bold">Donează</span>
            </span>
            <span className="hidden whitespace-nowrap text-[12.5px] font-semibold tracking-[-0.005em] sm:inline lg:text-[12px] xl:text-[13.5px]">
              Susține și tu · Donează
            </span>
          </Link>
        </div>

        {/* Navigare desktop */}
        <nav
          aria-label="Navigare principală"
          className="hidden items-center gap-2.5 lg:flex xl:gap-4"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`group/nav relative whitespace-nowrap shrink-0 py-1.5 text-[12.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96B] xl:text-[13.5px] ${
                  active ? 'text-[#101D35]' : 'text-[#5B6270] hover:text-[#101D35]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[1px] h-[1.5px] origin-left bg-[#C8A96B] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover/nav:scale-x-100'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Meniu mobil */}
        <div className="flex shrink-0 items-center lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Închide meniul' : 'Deschide meniul'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#101D35] transition-[background-color,transform] duration-200 hover:bg-[#F2F0EA] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#C8A96B] sm:h-11 sm:w-11"
          >
            <span className="relative h-5 w-5">
              <Menu
                className={`absolute inset-0 h-5 w-5 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? 'rotate-90 scale-75 opacity-0' : 'rotate-0 scale-100 opacity-100'
                }`}
              />
              <X
                className={`absolute inset-0 h-5 w-5 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-75 opacity-0'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Meniu mobil cu deschidere/închidere fluidă */}
      <div
        id="mobile-navigation"
        aria-hidden={!mobileOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
          mobileOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden border-t border-[#E6E3DC] bg-[#FAFAF8]">
          <nav
            aria-label="Navigare mobilă"
            className="mx-auto flex max-w-[1380px] flex-col px-4 py-4 sm:px-6"
          >
            {NAV_LINKS.map((link, index) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={() => setMobileOpen(false)}
                  style={{
                    transitionDelay: mobileOpen ? `${index * 28}ms` : '0ms',
                  }}
                  className={`flex min-h-[48px] items-center justify-between border-b border-[#E6E3DC]/70 text-[16px] font-medium transition-[color,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    mobileOpen ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
                  } ${active ? 'text-[#101D35]' : 'text-[#5B6270] hover:text-[#101D35]'}`}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#CC6F3E]" aria-hidden="true" />
                  )}
                </Link>
              );
            })}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/doneaza"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="btn-premium inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#CC6F3E] px-6 text-[15px] font-semibold text-white hover:bg-[#B85F31]"
              >
                Donează
              </Link>
              <Link
                to="/contact"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="btn-premium inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#E6E3DC] bg-white px-6 text-[15px] font-medium text-[#101D35] hover:bg-[#F2F0EA]"
              >
                Contact
              </Link>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

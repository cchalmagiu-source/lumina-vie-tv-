import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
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

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled || mobileOpen
          ? 'border-b border-[#E6E3DC] bg-[#FAFAF8]/96 shadow-[0_6px_24px_-18px_rgba(16,29,53,0.22)] backdrop-blur-md'
          : 'border-b border-[#E6E3DC]/70 bg-[#FAFAF8]/92 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Logo stânga */}
        <Link
          to="/"
          aria-label={`${ORGANIZATION.brandName} – Acasă`}
          className="rounded-sm transition-opacity duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96B]"
        >
          <Logo />
        </Link>

        {/* Navigare desktop */}
        <nav
          aria-label="Navigare principală"
          className="hidden items-center gap-3 lg:flex xl:gap-5"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`group/nav relative whitespace-nowrap shrink-0 py-1.5 text-[13.5px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96B] xl:text-[14px] ${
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

        {/* Acțiune principală și meniu mobil */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <Link
            to="/doneaza"
            className="btn-premium hidden items-center justify-center whitespace-nowrap shrink-0 rounded-md bg-[#CC6F3E] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#B85F31] hover:shadow-[0_6px_18px_-8px_rgba(204,111,62,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B] sm:inline-flex"
          >
            Donează
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Închide meniul' : 'Deschide meniul'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#101D35] transition-[background-color,transform] duration-200 hover:bg-[#F2F0EA] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#C8A96B] lg:hidden"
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

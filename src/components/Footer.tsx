import { Mail, MessageCircle, Phone } from 'lucide-react';
import { ORGANIZATION } from '../data/siteData';
import { Link } from '../lib/router';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

const FOOTER_QUICK_LINKS = [
  { label: 'TV Live', path: '/tv-live' },
  { label: 'Emisiuni', path: '/emisiuni' },
  { label: 'Studii Biblice', path: '/studii-biblice' },
  { label: 'Rugăciune și Mărturii', path: '/rugaciune-si-marturii' },
  { label: 'Știri', path: '/stiri' },
  { label: 'Program TV', path: '/program-tv' },
  { label: 'Aplicația Android', path: '/aplicatie' },
  { label: 'Despre noi', path: '/despre-noi' },
  { label: 'Implică-te', path: '/implica-te' },
  { label: 'Donează', path: '/doneaza' },
];

export function Footer() {
  return (
    <footer className="bg-[#101D35] text-white">
      <div className="mx-auto max-w-[1380px] px-4 pb-12 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid gap-12 border-b border-white/12 pb-14 md:grid-cols-2 lg:grid-cols-12">
          {/* Coloana 1: Identitate */}
          <div className="lg:col-span-5">
            <Link to="/" className="inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A96B]">
              <Logo variant="light" />
            </Link>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/75">
              Evanghelia Domnului Isus Hristos, transmisă cu adevăr, dragoste și credință.
              {` ${ORGANIZATION.tagline}`}
            </p>
            <p className="mt-5 text-[13px] text-white/60">
              {ORGANIZATION.legalName} · CUI {ORGANIZATION.cui}
            </p>
            <p className="mt-1.5 text-[13px] text-white/60">
              {ORGANIZATION.address}
            </p>
          </div>

          {/* Coloana 2: Navigare rapidă */}
          <div className="lg:col-span-3">
            <h2 className="text-[13px] font-semibold tracking-[0.08em] text-[#C8A96B] uppercase">
              Navigare rapidă
            </h2>
            <ul className="mt-5 space-y-3">
              {FOOTER_QUICK_LINKS.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-[14px] text-white/78 transition-colors duration-150 hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coloana 3: Date de contact */}
          <div className="lg:col-span-4">
            <h2 className="text-[13px] font-semibold tracking-[0.08em] text-[#C8A96B] uppercase">
              Contact
            </h2>
            <ul className="mt-5 space-y-3.5 text-[14px] text-white/80">
              <li>
                <a
                  href={`mailto:${ORGANIZATION.email}`}
                  className="inline-flex items-center gap-2.5 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 text-[#C8A96B] shrink-0" />
                  <span>{ORGANIZATION.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={ORGANIZATION.phoneHref}
                  className="inline-flex items-center gap-2.5 tabular-nums transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 text-[#C8A96B] shrink-0" />
                  <span>{ORGANIZATION.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={ORGANIZATION.whatsappMessageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 tabular-nums transition-colors hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-[#C8A96B] shrink-0" />
                  <span>Scrie mesaj pe WhatsApp ({ORGANIZATION.whatsappDisplay})</span>
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <p className="text-[12px] font-semibold tracking-[0.08em] text-[#C8A96B] uppercase">
                Urmărește-ne
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <a
                  href={ORGANIZATION.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube Lumina Vie TV"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-white/18 bg-white/6 px-3.5 text-[13px] font-medium text-white/90 transition-colors hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current shrink-0" aria-hidden="true">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                  </svg>
                  <span>YouTube</span>
                </a>
                <a
                  href={ORGANIZATION.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook Lumina Vie TV"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-white/18 bg-white/6 px-3.5 text-[13px] font-medium text-white/90 transition-colors hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current shrink-0" aria-hidden="true">
                    <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                  </svg>
                  <span>Facebook</span>
                </a>
                <a
                  href={ORGANIZATION.whatsappMessageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Scrie mesaj direct pe WhatsApp"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#1F8A4C]/70 bg-[#1F8A4C]/22 px-3.5 text-[13px] font-medium text-white transition-colors hover:border-[#1F8A4C] hover:bg-[#1F8A4C]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/contact"
                className="inline-flex items-center border-b border-[#C8A96B]/60 pb-0.5 text-[14px] font-medium text-[#C8A96B] transition-colors hover:border-[#C8A96B] hover:text-white"
              >
                Trimite un mesaj echipei
              </Link>
              <PWAInstallButton />
            </div>
          </div>
        </div>

        {/* Subsol legal */}
        <div className="flex flex-col gap-5 pt-8 text-[13px] text-white/65 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5">
            <p className="text-white/82">{ORGANIZATION.tagline}</p>
            <p>{ORGANIZATION.copyright}</p>
            <p className="text-[12px] tracking-[0.04em] text-white/55">
              Plăți securizate online prin <span className="text-white/75">Stripe</span> ·{' '}
              <span className="text-white/75">Visa</span> ·{' '}
              <span className="text-white/75">Mastercard</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              to="/legal"
              className="font-medium text-white/85 transition-colors hover:text-white"
            >
              Legal &amp; GDPR
            </Link>
            <Link
              to="/politica-de-confidentialitate"
              className="transition-colors hover:text-white"
            >
              Politica de confidențialitate
            </Link>
            <Link
              to="/termeni-si-conditii"
              className="transition-colors hover:text-white"
            >
              Termeni și condiții
            </Link>
            <a
              href="https://anpc.ro/ce-este-sal/"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              ANPC – SAL
            </a>
            <a
              href="https://ec.europa.eu/consumers/odr"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              SOL
            </a>
            <Link
              to="/admin"
              className="text-white/55 transition-colors hover:text-white"
            >
              Administrare
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

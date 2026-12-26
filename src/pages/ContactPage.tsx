import { Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '../components/ContactForm';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { ORGANIZATION } from '../data/siteData';
import { usePageSeo } from '../lib/router';

export function ContactPage() {
  usePageSeo(
    'Contact',
    'Datele oficiale de contact Lumina Vie TV și Asociația Centru Creștin Hălmagiu: email, telefon, WhatsApp și formular de contact.',
    '/contact'
  );

  return (
    <div>
      <PageHeader
        kicker="Date oficiale"
        title="Contact"
        description="Suntem bucuroși să îți răspundem la întrebări, să primim mărturii, cereri de rugăciune sau propuneri de colaborare."
        breadcrumbLabel="Contact"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Date oficiale */}
          <Reveal className="space-y-8 lg:col-span-5">
            <div className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8">
              <p className="text-[12px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                Organizație
              </p>
              <h2 className="mt-2 text-[22px] font-medium text-[#101D35]">
                {ORGANIZATION.legalName}
              </h2>
              <p className="mt-1 font-mono text-[14px] text-[#5B6270] tabular-nums">
                CUI: {ORGANIZATION.cui}
              </p>

              <dl className="mt-7 divide-y divide-[#E6E3DC] border-t border-[#E6E3DC]">
                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    Email
                  </dt>
                  <dd className="mt-1.5">
                    <a
                      href={`mailto:${ORGANIZATION.email}`}
                      className="inline-flex items-center gap-2.5 text-[16px] font-semibold text-[#101D35] transition-colors hover:text-[#CC6F3E]"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[#8E6F35]" />
                      <span className="break-all">{ORGANIZATION.email}</span>
                    </a>
                  </dd>
                </div>

                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    Telefon
                  </dt>
                  <dd className="mt-1.5">
                    <a
                      href={ORGANIZATION.phoneHref}
                      className="inline-flex items-center gap-2.5 text-[16px] font-semibold text-[#101D35] tabular-nums transition-colors hover:text-[#CC6F3E]"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-[#8E6F35]" />
                      <span>{ORGANIZATION.phone}</span>
                    </a>
                  </dd>
                </div>

                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    WhatsApp
                  </dt>
                  <dd className="mt-1.5">
                    <a
                      href={ORGANIZATION.whatsappMessageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2.5 text-[16px] font-semibold text-[#101D35] tabular-nums transition-colors hover:text-[#1F8A4C]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0 text-[#1F8A4C]" />
                      <span>Scrie mesaj direct ({ORGANIZATION.whatsappDisplay})</span>
                    </a>
                  </dd>
                </div>

                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    Rețele sociale
                  </dt>
                  <dd className="mt-2.5 flex flex-wrap items-center gap-2.5">
                    <a
                      href={ORGANIZATION.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3.5 text-[13.5px] font-semibold text-[#101D35] transition-colors hover:border-[#FF0000] hover:bg-[#FF0000] hover:text-white"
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
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3.5 text-[13.5px] font-semibold text-[#101D35] transition-colors hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current shrink-0" aria-hidden="true">
                        <path d="M13.5 22v-8.2h2.7l.4-3.2h-3.1V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z" />
                      </svg>
                      <span>Facebook</span>
                    </a>
                  </dd>
                </div>

                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    Website
                  </dt>
                  <dd className="mt-1.5">
                    <a
                      href={ORGANIZATION.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2.5 text-[16px] font-semibold text-[#101D35] transition-colors hover:text-[#CC6F3E]"
                    >
                      <Globe className="h-4 w-4 shrink-0 text-[#8E6F35]" />
                      <span>luminavietv.ro</span>
                    </a>
                  </dd>
                </div>

                <div className="py-4">
                  <dt className="text-[12px] font-medium tracking-[0.06em] text-[#5B6270] uppercase">
                    Sediu social
                  </dt>
                  <dd className="mt-1.5 flex items-start gap-2.5 text-[15px] font-medium leading-relaxed text-[#101D35]">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#8E6F35]" />
                    <span>{ORGANIZATION.address}</span>
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={`mailto:${ORGANIZATION.email}`}
                  className="btn-premium inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-[#101D35] px-4 text-[14px] font-semibold text-white hover:bg-[#1A2D4E]"
                >
                  <Mail className="h-4 w-4" />
                  <span>Trimite email</span>
                </a>
                <a
                  href={ORGANIZATION.whatsappMessageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-premium inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-[#1F8A4C] px-4 text-[14px] font-semibold text-white hover:bg-[#19713E]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Scrie pe WhatsApp</span>
                </a>
              </div>
            </div>
          </Reveal>

          {/* Formularul de contact */}
          <Reveal delay={90} className="lg:col-span-7">
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </div>
  );
}

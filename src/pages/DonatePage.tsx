import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { BankTransferSection } from '../components/BankTransferSection';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { StripeDonationCard } from '../components/StripeDonationCard';
import { ORGANIZATION } from '../data/siteData';
import { usePageSeo } from '../lib/router';
import {
  VerifiedCheckoutSession,
  verifyStripeCheckoutSession,
} from '../services/stripeService';

type ReturnBannerState =
  | { type: 'none' }
  | { type: 'verifying' }
  | { type: 'verified'; session: VerifiedCheckoutSession }
  | { type: 'canceled' }
  | { type: 'unverified' };

export function DonatePage() {
  const bankSectionRef = useRef<HTMLElement>(null);
  const [returnBanner, setReturnBanner] = useState<ReturnBannerState>({ type: 'none' });

  usePageSeo(
    'Donează',
    'Ajută Lumina să ajungă în mai multe case. Susține misiunea Lumina Vie TV online cu cardul prin Stripe sau prin transfer bancar în conturile RON, EUR, USD sau GBP.',
    '/doneaza'
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stripeState = params.get('stripe');
    const sessionId = params.get('session_id');

    if (!stripeState) return;

    // Curățăm parametrii din URL după citire pentru a evita re-verificarea la refresh
    window.history.replaceState({}, '', '/doneaza');

    if (stripeState === 'cancel') {
      setReturnBanner({ type: 'canceled' });
      return;
    }

    if (stripeState === 'success' && sessionId) {
      let active = true;
      setReturnBanner({ type: 'verifying' });
      verifyStripeCheckoutSession(sessionId).then((result) => {
        if (!active) return;
        if (result.verified) {
          setReturnBanner({ type: 'verified', session: result });
        } else {
          setReturnBanner({ type: 'unverified' });
        }
      });
      return () => {
        active = false;
      };
    }
  }, []);

  const scrollToBankTransfer = () => {
    bankSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const formattedVerifiedAmount =
    returnBanner.type === 'verified' &&
    typeof returnBanner.session.amountTotal === 'number' &&
    returnBanner.session.currency
      ? `${(returnBanner.session.amountTotal / 100).toLocaleString('ro-RO', {
          minimumFractionDigits: returnBanner.session.amountTotal % 100 === 0 ? 0 : 2,
          maximumFractionDigits: 2,
        })} ${returnBanner.session.currency}`
      : null;

  return (
    <div>
      <PageHeader
        kicker="Susține misiunea"
        title="Ajută Lumina să ajungă în mai multe case."
        description={`${ORGANIZATION.brandName} este gratuită pentru toată lumea și va rămâne gratuită. Emisia, studioul și echipamentele necesită susținere. Dacă Dumnezeu îți pune pe inimă, susține această lucrare. Fiecare ajutor contează.`}
        breadcrumbLabel="Donează"
      />

      {/* Confirmare reală după întoarcerea din Stripe Checkout */}
      {returnBanner.type !== 'none' && (
        <section className="mx-auto max-w-[1380px] px-4 pt-10 sm:px-6 lg:px-8">
          {returnBanner.type === 'verifying' && (
            <div
              role="status"
              className="rounded-lg border border-[#E6E3DC] bg-white px-6 py-5 text-[15px] text-[#5B6270]"
            >
              Se verifică starea donației cu Stripe...
            </div>
          )}

          {returnBanner.type === 'verified' && (
            <div
              role="status"
              className="flex items-start gap-4 rounded-lg border border-[#14532D]/25 bg-[#14532D]/6 px-6 py-5 text-[#14532D]"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <h2 className="font-serif text-[21px] font-medium text-[#14532D]">
                  Îți mulțumim din inimă pentru susținere!
                </h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#14532D]/90">
                  {returnBanner.session.mode === 'subscription'
                    ? 'Donația ta lunară'
                    : 'Donația ta'}{' '}
                  {formattedVerifiedAmount ? (
                    <strong className="tabular-nums">({formattedVerifiedAmount})</strong>
                  ) : null}{' '}
                  a fost confirmată cu succes prin Stripe. Dumnezeu să te binecuvânteze!
                </p>
              </div>
            </div>
          )}

          {returnBanner.type === 'canceled' && (
            <div
              role="status"
              className="flex items-start gap-4 rounded-lg border border-[#C8A96B]/55 bg-[#F2F0EA]/80 px-6 py-5 text-[#101D35]"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
              <div>
                <p className="text-[15px] font-semibold">Plata cu cardul a fost anulată.</p>
                <p className="mt-1 text-[14px] text-[#5B6270]">
                  Nu a fost retrasă nicio sumă. Poți încerca din nou oricând sau poți folosi
                  conturile de transfer bancar de mai jos.
                </p>
              </div>
            </div>
          )}

          {returnBanner.type === 'unverified' && (
            <div
              role="status"
              className="flex items-start gap-4 rounded-lg border border-[#C8A96B]/55 bg-[#F2F0EA]/80 px-6 py-5 text-[#101D35]"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
              <div>
                <p className="text-[15px] font-semibold">
                  Nu am putut confirma automat sesiunea de plată.
                </p>
                <p className="mt-1 text-[14px] text-[#5B6270]">
                  Dacă ai primit confirmarea pe email de la Stripe, donația a fost înregistrată.
                  Pentru orice întrebare ne poți scrie la {ORGANIZATION.email}.
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* A. Donații prin card (Stripe) + Rezumat rapid transfer */}
      <section className="mx-auto max-w-[1380px] px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          <Reveal className="lg:col-span-7">
            <StripeDonationCard onFocusBankTransfer={scrollToBankTransfer} />
          </Reveal>

          <Reveal delay={90} className="space-y-6 lg:col-span-5">
            <div className="rounded-lg bg-[#101D35] p-7 text-white sm:p-8">
              <p className="text-[12px] font-semibold tracking-[0.08em] text-[#C8A96B] uppercase">
                Transfer bancar
              </p>
              <h2 className="mt-2.5 text-[24px] font-medium leading-snug text-white">
                Donații prin transfer bancar
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/78">
                Poți face oricând un transfer bancar direct în oricare dintre cele patru conturi
                oficiale ale asociației: RON, EUR, USD sau GBP.
              </p>
              <div className="mt-6 border-t border-white/15 pt-5 text-[14px] text-white/80">
                <p>
                  <span className="text-white/60">Titular:</span> {ORGANIZATION.legalName}
                </p>
                <p className="mt-1 tabular-nums">
                  <span className="text-white/60">CUI:</span> {ORGANIZATION.cui}
                </p>
                <p className="mt-1">
                  <span className="text-white/60">Banca:</span> {ORGANIZATION.bankName}
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToBankTransfer}
                className="btn-premium mt-6 inline-flex min-h-[46px] w-full items-center justify-center rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white hover:bg-[#B85F31]"
              >
                Vezi conturile bancare
              </button>
            </div>

            <div className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-7">
              <h3 className="text-[16px] font-semibold text-[#101D35]">
                Transparență și destinație
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#5B6270]">
                Fiecare donație contribuie la amenajarea studioului, echipamentele de producție
                și difuzarea gratuită a mesajului Evangheliei către fiecare casă.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* B. Donații prin transfer bancar */}
      <section
        ref={bankSectionRef}
        id="transfer-bancar"
        className="scroll-mt-20 border-t border-[#E6E3DC] bg-[#F2F0EA]/40"
      >
        <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
          <Reveal className="mb-10 max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
              Transfer bancar direct
            </p>
            <h2 className="mt-2.5 text-[clamp(1.85rem,3vw,2.45rem)] font-medium leading-[1.15] tracking-[-0.02em] text-[#101D35]">
              Conturile bancare oficiale
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5B6270]">
              Alege moneda dorită și folosește butonul „Copiază IBAN” pentru a copia rapid și
              fără erori numărul de cont.
            </p>
          </Reveal>

          <Reveal delay={80}>
            <BankTransferSection />
          </Reveal>
        </div>
      </section>
    </div>
  );
}

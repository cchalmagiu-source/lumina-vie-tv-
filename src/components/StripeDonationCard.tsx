import { useEffect, useState } from 'react';
import { CreditCard, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import {
  PRESET_DONATION_AMOUNTS,
  STRIPE_CURRENCIES,
  StripeCurrency,
} from '../data/siteData';
import {
  DonationFrequency,
  fetchStripeConfig,
  initiateStripeCheckout,
} from '../services/stripeService';

interface StripeDonationCardProps {
  onFocusBankTransfer?: () => void;
}

function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function StripeDonationCard({ onFocusBankTransfer }: StripeDonationCardProps) {
  const [frequency, setFrequency] = useState<DonationFrequency>('once');
  const [currency, setCurrency] = useState<StripeCurrency>('RON');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [stripeEnabled, setStripeEnabled] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [readyCheckoutUrl, setReadyCheckoutUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchStripeConfig().then((config) => {
      if (active) setStripeEnabled(config.enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  const currencyMeta =
    STRIPE_CURRENCIES.find((item) => item.code === currency) || STRIPE_CURRENCIES[0];

  const effectiveAmount =
    selectedPreset !== null ? selectedPreset : Number(customAmount.replace(',', '.'));

  const resetFeedback = () => {
    setError(null);
    setNotice(null);
    setReadyCheckoutUrl(null);
  };

  const handleSelectPreset = (amount: number) => {
    setSelectedPreset(amount);
    setCustomAmount('');
    resetFeedback();
  };

  const handleCustomChange = (value: string) => {
    setCustomAmount(value);
    setSelectedPreset(null);
    resetFeedback();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    resetFeedback();

    if (!Number.isFinite(effectiveAmount) || effectiveAmount <= 0) {
      setError('Te rugăm să alegi o sumă sau să introduci o valoare validă.');
      return;
    }

    if (effectiveAmount < currencyMeta.minAmount) {
      setError(
        `Suma minimă pentru ${currencyMeta.code} este ${currencyMeta.minAmount} ${currencyMeta.code} (echivalentul a minimum 30 RON).`
      );
      return;
    }

    setSubmitting(true);
    const result = await initiateStripeCheckout({
      amount: effectiveAmount,
      currency,
      frequency,
    });
    setSubmitting(false);

    if (result.status === 'redirect_ready' && result.checkoutUrl) {
      if (isInsideIframe()) {
        // Stripe Checkout blochează încărcarea în iframe; oferim link direct în filă nouă
        setReadyCheckoutUrl(result.checkoutUrl);
        return;
      }
      window.location.assign(result.checkoutUrl);
      return;
    }

    if (result.status === 'error') {
      setError(result.message);
      return;
    }

    setNotice(result.message);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[#E6E3DC] bg-white p-6 sm:p-8"
      noValidate
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E3DC] pb-6">
        <div>
          <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8E6F35]">
            <CreditCard className="h-4 w-4" />
            <span>Donație online prin card (Stripe)</span>
          </div>
          <h3 className="mt-2 font-serif text-[23px] font-medium text-[#101D35]">
            Configurează donația ta
          </h3>
        </div>
        <p className="text-[13px] font-medium text-[#5B6270]">
          {stripeEnabled === true
            ? 'Plată securizată activă'
            : 'Plata cu cardul va fi disponibilă în curând'}
        </p>
      </div>

      {/* Frecvența donației */}
      <div className="mt-6">
        <span className="block text-[13px] font-semibold text-[#101D35]">
          Tip donație
        </span>
        <div
          role="radiogroup"
          aria-label="Tip donație"
          className="mt-2.5 grid grid-cols-2 gap-2 rounded-md border border-[#E6E3DC] bg-[#F2F0EA]/70 p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={frequency === 'once'}
            onClick={() => {
              setFrequency('once');
              resetFeedback();
            }}
            className={`min-h-[42px] rounded px-4 text-[14px] font-semibold transition-colors ${
              frequency === 'once'
                ? 'bg-white text-[#101D35] shadow-xs'
                : 'text-[#5B6270] hover:text-[#101D35]'
            }`}
          >
            Donație unică
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={frequency === 'monthly'}
            onClick={() => {
              setFrequency('monthly');
              resetFeedback();
            }}
            className={`min-h-[42px] rounded px-4 text-[14px] font-semibold transition-colors ${
              frequency === 'monthly'
                ? 'bg-white text-[#101D35] shadow-xs'
                : 'text-[#5B6270] hover:text-[#101D35]'
            }`}
          >
            Donație lunară
          </button>
        </div>
      </div>

      {/* Moneda */}
      <div className="mt-6">
        <span className="block text-[13px] font-semibold text-[#101D35]">
          Moneda
        </span>
        <div
          role="radiogroup"
          aria-label="Alege moneda"
          className="mt-2.5 grid grid-cols-3 gap-2.5"
        >
          {STRIPE_CURRENCIES.map((item) => {
            const active = currency === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setCurrency(item.code);
                  resetFeedback();
                }}
                className={`min-h-[42px] rounded-md border text-[14px] font-semibold transition-colors ${
                  active
                    ? 'border-[#101D35] bg-[#101D35] text-white'
                    : 'border-[#E6E3DC] bg-[#FAFAF8] text-[#101D35] hover:border-[#101D35]/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sume prestabilite */}
      <div className="mt-6">
        <span className="block text-[13px] font-semibold text-[#101D35]">
          Alege suma ({currency})
        </span>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {PRESET_DONATION_AMOUNTS.map((amount) => {
            const active = selectedPreset === amount;
            return (
              <button
                key={amount}
                type="button"
                onClick={() => handleSelectPreset(amount)}
                className={`min-h-[46px] rounded-md border font-mono text-[15px] font-medium tabular-nums transition-colors ${
                  active
                    ? 'border-[#C8A96B] bg-[#C8A96B]/15 text-[#101D35]'
                    : 'border-[#E6E3DC] bg-white text-[#101D35] hover:border-[#C8A96B]'
                }`}
              >
                {amount} {currency}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sumă personalizată */}
      <div className="mt-5">
        <label
          htmlFor="custom-donation-amount"
          className="block text-[13px] font-semibold text-[#101D35]"
        >
          Sau introdu o sumă personalizată
        </label>
        <div className="relative mt-2">
          <input
            id="custom-donation-amount"
            type="number"
            inputMode="decimal"
            min={currencyMeta.minAmount}
            step="1"
            placeholder={`Ex: ${currencyMeta.minAmount}`}
            value={customAmount}
            onChange={(event) => handleCustomChange(event.target.value)}
            className="min-h-[48px] w-full rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 pr-16 font-mono text-[15px] text-[#101D35] tabular-nums placeholder:text-[#5B6270]/70 focus:border-[#101D35] focus:bg-white focus:outline-none"
          />
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[13px] font-semibold text-[#5B6270]">
            {currency}
          </span>
        </div>
        <p className="mt-1.5 text-[12px] text-[#5B6270]">{currencyMeta.note}</p>
      </div>

      {/* Mesaje de eroare / informare / link Checkout */}
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-md border border-[#9A3412]/30 bg-[#9A3412]/6 px-4 py-3 text-[14px] text-[#9A3412]"
        >
          {error}
        </div>
      )}

      {readyCheckoutUrl && (
        <div
          role="status"
          className="mt-5 rounded-md border border-[#14532D]/25 bg-[#14532D]/5 px-4 py-4 text-[14px] text-[#101D35]"
        >
          <p className="font-medium text-[#14532D]">
            Sesiunea securizată Stripe este pregătită.
          </p>
          <p className="mt-1 text-[13px] text-[#5B6270]">
            Apasă butonul de mai jos pentru a finaliza donația pe pagina oficială Stripe Checkout:
          </p>
          <a
            href={readyCheckoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-premium mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#CC6F3E] px-5 text-[14px] font-semibold text-white hover:bg-[#B85F31]"
          >
            <span>Continuă către Stripe Checkout</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-md border border-[#C8A96B]/55 bg-[#F2F0EA]/75 px-4 py-3.5 text-[14px] leading-relaxed text-[#101D35]"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8E6F35]" />
          <div>
            <p>{notice}</p>
            {onFocusBankTransfer && (
              <button
                type="button"
                onClick={onFocusBankTransfer}
                className="mt-2 font-semibold underline decoration-[#C8A96B] underline-offset-4 hover:text-[#CC6F3E]"
              >
                Mergi la conturile bancare
              </button>
            )}
          </div>
        </div>
      )}

      {/* Acțiune principală */}
      <div className="mt-7">
        <button
          type="submit"
          disabled={submitting}
          className="btn-premium inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-md bg-[#101D35] px-6 text-[15px] font-semibold text-white hover:bg-[#1A2D4E] hover:shadow-[0_10px_24px_-12px_rgba(16,29,53,0.45)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96B]"
        >
          <ShieldCheck className="h-4 w-4 text-[#C8A96B]" />
          <span>{submitting ? 'Se inițiază sesiunea...' : 'Donează în siguranță'}</span>
        </button>
        <p className="mt-3 text-center text-[12px] text-[#5B6270]">
          {stripeEnabled === true
            ? 'Procesare criptată prin Stripe Checkout. Datele cardului nu sunt stocate pe serverul nostru.'
            : 'Plata cu cardul se activează imediat ce cheia Stripe este configurată pe server. Transferul bancar este disponibil oricând mai jos.'}
        </p>
      </div>
    </form>
  );
}

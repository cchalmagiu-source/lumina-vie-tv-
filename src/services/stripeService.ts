import { StripeCurrency } from '../data/siteData';

export type DonationFrequency = 'once' | 'monthly';

export interface CheckoutSessionPayload {
  amount: number;
  currency: StripeCurrency;
  frequency: DonationFrequency;
}

export interface CheckoutSessionResult {
  status: 'not_configured' | 'redirect_ready' | 'error';
  checkoutUrl?: string;
  message: string;
}

export interface VerifiedCheckoutSession {
  verified: boolean;
  status?: string | null;
  paymentStatus?: string | null;
  amountTotal?: number | null;
  currency?: string | null;
  mode?: string | null;
}

export const STRIPE_CHECKOUT_ENDPOINT = '/api/create-checkout-session';
export const STRIPE_CONFIG_ENDPOINT = '/api/stripe/config';
export const STRIPE_SESSION_STATUS_ENDPOINT = '/api/checkout-session-status';

/**
 * Verifică dacă serverul are cheia secretă Stripe configurată.
 * Nu expune nicio cheie sau secret către browser.
 */
export async function fetchStripeConfig(): Promise<{ enabled: boolean }> {
  try {
    const response = await fetch(STRIPE_CONFIG_ENDPOINT, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return { enabled: false };
    const data = (await response.json()) as { enabled?: unknown };
    return { enabled: data.enabled === true };
  } catch {
    return { enabled: false };
  }
}

/**
 * Inițiază o sesiune reală Stripe Checkout prin ruta securizată de backend.
 * Serverul revalidează suma, moneda și frecvența înainte de a apela Stripe.
 */
export async function initiateStripeCheckout(
  payload: CheckoutSessionPayload
): Promise<CheckoutSessionResult> {
  if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
    return {
      status: 'error',
      message: 'Te rugăm să introduci o sumă validă pentru donație.',
    };
  }

  try {
    const response = await fetch(STRIPE_CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(payload.amount * 100), // unități minore (bani / cenți)
        currency: payload.currency.toLowerCase(),
        frequency: payload.frequency,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      status?: string;
      url?: string;
      message?: string;
    } | null;

    if (response.status === 503 || data?.status === 'not_configured') {
      return {
        status: 'not_configured',
        message:
          data?.message ||
          'Plata cu cardul va fi disponibilă în curând. Până atunci, poți susține lucrarea prin transfer bancar în conturile afișate mai jos.',
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        message:
          data?.message ||
          'Nu am putut iniția sesiunea de plată în acest moment. Te rugăm să încerci transferul bancar.',
      };
    }

    if (typeof data?.url === 'string' && data.url.startsWith('https://')) {
      return {
        status: 'redirect_ready',
        checkoutUrl: data.url,
        message: 'Sesiunea securizată Stripe Checkout este pregătită.',
      };
    }

    return {
      status: 'error',
      message:
        'Nu am putut genera linkul de plată. Te rugăm să încerci din nou sau să folosești transferul bancar.',
    };
  } catch {
    return {
      status: 'not_configured',
      message:
        'Conexiunea cu serverul de plăți nu este disponibilă momentan. Poți susține misiunea prin transfer bancar.',
    };
  }
}

/**
 * Verifică pe server starea reală a unei sesiuni Stripe Checkout după întoarcerea pe site.
 */
export async function verifyStripeCheckoutSession(
  sessionId: string
): Promise<VerifiedCheckoutSession> {
  const cleaned = sessionId.trim();
  if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(cleaned)) {
    return { verified: false };
  }

  try {
    const response = await fetch(
      `${STRIPE_SESSION_STATUS_ENDPOINT}?session_id=${encodeURIComponent(cleaned)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) return { verified: false };
    const data = (await response.json()) as VerifiedCheckoutSession;
    return {
      verified: data.verified === true,
      status: data.status ?? null,
      paymentStatus: data.paymentStatus ?? null,
      amountTotal: typeof data.amountTotal === 'number' ? data.amountTotal : null,
      currency: typeof data.currency === 'string' ? data.currency : null,
      mode: typeof data.mode === 'string' ? data.mode : null,
    };
  } catch {
    return { verified: false };
  }
}

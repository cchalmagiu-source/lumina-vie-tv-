import { ORGANIZATION } from '../data/siteData';

export interface VolunteerPayload {
  name: string;
  email: string;
  phone: string;
  area: string;
  message: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface FormSubmitResult {
  status: 'sent' | 'backend_pending' | 'error';
  message: string;
  mailtoFallbackUrl?: string;
}

const VOLUNTEER_ENDPOINT = '/api/volunteer';
const CONTACT_ENDPOINT = '/api/contact';

function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:${ORGANIZATION.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildVolunteerMailtoUrl(payload: VolunteerPayload): string {
  const subject = `Înscriere voluntariat – ${payload.area}`;
  const body = [
    `Nume: ${payload.name}`,
    `Email: ${payload.email}`,
    `Telefon: ${payload.phone}`,
    `Domeniu dorit: ${payload.area}`,
    '',
    'Mesaj:',
    payload.message,
  ].join('\n');
  return buildMailtoUrl(subject, body);
}

export function buildContactMailtoUrl(payload: ContactPayload): string {
  const subject = payload.subject.trim() || 'Mesaj de pe site – Lumina Vie TV';
  const body = [
    `Nume: ${payload.name}`,
    `Email: ${payload.email}`,
    '',
    'Mesaj:',
    payload.message,
  ].join('\n');
  return buildMailtoUrl(subject, body);
}

export async function submitVolunteerForm(payload: VolunteerPayload): Promise<FormSubmitResult> {
  const mailtoFallbackUrl = buildVolunteerMailtoUrl(payload);
  const isBackendConnected = import.meta.env.VITE_FORMS_ENABLED === 'true';

  if (!isBackendConnected) {
    return {
      status: 'backend_pending',
      mailtoFallbackUrl,
      message:
        'Datele înscrierii au fost validate. Transmiterea automată va fi activată odată cu conectarea serverului. Poți trimite imediat această înscriere prin aplicația de email sau pe WhatsApp.',
    };
  }

  try {
    const response = await fetch(VOLUNTEER_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return {
        status: 'error',
        mailtoFallbackUrl,
        message: 'A apărut o problemă la trimiterea formularului. Te rugăm să folosești adresa de email.',
      };
    }

    return {
      status: 'sent',
      message: 'Îți mulțumim! Înscrierea ta a fost trimisă cu succes.',
    };
  } catch {
    return {
      status: 'backend_pending',
      mailtoFallbackUrl,
      message:
        'Conexiunea cu serverul nu este disponibilă momentan. Poți trimite înscrierea direct pe email.',
    };
  }
}

export async function submitContactForm(payload: ContactPayload): Promise<FormSubmitResult> {
  const mailtoFallbackUrl = buildContactMailtoUrl(payload);
  const isBackendConnected = import.meta.env.VITE_FORMS_ENABLED === 'true';

  if (!isBackendConnected) {
    return {
      status: 'backend_pending',
      mailtoFallbackUrl,
      message:
        'Mesajul a fost validat. Transmiterea automată se va activa după conectarea serverului. Până atunci, îl poți trimite direct prin email sau WhatsApp.',
    };
  }

  try {
    const response = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return {
        status: 'error',
        mailtoFallbackUrl,
        message: 'Mesajul nu a putut fi expediat momentan. Te rugăm să ne scrii direct la info@luminavietv.ro.',
      };
    }

    return {
      status: 'sent',
      message: 'Îți mulțumim! Mesajul tău a fost transmis echipei Lumina Vie TV.',
    };
  } catch {
    return {
      status: 'backend_pending',
      mailtoFallbackUrl,
      message:
        'Serverul nu răspunde momentan. Poți trimite mesajul direct pe email sau pe WhatsApp.',
    };
  }
}

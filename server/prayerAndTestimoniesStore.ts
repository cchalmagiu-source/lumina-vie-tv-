import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type SubmissionType = 'prayer' | 'testimony';

export type SubmissionStatus =
  | 'private_received'
  | 'prayed'
  | 'pending_review'
  | 'approved'
  | 'rejected';

export interface PrayerOrTestimonyRecord {
  id: string;
  type: SubmissionType;
  /** Cererile de rugăciune sunt mereu private; mărturiile devin publice doar după aprobare */
  isPrivate: boolean;
  status: SubmissionStatus;
  anonymous: boolean;
  displayName: string;
  title: string;
  message: string;
  /** Date personale opționale — NU sunt expuse niciodată în endpoint-ul public */
  contactEmail: string;
  contactPhone: string;
  privacyConsentAt: string;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
}

export interface PublicTestimonyItem {
  id: string;
  displayName: string;
  title: string;
  message: string;
  publishedAt: string;
}

interface SubmissionsDb {
  version: number;
  updatedAt: string;
  items: PrayerOrTestimonyRecord[];
}

const DATA_DIR = path.resolve(process.env.LUMINA_DATA_DIR?.trim() || path.join(process.cwd(), 'data'));
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'prayer-testimonies.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, payload: unknown): void {
  ensureDataDir();
  const tmpFile = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpFile, filePath);
}

function loadDb(): SubmissionsDb {
  ensureDataDir();
  if (!fs.existsSync(SUBMISSIONS_FILE)) {
    const initial: SubmissionsDb = {
      version: 1,
      updatedAt: new Date().toISOString(),
      items: [],
    };
    atomicWriteJson(SUBMISSIONS_FILE, initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SubmissionsDb>;
    if (!Array.isArray(parsed.items)) {
      throw new Error('Invalid prayer-testimonies.json');
    }
    return {
      version: parsed.version ?? 1,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      items: parsed.items,
    };
  } catch {
    const fallback: SubmissionsDb = {
      version: 1,
      updatedAt: new Date().toISOString(),
      items: [],
    };
    atomicWriteJson(SUBMISSIONS_FILE, fallback);
    return fallback;
  }
}

function saveDb(db: SubmissionsDb): void {
  db.updatedAt = new Date().toISOString();
  atomicWriteJson(SUBMISSIONS_FILE, db);
}

function sanitizeSingleLine(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultiline(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLen);
}

function validateOptionalEmail(input: unknown): { ok: true; value: string } | { ok: false } {
  const value = sanitizeSingleLine(input, 120).toLowerCase();
  if (!value) return { ok: true, value: '' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return { ok: false };
  }
  return { ok: true, value };
}

function validateOptionalPhone(input: unknown): { ok: true; value: string } | { ok: false } {
  const value = sanitizeSingleLine(input, 32);
  if (!value) return { ok: true, value: '' };
  if (!/^[+\d\s().-]{6,32}$/.test(value)) {
    return { ok: false };
  }
  return { ok: true, value };
}

export interface CreateSubmissionPayload {
  type?: unknown;
  anonymous?: unknown;
  displayName?: unknown;
  title?: unknown;
  message?: unknown;
  contactEmail?: unknown;
  contactPhone?: unknown;
  privacyConsent?: unknown;
  website?: unknown; // Honeypot anti-spam
}

export function createPublicSubmission(
  payload: CreateSubmissionPayload
):
  | { ok: true; id: string; type: SubmissionType; messageRo: string }
  | { ok: false; error: string; status?: number } {
  // Câmp honeypot invizibil pentru blocarea roboților spam
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return { ok: false, error: 'Trimiterea nu a putut fi procesată.', status: 400 };
  }

  const type = payload.type === 'testimony' ? 'testimony' : payload.type === 'prayer' ? 'prayer' : null;
  if (!type) {
    return { ok: false, error: 'Selectează tipul mesajului: Cerere de rugăciune sau Mărturie.' };
  }

  if (payload.privacyConsent !== true) {
    return {
      ok: false,
      error:
        'Te rugăm să confirmi acordul pentru prelucrarea confidențială a mesajului conform Politicii de confidențialitate.',
    };
  }

  const message = sanitizeMultiline(payload.message, 2500);
  if (message.length < 15) {
    return {
      ok: false,
      error: 'Mesajul trebuie să conțină cel puțin 15 caractere.',
    };
  }

  const anonymous = Boolean(payload.anonymous);
  const rawDisplayName = sanitizeSingleLine(payload.displayName, 80);
  const displayName = anonymous
    ? 'Anonim'
    : rawDisplayName || 'Anonim';

  const title = sanitizeSingleLine(payload.title, 140);

  const emailCheck = validateOptionalEmail(payload.contactEmail);
  if (!emailCheck.ok) {
    return { ok: false, error: 'Adresa de email introdusă nu pare validă.' };
  }

  const phoneCheck = validateOptionalPhone(payload.contactPhone);
  if (!phoneCheck.ok) {
    return { ok: false, error: 'Numărul de telefon introdus nu pare valid.' };
  }

  const now = new Date().toISOString();
  const id = `${type === 'prayer' ? 'pr' : 'tm'}-${crypto.randomBytes(6).toString('hex')}`;

  // Reguli stricte impuse pe server:
  // - Cererile de rugăciune sunt MEREU private (private_received)
  // - Mărturiile intră în așteptare (pending_review) până la aprobarea administratorului
  const record: PrayerOrTestimonyRecord = {
    id,
    type,
    isPrivate: true,
    status: type === 'prayer' ? 'private_received' : 'pending_review',
    anonymous,
    displayName,
    title,
    message,
    contactEmail: emailCheck.value,
    contactPhone: phoneCheck.value,
    privacyConsentAt: now,
    createdAt: now,
    updatedAt: now,
    approvedAt: null,
  };

  const db = loadDb();
  db.items.unshift(record);
  saveDb(db);

  return {
    ok: true,
    id: record.id,
    type: record.type,
    messageRo:
      type === 'prayer'
        ? 'Cererea ta de rugăciune a fost primită în mod privat. Echipa noastră o va purta în rugăciune și nu va fi publicată pe site.'
        : 'Mărturia ta a fost trimisă cu succes. Va fi verificată și aprobată de echipa Lumina Vie TV înainte de publicare, fără a afișa datele tale de contact.',
  };
}

/**
 * Endpoint public: returnează EXCLUSIV mărturiile aprobate administrativ,
 * fără date personale (email/telefon) și fără nicio cerere de rugăciune.
 */
export function getPublicApprovedTestimonies(): {
  items: PublicTestimonyItem[];
  updatedAt: string;
} {
  const db = loadDb();
  const items: PublicTestimonyItem[] = db.items
    .filter(
      (item) =>
        item.type === 'testimony' &&
        item.status === 'approved' &&
        item.isPrivate === false
    )
    .map((item) => ({
      id: item.id,
      displayName: item.anonymous ? 'Anonim' : item.displayName || 'Anonim',
      title: item.title,
      message: item.message,
      publishedAt: item.approvedAt || item.updatedAt,
    }));

  return {
    items,
    updatedAt: db.updatedAt,
  };
}

export function getAdminSubmissions(): {
  items: PrayerOrTestimonyRecord[];
  counts: {
    total: number;
    prayersUnread: number;
    prayersTotal: number;
    testimoniesPending: number;
    testimoniesApproved: number;
  };
  updatedAt: string;
} {
  const db = loadDb();
  const items = db.items;

  return {
    items,
    counts: {
      total: items.length,
      prayersUnread: items.filter(
        (i) => i.type === 'prayer' && i.status === 'private_received'
      ).length,
      prayersTotal: items.filter((i) => i.type === 'prayer').length,
      testimoniesPending: items.filter(
        (i) => i.type === 'testimony' && i.status === 'pending_review'
      ).length,
      testimoniesApproved: items.filter(
        (i) => i.type === 'testimony' && i.status === 'approved'
      ).length,
    },
    updatedAt: db.updatedAt,
  };
}

export interface AdminUpdateSubmissionPayload {
  status?: unknown;
  displayName?: unknown;
  title?: unknown;
  message?: unknown;
  anonymous?: unknown;
}

export function updateAdminSubmission(
  id: string,
  payload: AdminUpdateSubmissionPayload
):
  | { ok: true; item: PrayerOrTestimonyRecord }
  | { ok: false; error: string; status: number } {
  const db = loadDb();
  const idx = db.items.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Înregistrarea nu a fost găsită.', status: 404 };
  }

  const existing = db.items[idx];
  let nextStatus = existing.status;

  if (payload.status !== undefined) {
    if (existing.type === 'prayer') {
      // Cererile de rugăciune NU pot deveni publice niciodată
      if (payload.status !== 'private_received' && payload.status !== 'prayed') {
        return {
          ok: false,
          error:
            'Cererile de rugăciune rămân private și nu pot fi publicate pe site.',
          status: 400,
        };
      }
      nextStatus = payload.status;
    } else {
      if (
        payload.status !== 'pending_review' &&
        payload.status !== 'approved' &&
        payload.status !== 'rejected'
      ) {
        return { ok: false, error: 'Status invalid pentru mărturie.', status: 400 };
      }
      nextStatus = payload.status;
    }
  }

  const anonymous =
    payload.anonymous !== undefined ? Boolean(payload.anonymous) : existing.anonymous;

  const displayName =
    payload.displayName !== undefined
      ? anonymous
        ? 'Anonim'
        : sanitizeSingleLine(payload.displayName, 80) || 'Anonim'
      : anonymous
        ? 'Anonim'
        : existing.displayName;

  const title =
    payload.title !== undefined
      ? sanitizeSingleLine(payload.title, 140)
      : existing.title;

  const message =
    payload.message !== undefined
      ? sanitizeMultiline(payload.message, 2500)
      : existing.message;

  if (message.length < 15) {
    return {
      ok: false,
      error: 'Mesajul trebuie să conțină cel puțin 15 caractere.',
      status: 400,
    };
  }

  const now = new Date().toISOString();
  const isApprovedTestimony = existing.type === 'testimony' && nextStatus === 'approved';

  const updated: PrayerOrTestimonyRecord = {
    ...existing,
    status: nextStatus,
    isPrivate: !isApprovedTestimony,
    anonymous,
    displayName,
    title,
    message,
    updatedAt: now,
    approvedAt: isApprovedTestimony ? existing.approvedAt ?? now : null,
  };

  db.items[idx] = updated;
  saveDb(db);
  return { ok: true, item: updated };
}

export function deleteAdminSubmission(
  id: string
): { ok: true } | { ok: false; error: string; status: number } {
  const db = loadDb();
  const idx = db.items.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Înregistrarea nu a fost găsită.', status: 404 };
  }
  db.items.splice(idx, 1);
  saveDb(db);
  return { ok: true };
}

export type SubmissionType = 'prayer' | 'testimony';

export type SubmissionStatus =
  | 'private_received'
  | 'prayed'
  | 'pending_review'
  | 'approved'
  | 'rejected';

export interface PublicTestimonyItem {
  id: string;
  displayName: string;
  title: string;
  message: string;
  publishedAt: string;
}

export interface PublicTestimoniesResponse {
  items: PublicTestimonyItem[];
  updatedAt: string;
}

export interface PrayerOrTestimonyAdminItem {
  id: string;
  type: SubmissionType;
  isPrivate: boolean;
  status: SubmissionStatus;
  anonymous: boolean;
  displayName: string;
  title: string;
  message: string;
  contactEmail: string;
  contactPhone: string;
  privacyConsentAt: string;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
}

export interface AdminSubmissionsCounts {
  total: number;
  prayersUnread: number;
  prayersTotal: number;
  testimoniesPending: number;
  testimoniesApproved: number;
}

export interface AdminSubmissionsResponse {
  items: PrayerOrTestimonyAdminItem[];
  counts: AdminSubmissionsCounts;
  updatedAt: string;
}

export interface SubmitPrayerOrTestimonyInput {
  type: SubmissionType;
  anonymous: boolean;
  displayName: string;
  title: string;
  message: string;
  contactEmail: string;
  contactPhone: string;
  privacyConsent: boolean;
  website: string; // Honeypot anti-spam
}

export interface SubmitPrayerOrTestimonyResult {
  id: string;
  type: SubmissionType;
  message: string;
}

export async function fetchPublicTestimonies(): Promise<PublicTestimoniesResponse> {
  const res = await fetch('/api/prayer-testimonies/public');
  if (!res.ok) {
    throw new Error('Nu am putut încărca mărturiile aprobate.');
  }
  return (await res.json()) as PublicTestimoniesResponse;
}

export async function submitPrayerOrTestimony(
  payload: SubmitPrayerOrTestimonyInput
): Promise<SubmitPrayerOrTestimonyResult> {
  const res = await fetch('/api/prayer-testimonies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    type?: SubmissionType;
    message?: string;
    error?: string;
  };
  if (!res.ok || !body.id || !body.type) {
    throw new Error(body.error || 'Nu am putut trimite mesajul. Încearcă din nou.');
  }
  return {
    id: body.id,
    type: body.type,
    message: body.message || 'Mesajul tău a fost înregistrat.',
  };
}

export async function fetchAdminSubmissions(
  token: string
): Promise<AdminSubmissionsResponse> {
  const res = await fetch('/api/admin/prayer-testimonies', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = (await res.json().catch(() => ({}))) as AdminSubmissionsResponse & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(
      body.error || 'Nu am putut încărca cererile de rugăciune și mărturiile.'
    );
  }
  return body;
}

export async function updateAdminSubmission(
  token: string,
  id: string,
  patch: Partial<{
    status: SubmissionStatus;
    anonymous: boolean;
    displayName: string;
    title: string;
    message: string;
  }>
): Promise<AdminSubmissionsResponse> {
  const res = await fetch(`/api/admin/prayer-testimonies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  const body = (await res.json().catch(() => ({}))) as {
    data?: AdminSubmissionsResponse;
    error?: string;
  };
  if (!res.ok || !body.data) {
    throw new Error(body.error || 'Nu am putut actualiza înregistrarea.');
  }
  return body.data;
}

export async function deleteAdminSubmission(
  token: string,
  id: string
): Promise<AdminSubmissionsResponse> {
  const res = await fetch(`/api/admin/prayer-testimonies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = (await res.json().catch(() => ({}))) as {
    data?: AdminSubmissionsResponse;
    error?: string;
  };
  if (!res.ok || !body.data) {
    throw new Error(body.error || 'Nu am putut șterge înregistrarea.');
  }
  return body.data;
}

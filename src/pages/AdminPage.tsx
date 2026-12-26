import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  HeartHandshake,
  Home,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AdminPrayerTestimoniesPanel } from '../components/AdminPrayerTestimoniesPanel';
import { PageHeader } from '../components/PageHeader';
import { Link, usePageSeo } from '../lib/router';
import {
  AdminSubmissionsResponse,
  fetchAdminSubmissions,
} from '../services/prayerTestimoniesApi';
import {
  AdminAuthStatusResponse,
  AdminBibleStudiesResponse,
  BibleStudyCategoryId,
  BibleStudyItem,
  DEFAULT_LICENSE_URL,
  FALLBACK_BIBLE_STUDY_CATEGORIES,
  createAdminBibleStudy,
  deleteAdminBibleStudy,
  fetchAdminBibleStudies,
  fetchAdminStatus,
  loginAdmin,
  setupInitialAdminPassword,
  updateAdminBibleStudy,
} from '../services/bibleStudiesApi';

interface StudyFormState {
  titleRo: string;
  descriptionRo: string;
  author: string;
  categoryId: BibleStudyCategoryId;
  originalUrl: string;
  embedUrl: string;
  embedAllowed: boolean;
  thumbnailUrl: string;
  licenseName: string;
  licenseUrl: string;
  licenseVerified: boolean;
  published: boolean;
  featuredOnHome: boolean;
}

const EMPTY_FORM: StudyFormState = {
  titleRo: '',
  descriptionRo: '',
  author: '',
  categoryId: 'viata-si-invataturile-lui-isus',
  originalUrl: 'https://bibletalk.tv/',
  embedUrl: '',
  embedAllowed: false,
  thumbnailUrl: '',
  licenseName: 'CC BY-NC-SA 4.0',
  licenseUrl: DEFAULT_LICENSE_URL,
  licenseVerified: false,
  published: false,
  featuredOnHome: false,
};

function studyToForm(study: BibleStudyItem): StudyFormState {
  return {
    titleRo: study.titleRo,
    descriptionRo: study.descriptionRo,
    author: study.author,
    categoryId: study.categoryId,
    originalUrl: study.originalUrl,
    embedUrl: study.embedUrl,
    embedAllowed: study.embedAllowed,
    thumbnailUrl: study.thumbnailUrl,
    licenseName: study.licenseName || 'CC BY-NC-SA 4.0',
    licenseUrl: study.licenseUrl || DEFAULT_LICENSE_URL,
    licenseVerified: study.licenseVerified,
    published: study.published,
    featuredOnHome: study.featuredOnHome,
  };
}

export function AdminPage() {
  usePageSeo(
    'Panou de administrare – Gestionare studii biblice',
    'Panou de administrare Lumina Vie TV pentru selectarea, verificarea licenței și publicarea studiilor biblice.',
    '/admin'
  );

  // Token păstrat exclusiv în memoria sesiunii React (niciodată în localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatusResponse | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'studies' | 'prayers'>('studies');
  const [data, setData] = useState<AdminBibleStudiesResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [submissionsData, setSubmissionsData] =
    useState<AdminSubmissionsResponse | null>(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StudyFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminStatus(null)
      .then((status) => setAuthStatus(status))
      .catch(() =>
        setAuthStatus({ configured: true, mode: 'env', authenticated: false })
      );
  }, []);

  const refreshSubmissions = (token: string) => {
    setLoadingSubmissions(true);
    fetchAdminSubmissions(token)
      .then((resp) => setSubmissionsData(resp))
      .catch(() => {
        // Erorile de autentificare sunt gestionate pe fluxul principal
      })
      .finally(() => setLoadingSubmissions(false));
  };

  useEffect(() => {
    if (!adminToken) return;
    setLoadingData(true);
    fetchAdminBibleStudies(adminToken)
      .then((resp) => {
        setData(resp);
        setFeedback(null);
      })
      .catch((err) => {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Eroare la încărcarea studiilor.',
        });
        setAdminToken(null);
      })
      .finally(() => setLoadingData(false));

    refreshSubmissions(adminToken);
  }, [adminToken]);

  const categories = data?.categories ?? FALLBACK_BIBLE_STUDY_CATEGORIES;
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.label])),
    [categories]
  );

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authStatus && !authStatus.configured) {
      if (passwordInput.trim().length < 8) {
        setAuthError('Parola trebuie să aibă cel puțin 8 caractere.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Parolele nu coincid.');
        return;
      }
      setAuthSubmitting(true);
      try {
        const token = await setupInitialAdminPassword(passwordInput);
        setAdminToken(token);
        setPasswordInput('');
        setConfirmPasswordInput('');
        setAuthStatus({ configured: true, mode: 'claimed', authenticated: true });
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Configurarea a eșuat.');
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    setAuthSubmitting(true);
    try {
      const token = await loginAdmin(passwordInput);
      setAdminToken(token);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Parolă incorectă.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setFeedback(null);
  };

  const openEditForm = (study: BibleStudyItem) => {
    setEditingId(study.id);
    setForm(studyToForm(study));
    setFormOpen(true);
    setFeedback(null);
  };

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaving(true);
    setFeedback(null);
    try {
      const nextData = editingId
        ? await updateAdminBibleStudy(adminToken, editingId, { ...form })
        : await createAdminBibleStudy(adminToken, { ...form });
      setData(nextData);
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text: editingId
          ? 'Materialul a fost actualizat.'
          : 'Materialul a fost adăugat în lista de studii biblice.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Salvarea a eșuat.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (
    study: BibleStudyItem,
    patch: Record<string, unknown>,
    successMsg: string
  ) => {
    if (!adminToken) return;
    setBusyItemId(study.id);
    setFeedback(null);
    try {
      const nextData = await updateAdminBibleStudy(adminToken, study.id, patch);
      setData(nextData);
      setFeedback({ type: 'success', text: successMsg });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Actualizarea a eșuat.',
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!adminToken) return;
    setBusyItemId(id);
    setFeedback(null);
    try {
      const nextData = await deleteAdminBibleStudy(adminToken, id);
      setData(nextData);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Materialul a fost eliminat.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ștergerea a eșuat.',
      });
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div>
      <PageHeader
        kicker="Panou de administrare"
        title="Administrare Lumina Vie TV"
        description="Gestionează studiile biblice BibleTalk.tv, cererile private de rugăciune și aprobarea mărturiilor înainte de publicare."
        breadcrumbLabel="Administrare"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {!adminToken ? (
          <div className="mx-auto max-w-md rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
                  {authStatus && !authStatus.configured
                    ? 'Configurare parolă administrator'
                    : 'Autentificare administrator'}
                </h2>
                <p className="text-[13px] text-[#5B6270]">
                  Acces protejat pentru studii biblice, rugăciuni și mărturii.
                </p>
              </div>
            </div>

            {authStatus && !authStatus.configured && (
              <p className="mt-4 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[13px] leading-relaxed text-[#5B6270]">
                Aceasta este prima configurare. Alege o parolă de administrare (minim 8
                caractere). Pentru producție poți seta oricând variabila{' '}
                <strong className="text-[#101D35]">ADMIN_PASSCODE</strong> în mediul de
                găzduire.
              </p>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-[13.5px] font-semibold text-[#101D35]"
                >
                  Parolă de administrare
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={authStatus && !authStatus.configured ? 8 : 1}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete={
                    authStatus && !authStatus.configured
                      ? 'new-password'
                      : 'current-password'
                  }
                  className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                />
              </div>

              {authStatus && !authStatus.configured && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-[13.5px] font-semibold text-[#101D35]"
                  >
                    Confirmă parola
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    autoComplete="new-password"
                    className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-premium inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
              >
                {authSubmitting
                  ? 'Se verifică...'
                  : authStatus && !authStatus.configured
                    ? 'Setează parola și intră în panou'
                    : 'Intră în panoul de administrare'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Navigare secțiuni panou administrare */}
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#E6E3DC] bg-white p-3 sm:flex-row sm:items-center sm:p-3.5">
              <div
                role="tablist"
                aria-label="Secțiuni administrare"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'studies'}
                  onClick={() => setActiveTab('studies')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                    activeTab === 'studies'
                      ? 'bg-[#101D35] text-white'
                      : 'bg-[#FAFAF8] text-[#5B6270] hover:bg-[#F2F0EA] hover:text-[#101D35]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Gestionare studii biblice</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'prayers'}
                  onClick={() => setActiveTab('prayers')}
                  className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md px-4 text-[13.5px] font-semibold transition-colors ${
                    activeTab === 'prayers'
                      ? 'bg-[#101D35] text-white'
                      : 'bg-[#FAFAF8] text-[#5B6270] hover:bg-[#F2F0EA] hover:text-[#101D35]'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4" />
                  <span>Cereri de rugăciune și mărturii</span>
                  {submissionsData &&
                    submissionsData.counts.prayersUnread +
                      submissionsData.counts.testimoniesPending >
                      0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                          activeTab === 'prayers'
                            ? 'bg-[#CC6F3E] text-white'
                            : 'bg-[#CC6F3E]/15 text-[#CC6F3E]'
                        }`}
                      >
                        {submissionsData.counts.prayersUnread +
                          submissionsData.counts.testimoniesPending}
                      </span>
                    )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAdminToken(null);
                  setData(null);
                  setSubmissionsData(null);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3.5 text-[13px] font-medium text-[#5B6270] hover:text-[#101D35]"
              >
                <LogOut className="h-4 w-4" />
                <span>Deconectare</span>
              </button>
            </div>

            {activeTab === 'prayers' ? (
              <AdminPrayerTestimoniesPanel
                adminToken={adminToken}
                data={submissionsData}
                loading={loadingSubmissions}
                onDataChange={(next) => setSubmissionsData(next)}
                onRefresh={() => refreshSubmissions(adminToken)}
              />
            ) : (
              <>
                {/* Bară de acțiuni și rezumat editorial */}
                <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
                      <BookOpen className="h-4 w-4" />
                      <span>Publicare controlată · Sursa: BibleTalk.tv</span>
                    </p>
                    <h2 className="mt-1 font-serif text-[24px] font-medium text-[#101D35]">
                      Gestionare studii biblice
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#5B6270]">
                      {data?.stats.weeklyRecommendation ??
                        'Recomandare editorială: publică maximum 1 material nou pe săptămână, după verificarea individuală a licenței.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="btn-premium inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md bg-[#CC6F3E] px-4 text-[13.5px] font-semibold text-white hover:bg-[#B85F31]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adaugă studiu biblic</span>
                    </button>
                    <Link
                      to="/studii-biblice"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 text-[13.5px] font-semibold text-[#101D35] hover:border-[#C8A96B]"
                    >
                      <span>Vezi pagina publică</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

            {/* Indicatori rapizi de control editorial */}
            {data && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                  <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Total în listă
                  </p>
                  <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
                    {data.stats.total}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                  <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Publicate activ
                  </p>
                  <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
                    {data.stats.published}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                  <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Pe prima pagină
                  </p>
                  <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
                    {data.stats.featuredOnHome}{' '}
                    <span className="text-[16px] font-normal text-[#5B6270]">
                      / {data.stats.maxHomeFeatured} maxim
                    </span>
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                  <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                    Publicate în ultimele 7 zile
                  </p>
                  <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
                    {data.stats.publishedLast7Days}{' '}
                    <span className="text-[14px] font-normal text-[#8E6F35]">
                      (recomandat: max. 1/săpt.)
                    </span>
                  </p>
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`flex items-start gap-2.5 rounded-lg border p-4 text-[14px] ${
                  feedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Formular adăugare / editare material */}
            {formOpen && (
              <div className="rounded-lg border border-[#D5CCB8] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(16,29,53,0.3)] sm:p-7">
                <div className="flex items-center justify-between gap-4 border-b border-[#E6E3DC] pb-4">
                  <div>
                    <h3 className="font-serif text-[22px] font-medium text-[#101D35]">
                      {editingId
                        ? 'Modifică studiul biblic'
                        : 'Adaugă un studiu biblic nou'}
                    </h3>
                    <p className="text-[13px] text-[#5B6270]">
                      Redare exclusiv din sursa originală BibleTalk.tv (fără descărcare sau
                      găzduire locală).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setEditingId(null);
                    }}
                    aria-label="Închide formularul"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E6E3DC] text-[#5B6270] hover:text-[#101D35]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveForm} className="mt-5 grid gap-5 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="study-title"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Titlu în limba română *
                    </label>
                    <input
                      id="study-title"
                      type="text"
                      required
                      maxLength={160}
                      value={form.titleRo}
                      onChange={(e) => setForm({ ...form, titleRo: e.target.value })}
                      placeholder="Ex.: Pildele Împărăției lui Dumnezeu"
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label
                      htmlFor="study-desc"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Descriere scurtă în limba română *
                    </label>
                    <textarea
                      id="study-desc"
                      required
                      rows={3}
                      maxLength={500}
                      value={form.descriptionRo}
                      onChange={(e) => setForm({ ...form, descriptionRo: e.target.value })}
                      placeholder="Rezumat scurt, clar și fidel conținutului biblic al lecției..."
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="study-category"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Categorie *
                    </label>
                    <select
                      id="study-category"
                      value={form.categoryId}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          categoryId: e.target.value as BibleStudyCategoryId,
                        })
                      }
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="study-author"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Autor (opțional)
                    </label>
                    <input
                      id="study-author"
                      type="text"
                      maxLength={100}
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      placeholder="Ex.: Mike Mazzalongo"
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="study-original-url"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Link original BibleTalk.tv *
                    </label>
                    <input
                      id="study-original-url"
                      type="url"
                      required
                      value={form.originalUrl}
                      onChange={(e) => setForm({ ...form, originalUrl: e.target.value })}
                      placeholder="https://bibletalk.tv/the-kingdom-parables"
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="study-thumb"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Imagine reprezentativă (URL HTTPS, opțional)
                    </label>
                    <input
                      id="study-thumb"
                      type="text"
                      value={form.thumbnailUrl}
                      onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                      placeholder="https://bibletalk.tv/images/series/16x9/..."
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="study-embed-url"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Link player oficial YouTube / Vimeo (opțional)
                    </label>
                    <input
                      id="study-embed-url"
                      type="url"
                      value={form.embedUrl}
                      onChange={(e) => setForm({ ...form, embedUrl: e.target.value })}
                      placeholder="https://www.youtube.com/playlist?list=... sau /embed/..."
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="study-license-url"
                      className="block text-[13.5px] font-semibold text-[#101D35]"
                    >
                      Link licență (implicit CC BY-NC-SA 4.0)
                    </label>
                    <input
                      id="study-license-url"
                      type="url"
                      value={form.licenseUrl}
                      onChange={(e) => setForm({ ...form, licenseUrl: e.target.value })}
                      className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[14.5px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {/* Controale verificare licență, embed, publicare și prima pagină */}
                  <div className="space-y-3 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-4 md:col-span-2">
                    <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[#101D35]">
                      <input
                        type="checkbox"
                        checked={form.licenseVerified}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm({
                            ...form,
                            licenseVerified: checked,
                            published: checked ? form.published : false,
                            featuredOnHome: checked ? form.featuredOnHome : false,
                          });
                        }}
                        className="mt-1 h-4 w-4 accent-[#101D35]"
                      />
                      <span>
                        <strong>Licență verificată individual ({form.licenseName})</strong>{' '}
                        — confirm că am verificat pagina originală BibleTalk.tv și drepturile
                        sunt clare (CC BY-NC-SA 4.0).
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[#101D35]">
                      <input
                        type="checkbox"
                        checked={form.embedAllowed}
                        disabled={!form.embedUrl.trim()}
                        onChange={(e) =>
                          setForm({ ...form, embedAllowed: e.target.checked })
                        }
                        className="mt-1 h-4 w-4 accent-[#101D35] disabled:opacity-40"
                      />
                      <span>
                        <strong>Încorporare player oficial permisă</strong> — afișează
                        playerul oficial YouTube/Vimeo fără modificări (altfel se deschide
                        direct pe BibleTalk.tv).
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[#101D35]">
                      <input
                        type="checkbox"
                        checked={form.published}
                        disabled={!form.licenseVerified}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm({
                            ...form,
                            published: checked,
                            featuredOnHome: checked ? form.featuredOnHome : false,
                          });
                        }}
                        className="mt-1 h-4 w-4 accent-[#CC6F3E] disabled:opacity-40"
                      />
                      <span>
                        <strong>Publicat pe site</strong> (vizibil în pagina Studii Biblice)
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[#101D35]">
                      <input
                        type="checkbox"
                        checked={form.featuredOnHome}
                        disabled={!form.published}
                        onChange={(e) =>
                          setForm({ ...form, featuredOnHome: e.target.checked })
                        }
                        className="mt-1 h-4 w-4 accent-[#8E6F35] disabled:opacity-40"
                      />
                      <span>
                        <strong>Afișează pe prima pagină</strong> (maximum 3 materiale active
                        pe prima pagină)
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 md:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormOpen(false);
                        setEditingId(null);
                      }}
                      className="min-h-[42px] cursor-pointer rounded-md border border-[#E6E3DC] bg-white px-5 text-[14px] font-medium text-[#5B6270] hover:text-[#101D35]"
                    >
                      Anulează
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-premium min-h-[42px] cursor-pointer rounded-md bg-[#101D35] px-6 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
                    >
                      {saving
                        ? 'Se salvează...'
                        : editingId
                          ? 'Salvează modificările'
                          : 'Adaugă studiul'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Lista studiilor administrate */}
            {loadingData ? (
              <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 text-center text-[15px] text-[#5B6270]">
                Se încarcă studiile biblice...
              </div>
            ) : (
              <div className="space-y-4">
                {(data?.items ?? []).map((study) => {
                  const isBusy = busyItemId === study.id;
                  return (
                    <div
                      key={study.id}
                      className="rounded-lg border border-[#E6E3DC] bg-white p-5 transition-colors hover:border-[#D5CCB8]"
                    >
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex flex-col gap-4 sm:flex-row">
                          <img
                            src={study.thumbnailUrl}
                            alt={study.titleRo}
                            referrerPolicy="no-referrer"
                            className="h-28 w-full shrink-0 rounded-md object-cover sm:w-44"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold uppercase">
                              <span className="rounded bg-[#F2F0EA] px-2 py-0.5 text-[#8E6F35]">
                                {categoryMap.get(study.categoryId) || study.categoryId}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 ${
                                  study.published
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {study.published ? 'Publicat' : 'Nepublicat'}
                              </span>
                              {study.featuredOnHome && (
                                <span className="rounded bg-[#CC6F3E]/12 px-2 py-0.5 text-[#CC6F3E]">
                                  Prima pagină
                                </span>
                              )}
                              <span
                                className={`rounded px-2 py-0.5 ${
                                  study.licenseVerified
                                    ? 'bg-[#101D35]/8 text-[#101D35]'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {study.licenseVerified
                                  ? `Licență verificată: ${study.licenseName}`
                                  : 'Licență neverificată'}
                              </span>
                            </div>

                            <h3 className="mt-2 font-serif text-[19px] font-medium text-[#101D35]">
                              {study.titleRo}
                            </h3>
                            <p className="mt-1 text-[13.5px] leading-relaxed text-[#5B6270]">
                              {study.descriptionRo}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#5B6270]">
                              {study.author && <span>Autor: {study.author}</span>}
                              <a
                                href={study.originalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                              >
                                <span>{study.originalUrl}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        </div>

                        {/* Controale rapide */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:max-w-[290px] lg:justify-end">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickPatch(
                                study,
                                { published: !study.published },
                                study.published
                                  ? 'Publicarea a fost dezactivată.'
                                  : 'Materialul a fost publicat.'
                              )
                            }
                            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-3 text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
                              study.published
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                                : 'border-[#E6E3DC] bg-[#FAFAF8] text-[#101D35] hover:border-[#101D35]'
                            }`}
                          >
                            {study.published ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                            <span>{study.published ? 'Dezactivează' : 'Publică'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleQuickPatch(
                                study,
                                { licenseVerified: !study.licenseVerified },
                                study.licenseVerified
                                  ? 'Verificarea licenței a fost revocată (publicare oprită).'
                                  : 'Licența CC BY-NC-SA 4.0 a fost confirmată.'
                              )
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 text-[12.5px] font-semibold text-[#101D35] hover:border-[#C8A96B] disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-[#8E6F35]" />
                            <span>
                              {study.licenseVerified ? 'Licență OK' : 'Confirmă licența'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || !study.published}
                            onClick={() =>
                              handleQuickPatch(
                                study,
                                { featuredOnHome: !study.featuredOnHome },
                                study.featuredOnHome
                                  ? 'Materialul a fost scos de pe prima pagină.'
                                  : 'Materialul apare acum pe prima pagină.'
                              )
                            }
                            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-3 text-[12.5px] font-semibold transition-colors disabled:opacity-45 ${
                              study.featuredOnHome
                                ? 'border-[#CC6F3E]/40 bg-[#CC6F3E]/10 text-[#CC6F3E]'
                                : 'border-[#E6E3DC] bg-white text-[#5B6270] hover:text-[#101D35]'
                            }`}
                          >
                            <Home className="h-3.5 w-3.5" />
                            <span>
                              {study.featuredOnHome
                                ? 'Scoate din Acasă'
                                : 'Pune pe Acasă'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditForm(study)}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 text-[12.5px] font-semibold text-[#101D35] hover:border-[#101D35] disabled:opacity-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Editează</span>
                          </button>

                          {confirmDeleteId === study.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDelete(study.id)}
                                className="min-h-[36px] cursor-pointer rounded-md bg-red-600 px-3 text-[12.5px] font-semibold text-white hover:bg-red-700"
                              >
                                Confirmă ștergerea
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] cursor-pointer rounded-md border border-[#E6E3DC] px-2.5 text-[12px] text-[#5B6270]"
                              >
                                Nu
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(study.id)}
                              aria-label={`Șterge ${study.titleRo}`}
                              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-md border border-[#E6E3DC] bg-white px-2.5 text-[12.5px] text-[#5B6270] hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

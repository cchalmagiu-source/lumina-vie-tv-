import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Edit3,
  ExternalLink,
  Film,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from '../lib/router';
import {
  AdminVideoLibraryResponse,
  createAdminVideoLibraryItem,
  deleteAdminVideoLibraryItem,
  fetchAdminVideoLibrary,
  isSafeExternalHttpsUrl,
  RIGHTS_STATUS_LABEL_MAP,
  RightsStatus,
  updateAdminVideoLibraryItem,
  VideoCategoryId,
  VideoLibraryRecord,
  VideoSourceKey,
} from '../services/videoLibraryApi';

interface AdminVideoLibraryPanelProps {
  adminToken: string;
}

interface LibraryFormState {
  titleOriginal: string;
  titleRo: string;
  descriptionRo: string;
  categoryId: VideoCategoryId;
  sourceKey: VideoSourceKey;
  sourceName: string;
  author: string;
  bibleReference: string;
  durationLabel: string;
  language: string;
  subtitleInfo: string;
  subtitleUrl: string;
  thumbnailUrl: string;
  thumbnailAttribution: string;
  officialUrl: string;
  officialEmbedUrl: string;
  licenseName: string;
  licenseUrl: string;
  onlineRights: boolean;
  cableRights: boolean;
  territories: string;
  translationDubbingAllowed: boolean;
  rightsProofRef: string;
  rightsProofUrl: string;
  rightsStatus: RightsStatus;
  verificationNotes: string;
  cloudMediaUrl: string;
  externalLinkAllowed: boolean;
  published: boolean;
  sourcePackageNote: string;
}

const EMPTY_FORM: LibraryFormState = {
  titleOriginal: '',
  titleRo: '',
  descriptionRo: '',
  categoryId: 'filme-crestine-si-biblice',
  sourceKey: 'alta-sursa',
  sourceName: '',
  author: '',
  bibleReference: '',
  durationLabel: '',
  language: 'Engleză',
  subtitleInfo: 'Necesită subtitrare RO',
  subtitleUrl: '',
  thumbnailUrl: '',
  thumbnailAttribution: '',
  officialUrl: '',
  officialEmbedUrl: '',
  licenseName: 'De verificat',
  licenseUrl: '',
  onlineRights: false,
  cableRights: false,
  territories: 'România / UE',
  translationDubbingAllowed: false,
  rightsProofRef: '',
  rightsProofUrl: '',
  rightsStatus: 'de_verificat',
  verificationNotes: '',
  cloudMediaUrl: '',
  externalLinkAllowed: false,
  published: false,
  sourcePackageNote: '',
};

function recordToForm(r: VideoLibraryRecord): LibraryFormState {
  return {
    titleOriginal: r.titleOriginal,
    titleRo: r.titleRo,
    descriptionRo: r.descriptionRo,
    categoryId: r.categoryId,
    sourceKey: r.sourceKey,
    sourceName: r.sourceName,
    author: r.author,
    bibleReference: r.bibleReference || '',
    durationLabel: r.durationLabel,
    language: r.language,
    subtitleInfo: r.subtitleInfo,
    subtitleUrl: r.subtitleUrl,
    thumbnailUrl: r.thumbnailUrl,
    thumbnailAttribution: r.thumbnailAttribution,
    officialUrl: r.officialUrl,
    officialEmbedUrl: r.officialEmbedUrl || '',
    licenseName: r.licenseName,
    licenseUrl: r.licenseUrl,
    onlineRights: r.onlineRights,
    cableRights: r.cableRights,
    territories: r.territories,
    translationDubbingAllowed: r.translationDubbingAllowed,
    rightsProofRef: r.rightsProofRef,
    rightsProofUrl: r.rightsProofUrl,
    rightsStatus: r.rightsStatus,
    verificationNotes: r.verificationNotes,
    cloudMediaUrl: r.cloudMediaUrl,
    externalLinkAllowed: r.externalLinkAllowed,
    published: r.published,
    sourcePackageNote: r.sourcePackageNote || '',
  };
}

const STATUS_BADGE_CLASSES: Record<RightsStatus, string> = {
  de_verificat: 'bg-amber-50 text-amber-900 border-amber-200',
  asteapta_acordul: 'bg-blue-50 text-blue-900 border-blue-200',
  aprobat_online: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  aprobat_cablu: 'bg-[#101D35] text-white border-[#101D35]',
};

export function AdminVideoLibraryPanel({ adminToken }: AdminVideoLibraryPanelProps) {
  const [data, setData] = useState<AdminVideoLibraryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [statusFilter, setStatusFilter] = useState<RightsStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<VideoCategoryId | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LibraryFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchAdminVideoLibrary(adminToken)
      .then((res) => {
        setData(res);
        setFeedback(null);
      })
      .catch((err) =>
        setFeedback({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Nu am putut încărca registrul drepturilor.',
        })
      )
      .finally(() => setLoading(false));
  }, [adminToken]);

  const categoryMap = useMemo(
    () => new Map((data?.categories || []).map((c) => [c.id, c.label])),
    [data]
  );

  const sourceOptions = useMemo(() => {
    const names = new Set((data?.items || []).map((i) => i.sourceName));
    return [...names].sort();
  }, [data]);

  const filteredItems = useMemo(() => {
    const items = data?.items || [];
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.rightsStatus !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (sourceFilter !== 'all' && item.sourceName !== sourceFilter) return false;
      if (!q) return true;
      return [
        item.titleRo,
        item.titleOriginal,
        item.sourceName,
        item.author,
        item.licenseName,
        item.rightsProofRef,
        item.bibleReference || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [data, statusFilter, categoryFilter, sourceFilter, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setFeedback(null);
  };

  const openEdit = (item: VideoLibraryRecord) => {
    setEditingId(item.id);
    setForm(recordToForm(item));
    setFormOpen(true);
    setFeedback(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const next = editingId
        ? await updateAdminVideoLibraryItem(adminToken, editingId, { ...form })
        : await createAdminVideoLibraryItem(adminToken, { ...form });
      setData(next);
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: 'success',
        text: editingId
          ? 'Fișa din registrul drepturilor a fost actualizată.'
          : 'Materialul a fost adăugat în registrul drepturilor.',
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

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const next = await deleteAdminVideoLibraryItem(adminToken, id);
      setData(next);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Înregistrarea a fost eliminată.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ștergerea a eșuat.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const isStatusApproved =
    form.rightsStatus === 'aprobat_online' || form.rightsStatus === 'aprobat_cablu';

  return (
    <div className="space-y-6">
      {/* Antet */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>Registru drepturi &amp; Bibliotecă video</span>
          </p>
          <h2 className="mt-1 font-serif text-[24px] font-medium text-[#101D35]">
            Controlul drepturilor de difuzare și stocării cloud
          </h2>
          <p className="mt-1 text-[13.5px] text-[#5B6270]">
            Niciun material „De verificat” sau „Așteaptă acordul” nu poate fi publicat sau
            redat în player. Nu se pornesc descărcări masive automate și nu se stochează
            fișiere video în GitHub.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreate}
            className="btn-premium inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-md bg-[#CC6F3E] px-4 text-[13.5px] font-semibold text-white hover:bg-[#B85F31]"
          >
            <Plus className="h-4 w-4" />
            <span>Adaugă în registru</span>
          </button>
          <Link
            to="/emisiuni"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-4 text-[13.5px] font-semibold text-[#101D35] hover:border-[#C8A96B]"
          >
            <span>Vezi Emisiuni</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Statistici rapide */}
      {data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
              Total catalog
            </p>
            <p className="mt-1 font-serif text-[26px] font-medium text-[#101D35]">
              {data.stats.total}
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-amber-900 uppercase">
              De verificat
            </p>
            <p className="mt-1 font-serif text-[26px] font-medium text-amber-950">
              {data.stats.deVerificat}
            </p>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-blue-900 uppercase">
              Așteaptă acordul
            </p>
            <p className="mt-1 font-serif text-[26px] font-medium text-blue-950">
              {data.stats.asteaptaAcordul}
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-emerald-900 uppercase">
              Aprobate online
            </p>
            <p className="mt-1 font-serif text-[26px] font-medium text-emerald-950">
              {data.stats.aprobatOnline}
            </p>
          </div>
          <div className="rounded-lg border border-[#101D35]/20 bg-[#101D35]/5 p-4">
            <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#101D35] uppercase">
              Aprobate cablu
            </p>
            <p className="mt-1 font-serif text-[26px] font-medium text-[#101D35]">
              {data.stats.aprobatCablu}
            </p>
          </div>
        </div>
      )}

      {/* Stare stocare cloud externă */}
      {data && (
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#8E6F35]" />
              <div>
                <h3 className="text-[15.5px] font-semibold text-[#101D35]">
                  Stocare cloud externă (HLS / MP4)
                </h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#5B6270]">
                  Furnizor: <strong className="text-[#101D35]">{data.cloudStorage.provider}</strong> ·
                  Formate suportate: {data.cloudStorage.supportedFormats.join(', ')} ·
                  Descărcare masivă automată: <strong>Oprită</strong> · Fișiere video în
                  GitHub: <strong>Nu (0)</strong>.
                </p>
                {!data.cloudStorage.configured && (
                  <p className="mt-1.5 text-[13px] text-amber-900">
                    Pentru redarea HLS/MP4 din cloud propriu, setează în{' '}
                    <strong>Render → Environment</strong> variabilele{' '}
                    <code>VIDEO_CLOUD_PROVIDER</code>,{' '}
                    <code>VIDEO_CLOUD_BASE_URL</code> și{' '}
                    <code>VIDEO_CLOUD_ALLOWED_HOSTS</code> (ex.: Cloudflare R2, Bunny
                    Stream, Backblaze B2 sau S3 compatibil).
                  </p>
                )}
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold ${
                data.cloudStorage.configured
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-900'
              }`}
            >
              {data.cloudStorage.configured ? 'Configurat' : 'Necesită configurare cloud'}
            </span>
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

      {/* Formular complet Registru drepturi */}
      {formOpen && (
        <div className="rounded-lg border border-[#D5CCB8] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(16,29,53,0.3)] sm:p-7">
          <div className="flex items-center justify-between gap-4 border-b border-[#E6E3DC] pb-4">
            <div>
              <h3 className="font-serif text-[22px] font-medium text-[#101D35]">
                {editingId
                  ? 'Editează fișa din registrul drepturilor'
                  : 'Adaugă înregistrare nouă'}
              </h3>
              <p className="text-[13px] text-[#5B6270]">
                Serverul validează automat toate câmpurile de licență înainte de a permite
                aprobarea sau publicarea.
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

          <form onSubmit={handleSave} className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Titlu original (oficial) *
              </label>
              <input
                type="text"
                required
                value={form.titleOriginal}
                onChange={(e) => setForm({ ...form, titleOriginal: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Titlu în limba română *
              </label>
              <input
                type="text"
                required
                value={form.titleRo}
                onChange={(e) => setForm({ ...form, titleRo: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Descriere în limba română *
              </label>
              <textarea
                required
                rows={2}
                value={form.descriptionRo}
                onChange={(e) => setForm({ ...form, descriptionRo: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Categorie *
              </label>
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value as VideoCategoryId })
                }
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              >
                {(data?.categories || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Status verificare drepturi *
              </label>
              <select
                value={form.rightsStatus}
                onChange={(e) => {
                  const nextStatus = e.target.value as RightsStatus;
                  const approved =
                    nextStatus === 'aprobat_online' || nextStatus === 'aprobat_cablu';
                  setForm({
                    ...form,
                    rightsStatus: nextStatus,
                    published: approved ? form.published : false,
                  });
                }}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] font-semibold text-[#101D35]"
              >
                {(Object.entries(RIGHTS_STATUS_LABEL_MAP) as [RightsStatus, string][]).map(
                  ([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Autor / deținător drepturi
              </label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Sursă oficială (nume)
              </label>
              <input
                type="text"
                value={form.sourceName}
                onChange={(e) => setForm({ ...form, sourceName: e.target.value })}
                placeholder="Ex.: Open Bible Stories / Wikimedia Commons"
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                URL sursă oficială (HTTPS) *
              </label>
              <input
                type="url"
                required
                value={form.officialUrl}
                onChange={(e) => setForm({ ...form, officialUrl: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                URL licență (HTTPS)
              </label>
              <input
                type="url"
                value={form.licenseUrl}
                onChange={(e) => setForm({ ...form, licenseUrl: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Denumire licență
              </label>
              <input
                type="text"
                value={form.licenseName}
                onChange={(e) => setForm({ ...form, licenseName: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Teritorii permise
              </label>
              <input
                type="text"
                value={form.territories}
                onChange={(e) => setForm({ ...form, territories: e.target.value })}
                placeholder="Ex.: România / UE / Internațional"
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Dovadă de acord (referință / nr. contract)
              </label>
              <input
                type="text"
                value={form.rightsProofRef}
                onChange={(e) => setForm({ ...form, rightsProofRef: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                URL dovadă de acord (HTTPS, opțional)
              </label>
              <input
                type="url"
                value={form.rightsProofUrl}
                onChange={(e) => setForm({ ...form, rightsProofUrl: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Durată
              </label>
              <input
                type="text"
                value={form.durationLabel}
                onChange={(e) => setForm({ ...form, durationLabel: e.target.value })}
                placeholder="Ex.: 88 min 12 sec"
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Limbă
              </label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Informații subtitrare
              </label>
              <input
                type="text"
                value={form.subtitleInfo}
                onChange={(e) => setForm({ ...form, subtitleInfo: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                URL subtitrare română (.vtt HTTPS)
              </label>
              <input
                type="url"
                value={form.subtitleUrl}
                onChange={(e) => setForm({ ...form, subtitleUrl: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[13px] font-semibold text-[#101D35]">
                URL player oficial încorporat (YouTube nocookie / Vimeo HTTPS)
              </label>
              <input
                type="url"
                value={form.officialEmbedUrl}
                onChange={(e) => setForm({ ...form, officialEmbedUrl: e.target.value })}
                placeholder="https://www.youtube-nocookie.com/embed/VIDEO_ID"
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 font-mono text-[13px] text-[#101D35]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Adresă fișier cloud extern (HLS .m3u8 / MP4 / WebM HTTPS)
              </label>
              <input
                type="url"
                value={form.cloudMediaUrl}
                onChange={(e) => setForm({ ...form, cloudMediaUrl: e.target.value })}
                placeholder="https://cdn.domeniu-tau.ro/video/episod.m3u8"
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 font-mono text-[13px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Imagine autorizată (HTTPS)
              </label>
              <input
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Atribuire imagine
              </label>
              <input
                type="text"
                value={form.thumbnailAttribution}
                onChange={(e) =>
                  setForm({ ...form, thumbnailAttribution: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[14px] text-[#101D35]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[13px] font-semibold text-[#101D35]">
                Note verificare drepturi / restricții
              </label>
              <textarea
                rows={3}
                value={form.verificationNotes}
                onChange={(e) =>
                  setForm({ ...form, verificationNotes: e.target.value })
                }
                className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 py-2 text-[13.5px] text-[#101D35]"
              />
            </div>

            <div className="grid gap-3 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-4 sm:grid-cols-2 md:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[#101D35]">
                <input
                  type="checkbox"
                  checked={form.onlineRights}
                  onChange={(e) => setForm({ ...form, onlineRights: e.target.checked })}
                  className="h-4 w-4 accent-[#101D35]"
                />
                <span>Drepturi online confirmate</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[#101D35]">
                <input
                  type="checkbox"
                  checked={form.cableRights}
                  onChange={(e) => setForm({ ...form, cableRights: e.target.checked })}
                  className="h-4 w-4 accent-[#101D35]"
                />
                <span>Drepturi cablu TV confirmate</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[#101D35]">
                <input
                  type="checkbox"
                  checked={form.translationDubbingAllowed}
                  onChange={(e) =>
                    setForm({ ...form, translationDubbingAllowed: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#101D35]"
                />
                <span>Traducere / subtitrare / dublaj permis</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[#101D35]">
                <input
                  type="checkbox"
                  checked={form.externalLinkAllowed}
                  onChange={(e) =>
                    setForm({ ...form, externalLinkAllowed: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#8E6F35]"
                />
                <span>Permite link extern oficial (separat de player)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[#101D35] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.published}
                  disabled={!isStatusApproved}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  className="h-4 w-4 accent-[#CC6F3E] disabled:opacity-40"
                />
                <span>
                  <strong>Publicat în biblioteca publică</strong> (disponibil doar pentru
                  status „Aprobat pentru online” sau „Aprobat pentru cablu”)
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
                {saving ? 'Se salvează...' : 'Salvează în registru'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filtre registru */}
      <div className="grid gap-3 rounded-lg border border-[#E6E3DC] bg-white p-4 md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#5B6270]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Caută titlu, sursă, licență..."
            className="min-h-[40px] w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] py-2 pr-3 pl-9 text-[13.5px] text-[#101D35]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RightsStatus | 'all')}
          className="min-h-[40px] rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 text-[13.5px] text-[#101D35]"
        >
          <option value="all">Toate statusurile</option>
          {(Object.entries(RIGHTS_STATUS_LABEL_MAP) as [RightsStatus, string][]).map(
            ([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            )
          )}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as VideoCategoryId | 'all')}
          className="min-h-[40px] rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 text-[13.5px] text-[#101D35]"
        >
          <option value="all">Toate categoriile</option>
          {(data?.categories || []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="min-h-[40px] rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3 text-[13.5px] text-[#101D35]"
        >
          <option value="all">Toate sursele ({sourceOptions.length})</option>
          {sourceOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Listă registru */}
      {loading ? (
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 text-center text-[15px] text-[#5B6270]">
          Se încarcă registrul de drepturi...
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[13px] text-[#5B6270]">
            Afișate <strong className="text-[#101D35]">{filteredItems.length}</strong>{' '}
            înregistrări din {data?.items.length || 0}.
          </p>

          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#E6E3DC] bg-white p-4 transition-colors hover:border-[#D5CCB8] sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold uppercase ${STATUS_BADGE_CLASSES[item.rightsStatus]}`}
                      >
                        {(item.rightsStatus === 'de_verificat' ||
                          item.rightsStatus === 'asteapta_acordul') && (
                          <Lock className="h-3 w-3" />
                        )}
                        <span>{RIGHTS_STATUS_LABEL_MAP[item.rightsStatus]}</span>
                      </span>
                      <span className="rounded bg-[#F2F0EA] px-2 py-0.5 text-[11px] font-semibold text-[#8E6F35]">
                        {item.sourceName}
                      </span>
                      <span className="text-[11.5px] text-[#5B6270]">
                        {categoryMap.get(item.categoryId) || item.categoryId}
                      </span>
                      {item.published && (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                          <Film className="h-3 w-3" />
                          <span>Publicat</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-[18px] font-medium text-[#101D35]">
                      {item.titleRo}
                    </h3>
                    <p className="text-[12.5px] text-[#5B6270]">
                      <strong className="text-[#101D35]">Autor:</strong>{' '}
                      {item.author || 'Necompletat'} ·{' '}
                      <strong className="text-[#101D35]">Licență:</strong>{' '}
                      {item.licenseName} ·{' '}
                      <strong className="text-[#101D35]">Player:</strong>{' '}
                      {item.cloudMediaUrl
                        ? `Cloud ${item.mediaFormat.toUpperCase()}`
                        : item.officialEmbedUrl
                          ? 'Embed oficial'
                          : 'neîncărcat'}
                    </p>
                    <p className="text-[12.5px] text-[#5B6270]">
                      <strong className="text-[#101D35]">Online:</strong>{' '}
                      {item.onlineRights ? 'Da' : 'Nu'} ·{' '}
                      <strong className="text-[#101D35]">Cablu:</strong>{' '}
                      {item.cableRights ? 'Da' : 'Nu'} ·{' '}
                      <strong className="text-[#101D35]">Traducere/Dublaj:</strong>{' '}
                      {item.translationDubbingAllowed ? 'Da' : 'Nu'} ·{' '}
                      <strong className="text-[#101D35]">Link extern:</strong>{' '}
                      {item.externalLinkAllowed ? 'Permis' : 'Doar admin'}
                    </p>
                    {isSafeExternalHttpsUrl(item.officialUrl) && (
                      <a
                        href={item.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#8E6F35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#101D35]"
                      >
                        <span className="truncate max-w-[360px]">{item.officialUrl}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(item)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 text-[12.5px] font-semibold text-[#101D35] hover:border-[#101D35] disabled:opacity-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Verifică / Editează</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item.id)}
                          className="min-h-[36px] cursor-pointer rounded-md bg-red-600 px-3 text-[12px] font-semibold text-white hover:bg-red-700"
                        >
                          Confirmă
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Șterge ${item.titleRo}`}
                        className="inline-flex min-h-[36px] cursor-pointer items-center rounded-md border border-[#E6E3DC] bg-white px-2.5 text-[#5B6270] hover:border-red-300 hover:text-red-700 disabled:opacity-50"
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
    </div>
  );
}

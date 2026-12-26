import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  EyeOff,
  HeartHandshake,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from '../lib/router';
import {
  AdminSubmissionsResponse,
  PrayerOrTestimonyAdminItem,
  SubmissionStatus,
  deleteAdminSubmission,
  updateAdminSubmission,
} from '../services/prayerTestimoniesApi';

type AdminFilter = 'all' | 'pending_testimonies' | 'approved_testimonies' | 'prayers';

interface AdminPrayerTestimoniesPanelProps {
  adminToken: string;
  data: AdminSubmissionsResponse | null;
  loading: boolean;
  onDataChange: (next: AdminSubmissionsResponse) => void;
  onRefresh: () => void;
}

function formatDateTimeRo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ro-RO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Bucharest',
  }).format(date);
}

function statusMeta(status: SubmissionStatus): { label: string; className: string } {
  switch (status) {
    case 'private_received':
      return {
        label: 'Primită · Privată',
        className: 'bg-[#101D35]/10 text-[#101D35]',
      };
    case 'prayed':
      return {
        label: 'În rugăciune · Privată',
        className: 'bg-emerald-50 text-emerald-800',
      };
    case 'pending_review':
      return {
        label: 'În așteptare aprobare',
        className: 'bg-amber-50 text-amber-800',
      };
    case 'approved':
      return {
        label: 'Publicată pe site',
        className: 'bg-emerald-50 text-emerald-800',
      };
    case 'rejected':
      return {
        label: 'Respinsă (nepublicată)',
        className: 'bg-slate-100 text-slate-600',
      };
  }
}

export function AdminPrayerTestimoniesPanel({
  adminToken,
  data,
  loading,
  onDataChange,
  onRefresh,
}: AdminPrayerTestimoniesPanelProps) {
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    anonymous: false,
    displayName: '',
    title: '',
    message: '',
  });
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const items = data?.items ?? [];
  const counts = data?.counts ?? {
    total: 0,
    prayersUnread: 0,
    prayersTotal: 0,
    testimoniesPending: 0,
    testimoniesApproved: 0,
  };

  const filteredItems = useMemo(() => {
    switch (filter) {
      case 'pending_testimonies':
        return items.filter(
          (item) => item.type === 'testimony' && item.status === 'pending_review'
        );
      case 'approved_testimonies':
        return items.filter(
          (item) => item.type === 'testimony' && item.status === 'approved'
        );
      case 'prayers':
        return items.filter((item) => item.type === 'prayer');
      default:
        return items;
    }
  }, [items, filter]);

  const handleStatusChange = async (
    item: PrayerOrTestimonyAdminItem,
    nextStatus: SubmissionStatus,
    successText: string
  ) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const next = await updateAdminSubmission(adminToken, item.id, {
        status: nextStatus,
      });
      onDataChange(next);
      setFeedback({ type: 'success', text: successText });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Actualizarea a eșuat.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (item: PrayerOrTestimonyAdminItem) => {
    setEditingId(item.id);
    setEditForm({
      anonymous: item.anonymous,
      displayName: item.anonymous ? '' : item.displayName,
      title: item.title,
      message: item.message,
    });
    setFeedback(null);
  };

  const handleSaveEdit = async (e: FormEvent, itemId: string) => {
    e.preventDefault();
    setBusyId(itemId);
    setFeedback(null);
    try {
      const next = await updateAdminSubmission(adminToken, itemId, {
        anonymous: editForm.anonymous,
        displayName: editForm.anonymous ? 'Anonim' : editForm.displayName,
        title: editForm.title,
        message: editForm.message,
      });
      onDataChange(next);
      setEditingId(null);
      setFeedback({
        type: 'success',
        text: 'Textul și datele afișate au fost actualizate.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Salvarea a eșuat.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const next = await deleteAdminSubmission(adminToken, id);
      onDataChange(next);
      setConfirmDeleteId(null);
      if (editingId === id) setEditingId(null);
      setFeedback({
        type: 'success',
        text: 'Înregistrarea și datele personale asociate au fost șterse definitiv.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ștergerea a eșuat.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Bară de rezumat */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            <ShieldCheck className="h-4 w-4" />
            <span>Confidențialitate și moderare</span>
          </p>
          <h2 className="mt-1 font-serif text-[24px] font-medium text-[#101D35]">
            Cereri de rugăciune și mărturii
          </h2>
          <p className="mt-1 text-[13.5px] text-[#5B6270]">
            Cererile de rugăciune rămân mereu private și nu pot fi publicate. Mărturiile apar pe
            site exclusiv după aprobarea ta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3.5 text-[13px] font-semibold text-[#101D35] hover:border-[#C8A96B]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reîmprospătează</span>
          </button>
          <Link
            to="/rugaciune-si-marturii"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3.5 text-[13px] font-semibold text-[#101D35] hover:border-[#C8A96B]"
          >
            <span>Vezi pagina publică</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Indicatori */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
            Cereri private noi
          </p>
          <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
            {counts.prayersUnread}
          </p>
        </div>
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
            Total cereri rugăciune
          </p>
          <p className="mt-1 font-serif text-[28px] font-medium text-[#101D35]">
            {counts.prayersTotal}
          </p>
        </div>
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
            Mărturii în așteptare
          </p>
          <p className="mt-1 font-serif text-[28px] font-medium text-[#CC6F3E]">
            {counts.testimoniesPending}
          </p>
        </div>
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
            Mărturii publicate
          </p>
          <p className="mt-1 font-serif text-[28px] font-medium text-emerald-800">
            {counts.testimoniesApproved}
          </p>
        </div>
      </div>

      {/* Filtre rapide */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `Toate (${counts.total})` },
            {
              id: 'pending_testimonies',
              label: `Mărturii în așteptare (${counts.testimoniesPending})`,
            },
            {
              id: 'approved_testimonies',
              label: `Mărturii publicate (${counts.testimoniesApproved})`,
            },
            {
              id: 'prayers',
              label: `Cereri de rugăciune private (${counts.prayersTotal})`,
            },
          ] as { id: AdminFilter; label: string }[]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] cursor-pointer rounded-md border px-3.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-[#101D35] bg-[#101D35] text-white'
                  : 'border-[#E6E3DC] bg-white text-[#5B6270] hover:border-[#C8A96B] hover:text-[#101D35]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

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

      {/* Listă mesaje */}
      {loading ? (
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 text-center text-[15px] text-[#5B6270]">
          Se încarcă cererile de rugăciune și mărturiile...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D8D3C8] bg-white p-10 text-center">
          <p className="font-serif text-[19px] font-medium text-[#101D35]">
            Nu există înregistrări în această categorie
          </p>
          <p className="mt-1.5 text-[14px] text-[#5B6270]">
            Mesajele trimise de vizitatori prin pagina Rugăciune și Mărturii vor apărea aici.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const isBusy = busyId === item.id;
            const isEditing = editingId === item.id;
            const badge = statusMeta(item.status);

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#E6E3DC] bg-white p-5 transition-colors hover:border-[#D5CCB8]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    {/* Etichete */}
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold uppercase">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                          item.type === 'prayer'
                            ? 'bg-[#101D35] text-[#C8A96B]'
                            : 'bg-[#F2F0EA] text-[#8E6F35]'
                        }`}
                      >
                        {item.type === 'prayer' ? (
                          <HeartHandshake className="h-3 w-3" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        <span>
                          {item.type === 'prayer' ? 'Cerere de rugăciune' : 'Mărturie'}
                        </span>
                      </span>

                      <span className={`rounded px-2 py-0.5 ${badge.className}`}>
                        {badge.label}
                      </span>

                      {item.isPrivate && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                          <Lock className="h-3 w-3" />
                          <span>Privat</span>
                        </span>
                      )}

                      <span className="font-normal normal-case text-[#707683]">
                        {formatDateTimeRo(item.createdAt)}
                      </span>
                    </div>

                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(e, item.id)}
                        className="mt-4 space-y-3 rounded-md border border-[#D8D3C8] bg-[#FAFAF8] p-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-[13px] font-semibold text-[#101D35]">
                            Editează / anonimizează înainte de publicare
                          </p>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Anulează editarea"
                            className="cursor-pointer text-[#5B6270] hover:text-[#101D35]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
                          <div>
                            <label className="block text-[12px] font-semibold text-[#101D35]">
                              Nume afișat
                            </label>
                            <input
                              type="text"
                              maxLength={80}
                              disabled={editForm.anonymous}
                              value={editForm.anonymous ? 'Anonim' : editForm.displayName}
                              onChange={(e) =>
                                setEditForm({ ...editForm, displayName: e.target.value })
                              }
                              className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-[14px] text-[#101D35] disabled:bg-[#F2F0EA]"
                            />
                          </div>
                          <label className="flex min-h-[38px] cursor-pointer items-center gap-2 text-[13px] text-[#101D35]">
                            <input
                              type="checkbox"
                              checked={editForm.anonymous}
                              onChange={(e) =>
                                setEditForm({ ...editForm, anonymous: e.target.checked })
                              }
                              className="h-4 w-4 accent-[#101D35]"
                            />
                            <span>Afișează ca „Anonim”</span>
                          </label>
                        </div>

                        <div>
                          <label className="block text-[12px] font-semibold text-[#101D35]">
                            Titlu (opțional)
                          </label>
                          <input
                            type="text"
                            maxLength={140}
                            value={editForm.title}
                            onChange={(e) =>
                              setEditForm({ ...editForm, title: e.target.value })
                            }
                            className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-[14px] text-[#101D35]"
                          />
                        </div>

                        <div>
                          <label className="block text-[12px] font-semibold text-[#101D35]">
                            Text mesaj
                          </label>
                          <textarea
                            rows={4}
                            required
                            maxLength={2500}
                            value={editForm.message}
                            onChange={(e) =>
                              setEditForm({ ...editForm, message: e.target.value })
                            }
                            className="mt-1 w-full rounded-md border border-[#D8D3C8] bg-white px-3 py-2 text-[14px] text-[#101D35]"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-[36px] cursor-pointer rounded-md border border-[#E6E3DC] bg-white px-3.5 text-[12.5px] font-medium text-[#5B6270]"
                          >
                            Anulează
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="min-h-[36px] cursor-pointer rounded-md bg-[#101D35] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-50"
                          >
                            Salvează modificările
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        {item.title && (
                          <h3 className="mt-2.5 font-serif text-[19px] font-medium text-[#101D35]">
                            {item.title}
                          </h3>
                        )}
                        <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-[#2C323B]">
                          {item.message}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[#5B6270]">
                          <span>
                            Semnătură:{' '}
                            <strong className="text-[#101D35]">
                              {item.anonymous ? 'Anonim' : item.displayName || 'Anonim'}
                            </strong>
                          </span>
                          <span className="text-emerald-800">
                            Acord GDPR confirmat
                          </span>
                        </div>

                        {(item.contactEmail || item.contactPhone) && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] px-3 py-2 text-[12.5px] text-[#5B6270]">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#101D35]">
                              <Lock className="h-3 w-3 text-[#8E6F35]" />
                              Date contact (strict private):
                            </span>
                            {item.contactEmail && (
                              <a
                                href={`mailto:${item.contactEmail}`}
                                className="inline-flex items-center gap-1 text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                              >
                                <Mail className="h-3 w-3" />
                                <span>{item.contactEmail}</span>
                              </a>
                            )}
                            {item.contactPhone && (
                              <a
                                href={`tel:${item.contactPhone}`}
                                className="inline-flex items-center gap-1 text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                              >
                                <Phone className="h-3 w-3" />
                                <span>{item.contactPhone}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Acțiuni de moderare */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:max-w-[290px] lg:justify-end">
                    {item.type === 'prayer' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(
                            item,
                            item.status === 'prayed' ? 'private_received' : 'prayed',
                            item.status === 'prayed'
                              ? 'Cererea a fost marcată ca primită.'
                              : 'Cererea a fost marcată „În rugăciune” (rămâne privată).'
                          )
                        }
                        className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border px-3 text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
                          item.status === 'prayed'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                            : 'border-[#101D35] bg-[#101D35] text-white hover:bg-[#1B2F54]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {item.status === 'prayed'
                            ? 'În rugăciune ✓'
                            : 'Marchează „În rugăciune”'}
                        </span>
                      </button>
                    ) : (
                      <>
                        {item.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(
                                item,
                                'approved',
                                'Mărturia a fost aprobată și publicată pe site (fără date de contact).'
                              )
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md bg-emerald-700 px-3 text-[12.5px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Aprobă și publică</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(
                                item,
                                'pending_review',
                                'Mărturia a fost retrasă de pe site și mutată în așteptare.'
                              )
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 text-[12.5px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Retrage de pe site</span>
                          </button>
                        )}

                        {item.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(
                                item,
                                'rejected',
                                'Mărturia a fost respinsă și nu apare public.'
                              )
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 text-[12.5px] font-semibold text-[#5B6270] hover:border-red-200 hover:text-red-700 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Respinge</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEdit(item)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E3DC] bg-white px-3 text-[12.5px] font-semibold text-[#101D35] hover:border-[#101D35] disabled:opacity-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Editează</span>
                        </button>
                      </>
                    )}

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(item.id)}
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label="Șterge definitiv (GDPR)"
                        title="Șterge definitiv (GDPR)"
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
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Radio,
  RefreshCw,
} from 'lucide-react';
import {
  AdminYouTubeLiveStatus,
  DEFAULT_YOUTUBE_LIVE_CHANNEL_URL,
  fetchAdminYouTubeLiveStatus,
  refreshAdminYouTubeLiveStatus,
} from '../services/liveStatusApi';

interface AdminYouTubeLivePanelProps {
  adminToken: string;
}

export function AdminYouTubeLivePanel({ adminToken }: AdminYouTubeLivePanelProps) {
  const [status, setStatus] = useState<AdminYouTubeLiveStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAdminYouTubeLiveStatus(adminToken)
      .then((data) => setStatus(data))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'Nu am putut încărca starea detectării YouTube Live.'
        )
      )
      .finally(() => setLoading(false));
  }, [adminToken]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const next = await refreshAdminYouTubeLiveStatus(adminToken);
      setStatus(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Verificarea imediată a eșuat.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const channelUrl = status?.channelUrl || DEFAULT_YOUTUBE_LIVE_CHANNEL_URL;
  const formattedCheckedAt = status?.checkedAt
    ? new Date(status.checkedAt).toLocaleString('ro-RO', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
      })
    : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            <Radio className="h-4 w-4" />
            <span>YouTube Live · Detectare automată gratuită</span>
          </p>
          <h2 className="mt-1 font-serif text-[24px] font-medium text-[#101D35]">
            Detectare automată YouTube Live
          </h2>
          <p className="mt-1 text-[13.5px] text-[#5B6270]">
            Când canalul{' '}
            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
            >
              {status?.channelHandle || '@robertbardan82'}
            </a>{' '}
            emite live pe YouTube, playerul principal comută automat pe transmisiune și
            revine la Rapture Ready TV după încheiere.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="btn-premium inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#101D35] px-4 text-[13.5px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Se verifică...' : 'Verifică acum'}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-[14px] text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-lg border border-[#E6E3DC] bg-white p-8 text-center text-[15px] text-[#5B6270]">
          Se verifică canalul YouTube Live...
        </div>
      ) : (
        status && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Stare detectare
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[16px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Activă (gratuit)</span>
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Stare curentă
                </p>
                <p
                  className={`mt-1 text-[16px] font-semibold ${
                    status.isLive ? 'text-red-700' : 'text-[#101D35]'
                  }`}
                >
                  {status.isLive ? 'LIVE pe YouTube' : 'Offline (Rapture Ready TV)'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Mod detectare
                </p>
                <p className="mt-1 text-[13.5px] font-semibold text-[#101D35]">
                  {status.detectionMethod === 'api_key'
                    ? 'YouTube Data API v3'
                    : 'Pagină publică (fără cheie API)'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Interval verificare
                </p>
                <p className="mt-1 text-[16px] font-semibold text-[#101D35]">
                  {status.cacheTtlSeconds} secunde
                </p>
              </div>
            </div>

            {status.lastError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-[14px] text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{status.lastError}</span>
              </div>
            )}

            {status.isLive && status.permalinkUrl && (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[12px] font-bold tracking-[0.08em] text-red-700 uppercase">
                    Transmisiune live activă
                  </p>
                  <p className="mt-1 font-serif text-[19px] font-medium text-[#101D35]">
                    {status.title || 'Lumina Vie TV — În direct'}
                  </p>
                </div>
                <a
                  href={status.permalinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md bg-red-700 px-4 text-[13px] font-semibold text-white hover:bg-red-800"
                >
                  <span>Deschide pe YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            <div className="rounded-lg border border-[#E6E3DC] bg-white p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h3 className="font-serif text-[20px] font-medium text-[#101D35]">
                  Canal monitorizat automat
                </h3>
                <a
                  href={channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#101D35] underline decoration-[#C8A96B] underline-offset-2 hover:text-[#CC6F3E]"
                >
                  <span>Deschide canalul YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <dl className="mt-4 grid gap-3 text-[14px] text-[#5B6270] sm:grid-cols-3">
                <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] uppercase">
                    Handle canal
                  </dt>
                  <dd className="mt-1 font-mono text-[13.5px] font-semibold text-[#101D35]">
                    {status.channelHandle}
                  </dd>
                </div>
                <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] uppercase">
                    ID permanent canal
                  </dt>
                  <dd className="mt-1 truncate font-mono text-[13px] font-semibold text-[#101D35]">
                    {status.channelId}
                  </dd>
                </div>
                <div className="rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3">
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] uppercase">
                    Ultima verificare
                  </dt>
                  <dd className="mt-1 text-[13.5px] font-semibold text-[#101D35]">
                    {formattedCheckedAt}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-[13.5px] leading-relaxed text-[#5B6270]">
                Detectarea funcționează <strong className="text-[#101D35]">gratuit, fără nicio cheie API</strong>.
                Opțional, dacă dorești schimbarea canalului sau utilizarea YouTube Data API v3,
                poți seta în <strong className="text-[#101D35]">Render → serviciul tău → Environment</strong>{' '}
                variabilele <code>YOUTUBE_LIVE_CHANNEL_HANDLE</code>,{' '}
                <code>YOUTUBE_LIVE_CHANNEL_ID</code> și opțional <code>YOUTUBE_API_KEY</code>.
              </p>
            </div>
          </>
        )
      )}
    </div>
  );
}

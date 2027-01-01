import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { ORGANIZATION } from '../data/siteData';
import {
  AdminFacebookLiveStatus,
  fetchAdminFacebookLiveStatus,
  refreshAdminFacebookLiveStatus,
} from '../services/liveStatusApi';

interface AdminFacebookLivePanelProps {
  adminToken: string;
}

export function AdminFacebookLivePanel({ adminToken }: AdminFacebookLivePanelProps) {
  const [status, setStatus] = useState<AdminFacebookLiveStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchAdminFacebookLiveStatus(adminToken)
      .then((data) => setStatus(data))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'Nu am putut încărca starea detectării Facebook Live.'
        )
      )
      .finally(() => setLoading(false));
  }, [adminToken]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const next = await refreshAdminFacebookLiveStatus(adminToken);
      setStatus(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Verificarea imediată a eșuat.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E6E3DC] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            <Radio className="h-4 w-4" />
            <span>Meta Graph API · Verificare automată</span>
          </p>
          <h2 className="mt-1 font-serif text-[24px] font-medium text-[#101D35]">
            Detectare automată Facebook Live
          </h2>
          <p className="mt-1 text-[13.5px] text-[#5B6270]">
            Când pagina oficială emite live pe Facebook, playerul principal comută automat
            pe transmisiunea Lumina Vie TV și revine la Rapture Ready TV după încheiere.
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
          Se verifică configurația Facebook Live...
        </div>
      ) : (
        status && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Configurare chei
                </p>
                <p
                  className={`mt-1 inline-flex items-center gap-1.5 text-[16px] font-semibold ${
                    status.configured ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {status.configured ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Activă</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4" />
                      <span>Neconfigurată</span>
                    </>
                  )}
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
                  {status.isLive ? 'LIVE pe Facebook' : 'Offline (Rapture Ready TV)'}
                </p>
              </div>

              <div className="rounded-lg border border-[#E6E3DC] bg-white p-4">
                <p className="text-[12px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
                  Variabile server
                </p>
                <p className="mt-1 text-[13.5px] text-[#101D35]">
                  Page ID: <strong>{status.pageIdConfigured ? 'OK' : 'lipsă'}</strong> ·
                  Token: <strong>{status.accessTokenConfigured ? 'OK' : 'lipsă'}</strong>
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
                  <span>Deschide pe Facebook</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {!status.configured && (
              <div className="rounded-lg border border-[#E6E3DC] bg-white p-6">
                <h3 className="font-serif text-[20px] font-medium text-[#101D35]">
                  Cum activezi detectarea automată (în Render → Environment)
                </h3>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14px] leading-relaxed text-[#5B6270]">
                  <li>
                    Creează o aplicație în{' '}
                    <strong className="text-[#101D35]">Meta for Developers</strong>{' '}
                    (developers.facebook.com) și generează un{' '}
                    <strong className="text-[#101D35]">Page Access Token</strong> pe termen
                    lung cu permisiunile <code>pages_read_engagement</code> și{' '}
                    <code>pages_show_list</code> pentru pagina{' '}
                    <a
                      href={ORGANIZATION.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#101D35] underline decoration-[#C8A96B] underline-offset-2"
                    >
                      facebook.com/luminavietv
                    </a>
                    .
                  </li>
                  <li>
                    Adaugă în <strong className="text-[#101D35]">Render → serviciul tău → Environment</strong>{' '}
                    variabilele private (fără prefixul <code>VITE_</code>):
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 font-mono text-[13px] text-[#101D35]">
                      <li>FACEBOOK_PAGE_ID</li>
                      <li>FACEBOOK_PAGE_ACCESS_TOKEN</li>
                    </ul>
                  </li>
                  <li>
                    Apasă <strong className="text-[#101D35]">Save, rebuild, and deploy</strong>{' '}
                    și apoi revino aici și apasă <strong>„Verifică acum”</strong>.
                  </li>
                </ol>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}

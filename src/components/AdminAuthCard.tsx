import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Lock,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  AdminAuthStatusResponse,
  confirmAdminSetup,
  initAdminSetup,
  loginAdminStep1,
  verifyAdminTwoFactor,
} from '../services/bibleStudiesApi';

interface AdminAuthCardProps {
  authStatus: AdminAuthStatusResponse | null;
  onAuthenticated: (
    token: string,
    updatedStatus?: AdminAuthStatusResponse,
    recoveryNotice?: string
  ) => void;
}

interface PendingSetupView {
  setupToken: string;
  qrCodeDataUrl: string;
  manualKey: string;
  username: string;
  isEnvEnroll?: boolean;
}

export function AdminAuthCard({ authStatus, onAuthenticated }: AdminAuthCardProps) {
  const isSetupMode =
    authStatus !== null &&
    (authStatus.mode === 'unclaimed' || authStatus.mode === 'legacy_upgrade');
  const isLegacyUpgrade = authStatus?.mode === 'legacy_upgrade';

  // Câmpuri Pasul 1 (Login / Setup)
  const [currentPassword, setCurrentPassword] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Stare Pasul 2 — Configurare 2FA (QR + cod de confirmare)
  const [pendingSetup, setPendingSetup] = useState<PendingSetupView | null>(null);
  const [setupCode, setSetupCode] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);

  // Stare Pasul 3 — Afișare coduri de recuperare o singură dată
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [pendingTokenAfterRecovery, setPendingTokenAfterRecovery] = useState<
    string | null
  >(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Stare Pasul 2 — Login 2FA
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const copyText = (text: string, onDone: () => void) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        onDone();
        setTimeout(() => {
          setCopiedKey(false);
          setCopiedCodes(false);
        }, 2500);
      })
      .catch(() => {
        // Ignorăm dacă browserul blochează clipboard-ul
      });
  };

  const handleSetupInit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedUser = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(normalizedUser)) {
      setError(
        'Numele de utilizator trebuie să aibă între 3 și 40 de caractere (litere mici, cifre, punct, cratimă sau liniuță jos).'
      );
      return;
    }
    if (password.trim().length < 10 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Noua parolă trebuie să aibă minim 10 caractere, litere și cifre.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await initAdminSetup({
        username: normalizedUser,
        password,
        currentPassword: isLegacyUpgrade ? currentPassword : undefined,
      });
      setPendingSetup({
        setupToken: res.setupToken,
        qrCodeDataUrl: res.qrCodeDataUrl,
        manualKey: res.manualKey,
        username: res.username,
      });
      setPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Configurarea a eșuat.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingSetup) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await confirmAdminSetup({
        setupToken: pendingSetup.setupToken,
        totpCode: setupCode,
      });
      setRecoveryCodes(res.recoveryCodes);
      setPendingTokenAfterRecovery(res.token);
      setPendingSetup(null);
      setSetupCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Codul introdus este incorect.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginStep1 = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginAdminStep1({ username, password });
      setPassword('');
      if (res.enrollmentRequired) {
        setPendingSetup({
          setupToken: res.setupToken,
          qrCodeDataUrl: res.qrCodeDataUrl,
          manualKey: res.manualKey,
          username: res.username,
          isEnvEnroll: true,
        });
      } else {
        setMfaToken(res.mfaToken);
        setMfaCode('');
        setUseRecoveryCode(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Numele de utilizator sau parola este incorectă.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyMfa = async (e: FormEvent) => {
    e.preventDefault();
    if (!mfaToken) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await verifyAdminTwoFactor({
        mfaToken,
        code: mfaCode,
        useRecoveryCode,
      });
      const notice =
        res.method === 'recovery'
          ? `Te-ai conectat folosind un cod de recuperare. Mai ai ${res.remainingRecoveryCodes ?? 0} coduri nefolosite.`
          : undefined;
      setMfaToken(null);
      setMfaCode('');
      onAuthenticated(res.token, undefined, notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Codul de verificare este incorect.');
    } finally {
      setSubmitting(false);
    }
  };

  // ECRAN 3: Coduri de recuperare afișate O SINGURĂ DATĂ după activarea 2FA
  if (recoveryCodes && pendingTokenAfterRecovery) {
    return (
      <div className="mx-auto max-w-lg rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-emerald-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
              Verificarea în 2 pași este activă
            </h2>
            <p className="text-[13px] text-[#5B6270]">
              Salvează aceste coduri de recuperare într-un loc sigur.
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900">
          Fiecare cod poate fi folosit <strong>o singură dată</strong> dacă pierzi accesul
          la telefon. Codurile nu vor mai putea fi afișate după ce închizi acest ecran.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-4 font-mono text-[14px] font-semibold tracking-wider text-[#101D35]">
          {recoveryCodes.map((code) => (
            <div
              key={code}
              className="rounded border border-[#E6E3DC] bg-white px-3 py-2 text-center"
            >
              {code}
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              copyText(recoveryCodes.join('\n'), () => setCopiedCodes(true))
            }
            className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#D8D3C8] bg-white px-4 text-[13.5px] font-semibold text-[#101D35] hover:border-[#101D35]"
          >
            {copiedCodes ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                <span>Coduri copiate</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copiază toate codurile</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const token = pendingTokenAfterRecovery;
              setRecoveryCodes(null);
              setPendingTokenAfterRecovery(null);
              onAuthenticated(token, {
                configured: true,
                mode: authStatus?.mode === 'env' ? 'env' : 'claimed',
                totpConfigured: true,
                authenticated: true,
              });
            }}
            className="btn-premium inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[13.5px] font-semibold text-white hover:bg-[#1B2F54]"
          >
            Am salvat — intră în panou
          </button>
        </div>
      </div>
    );
  }

  // ECRAN 2A: Scanare QR + confirmare cod TOTP la configurarea inițială / înrolare 2FA
  if (pendingSetup) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
            <Smartphone className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
              Pasul 2: Activează 2FA
            </h2>
            <p className="text-[13px] text-[#5B6270]">
              Scanează codul QR cu o aplicație de autentificare.
            </p>
          </div>
        </div>

        <p className="mt-4 text-[13.5px] leading-relaxed text-[#5B6270]">
          Deschide <strong>Google Authenticator</strong>,{' '}
          <strong>Microsoft Authenticator</strong> sau <strong>Authy</strong>, adaugă un
          cont nou și scanează codul QR de mai jos pentru utilizatorul{' '}
          <strong className="text-[#101D35]">{pendingSetup.username}</strong>.
        </p>

        <div className="mt-4 flex justify-center rounded-lg border border-[#E6E3DC] bg-white p-4">
          <img
            src={pendingSetup.qrCodeDataUrl}
            alt="Cod QR pentru configurarea verificării în 2 pași"
            width={220}
            height={220}
            className="h-[220px] w-[220px]"
          />
        </div>

        <div className="mt-3 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3">
          <p className="text-[11.5px] font-semibold tracking-[0.06em] text-[#5B6270] uppercase">
            Cheie manuală (dacă nu poți scana)
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <code className="break-all font-mono text-[13px] font-semibold text-[#101D35]">
              {pendingSetup.manualKey}
            </code>
            <button
              type="button"
              onClick={() =>
                copyText(pendingSetup.manualKey.replace(/\s+/g, ''), () =>
                  setCopiedKey(true)
                )
              }
              aria-label="Copiază cheia manuală"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-[#D8D3C8] bg-white text-[#101D35] hover:border-[#101D35]"
            >
              {copiedKey ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <form onSubmit={handleSetupConfirm} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-setup-totp"
              className="block text-[13.5px] font-semibold text-[#101D35]"
            >
              Codul de 6 cifre din aplicație
            </label>
            <input
              id="admin-setup-totp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={7}
              placeholder="000000"
              value={setupCode}
              onChange={(e) => setSetupCode(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-center font-mono text-[20px] tracking-[0.28em] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPendingSetup(null);
                setSetupCode('');
                setError(null);
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-md border border-[#E6E3DC] bg-white px-4 text-[13.5px] font-medium text-[#5B6270] hover:text-[#101D35]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Înapoi</span>
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-premium inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
            >
              {submitting ? 'Se confirmă...' : 'Confirmă și activează 2FA'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ECRAN 2B: Login pasul 2 — Cod 2FA (6 cifre) sau cod de recuperare
  if (mfaToken) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
              Verificare în 2 pași
            </h2>
            <p className="text-[13px] text-[#5B6270]">
              {useRecoveryCode
                ? 'Introdu unul dintre codurile unice de recuperare.'
                : 'Introdu codul de 6 cifre din aplicația de autentificare.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleVerifyMfa} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-mfa-code"
              className="block text-[13.5px] font-semibold text-[#101D35]"
            >
              {useRecoveryCode ? 'Cod de recuperare (XXXX-XXXX)' : 'Cod de verificare (6 cifre)'}
            </label>
            <input
              id="admin-mfa-code"
              type="text"
              inputMode={useRecoveryCode ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              required
              autoFocus
              maxLength={useRecoveryCode ? 12 : 7}
              placeholder={useRecoveryCode ? 'ABCD-EFGH' : '000000'}
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              className={`mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-center font-mono text-[20px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none ${
                useRecoveryCode ? 'tracking-[0.14em] uppercase' : 'tracking-[0.28em]'
              }`}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-premium inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
          >
            {submitting ? 'Se verifică...' : 'Verifică și intră în panou'}
          </button>

          <div className="flex items-center justify-between pt-1 text-[13px]">
            <button
              type="button"
              onClick={() => {
                setMfaToken(null);
                setMfaCode('');
                setError(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#5B6270] hover:text-[#101D35]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Înapoi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUseRecoveryCode((prev) => !prev);
                setMfaCode('');
                setError(null);
              }}
              className="cursor-pointer font-medium text-[#8E6F35] underline underline-offset-2 hover:text-[#101D35]"
            >
              {useRecoveryCode ? 'Folosește cod din aplicație' : 'Folosește cod de recuperare'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ECRAN 1: Configurare inițială / Upgrade securizat OR Login Pasul 1 (Username + Parolă)
  return (
    <div className="mx-auto max-w-md rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
          <Lock className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
            {isLegacyUpgrade
              ? 'Actualizare securitate administrator'
              : isSetupMode
                ? 'Configurare cont administrator'
                : 'Autentificare administrator'}
          </h2>
          <p className="text-[13px] text-[#5B6270]">
            Acces exclusiv cu nume de utilizator, parolă și verificare în 2 pași.
          </p>
        </div>
      </div>

      {isLegacyUpgrade && (
        <p className="mt-4 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[13px] leading-relaxed text-[#5B6270]">
          Contul folosea doar o parolă simplă. Pentru protecție sporită, confirmă parola
          actuală, apoi alege un <strong>nume de utilizator</strong>, o parolă nouă
          puternică și activează <strong>verificarea în 2 pași (2FA)</strong>.
        </p>
      )}

      {isSetupMode && !isLegacyUpgrade && (
        <p className="mt-4 rounded-md border border-[#E6E3DC] bg-[#FAFAF8] p-3.5 text-[13px] leading-relaxed text-[#5B6270]">
          Prima configurare (unică): setează numele de utilizator și o parolă puternică
          (minim 10 caractere, litere și cifre), apoi conectează aplicația ta de
          autentificare 2FA.
        </p>
      )}

      <form
        onSubmit={isSetupMode ? handleSetupInit : handleLoginStep1}
        className="mt-5 space-y-4"
      >
        {isLegacyUpgrade && (
          <div>
            <label
              htmlFor="admin-current-password"
              className="block text-[13.5px] font-semibold text-[#101D35]"
            >
              Parola actuală de administrator
            </label>
            <input
              id="admin-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="admin-username"
            className="block text-[13.5px] font-semibold text-[#101D35]"
          >
            {isSetupMode ? 'Nume de utilizator nou' : 'Nume de utilizator'}
          </label>
          <input
            id="admin-username"
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={isSetupMode ? 'ex: admin.luminavie' : ''}
            className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-[13.5px] font-semibold text-[#101D35]"
          >
            {isSetupMode ? 'Parolă nouă (minim 10 caractere, litere și cifre)' : 'Parolă'}
          </label>
          <input
            id="admin-password"
            type="password"
            required
            minLength={isSetupMode ? 10 : 1}
            autoComplete={isSetupMode ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
          />
        </div>

        {isSetupMode && (
          <div>
            <label
              htmlFor="admin-password-confirm"
              className="block text-[13.5px] font-semibold text-[#101D35]"
            >
              Confirmă noua parolă
            </label>
            <input
              id="admin-password-confirm"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || authStatus === null}
          className="btn-premium inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
        >
          {submitting
            ? 'Se verifică...'
            : isSetupMode
              ? 'Continuă la configurarea 2FA'
              : 'Continuă la verificarea în 2 pași'}
        </button>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-[#5B6270]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#8E6F35]" />
          <span>Protecție activă împotriva accesului neautorizat</span>
        </p>
      </form>
    </div>
  );
}

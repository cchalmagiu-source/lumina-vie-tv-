import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminAuthStatusResponse,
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

export function AdminAuthCard({ authStatus, onAuthenticated }: AdminAuthCardProps) {
  // Câmpuri Pasul 1 (Login administrator deja înregistrat)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Stare Pasul 2 — Cod 2FA (6 cifre) sau cod unic de recuperare
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLoginStep1 = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginAdminStep1({ username, password });
      setPassword('');
      setMfaToken(res.mfaToken);
      setMfaCode('');
      setUseRecoveryCode(false);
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

  // ECRAN 2: Login pasul 2 — Cod 2FA (6 cifre) sau cod de recuperare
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

  // ECRAN 1: Exclusiv autentificare administrator existent (fără înregistrare nouă)
  return (
    <div className="mx-auto max-w-md rounded-lg border border-[#E6E3DC] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(16,29,53,0.22)] sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#101D35] text-[#C8A96B]">
          <Lock className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-serif text-[22px] font-medium text-[#101D35]">
            Autentificare administrator
          </h2>
          <p className="text-[13px] text-[#5B6270]">
            Acces exclusiv pentru administratorul înregistrat (parolă + 2FA).
          </p>
        </div>
      </div>

      {authStatus?.mode === 'locked' && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3.5 text-[13px] leading-relaxed text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Pe acest server nu sunt încă configurate datele administratorului
            (înregistrarea de noi administratori rămâne dezactivată). Setează în mediul
            de găzduire (Render → Environment) variabila{' '}
            <strong>ADMIN_AUTH_JSON</strong> sau variabilele{' '}
            <strong>ADMIN_USERNAME</strong>, <strong>ADMIN_PASSCODE</strong> și{' '}
            <strong>ADMIN_TOTP_SECRET</strong>, apoi repornește serviciul.
          </span>
        </div>
      )}

      <form onSubmit={handleLoginStep1} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="admin-username"
            className="block text-[13.5px] font-semibold text-[#101D35]"
          >
            Nume de utilizator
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
            className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-[13.5px] font-semibold text-[#101D35]"
          >
            Parolă
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#D8D3C8] bg-[#FAFAF8] px-3.5 py-2.5 text-[15px] text-[#101D35] focus:border-[#101D35] focus:bg-white focus:outline-none"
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
          disabled={submitting || authStatus === null || authStatus.mode === 'locked'}
          className="btn-premium inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#101D35] px-5 text-[14px] font-semibold text-white hover:bg-[#1B2F54] disabled:opacity-60"
        >
          {submitting ? 'Se verifică...' : 'Continuă la verificarea în 2 pași'}
        </button>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-[#5B6270]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#8E6F35]" />
          <span>Înregistrarea de noi administratori este dezactivată</span>
        </p>
      </form>
    </div>
  );
}

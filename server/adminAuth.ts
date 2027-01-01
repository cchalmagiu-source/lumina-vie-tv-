import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// ============================================================================
// Autentificare securizată administrator: Username + Parolă (scrypt) + 2FA TOTP
// (RFC 6238, compatibil Google Authenticator / Microsoft Authenticator / Authy)
// + coduri unice de recuperare + protecție anti-replay și anti-brute-force.
// ============================================================================

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const ADMIN_SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const MAX_FAILED_MFA_ATTEMPTS = 5;

const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW_STEPS = 1;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export type AdminAuthMode = 'env' | 'claimed' | 'locked';

interface StoredRecoveryCode {
  salt: string;
  hash: string;
  used: boolean;
}

interface SecureAdminAuthStore {
  version: 2;
  username: string;
  passwordSalt: string;
  passwordHash: string;
  totpSecret: string;
  recoveryCodes: StoredRecoveryCode[];
  lastUsedTotpStep: number;
  claimedAt: string;
  updatedAt?: string;
}

interface EnvTotpBindingStore {
  version: 2;
  envBoundUsername: string;
  totpSecret: string;
  recoveryCodes: StoredRecoveryCode[];
  lastUsedTotpStep: number;
  claimedAt: string;
}

type AdminAuthFileRecord = SecureAdminAuthStore | EnvTotpBindingStore;

interface PendingMfaChallenge {
  username: string;
  source: 'env' | 'claimed';
  expiresAt: number;
  failedAttempts: number;
}

const pendingMfaChallenges = new Map<string, PendingMfaChallenge>();
const revokedTokenIds = new Map<string, number>();
const loginFailureBuckets = new Map<string, number[]>();
const mfaFailureBuckets = new Map<string, number[]>();
const envLastUsedTotpSteps = new Map<string, number>();
const envUsedRecoveryHashes = new Set<string>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function pruneExpiredMaps(): void {
  const now = Date.now();
  for (const [key, val] of pendingMfaChallenges.entries()) {
    if (val.expiresAt <= now) pendingMfaChallenges.delete(key);
  }
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp <= now) revokedTokenIds.delete(jti);
  }
  for (const [bucket, list] of loginFailureBuckets.entries()) {
    const active = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (active.length === 0) loginFailureBuckets.delete(bucket);
    else loginFailureBuckets.set(bucket, active);
  }
  for (const [bucket, list] of mfaFailureBuckets.entries()) {
    const active = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    if (active.length === 0) mfaFailureBuckets.delete(bucket);
    else mfaFailureBuckets.set(bucket, active);
  }
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashSecretScrypt(value: string, saltHex: string): Buffer {
  return crypto.scryptSync(value, saltHex, 64);
}

function verifySecretScrypt(value: string, saltHex: string, expectedHex: string): boolean {
  try {
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = hashSecretScrypt(value, saltHex);
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// ============================================================================
// Base32 & RFC 6238 TOTP (zero dependențe externe)
// ============================================================================

function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(input: string): Buffer | null {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (cleaned.length < 16) return null;

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) return null;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return bytes.length >= 10 ? Buffer.from(bytes) : null;
}

export function generateTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function generateTotpCode(secretBase32: string, stepCounter: number): string | null {
  const key = base32Decode(secretBase32);
  if (!key) return null;

  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(stepCounter), 0);

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return otp.toString().padStart(TOTP_DIGITS, '0');
}

export function verifyTotpCode(
  secretBase32: string,
  candidateCode: string,
  lastUsedStep = 0,
  nowMs = Date.now()
): { valid: boolean; matchedStep: number } {
  const normalized = candidateCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false, matchedStep: -1 };
  }

  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
  for (let delta = -TOTP_WINDOW_STEPS; delta <= TOTP_WINDOW_STEPS; delta++) {
    const step = currentStep + delta;
    if (step <= 0 || step <= lastUsedStep) continue;
    const expected = generateTotpCode(secretBase32, step);
    if (!expected) return { valid: false, matchedStep: -1 };
    if (safeEqualStrings(normalized, expected)) {
      return { valid: true, matchedStep: step };
    }
  }
  return { valid: false, matchedStep: -1 };
}

// ============================================================================
// Citire/Scriere atomică a configurației de autentificare (numai actualizare)
// ============================================================================

function readRawEnvKey(name: string): string {
  if (typeof process.env[name] === 'string') {
    return process.env[name] as string;
  }
  const target = name.toUpperCase();
  const matched = Object.keys(process.env).find((k) => k.trim().toUpperCase() === target);
  return matched && typeof process.env[matched] === 'string'
    ? (process.env[matched] as string)
    : '';
}

function cleanEnvValue(name: string): string {
  const raw = readRawEnvKey(name).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!raw) return '';
  const prefix = new RegExp(`^${name}\\s*=\\s*`, 'i');
  let val = raw.replace(prefix, '').trim();
  // Normalizare ghilimele curbate copiate din editoare/telefoane
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'")) ||
    (val.startsWith('\u201C') && val.endsWith('\u201D'))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function getEnvCredentials(): {
  username: string;
  password: string;
  totpSecret: string;
} {
  const username = normalizeUsername(cleanEnvValue('ADMIN_USERNAME'));
  const password = cleanEnvValue('ADMIN_PASSCODE');
  const totpSecret = cleanEnvValue('ADMIN_TOTP_SECRET').toUpperCase().replace(/\s+/g, '');
  return { username, password, totpSecret };
}

function hasValidEnvPasswordAuth(): boolean {
  const env = getEnvCredentials();
  return env.username.length > 0 && env.password.length > 0;
}

function parseAuthRecord(parsed: Record<string, unknown>): AdminAuthFileRecord | null {
  if (
    parsed.version === 2 &&
    typeof parsed.username === 'string' &&
    typeof parsed.passwordSalt === 'string' &&
    typeof parsed.passwordHash === 'string' &&
    typeof parsed.totpSecret === 'string' &&
    Array.isArray(parsed.recoveryCodes)
  ) {
    return parsed as unknown as SecureAdminAuthStore;
  }
  if (
    parsed.version === 2 &&
    typeof parsed.envBoundUsername === 'string' &&
    typeof parsed.totpSecret === 'string' &&
    Array.isArray(parsed.recoveryCodes)
  ) {
    return parsed as unknown as EnvTotpBindingStore;
  }
  return null;
}

function readAuthFromEnvJson(): AdminAuthFileRecord | null {
  const raw = cleanEnvValue('ADMIN_AUTH_JSON');
  if (!raw) return null;

  const candidates: string[] = [raw];
  // Toleranță pentru JSON lipit pe o singură linie cu escape-uri sau ghilimele duble
  if (raw.includes('\\"')) {
    candidates.push(raw.replace(/\\"/g, '"'));
  }
  if (raw.includes('\\n')) {
    candidates.push(raw.replace(/\\r?\\n/g, ' '));
  }
  // Toleranță pentru Base64 standard sau URL-safe cu spații/randuri noi
  const compact = raw.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!raw.startsWith('{') && /^[A-Za-z0-9+/=]+$/.test(compact)) {
    try {
      candidates.push(Buffer.from(compact, 'base64').toString('utf-8').trim());
    } catch {
      // Continuă cu următorul candidat
    }
  }

  for (const text of candidates) {
    if (!text.startsWith('{')) continue;
    try {
      const normalized = text.replace(/[\u201C\u201D]/g, '"');
      const parsed = JSON.parse(normalized) as Record<string, unknown>;
      const record = parseAuthRecord(parsed);
      if (record) return record;
    } catch {
      // Încearcă următoarea variantă de parsare
    }
  }
  return null;
}

function readAuthSource(): {
  record: AdminAuthFileRecord | null;
  fromEnv: boolean;
} {
  const envRecord = readAuthFromEnvJson();
  if (envRecord) {
    return { record: envRecord, fromEnv: true };
  }
  return { record: readAuthFile(), fromEnv: false };
}

function readAuthFile(): AdminAuthFileRecord | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return parseAuthRecord(parsed);
  } catch {
    return null;
  }
}

function isSecureStore(record: AdminAuthFileRecord | null): record is SecureAdminAuthStore {
  return Boolean(record && 'version' in record && record.version === 2 && 'username' in record);
}

function isEnvBindingStore(
  record: AdminAuthFileRecord | null
): record is EnvTotpBindingStore {
  return Boolean(
    record && 'version' in record && record.version === 2 && 'envBoundUsername' in record
  );
}

function writeAuthFileAtomic(record: AdminAuthFileRecord): void {
  ensureDataDir();
  const payload = JSON.stringify(record, null, 2);
  const tmpPath = `${ADMIN_AUTH_FILE}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
  fs.writeFileSync(tmpPath, payload, { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpPath, ADMIN_AUTH_FILE);
}

function getEffectiveEnvTotp(): {
  secret: string;
  source: 'env' | 'file' | null;
  binding?: EnvTotpBindingStore;
} {
  const env = getEnvCredentials();
  if (env.totpSecret && base32Decode(env.totpSecret)) {
    return { secret: env.totpSecret, source: 'env' };
  }
  const record = readAuthFile();
  if (isEnvBindingStore(record) && record.envBoundUsername === env.username) {
    return { secret: record.totpSecret, source: 'file', binding: record };
  }
  return { secret: '', source: null };
}

// ============================================================================
// Stare publică (zero date sensibile expuse!)
// ============================================================================

export function getAdminAuthStatus(): {
  configured: boolean;
  mode: AdminAuthMode;
  totpConfigured: boolean;
  registrationClosed: true;
} {
  if (hasValidEnvPasswordAuth()) {
    const envTotp = getEffectiveEnvTotp();
    return {
      configured: true,
      mode: 'env',
      totpConfigured: Boolean(envTotp.source),
      registrationClosed: true,
    };
  }

  const { record } = readAuthSource();
  if (isSecureStore(record)) {
    return {
      configured: true,
      mode: 'claimed',
      totpConfigured: true,
      registrationClosed: true,
    };
  }

  // Nu mai permitem configurarea sau înregistrarea de noi administratori din interfață
  return {
    configured: true,
    mode: 'locked',
    totpConfigured: true,
    registrationClosed: true,
  };
}

// ============================================================================
// Rate limiting / Lockout anti brute-force
// ============================================================================

function checkRateLimit(map: Map<string, number[]>, key: string, max: number): boolean {
  pruneExpiredMaps();
  const recent = map.get(key) || [];
  return recent.length < max;
}

function recordFailure(map: Map<string, number[]>, key: string): void {
  const now = Date.now();
  const recent = (map.get(key) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  map.set(key, recent);
}

// ============================================================================
// Login în 2 pași pentru administratorul existent:
// Pasul 1 (Username + Parolă) -> Pasul 2 (TOTP / Cod de recuperare)
// Înregistrarea / adăugarea de noi administratori este DEZACTIVATĂ permanent.
// ============================================================================

export async function loginAdminStep1(params: {
  username: string;
  password: string;
  ip: string;
}): Promise<
  | {
      ok: true;
      requiresTwoFactor: true;
      mfaToken: string;
    }
  | { ok: false; error: string; status: number }
> {
  pruneExpiredMaps();
  const ipKey = `ip:${params.ip}`;
  if (!checkRateLimit(loginFailureBuckets, ipKey, MAX_FAILED_LOGIN_ATTEMPTS)) {
    return {
      ok: false,
      error: 'Prea multe încercări eșuate. Accesul este blocat temporar timp de 15 minute.',
      status: 429,
    };
  }

  const status = getAdminAuthStatus();
  if (status.mode === 'locked') {
    return {
      ok: false,
      error: 'Autentificarea este blocată temporar. Adăugarea de noi administratori este dezactivată.',
      status: 403,
    };
  }

  const username = normalizeUsername(params.username || '');
  const password = (params.password || '').trim();
  if (!username || !password || password.length > 128) {
    recordFailure(loginFailureBuckets, ipKey);
    return {
      ok: false,
      error: 'Numele de utilizator sau parola este incorectă.',
      status: 401,
    };
  }

  const accountKey = `acc:${username}`;
  if (!checkRateLimit(loginFailureBuckets, accountKey, MAX_FAILED_LOGIN_ATTEMPTS)) {
    return {
      ok: false,
      error: 'Prea multe încercări eșuate pentru acest cont. Încearcă peste 15 minute.',
      status: 429,
    };
  }

  if (status.mode === 'env') {
    const env = getEnvCredentials();
    const userOk = safeEqualStrings(username, env.username);
    const passOk = safeEqualStrings(password, env.password);
    if (!userOk || !passOk) {
      recordFailure(loginFailureBuckets, ipKey);
      recordFailure(loginFailureBuckets, accountKey);
      return {
        ok: false,
        error: 'Numele de utilizator sau parola este incorectă.',
        status: 401,
      };
    }

    // Nu permitem înrolarea 2FA din web nici în modul env — ADMIN_TOTP_SECRET trebuie configurat pe server
    const envTotp = getEffectiveEnvTotp();
    if (!envTotp.source) {
      return {
        ok: false,
        error: 'Verificarea în 2 pași trebuie configurată din variabilele serverului (ADMIN_TOTP_SECRET).',
        status: 403,
      };
    }

    loginFailureBuckets.delete(ipKey);
    loginFailureBuckets.delete(accountKey);
    const mfaToken = crypto.randomBytes(32).toString('base64url');
    pendingMfaChallenges.set(mfaToken, {
      username: env.username,
      source: 'env',
      expiresAt: Date.now() + MFA_CHALLENGE_TTL_MS,
      failedAttempts: 0,
    });
    return {
      ok: true,
      requiresTwoFactor: true,
      mfaToken,
    };
  }

  // Mod 'claimed' din ADMIN_AUTH_JSON sau data/admin-auth.json (unic administrator înregistrat)
  const { record } = readAuthSource();
  if (!isSecureStore(record)) {
    return {
      ok: false,
      error: 'Configurația contului de administrator este indisponibilă.',
      status: 500,
    };
  }

  const userOk = safeEqualStrings(username, record.username);
  const passOk = verifySecretScrypt(password, record.passwordSalt, record.passwordHash);
  if (!userOk || !passOk) {
    recordFailure(loginFailureBuckets, ipKey);
    recordFailure(loginFailureBuckets, accountKey);
    return {
      ok: false,
      error: 'Numele de utilizator sau parola este incorectă.',
      status: 401,
    };
  }

  loginFailureBuckets.delete(ipKey);
  loginFailureBuckets.delete(accountKey);
  const mfaToken = crypto.randomBytes(32).toString('base64url');
  pendingMfaChallenges.set(mfaToken, {
    username: record.username,
    source: 'claimed',
    expiresAt: Date.now() + MFA_CHALLENGE_TTL_MS,
    failedAttempts: 0,
  });

  return {
    ok: true,
    requiresTwoFactor: true,
    mfaToken,
  };
}

function tryConsumeRecoveryCode(
  codes: StoredRecoveryCode[],
  candidateRaw: string
): { valid: boolean; remaining: number } {
  const normalized = normalizeRecoveryCode(candidateRaw);
  if (normalized.length !== 8) {
    return {
      valid: false,
      remaining: codes.filter((c) => !c.used).length,
    };
  }

  let matchedIdx = -1;
  for (let i = 0; i < codes.length; i++) {
    if (codes[i].used) continue;
    if (verifySecretScrypt(normalized, codes[i].salt, codes[i].hash)) {
      matchedIdx = i;
      break;
    }
  }

  if (matchedIdx === -1) {
    return {
      valid: false,
      remaining: codes.filter((c) => !c.used).length,
    };
  }

  codes[matchedIdx].used = true;
  return {
    valid: true,
    remaining: codes.filter((c) => !c.used).length,
  };
}

export function verifyAdminTwoFactor(params: {
  mfaToken: string;
  code: string;
  useRecoveryCode?: boolean;
  ip: string;
}):
  | {
      ok: true;
      token: string;
      method: 'totp' | 'recovery';
      remainingRecoveryCodes?: number;
    }
  | { ok: false; error: string; status: number } {
  pruneExpiredMaps();
  const ipKey = `mfa:${params.ip}`;
  if (!checkRateLimit(mfaFailureBuckets, ipKey, MAX_FAILED_MFA_ATTEMPTS * 2)) {
    return {
      ok: false,
      error: 'Prea multe încercări de verificare. Încearcă din nou peste 15 minute.',
      status: 429,
    };
  }

  const challenge = pendingMfaChallenges.get(params.mfaToken);
  if (!challenge) {
    return {
      ok: false,
      error: 'Sesiunea de verificare în 2 pași a expirat. Autentifică-te din nou.',
      status: 401,
    };
  }

  const rawCode = (params.code || '').trim();
  const handleFailure = (message: string) => {
    challenge.failedAttempts += 1;
    recordFailure(mfaFailureBuckets, ipKey);
    if (challenge.failedAttempts >= MAX_FAILED_MFA_ATTEMPTS) {
      pendingMfaChallenges.delete(params.mfaToken);
      return {
        ok: false as const,
        error: 'Prea multe coduri greșite. Autentifică-te din nou cu utilizatorul și parola.',
        status: 429,
      };
    }
    return { ok: false as const, error: message, status: 401 };
  };

  if (challenge.source === 'env') {
    const envTotp = getEffectiveEnvTotp();
    if (!envTotp.source) {
      pendingMfaChallenges.delete(params.mfaToken);
      return {
        ok: false,
        error: 'Verificarea în 2 pași nu este configurată încă.',
        status: 409,
      };
    }

    if (params.useRecoveryCode) {
      if (envTotp.source !== 'file' || !envTotp.binding) {
        return handleFailure('Codurile de recuperare nu sunt disponibile în modul env TOTP.');
      }
      const res = tryConsumeRecoveryCode(envTotp.binding.recoveryCodes, rawCode);
      if (!res.valid) {
        return handleFailure('Codul de recuperare este invalid sau a fost deja folosit.');
      }
      writeAuthFileAtomic(envTotp.binding);
      pendingMfaChallenges.delete(params.mfaToken);
      mfaFailureBuckets.delete(ipKey);
      return {
        ok: true,
        token: createAdminBearerToken(challenge.username),
        method: 'recovery',
        remainingRecoveryCodes: res.remaining,
      };
    }

    const lastStep =
      envTotp.source === 'file' && envTotp.binding
        ? envTotp.binding.lastUsedTotpStep
        : envLastUsedTotpSteps.get(challenge.username) || 0;
    const verified = verifyTotpCode(envTotp.secret, rawCode, lastStep);
    if (!verified.valid) {
      return handleFailure('Codul de verificare este incorect sau a expirat.');
    }

    if (envTotp.source === 'file' && envTotp.binding) {
      envTotp.binding.lastUsedTotpStep = verified.matchedStep;
      writeAuthFileAtomic(envTotp.binding);
    } else {
      envLastUsedTotpSteps.set(challenge.username, verified.matchedStep);
    }

    pendingMfaChallenges.delete(params.mfaToken);
    mfaFailureBuckets.delete(ipKey);
    return {
      ok: true,
      token: createAdminBearerToken(challenge.username),
      method: 'totp',
    };
  }

  // Mod 'claimed' din ADMIN_AUTH_JSON sau data/admin-auth.json
  const { record, fromEnv } = readAuthSource();
  if (!isSecureStore(record)) {
    pendingMfaChallenges.delete(params.mfaToken);
    return { ok: false, error: 'Configurația de autentificare este indisponibilă.', status: 500 };
  }

  if (params.useRecoveryCode) {
    const effectiveCodes = fromEnv
      ? record.recoveryCodes.map((c) => ({
          ...c,
          used: c.used || envUsedRecoveryHashes.has(c.hash),
        }))
      : record.recoveryCodes;
    const res = tryConsumeRecoveryCode(effectiveCodes, rawCode);
    if (!res.valid) {
      return handleFailure('Codul de recuperare este invalid sau a fost deja folosit.');
    }
    if (fromEnv) {
      for (const c of effectiveCodes) {
        if (c.used) envUsedRecoveryHashes.add(c.hash);
      }
    } else {
      record.updatedAt = new Date().toISOString();
      writeAuthFileAtomic(record);
    }
    pendingMfaChallenges.delete(params.mfaToken);
    mfaFailureBuckets.delete(ipKey);
    return {
      ok: true,
      token: createAdminBearerToken(record.username),
      method: 'recovery',
      remainingRecoveryCodes: res.remaining,
    };
  }

  const lastStep = fromEnv
    ? Math.max(record.lastUsedTotpStep || 0, envLastUsedTotpSteps.get(record.username) || 0)
    : record.lastUsedTotpStep;
  const verified = verifyTotpCode(record.totpSecret, rawCode, lastStep);
  if (!verified.valid) {
    return handleFailure('Codul de verificare este incorect sau a expirat.');
  }

  if (fromEnv) {
    envLastUsedTotpSteps.set(record.username, verified.matchedStep);
  } else {
    record.lastUsedTotpStep = verified.matchedStep;
    record.updatedAt = new Date().toISOString();
    writeAuthFileAtomic(record);
  }
  pendingMfaChallenges.delete(params.mfaToken);
  mfaFailureBuckets.delete(ipKey);

  return {
    ok: true,
    token: createAdminBearerToken(record.username),
    method: 'totp',
  };
}

// ============================================================================
// Token de sesiune administrator (emis EXCLUSIV după trecerea celor 2 pași)
// ============================================================================

export function createAdminBearerToken(username: string): string {
  const payload = {
    role: 'admin',
    scope: 'admin_session',
    sub: normalizeUsername(username),
    mfa: true,
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + ADMIN_SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `adm.${encoded}.${sig}`;
}

function parseVerifiedAdminPayload(
  authHeader: string | undefined
): { jti: string; exp: number; sub: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer adm.')) return null;
  const raw = authHeader.slice('Bearer adm.'.length).trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;

  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as {
      role?: string;
      scope?: string;
      mfa?: boolean;
      jti?: string;
      exp?: number;
      sub?: string;
    };
    if (
      decoded.role !== 'admin' ||
      decoded.scope !== 'admin_session' ||
      decoded.mfa !== true ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.sub !== 'string' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    pruneExpiredMaps();
    if (revokedTokenIds.has(decoded.jti)) {
      return null;
    }
    return { jti: decoded.jti, exp: decoded.exp, sub: decoded.sub };
  } catch {
    return null;
  }
}

export function verifyAdminBearerToken(authHeader: string | undefined): boolean {
  return Boolean(parseVerifiedAdminPayload(authHeader));
}

export function revokeAdminBearerToken(authHeader: string | undefined): void {
  const payload = parseVerifiedAdminPayload(authHeader);
  if (!payload) return;
  revokedTokenIds.set(payload.jti, payload.exp);
}

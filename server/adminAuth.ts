import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';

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
const SETUP_CHALLENGE_TTL_MS = 10 * 60 * 1000;
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const MAX_FAILED_MFA_ATTEMPTS = 5;

const TOTP_ISSUER = 'Lumina Vie TV';
const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW_STEPS = 1;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const USERNAME_PATTERN = /^[a-z0-9._-]{3,40}$/;

export type AdminAuthMode = 'env' | 'claimed' | 'legacy_upgrade' | 'unclaimed';

interface StoredRecoveryCode {
  salt: string;
  hash: string;
  used: boolean;
}

interface LegacyAdminAuthStore {
  salt: string;
  hash: string;
  claimedAt: string;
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

type AdminAuthFileRecord =
  | LegacyAdminAuthStore
  | SecureAdminAuthStore
  | EnvTotpBindingStore;

interface PendingSetupState {
  mode: 'initial' | 'legacy_upgrade' | 'env_enroll';
  username: string;
  passwordSalt: string;
  passwordHash: string;
  totpSecret: string;
  expiresAt: number;
  failedAttempts: number;
}

interface PendingMfaChallenge {
  username: string;
  source: 'env' | 'claimed';
  expiresAt: number;
  failedAttempts: number;
}

const pendingSetups = new Map<string, PendingSetupState>();
const pendingMfaChallenges = new Map<string, PendingMfaChallenge>();
const revokedTokenIds = new Map<string, number>();
const loginFailureBuckets = new Map<string, number[]>();
const mfaFailureBuckets = new Map<string, number[]>();
const envLastUsedTotpSteps = new Map<string, number>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function pruneExpiredMaps(): void {
  const now = Date.now();
  for (const [key, val] of pendingSetups.entries()) {
    if (val.expiresAt <= now) pendingSetups.delete(key);
  }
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

function isStrongPassword(password: string): boolean {
  if (password.length < 10 || password.length > 128) return false;
  return /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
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

function buildOtpauthUri(username: string, secretBase32: string): string {
  const label = `${TOTP_ISSUER}:${username}`;
  const params = new URLSearchParams({
    secret: secretBase32,
    issuer: TOTP_ISSUER,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
}

async function generateLocalQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#101D35',
      light: '#FFFFFF',
    },
  });
}

function generateRecoveryCodes(): { plaintext: string[]; stored: StoredRecoveryCode[] } {
  const plaintext: string[] = [];
  const stored: StoredRecoveryCode[] = [];

  for (let i = 0; i < 8; i++) {
    const bytes = crypto.randomBytes(8);
    let raw = '';
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecretScrypt(raw, salt).toString('hex');
    plaintext.push(formatted);
    stored.push({ salt, hash, used: false });
  }

  return { plaintext, stored };
}

function formatSecretForDisplay(secret: string): string {
  return secret.match(/.{1,4}/g)?.join(' ') ?? secret;
}

// ============================================================================
// Citire/Scriere atomică a configurației de autentificare
// ============================================================================

function getEnvCredentials(): {
  username: string;
  password: string;
  totpSecret: string;
} {
  const username = normalizeUsername(process.env.ADMIN_USERNAME || '');
  const password = (process.env.ADMIN_PASSCODE || '').trim();
  const totpSecret = (process.env.ADMIN_TOTP_SECRET || '').trim().toUpperCase().replace(/\s+/g, '');
  return { username, password, totpSecret };
}

function hasValidEnvPasswordAuth(): boolean {
  const env = getEnvCredentials();
  return env.username.length > 0 && env.password.length > 0;
}

function readAuthFile(): AdminAuthFileRecord | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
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
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed as unknown as LegacyAdminAuthStore;
    }
    return null;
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

function isLegacyStore(record: AdminAuthFileRecord | null): record is LegacyAdminAuthStore {
  return Boolean(record && !('version' in record) && typeof record.salt === 'string');
}

function writeAuthFileAtomic(record: AdminAuthFileRecord, exclusive: boolean): void {
  ensureDataDir();
  const payload = JSON.stringify(record, null, 2);
  if (exclusive) {
    fs.writeFileSync(ADMIN_AUTH_FILE, payload, { encoding: 'utf-8', flag: 'wx', mode: 0o600 });
    return;
  }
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
} {
  if (hasValidEnvPasswordAuth()) {
    const envTotp = getEffectiveEnvTotp();
    return {
      configured: true,
      mode: 'env',
      totpConfigured: Boolean(envTotp.source),
    };
  }

  const record = readAuthFile();
  if (isSecureStore(record)) {
    return {
      configured: true,
      mode: 'claimed',
      totpConfigured: true,
    };
  }
  if (isLegacyStore(record)) {
    return {
      configured: false,
      mode: 'legacy_upgrade',
      totpConfigured: false,
    };
  }

  return {
    configured: false,
    mode: 'unclaimed',
    totpConfigured: false,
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
// Pasul 1 & 2: Configurare inițială (sau upgrade de la parolă simplă)
// ============================================================================

export async function initAdminSetup(params: {
  username: string;
  password: string;
  currentPassword?: string;
  ip: string;
}): Promise<
  | {
      ok: true;
      setupToken: string;
      qrCodeDataUrl: string;
      manualKey: string;
      username: string;
      mode: 'initial' | 'legacy_upgrade';
    }
  | { ok: false; error: string; status: number }
> {
  pruneExpiredMaps();
  const status = getAdminAuthStatus();

  if (status.mode === 'env' || status.mode === 'claimed') {
    return {
      ok: false,
      error: 'Contul de administrator cu verificare în 2 pași este deja configurat.',
      status: 409,
    };
  }

  if (
    !checkRateLimit(loginFailureBuckets, `setup:${params.ip}`, MAX_FAILED_LOGIN_ATTEMPTS)
  ) {
    return {
      ok: false,
      error: 'Prea multe încercări. Încearcă din nou peste 15 minute.',
      status: 429,
    };
  }

  if (status.mode === 'legacy_upgrade') {
    const legacy = readAuthFile();
    if (!isLegacyStore(legacy)) {
      return { ok: false, error: 'Stare de configurare invalidă.', status: 500 };
    }
    const cur = (params.currentPassword || '').trim();
    if (!cur || !verifySecretScrypt(cur, legacy.salt, legacy.hash)) {
      recordFailure(loginFailureBuckets, `setup:${params.ip}`);
      return {
        ok: false,
        error: 'Parola actuală de administrator este incorectă.',
        status: 401,
      };
    }
  }

  const username = normalizeUsername(params.username || '');
  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      error:
        'Numele de utilizator trebuie să aibă între 3 și 40 de caractere (litere mici, cifre, punct, cratimă sau liniuță jos).',
      status: 400,
    };
  }

  const password = (params.password || '').trim();
  if (!isStrongPassword(password)) {
    return {
      ok: false,
      error:
        'Noua parolă trebuie să aibă cel puțin 10 caractere și să conțină atât litere, cât și cifre.',
      status: 400,
    };
  }

  if (pendingSetups.size >= 10) {
    pendingSetups.clear();
  }

  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashSecretScrypt(password, passwordSalt).toString('hex');
  const totpSecret = generateTotpSecret();
  const setupToken = crypto.randomBytes(32).toString('base64url');
  const setupMode = status.mode === 'legacy_upgrade' ? 'legacy_upgrade' : 'initial';

  pendingSetups.set(setupToken, {
    mode: setupMode,
    username,
    passwordSalt,
    passwordHash,
    totpSecret,
    expiresAt: Date.now() + SETUP_CHALLENGE_TTL_MS,
    failedAttempts: 0,
  });

  const otpauthUri = buildOtpauthUri(username, totpSecret);
  const qrCodeDataUrl = await generateLocalQrDataUrl(otpauthUri);

  return {
    ok: true,
    setupToken,
    qrCodeDataUrl,
    manualKey: formatSecretForDisplay(totpSecret),
    username,
    mode: setupMode,
  };
}

export function confirmAdminSetup(params: {
  setupToken: string;
  totpCode: string;
  ip: string;
}):
  | { ok: true; token: string; recoveryCodes: string[] }
  | { ok: false; error: string; status: number } {
  pruneExpiredMaps();
  const pending = pendingSetups.get(params.setupToken);
  if (!pending) {
    return {
      ok: false,
      error: 'Sesiunea de configurare a expirat. Te rugăm să o iei de la capăt.',
      status: 401,
    };
  }

  const verified = verifyTotpCode(pending.totpSecret, params.totpCode, 0);
  if (!verified.valid) {
    pending.failedAttempts += 1;
    recordFailure(mfaFailureBuckets, `setup:${params.ip}`);
    if (pending.failedAttempts >= MAX_FAILED_MFA_ATTEMPTS) {
      pendingSetups.delete(params.setupToken);
      return {
        ok: false,
        error: 'Prea multe coduri incorecte. Reia configurarea de la început.',
        status: 429,
      };
    }
    return {
      ok: false,
      error: 'Codul din aplicația de autentificare este incorect. Verifică ora telefonului și încearcă din nou.',
      status: 401,
    };
  }

  const { plaintext, stored } = generateRecoveryCodes();
  const nowIso = new Date().toISOString();

  if (pending.mode === 'env_enroll') {
    const record: EnvTotpBindingStore = {
      version: 2,
      envBoundUsername: pending.username,
      totpSecret: pending.totpSecret,
      recoveryCodes: stored,
      lastUsedTotpStep: verified.matchedStep,
      claimedAt: nowIso,
    };
    writeAuthFileAtomic(record, false);
    pendingSetups.delete(params.setupToken);
    return {
      ok: true,
      token: createAdminBearerToken(pending.username),
      recoveryCodes: plaintext,
    };
  }

  const status = getAdminAuthStatus();
  if (pending.mode === 'initial' && status.mode !== 'unclaimed') {
    pendingSetups.delete(params.setupToken);
    return {
      ok: false,
      error: 'Contul de administrator a fost deja configurat.',
      status: 409,
    };
  }

  if (pending.mode === 'legacy_upgrade' && status.mode !== 'legacy_upgrade') {
    pendingSetups.delete(params.setupToken);
    return {
      ok: false,
      error: 'Actualizarea contului a fost deja finalizată.',
      status: 409,
    };
  }

  const record: SecureAdminAuthStore = {
    version: 2,
    username: pending.username,
    passwordSalt: pending.passwordSalt,
    passwordHash: pending.passwordHash,
    totpSecret: pending.totpSecret,
    recoveryCodes: stored,
    lastUsedTotpStep: verified.matchedStep,
    claimedAt: nowIso,
    updatedAt: nowIso,
  };

  try {
    writeAuthFileAtomic(record, pending.mode === 'initial');
  } catch {
    pendingSetups.delete(params.setupToken);
    return {
      ok: false,
      error: 'Contul de administrator a fost deja configurat.',
      status: 409,
    };
  }

  pendingSetups.delete(params.setupToken);
  return {
    ok: true,
    token: createAdminBearerToken(pending.username),
    recoveryCodes: plaintext,
  };
}

// ============================================================================
// Login în 2 pași: Pasul 1 (Username + Parolă) -> Pasul 2 (TOTP / Recuperare)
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
      enrollmentRequired: false;
    }
  | {
      ok: true;
      requiresTwoFactor: true;
      setupToken: string;
      qrCodeDataUrl: string;
      manualKey: string;
      username: string;
      enrollmentRequired: true;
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
  if (status.mode === 'unclaimed' || status.mode === 'legacy_upgrade') {
    return {
      ok: false,
      error: 'Configurează mai întâi contul de administrator cu verificare în 2 pași.',
      status: 409,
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

    // Dacă ADMIN_TOTP_SECRET nu e setat în env și nici nu există enrollment local,
    // obligăm administratorul să înroleze 2FA imediat înainte de a primi sesiune!
    const envTotp = getEffectiveEnvTotp();
    if (!envTotp.source) {
      const totpSecret = generateTotpSecret();
      const setupToken = crypto.randomBytes(32).toString('base64url');
      pendingSetups.set(setupToken, {
        mode: 'env_enroll',
        username: env.username,
        passwordSalt: '',
        passwordHash: '',
        totpSecret,
        expiresAt: Date.now() + SETUP_CHALLENGE_TTL_MS,
        failedAttempts: 0,
      });
      const otpauthUri = buildOtpauthUri(env.username, totpSecret);
      const qrCodeDataUrl = await generateLocalQrDataUrl(otpauthUri);
      loginFailureBuckets.delete(ipKey);
      loginFailureBuckets.delete(accountKey);
      return {
        ok: true,
        requiresTwoFactor: true,
        setupToken,
        qrCodeDataUrl,
        manualKey: formatSecretForDisplay(totpSecret),
        username: env.username,
        enrollmentRequired: true,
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
      enrollmentRequired: false,
    };
  }

  // Mod 'claimed' din data/admin-auth.json
  const record = readAuthFile();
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
    enrollmentRequired: false,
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
      writeAuthFileAtomic(envTotp.binding, false);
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
      writeAuthFileAtomic(envTotp.binding, false);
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

  // Mod 'claimed' din data/admin-auth.json
  const record = readAuthFile();
  if (!isSecureStore(record)) {
    pendingMfaChallenges.delete(params.mfaToken);
    return { ok: false, error: 'Configurația de autentificare este indisponibilă.', status: 500 };
  }

  if (params.useRecoveryCode) {
    const res = tryConsumeRecoveryCode(record.recoveryCodes, rawCode);
    if (!res.valid) {
      return handleFailure('Codul de recuperare este invalid sau a fost deja folosit.');
    }
    record.updatedAt = new Date().toISOString();
    writeAuthFileAtomic(record, false);
    pendingMfaChallenges.delete(params.mfaToken);
    mfaFailureBuckets.delete(ipKey);
    return {
      ok: true,
      token: createAdminBearerToken(record.username),
      method: 'recovery',
      remainingRecoveryCodes: res.remaining,
    };
  }

  const verified = verifyTotpCode(record.totpSecret, rawCode, record.lastUsedTotpStep);
  if (!verified.valid) {
    return handleFailure('Codul de verificare este incorect sau a expirat.');
  }

  record.lastUsedTotpStep = verified.matchedStep;
  record.updatedAt = new Date().toISOString();
  writeAuthFileAtomic(record, false);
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

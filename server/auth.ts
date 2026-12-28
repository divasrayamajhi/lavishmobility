import crypto from 'node:crypto';
import type { AdminRole, AdminSessionUser } from '../src/types/cms.ts';

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const SCRYPT_KEYLEN = 64;

const SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export interface AdminTokenPayload {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  source: 'env' | 'db';
  exp: number;
}

export function normalizeEmail(raw: string): string {
  return String(raw ?? '').trim().toLowerCase().slice(0, 120);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 120;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const expected = Buffer.from(expectedHex, 'hex');
    const derived = crypto.scryptSync(password, salt, expected.length);
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 8);
}

export function getEnvAdminEmail(): string {
  return normalizeEmail(process.env.ADMIN_EMAIL || 'admin@kia.com.np');
}

export function verifyEnvAdmin(email: string, password: string): AdminSessionUser | null {
  if (!isEnvAdminConfigured()) return null;
  const configuredPassword = process.env.ADMIN_PASSWORD!.trim();
  const configuredEmail = getEnvAdminEmail();

  if (normalizeEmail(email) !== configuredEmail) return null;

  const providedHash = crypto.createHash('sha256').update(String(password ?? '')).digest();
  const expectedHash = crypto.createHash('sha256').update(configuredPassword).digest();
  if (!crypto.timingSafeEqual(providedHash, expectedHash)) return null;

  return {
    id: 'env-super-admin',
    email: configuredEmail,
    displayName: 'Primary Super Admin',
    role: 'super_admin',
    source: 'env',
  };
}

function signSegment(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');
}

export function createAdminToken(user: AdminSessionUser): string {
  const payload: AdminTokenPayload = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    source: user.source,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signSegment(encoded);
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  if (typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== token.lastIndexOf('.')) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = signSegment(encoded);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<AdminTokenPayload>;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      (parsed.role !== 'super_admin' && parsed.role !== 'cms_editor') ||
      (parsed.source !== 'env' && parsed.source !== 'db') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed as AdminTokenPayload;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9\-_.]+)$/.exec(authHeader.trim());
  return match ? match[1] : null;
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxHits: number;
  private readonly windowMs: number;

  constructor(maxHits: number, windowMs: number) {
    this.maxHits = maxHits;
    this.windowMs = windowMs;
  }

  isRateLimited(key: string): boolean {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const prev = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    this.hits.set(key, prev);
    return prev.length >= this.maxHits;
  }

  recordHit(key: string): void {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const prev = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    prev.push(now);
    this.hits.set(key, prev);
  }

  reset(key: string): void {
    this.hits.delete(key);
  }
}

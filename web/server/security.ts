import crypto from 'node:crypto';
import type { AdminPermissions, AdminRole } from '../src/types/wfcl';

const FALLBACK_SESSION_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getSessionSecret(): string {
  const configured = process.env.WFCL_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : FALLBACK_SESSION_SECRET;
}

export function generateServerId(): string {
  return crypto.randomUUID();
}

export function hashServerPassword(password: string, existingSalt?: string): {
  salt: string;
  hash: string;
} {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: `scrypt$${derived}` };
}

export function verifyServerPassword(
  password: string,
  salt: string,
  expectedHash: string
): boolean {
  if (typeof password !== 'string' || typeof salt !== 'string' || typeof expectedHash !== 'string') {
    return false;
  }
  if (!expectedHash.startsWith('scrypt$')) {
    return false;
  }
  const actualHex = expectedHash.slice('scrypt$'.length);
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(actualHex, 'hex');
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export interface SessionTokenPayload {
  sub: string;
  username: string;
  role: AdminRole;
  iat: number;
  exp: number;
}

export function signSessionToken(payload: {
  sub: string;
  username: string;
  role: AdminRole;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionTokenPayload = {
    sub: payload.sub,
    username: payload.username,
    role: payload.role,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as unknown;
    if (!isPlainRecord(parsed)) return null;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.username !== 'string' ||
      (parsed.role !== 'super_admin' && parsed.role !== 'admin') ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) {
      return null;
    }
    return {
      sub: parsed.sub,
      username: parsed.username,
      role: parsed.role,
      iat: typeof parsed.iat === 'number' ? parsed.iat : now,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/* ==================== STRICT INPUT VALIDATION & SANITIZATION ==================== */

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asSafeString(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function asSafeId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 100) return null;
  if (trimmed.includes('$') || trimmed.includes('.') || trimmed.includes('\0')) {
    return null;
  }
  return trimmed;
}

export function asSafeNonNegativeInt(value: unknown, max = 100000): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(max, Math.floor(num)));
}

export function isValidHexColorServer(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

export function sanitizeExternalUrlServer(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeEmailServer(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

export function sanitizeMediaUrl(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Allow safe relative local asset paths
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..')) {
    return trimmed;
  }

  // Allow safe raster data URIs only (never SVG data URIs)
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    if (trimmed.length > 4_000_000) {
      return null;
    }
    return trimmed;
  }

  // Allow safe https/http URLs
  const external = sanitizeExternalUrlServer(trimmed);
  return external || null;
}

export function sanitizePermissions(raw: unknown, fallback: AdminPermissions): AdminPermissions {
  if (!isPlainRecord(raw)) return { ...fallback };
  return {
    manageTheme: typeof raw.manageTheme === 'boolean' ? raw.manageTheme : fallback.manageTheme,
    manageNews: typeof raw.manageNews === 'boolean' ? raw.manageNews : fallback.manageNews,
    manageClubs: typeof raw.manageClubs === 'boolean' ? raw.manageClubs : fallback.manageClubs,
    managePlayers:
      typeof raw.managePlayers === 'boolean' ? raw.managePlayers : fallback.managePlayers,
    manageStats: typeof raw.manageStats === 'boolean' ? raw.manageStats : fallback.manageStats,
    manageLinks: typeof raw.manageLinks === 'boolean' ? raw.manageLinks : fallback.manageLinks,
    manageAdmins:
      typeof raw.manageAdmins === 'boolean' ? raw.manageAdmins : fallback.manageAdmins,
  };
}

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '066509602f@gmail.com').trim().toLowerCase();

let cachedProjectId: string | null = null;
function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const fromEnv = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    ''
  ).trim();
  if (fromEnv) {
    cachedProjectId = fromEnv;
    return fromEnv;
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) {
        cachedProjectId = parsed.projectId.trim();
        return cachedProjectId;
      }
    }
  } catch {
    // Ignore config read failures
  }
  return '';
}

interface CertCache {
  certs: Record<string, string>;
  expiresAtMs: number;
}
let certCache: CertCache | null = null;

async function fetchGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && now < certCache.expiresAtMs) {
    return certCache.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase public certificates (${res.status})`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const match = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = match ? Math.min(3600, Math.max(60, Number(match[1]))) : 300;
  certCache = {
    certs,
    expiresAtMs: now + maxAgeSec * 1000,
  };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  isAdmin: boolean;
}

export async function verifyFirebaseIdToken(
  authHeader: string | string[] | undefined
): Promise<VerifiedFirebaseUser | null> {
  const rawHeader = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!rawHeader || typeof rawHeader !== 'string') return null;
  const match = rawHeader.match(/^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/);
  if (!match) return null;
  const token = match[1];
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  try {
    const headerJson = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (headerJson.alg !== 'RS256' || typeof headerJson.kid !== 'string' || !headerJson.kid) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (typeof payload.sub !== 'string' || payload.sub.length < 1 || payload.sub.length > 128) {
      return null;
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 60) return null;

    let certs = await fetchGoogleCerts();
    let pem = certs[headerJson.kid];
    if (!pem) {
      certCache = null;
      certs = await fetchGoogleCerts();
      pem = certs[headerJson.kid];
    }
    if (!pem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const signature = base64UrlDecode(parts[2]);
    const valid = verifier.verify(pem, signature);
    if (!valid) return null;

    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : null;
    const emailVerified = payload.email_verified === true;
    const isAdmin = Boolean(email && emailVerified && email === DEFAULT_ADMIN_EMAIL);

    return {
      uid: payload.sub,
      email,
      emailVerified,
      isAdmin,
    };
  } catch {
    return null;
  }
}

export function isOriginAllowed(
  originHeader: string | string[] | undefined,
  hostHeader: string | string[] | undefined,
  forwardedHostHeader: string | string[] | undefined
): boolean {
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  // Non-browser / same-origin requests without Origin header are allowed (still require Bearer token)
  if (!origin) return true;
  if (origin === 'null') return false;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const candidates = [hostHeader, forwardedHostHeader]
      .flatMap((v) => (Array.isArray(v) ? v : v ? [v] : []))
      .flatMap((v) => v.split(','))
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (candidates.length === 0) return false;
    return candidates.includes(originHost);
  } catch {
    return false;
  }
}

interface SharedRateEntry {
  windowHits: number[];
  dayHits: number[];
}

const SHARED_BUCKETS = new Map<string, SharedRateEntry>();
const DAY_MS = 24 * 60 * 60 * 1000;

export function checkSharedRateLimit(
  bucketKey: string,
  opts: { windowMs: number; windowMax: number; dayMax: number }
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  if (SHARED_BUCKETS.size > 1000) {
    for (const [k, v] of SHARED_BUCKETS.entries()) {
      if (!v.dayHits.some((t) => now - t < DAY_MS)) {
        SHARED_BUCKETS.delete(k);
      }
    }
  }
  const entry = SHARED_BUCKETS.get(bucketKey) || { windowHits: [], dayHits: [] };
  entry.windowHits = entry.windowHits.filter((t) => now - t < opts.windowMs);
  entry.dayHits = entry.dayHits.filter((t) => now - t < DAY_MS);

  if (entry.dayHits.length >= opts.dayMax) {
    const oldest = entry.dayHits[0] || now;
    return { allowed: false, retryAfterSec: Math.max(60, Math.ceil((oldest + DAY_MS - now) / 1000)) };
  }
  if (entry.windowHits.length >= opts.windowMax) {
    const oldest = entry.windowHits[0] || now;
    return {
      allowed: false,
      retryAfterSec: Math.max(10, Math.ceil((oldest + opts.windowMs - now) / 1000)),
    };
  }
  entry.windowHits.push(now);
  entry.dayHits.push(now);
  SHARED_BUCKETS.set(bucketKey, entry);
  return { allowed: true };
}

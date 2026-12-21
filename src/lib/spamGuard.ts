/**
 * Lightweight client-side spam guard (rate limiting, honeypot check, duplicate message detection).
 * Note: Firestore rules and server routes provide the authoritative enforcement boundary.
 */

const MEMORY_TIMESTAMPS = new Map<string, number[]>();
const LAST_TEXT_BY_ACTION = new Map<string, { text: string; at: number }>();

const STORAGE_PREFIX = 'destina_rl_';

function readTimestamps(actionKey: string, windowMs: number, now: number): number[] {
  const mem = MEMORY_TIMESTAMPS.get(actionKey) || [];
  let persisted: number[] = [];
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${actionKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        persisted = parsed.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
      }
    }
  } catch {
    // Ignore storage access failures
  }
  const merged = Array.from(new Set([...mem, ...persisted]))
    .filter((ts) => now - ts < windowMs)
    .sort((a, b) => a - b);
  return merged;
}

function writeTimestamps(actionKey: string, list: number[]): void {
  MEMORY_TIMESTAMPS.set(actionKey, list);
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${actionKey}`, JSON.stringify(list.slice(-30)));
  } catch {
    // Ignore storage quota failures
  }
}

export interface RateLimitRule {
  max: number;
  windowMs: number;
  cooldownMessage?: string;
}

export function checkRateLimit(actionKey: string, rule: RateLimitRule): void {
  const now = Date.now();
  const timestamps = readTimestamps(actionKey, rule.windowMs, now);
  if (timestamps.length >= rule.max) {
    throw new Error(
      rule.cooldownMessage ||
        'Veuillez patienter quelques instants avant d’effectuer une nouvelle action.'
    );
  }
  timestamps.push(now);
  writeTimestamps(actionKey, timestamps);
}

export function checkDuplicateText(actionKey: string, text: string, windowMs = 15_000): void {
  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized || normalized.length < 4) return;
  const now = Date.now();
  const prev = LAST_TEXT_BY_ACTION.get(actionKey);
  if (prev && prev.text === normalized && now - prev.at < windowMs) {
    throw new Error('Ce message vient déjà d’être envoyé. Patientez un instant.');
  }
  LAST_TEXT_BY_ACTION.set(actionKey, { text: normalized, at: now });
}

export function assertHoneypotEmpty(honeypotValue: string | undefined | null): void {
  if (typeof honeypotValue === 'string' && honeypotValue.trim().length > 0) {
    throw new Error('Envoi refusé par la protection anti-spam.');
  }
}

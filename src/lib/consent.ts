export type AnalyticsConsentValue = 'accepted' | 'refused' | 'unset';

const CONSENT_STORAGE_KEY = 'destina_analytics_consent_v1';
const CONSENT_EVENT = 'destina:analytics-consent-changed';
const CONSENT_OPEN_EVENT = 'destina:open-consent-banner';

export function getAnalyticsConsent(): AnalyticsConsentValue {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'accepted' || raw === 'refused') return raw;
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function hasAcceptedAnalytics(): boolean {
  return getAnalyticsConsent() === 'accepted';
}

export function setAnalyticsConsent(value: 'accepted' | 'refused'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, value);
    window.localStorage.setItem(`${CONSENT_STORAGE_KEY}_at`, new Date().toISOString());
  } catch {
    // Ignore storage failures
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
}

export function requestOpenConsentBanner(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}

export function subscribeAnalyticsConsent(cb: (value: AnalyticsConsentValue) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent<AnalyticsConsentValue>).detail;
    cb(detail === 'accepted' || detail === 'refused' ? detail : getAnalyticsConsent());
  };
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}

export function subscribeOpenConsentBanner(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CONSENT_OPEN_EVENT, cb);
  return () => window.removeEventListener(CONSENT_OPEN_EVENT, cb);
}

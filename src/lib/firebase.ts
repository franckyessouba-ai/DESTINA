import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, GoogleAuthProvider, setPersistence } from 'firebase/auth';
import {
  doc,
  enableNetwork,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import defaultFirebaseConfig from '../../firebase-applet-config.json';
import { hasAcceptedAnalytics } from './consent';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

const readEnv = (key: string): string => {
  const val = env[key];
  return typeof val === 'string' ? val.trim() : '';
};

const firebaseConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY') || defaultFirebaseConfig.apiKey,
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN') || defaultFirebaseConfig.authDomain,
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID') || defaultFirebaseConfig.projectId,
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET') || defaultFirebaseConfig.storageBucket,
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || defaultFirebaseConfig.messagingSenderId,
  appId: readEnv('VITE_FIREBASE_APP_ID') || defaultFirebaseConfig.appId,
  measurementId: readEnv('VITE_FIREBASE_MEASUREMENT_ID') || undefined,
};

const envDatabaseId = readEnv('VITE_FIREBASE_DATABASE_ID');
const isDefaultPlaceholderDb = !envDatabaseId || /^\(?default\)?$/i.test(envDatabaseId);
const databaseId = isDefaultPlaceholderDb
  ? defaultFirebaseConfig.firestoreDatabaseId
  : envDatabaseId;

const app = initializeApp(firebaseConfig);

// Optional Firebase App Check initialization (activates automatically once a reCAPTCHA site key is configured)
const recaptchaSiteKey =
  readEnv('VITE_RECAPTCHA_SITE_KEY') ||
  ((defaultFirebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey || '').trim();
if (typeof window !== 'undefined' && recaptchaSiteKey.length > 10) {
  void import('firebase/app-check')
    .then(({ initializeAppCheck, ReCaptchaV3Provider }) => {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    })
    .catch(() => {
      // Keep running smoothly if App Check is not yet enabled in Firebase Console
    });
}

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    databaseId
  );
} catch {
  try {
    firestoreInstance = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        localCache: memoryLocalCache(),
      },
      databaseId
    );
  } catch {
    firestoreInstance = getFirestore(app, databaseId);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void enableNetwork(firestoreInstance).catch(() => {
      // Ignore transient network toggle errors
    });
  });
}

export const db = firestoreInstance;
export const auth = getAuth(app);
// Persist auth sessions across reloads and offline launches (Cases 1 & 3)
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore in restricted environments where persistence is unavailable
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let firebaseAnalyticsInstance: import('firebase/analytics').Analytics | null = null;
let firebaseAnalyticsAttempted = false;

export async function initFirebaseAnalyticsIfConsented(): Promise<void> {
  if (!hasAcceptedAnalytics()) return;
  if (!firebaseConfig.measurementId) return;
  if (firebaseAnalyticsInstance || firebaseAnalyticsAttempted) return;
  firebaseAnalyticsAttempted = true;
  try {
    const analyticsMod = await import('firebase/analytics');
    const supported = await analyticsMod.isSupported();
    if (!supported) return;
    firebaseAnalyticsInstance = analyticsMod.getAnalytics(app);
  } catch {
    // Analytics stays disabled cleanly if unsupported or blocked
  }
}

export async function logSafeAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  if (!hasAcceptedAnalytics() || !firebaseAnalyticsInstance) return;
  try {
    const analyticsMod = await import('firebase/analytics');
    analyticsMod.logEvent(firebaseAnalyticsInstance, eventName, params);
  } catch {
    // Never break UX on analytics failure
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  if (env.DEV) {
    if (env.DEV) {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error:', operationType, path || '-', errInfo.error);
  }
  } else {
    console.error('Firestore Error:', operationType, path || '-', errInfo.error);
  }
  const rawMsg = error instanceof Error ? error.message : String(error);
  let friendly = 'Une erreur est survenue avec DESTINA. Veuillez réessayer.';
  const lower = rawMsg.toLowerCase();
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    friendly = 'Permissions insuffisantes ou cette bouteille n’est plus disponible (déjà prise ou expirée).';
  } else if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    friendly = 'Trop de requêtes. Veuillez patienter un instant avant de réessayer.';
  } else if (lower.includes('offline') || lower.includes('unavailable')) {
    friendly = 'Connexion Internet interrompue. Vérifiez votre réseau.';
  }
  throw new Error(friendly);
}

export function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.toLowerCase().includes('quota exceeded') || msg.toLowerCase().includes('resource-exhausted');
}

function isOfflineFirestoreError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const lower = error.message.toLowerCase();
  return lower.includes('the client is offline') || lower.includes('client is offline');
}

export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  if (!firebaseConfig.projectId || !firebaseConfig.apiKey || !databaseId) {
    console.error('Configuration Firebase incomplète (projectId, apiKey ou databaseId manquant).');
    return false;
  }

  const probe = async (): Promise<boolean> => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (isOfflineFirestoreError(error)) {
        return false;
      }
      // Permission denied on default-deny test doc confirms server reachability
      return true;
    }
  };

  if (await probe()) {
    return true;
  }

  // Wait briefly for IndexedDB/WebChannel handshake and retry once with network explicitly enabled
  try {
    await enableNetwork(db);
  } catch {
    // ignore transient enableNetwork failure
  }
  await new Promise((resolve) => setTimeout(resolve, 1200));

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  if (await probe()) {
    return true;
  }

  // Distinguish an actual invalid Firebase config from a transient browser/proxy WebChannel issue
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url =
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}` +
      `/databases/${encodeURIComponent(databaseId)}/documents/test/connection` +
      `?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);

    if (res.status === 404) {
      console.error(`Base Firestore introuvable (${databaseId}) pour le projet ${firebaseConfig.projectId}.`);
      return false;
    }
    if (res.status === 400) {
      console.error('Clé API ou configuration Firebase invalide.');
      return false;
    }
    // 200 or 403 proves the project, database, and API key are valid and reachable
    if (res.status === 200 || res.status === 403) {
      return true;
    }
  } catch {
    // Device cannot reach Firestore over HTTPS right now (offline/firewall)
    return false;
  }

  return false;
}

export async function getIdTokenHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchCurrentUserAdminStatus(): Promise<{
  isAdmin: boolean;
  emailVerified: boolean;
}> {
  const user = auth.currentUser;
  if (!user) return { isAdmin: false, emailVerified: false };

  // 1. Check authoritative server endpoint (/api/auth-me) without exposing admin email in client JS
  try {
    const headers = await getIdTokenHeader();
    if (headers.Authorization) {
      const res = await fetch('/api/auth-me', { method: 'GET', headers });
      if (res.ok) {
        const data = (await res.json()) as { isAdmin?: boolean; emailVerified?: boolean };
        if (data.isAdmin === true) {
          return { isAdmin: true, emailVerified: Boolean(data.emailVerified) };
        }
      }
    }
  } catch {
    // Fall back to Firestore admins/{uid} check below when offline
  }

  // 2. Check admins/{uid} collection (readable by owner or admin)
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (snap.exists()) {
      return { isAdmin: true, emailVerified: Boolean(user.emailVerified) };
    }
  } catch {
    // Not an admin or offline
  }

  return { isAdmin: false, emailVerified: Boolean(user.emailVerified) };
}

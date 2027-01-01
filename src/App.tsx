import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithPopup,
  signOut as fbSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { AlertTriangle, Award, CheckCircle2, Info, Megaphone, Menu, X } from 'lucide-react';
import { AppMenuDrawer } from './components/AppMenuDrawer';
import { CommunityRulesModal, hasAcceptedCommunityRules } from './components/CommunityRulesModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { DestinaWaitAnimation } from './components/DestinaWaitAnimation';
import { HomeScreen } from './components/HomeScreen';
import { LegalPageView, NotFoundPage, type LegalPageKind } from './components/LegalPages';
import { NavigationBar } from './components/NavigationBar';
import { OceanBackdrop } from './components/OceanBackdrop';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ReportModal } from './components/ReportModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { logSafeAnalyticsEvent } from './lib/firebase';
import { startBibleOfflineSync } from './services/bibleOfflineSync';
import { DestinaAIAssistant } from './components/DestinaAIAssistant';
import type { DestinaPageContext } from './data/destinaKnowledge';

const AdminScreen = lazy(() =>
  import('./components/AdminScreen').then((m) => ({ default: m.AdminScreen }))
);
const AuthScreen = lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const BibleScreen = lazy(() =>
  import('./components/BibleScreen').then((m) => ({ default: m.BibleScreen }))
);
const BottleScreen = lazy(() =>
  import('./components/BottleScreen').then((m) => ({ default: m.BottleScreen }))
);
const CommunityWallScreen = lazy(() =>
  import('./components/CommunityWallScreen').then((m) => ({ default: m.CommunityWallScreen }))
);
const CreationsScreen = lazy(() =>
  import('./components/CreationsScreen').then((m) => ({ default: m.CreationsScreen }))
);
const MySpaceScreen = lazy(() =>
  import('./components/MySpaceScreen').then((m) => ({ default: m.MySpaceScreen }))
);
const PrayerWallScreen = lazy(() =>
  import('./components/PrayerWallScreen').then((m) => ({ default: m.PrayerWallScreen }))
);
const RevelationScreen = lazy(() =>
  import('./components/RevelationScreen').then((m) => ({ default: m.RevelationScreen }))
);

const ScreenLoadingFallback: React.FC = () => (
  <div className="flex min-h-[60vh] w-full flex-col items-center justify-center px-6 text-center">
    <DestinaWaitAnimation variant="working" label="Destina prépare votre espace…" />
  </div>
);

function readCachedProfile(uid: string): DestinaUser | null {
  try {
    const raw = localStorage.getItem(`destina_profile_cache_${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DestinaUser;
    return parsed && parsed.uid === uid ? parsed : null;
  } catch {
    return null;
  }
}

function readLastCachedProfile(): DestinaUser | null {
  try {
    const lastUid = localStorage.getItem('destina_last_uid');
    if (!lastUid) return null;
    return readCachedProfile(lastUid);
  } catch {
    return null;
  }
}

function writeCachedProfile(profile: DestinaUser | null): void {
  if (!profile?.uid) return;
  try {
    localStorage.setItem(`destina_profile_cache_${profile.uid}`, JSON.stringify(profile));
    localStorage.setItem('destina_last_uid', profile.uid);
  } catch {
    // ignore storage errors
  }
}

function handleListenerErrorSafe(error: unknown, operationType: OperationType, path: string | null): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
    return;
  }
  handleFirestoreError(error, operationType, path);
}
import { parseBibleReference } from './data/bibleBooks';
import { LanguageProvider } from './context/LanguageContext';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { useServerClock } from './hooks/useServerClock';
import {
  getBrowserNotifPermission,
  getLocalSeenMs,
  requestBrowserNotifPermission,
  setLocalSeenMs,
  showDeviceNotification,
  type BrowserNotifPermission,
} from './lib/browserNotifications';
import { analyzeBottleAudience } from './lib/bottleAudience';
import {
  auth,
  db,
  fetchCurrentUserAdminStatus,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  fetchBibleProgress,
  fetchPublishedBibleResources,
  loadLocalBibleProgress,
  saveBibleProgress,
  saveLocalBibleProgress,
} from './services/bibleFirestoreService';
import type {
  BibleReferenceTarget,
  BibleResourceDoc,
  BibleSubSection,
} from './types/bible';
import {
  acceptBottleAndCreateEncounter,
  addCommunityComment,
  addPrayerComment,
  createCommunityPost,
  createPrayerRequest,
  declineBottle,
  deleteAccountData,
  deleteCommunityComment,
  deleteCommunityPost,
  deletePrayerComment,
  deletePrayerRequestAdmin,
  deleteSentBottle,
  dismissAdminNotice,
  fetchBlockedUsers,
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchMyBottles,
  fetchMyCommunityReactions,
  fetchMyCommunityViewIds,
  fetchMyExclusionIds,
  fetchMyPrayerReactionIds,
  fetchMyPrayerRequestIds,
  fetchMyRevealedEncounters,
  fetchNotifications,
  fetchPrayerComments,
  fetchPrayerRequests,
  findRandomEligibleBottle,
  getLocallyDeclinedBottleIds,
  getLocallyDismissedNoticeIds,
  getMyDecision,
  getOrRestoreEncounterForBottle,
  getRevealedEncounter,
  createPendingUserProfile,
  blockUser,
  getUserProfile,
  launchBottle,
  leaveEncounterEarly,
  markNotificationRead,
  parseAdminNoticeDoc,
  parseEncounterDoc,
  parseMessageDoc,
  parseNotificationDoc,
  reactCommunityPost,
  recordCommunityPostView,
  runServerContactFilter,
  saveRevealedProfileShare,
  sendEncounterMessage,
  setEncounterTypingStatus,
  submitReport,
  submitRevelationDecision,
  togglePrayForRequest,
  unblockUser,
  updateCommunityPost,
  updateEncounterMessage,
  updatePrayerRequest,
  updatePrayerStatus,
  updateUserProfile,
  deleteEncounterMessage,
  markMessageAsRead,
  getHiddenMessageIds,
  hideMessageLocally,
} from './services/destinaService';
import {
  DEMO_COMMUNITY_COMMENTS,
  DEMO_COMMUNITY_POSTS,
  DEMO_INCOMING_BOTTLES,
  DEMO_PRAYER_COMMENTS,
  DEMO_PRAYER_REQUESTS,
  HOURS_144_MS,
  HOURS_168_MS,
  isBottleCompatibleWithGender,
  MAX_ACTIVE_ENCOUNTERS,
  oppositeGender,
  type AdminNotice,
  type AppScreen,
  type BottleCategory,
  type BottleRecord,
  type BottleViewMode,
  type ChatMessage,
  type CommunityCategory,
  type CommunityComment,
  type CommunityPost,
  type CommunityReactionType,
  type Confession,
  type DestinaNotification,
  type DestinaUser,
  type EncounterRecord,
  type Gender,
  type IncomingBottle,
  type PrayerCategory,
  type PrayerComment,
  type PrayerRequest,
  type PreferredConfession,
  type PrayerStatus,
  type ReportRecord,
  type RevealedEncounter,
  type RevelationDecision,
  type TargetGender,
} from './types/destina';
import { SUPPORTED_LANGUAGES, type LanguageCode } from './data/translations';

const OCEAN_IMG = '/src/assets/images/destina_ocean_night_1797354531528.jpg';

const DEMO_USER: DestinaUser = {
  uid: 'demo_current_user',
  firstName: 'Visiteur',
  email: 'demo@destina.app',
  gender: 'femme',
  age: 26,
  country: 'France',
  confession: 'Je préfère ne pas préciser',
  shareConfessionDefault: false,
  shareAgeDefault: false,
  preferredConfession: 'Toutes',
  notificationsEnabled: true,
  status: 'available',
  activeEncounterId: '',
  activeEncounterIds: [],
};

const OFFLINE_READER_USER: DestinaUser = {
  uid: 'offline_reader',
  firstName: 'Lecteur',
  email: '',
  gender: 'femme',
  age: 26,
  country: 'France',
  confession: 'Je préfère ne pas préciser',
  shareConfessionDefault: false,
  shareAgeDefault: false,
  preferredConfession: 'Toutes',
  notificationsEnabled: false,
  status: 'available',
  activeEncounterId: '',
  activeEncounterIds: [],
};

function toMillis(val: any): number {
  if (!val) return Date.now();
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function getEligibleDemoBottles(userGender: Gender): IncomingBottle[] {
  return DEMO_INCOMING_BOTTLES.filter((b) =>
    isBottleCompatibleWithGender(b.senderGender, b.targetGender, userGender)
  );
}

export default function App() {
  const { nowMs: serverNowMs } = useServerClock();

  // Auth & Boot state
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<DestinaUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isOfflineReader, setIsOfflineReader] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authIntent, setAuthIntent] = useState<'launch' | 'receive' | 'general'>('general');
  const [profileLoadError, setProfileLoadError] = useState(false);
  const [legalPage, setLegalPage] = useState<LegalPageKind | null>(null);
  const [creationsOpen, setCreationsOpen] = useState(false);
  const [isNotFoundRoute, setIsNotFoundRoute] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(() => !hasAcceptedCommunityRules());
  const authIntentRef = useRef(authIntent);
  authIntentRef.current = authIntent;
  const pendingProtectedPathRef = useRef<string | null>(null);
  const isOnline = useOnlineStatus();

  // Read initial pathname once to classify public, legal, protected, or 404 routes
  const initialPathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (initialPathname === '/bible') return 'bible';
    if (initialPathname === '/bottle') return 'bottle';
    if (initialPathname === '/chat') return 'chat';
    if (initialPathname === '/prayer-wall') return 'prayers';
    if (initialPathname === '/community') return 'community';
    if (initialPathname === '/space') return 'space';
    if (initialPathname === '/admin') return 'admin';
    return 'home';
  });

  // Trigger silent background Bible download for offline reading without blocking startup
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void startBibleOfflineSync('ls1910');
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  // Resolve legal / 404 / protected routes on mount
  useEffect(() => {
    const p = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (p === '/mentions-legales') {
      setLegalPage('mentions-legales');
      return;
    }
    if (p === '/confidentialite') {
      setLegalPage('confidentialite');
      return;
    }
    if (p === '/cgu') {
      setLegalPage('cgu');
      return;
    }
    if (p === '/mes-creations') {
      setCreationsOpen(true);
      return;
    }
    const knownPaths = new Set([
      '/',
      '/welcome',
      '/home',
      '/bible',
      '/mes-creations',
      '/bottle',
      '/chat',
      '/prayer-wall',
      '/community',
      '/space',
      '/admin',
      '/login',
      '/signup',
    ]);
    if (!knownPaths.has(p)) {
      setIsNotFoundRoute(true);
      return;
    }
    const protectedPaths = new Set(['/bottle', '/chat', '/prayer-wall', '/community', '/space', '/admin']);
    if (protectedPaths.has(p)) {
      pendingProtectedPathRef.current = p;
      try {
        sessionStorage.setItem('destina_intended_path', p);
      } catch {
        // ignore storage errors
      }
    }
    if (p === '/login') {
      setAuthIntent('general');
      setShowAuth(true);
    } else if (p === '/signup') {
      setAuthIntent('launch');
      setShowAuth(true);
    }
  }, []);

  // Navigation helper for legal pages & dynamic per-page SEO title/description
  const openLegalPage = useCallback((kind: LegalPageKind) => {
    setLegalPage(kind);
    setIsNotFoundRoute(false);
    try {
      window.history.pushState({ destinaLegal: kind }, '', `/${kind}`);
    } catch {
      // ignore history errors
    }
  }, []);

  const closeLegalPage = useCallback(() => {
    setLegalPage(null);
    const target = userProfile ? (screen === 'home' ? '/home' : `/${screen === 'prayers' ? 'prayer-wall' : screen}`) : '/welcome';
    try {
      window.history.pushState({ destinaScreen: screen }, '', target);
    } catch {
      // ignore history errors
    }
  }, [userProfile, screen]);

  const openCreationsPage = useCallback(() => {
    setLegalPage(null);
    setIsNotFoundRoute(false);
    setCreationsOpen(true);
    try {
      window.history.pushState({ destinaCreations: true }, '', '/mes-creations');
    } catch {
      // ignore history errors
    }
  }, []);

  const closeCreationsPage = useCallback(() => {
    setCreationsOpen(false);
    const target = userProfile
      ? screen === 'home'
        ? '/home'
        : `/${screen === 'prayers' ? 'prayer-wall' : screen}`
      : '/welcome';
    try {
      window.history.pushState({ destinaScreen: screen }, '', target);
    } catch {
      // ignore history errors
    }
  }, [userProfile, screen]);

  // Dynamic document title & safe analytics page tracking (only active if user consented)
  useEffect(() => {
    const base = 'Destina - Laisse Dieu écrire la rencontre.';
    let title = base;
    let desc =
      'Application chrétienne de rencontres anonymes par bouteilles à la mer pendant 7 jours, mur communautaire, mur de prière et Bible hors-ligne.';
    if (isNotFoundRoute) {
      title = 'Page introuvable · Destina';
    } else if (creationsOpen) {
      title = 'Mes créations · Destina';
      desc =
        'Découvrez d’autres expériences numériques imaginées et développées par le créateur de Destina.';
    } else if (legalPage === 'mentions-legales') {
      title = 'Mentions légales · Destina';
    } else if (legalPage === 'confidentialite') {
      title = 'Politique de confidentialité · Destina';
    } else if (legalPage === 'cgu') {
      title = 'Conditions générales d’utilisation · Destina';
    } else if (!userProfile) {
      title = showAuth ? 'Connexion · Destina' : base;
    } else if (screen === 'bible') {
      title = 'La Bible hors-ligne · Destina';
      desc = 'Lisez la Bible gratuitement sans compte et sans connexion Internet dans Destina.';
    } else if (screen === 'bottle' || screen === 'chat') {
      title = 'Bouteilles anonymes · Destina';
    } else if (screen === 'prayers') {
      title = 'Mur de prière · Destina';
    } else if (screen === 'community') {
      title = 'Mur communautaire · Destina';
    } else if (screen === 'space') {
      title = 'Mon espace · Destina';
    }
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
    void logSafeAnalyticsEvent('screen_view', {
      screen_name: creationsOpen
        ? 'mes-creations'
        : legalPage || (isNotFoundRoute ? '404' : !userProfile ? 'welcome' : screen),
    });
  }, [screen, legalPage, creationsOpen, isNotFoundRoute, userProfile, showAuth]);
  const [bottleTab, setBottleTab] = useState<BottleViewMode>('hub');
  const [menuOpen, setMenuOpen] = useState(false);
  const [spaceSubViewRequest, setSpaceSubViewRequest] = useState<{
    view: 'menu' | 'profile' | 'install' | 'help' | 'language' | 'blocked' | 'about' | 'privacy' | 'terms' | 'feedback';
    tick: number;
  }>({ view: 'menu', tick: 0 });


  const [currentLang, setCurrentLangState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('destina_lang');
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved as LanguageCode;
      }
    } catch {
      // ignore storage errors
    }
    return 'fr';
  });
  const setCurrentLang = useCallback((lang: LanguageCode) => {
    setCurrentLangState(lang);
    try {
      localStorage.setItem('destina_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  }, [currentLang]);
  const [bibleSubSection, setBibleSubSection] = useState<BibleSubSection | undefined>(undefined);
  const [bibleTargetRef, setBibleTargetRef] = useState<BibleReferenceTarget | null>(null);
  const [publishedBibleResources, setPublishedBibleResources] = useState<BibleResourceDoc[]>([]);
  const [bibleProgressVersion, setBibleProgressVersion] = useState(0);

  // Domain Data
  const [myBottles, setMyBottles] = useState<BottleRecord[]>([]);
  const [incomingBottle, setIncomingBottle] = useState<IncomingBottle | null>(null);
  const [waitingBottles, setWaitingBottles] = useState<IncomingBottle[]>([]);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [demoQueueIndex, setDemoQueueIndex] = useState(0);

  const [encounters, setEncounters] = useState<EncounterRecord[]>([]);
  const [selectedEncounterId, setSelectedEncounterId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [partnerTypingState, setPartnerTypingState] = useState<{
    encounterId: string;
    isTyping: boolean;
    updatedAtMs: number;
  }>({ encounterId: '', isTyping: false, updatedAtMs: 0 });

  // Sync browser back/forward navigation with Destina screens & legal routes
  useEffect(() => {
    const handlePopState = () => {
      const p = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (p === '/mentions-legales' || p === '/confidentialite' || p === '/cgu') {
        setLegalPage(p.slice(1) as LegalPageKind);
        setCreationsOpen(false);
        setIsNotFoundRoute(false);
        return;
      }
      if (p === '/mes-creations') {
        setCreationsOpen(true);
        setLegalPage(null);
        setIsNotFoundRoute(false);
        return;
      }
      setCreationsOpen(false);
      setLegalPage(null);
      setIsNotFoundRoute(false);
      if (chatOpen) {
        setChatOpen(false);
        return;
      }
      if (p === '/bible') setScreen('bible');
      else if (p === '/bottle') setScreen('bottle');
      else if (p === '/chat') setScreen('chat');
      else if (p === '/prayer-wall') setScreen('prayers');
      else if (p === '/community') setScreen('community');
      else if (p === '/space') setScreen('space');
      else if (p === '/admin') setScreen('admin');
      else if (p === '/home' || p === '/' || p === '/welcome') setScreen('home');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [chatOpen]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastMessagesByEncounter, setLastMessagesByEncounter] = useState<
    Record<string, ChatMessage | undefined>
  >({});
  const [chatSeenMap, setChatSeenMap] = useState<Record<string, number>>({});
  const [myDecision, setMyDecision] = useState<RevelationDecision>('pending');
  const [myDecisionLoading, setMyDecisionLoading] = useState(false);
  const [revealedData, setRevealedData] = useState<RevealedEncounter | null>(null);
  const [revealedByEncounterId, setRevealedByEncounterId] = useState<
    Record<string, RevealedEncounter>
  >({});

  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityComment[]>>({});
  const [myCommunityReactions, setMyCommunityReactions] = useState<
    Record<string, CommunityReactionType>
  >({});
  const [viewedCommunityPostIds, setViewedCommunityPostIds] = useState<Set<string>>(new Set());

  const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([]);
  const [prayedIds, setPrayedIds] = useState<Set<string>>(new Set());
  const [myPrayerIds, setMyPrayerIds] = useState<Set<string>>(new Set());
  const [commentsByPrayer, setCommentsByPrayer] = useState<Record<string, PrayerComment[]>>({});

  const [notifications, setNotifications] = useState<DestinaNotification[]>([]);
  const [broadcastNotices, setBroadcastNotices] = useState<AdminNotice[]>([]);
  const [individualNotices, setIndividualNotices] = useState<AdminNotice[]>([]);
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<Set<string>>(() => new Set());
  const [openedAdminNotice, setOpenedAdminNotice] = useState<AdminNotice | null>(null);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [excludedUserIds, setExcludedUserIds] = useState<Set<string>>(new Set());
  const [notifPermission, setNotifPermission] = useState<BrowserNotifPermission>(() =>
    getBrowserNotifPermission()
  );

  const [lastSeenCommunityMs, setLastSeenCommunityMs] = useState<number>(0);
  const [lastSeenPrayerMs, setLastSeenPrayerMs] = useState<number>(0);

  const activeAdminNotices = useMemo(() => {
    const map = new Map<string, AdminNotice>();
    broadcastNotices.forEach((n) => {
      if (!dismissedNoticeIds.has(n.id)) map.set(n.id, n);
    });
    individualNotices.forEach((n) => {
      if (!dismissedNoticeIds.has(n.id)) map.set(n.id, n);
    });
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [broadcastNotices, individualNotices, dismissedNoticeIds]);

  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;
  const chatOpenRef = useRef<boolean>(chatOpen);
  chatOpenRef.current = chatOpen;
  const selectedEncounterIdRef = useRef<string | null>(selectedEncounterId);
  selectedEncounterIdRef.current = selectedEncounterId;
  const userProfileRef = useRef<DestinaUser | null>(userProfile);
  userProfileRef.current = userProfile;

  const activeAnonymousEncounters = useMemo(
    () => encounters.filter((e) => e.status === 'active'),
    [encounters]
  );
  const activeAnonymousEncounter = activeAnonymousEncounters[0] || null;
  const activeEncounterCount = activeAnonymousEncounters.length;
  const activeEncounterCountRef = useRef<number>(activeEncounterCount);
  activeEncounterCountRef.current = activeEncounterCount;

  const selectedEncounter = useMemo(
    () =>
      encounters.find((e) => e.id === selectedEncounterId) ||
      activeAnonymousEncounter ||
      encounters[0] ||
      null,
    [encounters, selectedEncounterId, activeAnonymousEncounter]
  );

  // UI Helpers
  const [toast, setToast] = useState<{ text: string; tone: 'gold' | 'info' } | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    open: boolean;
    label: string;
    targetType: ReportRecord['targetType'];
    targetId: string;
  }>({ open: false, label: '', targetType: 'community_post', targetId: '' });

  const showToast = useCallback((text: string, tone: 'gold' | 'info' = 'gold') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast((prev) => (prev?.text === text ? null : prev)), 4200);
  }, []);

  const [authVerifyTick, setAuthVerifyTick] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const adminEmailPendingVerification = false;

  useEffect(() => {
    let active = true;
    if (isDemoMode || !fbUser?.uid || authVerifyTick < 0) {
      setIsAdmin(false);
      return;
    }
    void fetchCurrentUserAdminStatus().then((res) => {
      if (active) setIsAdmin(res.isAdmin);
    });
    return () => {
      active = false;
    };
  }, [isDemoMode, fbUser?.uid, fbUser?.emailVerified, authVerifyTick]);
  const [openReportsCount, setOpenReportsCount] = useState(0);

  // Real-time open reports alert listener (Admin only)
  useEffect(() => {
    if (!authReady || isDemoMode || !isAdmin || !userProfile?.uid) {
      setOpenReportsCount(0);
      return;
    }
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();

    const repQuery = query(
      collection(db, 'reports'),
      where('status', '==', 'open'),
      limit(50)
    );
    const unsub = onSnapshot(
      repQuery,
      (snap) => {
        setOpenReportsCount(snap.size);

        if (!initialLoaded) {
          snap.docs.forEach((d) => knownIds.add(d.id));
          initialLoaded = true;
          return;
        }

        snap.docs.forEach((d) => {
          if (!knownIds.has(d.id)) {
            knownIds.add(d.id);
            const data = d.data();
            if (screenRef.current !== 'admin') {
              showToast('Nouveau signalement reçu pour modération.', 'gold');
              if (notifEnabled) {
                void showDeviceNotification(
                  'DESTINA · Nouveau signalement',
                  typeof data.reason === 'string' && data.reason
                    ? data.reason
                    : 'Un signalement ou retour attend votre vérification.',
                  `admin-rep-${d.id}`
                );
              }
            }
          }
        });
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'reports')
    );

    return () => unsub();
  }, [authReady, isDemoMode, isAdmin, userProfile?.uid, userProfile?.notificationsEnabled, showToast]);

  // Daily verse background notification scheduler
  useEffect(() => {
    if (!authReady || (!isDemoMode && !userProfile) || userProfile?.dailyVerseNotifEnabled === false) return;
    const interval = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;
      const targetTime = userProfile?.dailyVerseTime || '07:00';
      if (timeStr === targetTime) {
        const todayStr = now.toISOString().slice(0, 10);
        const lastSent = localStorage.getItem('destina_last_verse_notif_date');
        if (lastSent !== todayStr) {
          localStorage.setItem('destina_last_verse_notif_date', todayStr);
          void showDeviceNotification(
            'Verset du jour — DESTINA',
            '« Laisse Dieu écrire la rencontre. » Découvrez votre verset et méditation du jour.',
            'daily-verse',
            '#bible'
          );
        }
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [authReady, isDemoMode, userProfile?.dailyVerseNotifEnabled, userProfile?.dailyVerseTime]);

  // Startup connection check & Auth listener (resilient offline & on slow 4G)
  useEffect(() => {
    const isCurrentlyOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (!isCurrentlyOffline) {
      void testConnection();
    } else {
      const lastCached = readLastCachedProfile();
      if (lastCached) {
        setUserProfile(lastCached);
        setShowAuth(false);
        setAuthReady(true);
      }
    }

    const safetyTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, isCurrentlyOffline ? 1200 : 5000);

    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      setProfileLoadError(false);
      if (u) {
        setIsDemoMode(false);
        setIsOfflineReader(false);
        const cached = readCachedProfile(u.uid);
        if (cached) {
          setUserProfile(cached);
          setShowAuth(false);
          setAuthReady(true);
        }
        if (typeof navigator !== 'undefined' && !navigator.onLine && cached) {
          window.clearTimeout(safetyTimer);
          setAuthReady(true);
          return;
        }
        try {
          let prof = await Promise.race<DestinaUser | null>([
            getUserProfile(u.uid),
            new Promise<DestinaUser | null>((_, reject) =>
              window.setTimeout(() => reject(new Error('profile_timeout')), 6500)
            ),
          ]);
          if (!prof && (typeof navigator === 'undefined' || navigator.onLine)) {
            try {
              const created = await createPendingUserProfile(
                u.uid,
                u.email || '',
                u.displayName || ''
              );
              if (created) {
                prof = await getUserProfile(u.uid);
              }
            } catch {
              // Keep onboarding screen available even if transient error occurs
            }
          }
          setUserProfile(prof);
          writeCachedProfile(prof);
          if (prof && prof.status !== 'onboarding') {
            setShowAuth(false);
            let intended: string | null = pendingProtectedPathRef.current;
            if (!intended) {
              try {
                intended = sessionStorage.getItem('destina_intended_path');
              } catch {
                // ignore storage errors
              }
            }
            if (intended) {
              pendingProtectedPathRef.current = null;
              try {
                sessionStorage.removeItem('destina_intended_path');
              } catch {
                // ignore storage errors
              }
              if (intended === '/bottle') setScreen('bottle');
              else if (intended === '/chat') setScreen('chat');
              else if (intended === '/prayer-wall') setScreen('prayers');
              else if (intended === '/community') setScreen('community');
              else if (intended === '/space') setScreen('space');
              else if (intended === '/admin') setScreen('admin');
            } else if (authIntentRef.current === 'launch') {
              setBottleTab('write');
              setScreen('bottle');
            } else if (authIntentRef.current === 'receive') {
              setBottleTab('receive');
              setScreen('bottle');
            }
          }
        } catch {
          if (!cached) {
            setProfileLoadError(true);
          }
        }
      } else {
        const lastCached =
          typeof navigator !== 'undefined' && !navigator.onLine ? readLastCachedProfile() : null;
        if (lastCached) {
          // Case 3: offline with persisted session → restore cached profile to Home/Bible
          setUserProfile(lastCached);
        } else {
          setUserProfile(null);
          // Unauthenticated direct access to a protected route redirects to Login & remembers URL
          const curPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
          if (
            curPath === '/bottle' ||
            curPath === '/chat' ||
            curPath === '/prayer-wall' ||
            curPath === '/community' ||
            curPath === '/space' ||
            curPath === '/admin'
          ) {
            pendingProtectedPathRef.current = curPath;
            try {
              sessionStorage.setItem('destina_intended_path', curPath);
            } catch {
              // ignore storage errors
            }
            setAuthIntent('general');
            setShowAuth(true);
          }
        }
      }
      window.clearTimeout(safetyTimer);
      setAuthReady(true);
    });
    return () => {
      window.clearTimeout(safetyTimer);
      unsub();
    };
  }, []);

  // Load real Firestore data when signed in with complete profile
  const loadRealData = useCallback(async (profile: DestinaUser) => {
    try {
      const [
        bottles,
        posts,
        myPostReactions,
        myViewIds,
        prayers,
        reactedPrayers,
        ownedPrayerIds,
        notifs,
        blocks,
        exclusions,
        revealedMap,
        bibleRes,
      ] = await Promise.all([
        fetchMyBottles(profile.uid),
        fetchCommunityPosts(),
        fetchMyCommunityReactions(profile.uid),
        fetchMyCommunityViewIds(profile.uid),
        fetchPrayerRequests(),
        fetchMyPrayerReactionIds(profile.uid),
        fetchMyPrayerRequestIds(profile.uid),
        fetchNotifications(profile.uid),
        fetchBlockedUsers(profile.uid),
        fetchMyExclusionIds(profile.uid),
        fetchMyRevealedEncounters(profile.uid),
        fetchPublishedBibleResources(),
      ]);
      setMyBottles(bottles);
      setCommunityPosts(posts.length > 0 ? posts : DEMO_COMMUNITY_POSTS);
      setMyCommunityReactions(myPostReactions);
      setViewedCommunityPostIds(myViewIds);
      setPrayerRequests(prayers.length > 0 ? prayers : DEMO_PRAYER_REQUESTS);
      setPrayedIds(reactedPrayers);
      setMyPrayerIds(ownedPrayerIds);
      setNotifications(notifs);
      setBlockedIds(blocks);
      setExcludedUserIds(exclusions);
      setRevealedByEncounterId(revealedMap);
      setPublishedBibleResources(bibleRes);

      const defaultWallSeen = Date.now() - 24 * 60 * 60 * 1000;
      const savedComm = getLocalSeenMs(`destina_seen_community_${profile.uid}`, defaultWallSeen);
      const savedPray = getLocalSeenMs(`destina_seen_prayer_${profile.uid}`, defaultWallSeen);
      setLastSeenCommunityMs(savedComm);
      setLastSeenPrayerMs(savedPray);
    } catch {
      showToast('Certaines données n’ont pas pu être chargées.', 'info');
    }
  }, [showToast]);

  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile || userProfile.status === 'onboarding') return;
    void loadRealData(userProfile);
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.status, loadRealData]);

  // Real-time Notifications listener
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid || userProfile.status === 'onboarding') return;
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsub = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => parseNotificationDoc(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setNotifications(list);

        if (!initialLoaded) {
          list.forEach((n) => knownIds.add(n.id));
          initialLoaded = true;
          return;
        }

        list.forEach((n) => {
          if (!knownIds.has(n.id)) {
            knownIds.add(n.id);
            if (!n.read) {
              showToast(n.title, 'gold');
              if (notifEnabled) {
                void showDeviceNotification(n.title, n.body, `notif-${n.id}`);
              }
            }
          }
        });
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'notifications')
    );

    return () => unsub();
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, showToast]);

  // Real-time Ephemeral Admin Notices (Broadcast + Individual) & User Dismissals
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid) {
      setBroadcastNotices([]);
      setIndividualNotices([]);
      setOpenedAdminNotice(null);
      return;
    }
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    const localDismissed = getLocallyDismissedNoticeIds(uid);
    setDismissedNoticeIds(localDismissed);

    let initBroadcast = false;
    let initIndividual = false;
    const knownBroadcast = new Set<string>();
    const knownIndividual = new Set<string>();
    const knownDismissed = new Set<string>(localDismissed);

    const qDismissed = query(
      collection(db, 'users', uid, 'dismissed_notices'),
      limit(150)
    );
    const unsubDismissed = onSnapshot(
      qDismissed,
      (snap) => {
        snap.docs.forEach((d) => knownDismissed.add(d.id));
        setDismissedNoticeIds(new Set(knownDismissed));
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, `users/${uid}/dismissed_notices`)
    );

    const qBroadcast = query(
      collection(db, 'admin_notices'),
      where('scope', '==', 'broadcast'),
      limit(25)
    );
    const unsubBroadcast = onSnapshot(
      qBroadcast,
      (snap) => {
        const list = snap.docs.map((d) => parseAdminNoticeDoc(d.id, d.data()));
        setBroadcastNotices(list);
        if (!initBroadcast) {
          list.forEach((n) => knownBroadcast.add(n.id));
          initBroadcast = true;
          return;
        }
        list.forEach((n) => {
          if (!knownBroadcast.has(n.id)) {
            knownBroadcast.add(n.id);
            if (!knownDismissed.has(n.id)) {
              showToast(`Message de l'administration : ${n.title}`, 'gold');
              if (notifEnabled) {
                void showDeviceNotification('DESTINA · Annonce', n.title, `notice-${n.id}`);
              }
            }
          }
        });
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'admin_notices')
    );

    const qIndividual = query(
      collection(db, 'admin_notices'),
      where('targetUid', '==', uid),
      limit(25)
    );
    const unsubIndividual = onSnapshot(
      qIndividual,
      (snap) => {
        const list = snap.docs.map((d) => parseAdminNoticeDoc(d.id, d.data()));
        setIndividualNotices(list);
        if (!initIndividual) {
          list.forEach((n) => knownIndividual.add(n.id));
          initIndividual = true;
          return;
        }
        list.forEach((n) => {
          if (!knownIndividual.has(n.id)) {
            knownIndividual.add(n.id);
            if (!knownDismissed.has(n.id)) {
              showToast(`Message personnel de l'administration : ${n.title}`, 'gold');
              if (notifEnabled) {
                void showDeviceNotification('DESTINA · Message personnel', n.title, `notice-${n.id}`);
              }
            }
          }
        });
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'admin_notices')
    );

    return () => {
      unsubDismissed();
      unsubBroadcast();
      unsubIndividual();
    };
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, showToast]);

  // Real-time Encounters listener (active + revealed conversations with multi-query & bottle reconciliation)
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid) return;
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();
    const fetchedRevealedIds = new Set<string>();
    const encounterDocsMap = new Map<string, EncounterRecord>();

    const updateCombinedEncounters = () => {
      const list = Array.from(encounterDocsMap.values())
        .filter((e) => e.status === 'active' || e.status === 'revealed')
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
          return b.startedAtMs - a.startedAtMs;
        });

      setEncounters(list);

      const liveActiveIds = list
        .filter((e) => e.status === 'active')
        .map((e) => e.id)
        .slice(0, MAX_ACTIVE_ENCOUNTERS);
      const prof = userProfileRef.current;
      if (prof) {
        const prevIds = prof.activeEncounterIds || [];
        const sameIds =
          prevIds.length === liveActiveIds.length &&
          prevIds.every((id, idx) => id === liveActiveIds[idx]);
        const expectedPrimary = liveActiveIds[0] || '';
        const expectedStatus = liveActiveIds.length > 0 ? 'active_encounter' : 'available';
        if (!sameIds || (prof.activeEncounterId || '') !== expectedPrimary) {
          void updateUserProfile(uid, {
            status: expectedStatus,
            activeEncounterId: expectedPrimary,
            activeEncounterIds: liveActiveIds,
          });
          setUserProfile((p) =>
            p
              ? {
                  ...p,
                  status: expectedStatus,
                  activeEncounterId: expectedPrimary,
                  activeEncounterIds: liveActiveIds,
                }
              : p
          );
        }
      }

      const missingRevealed = list.filter(
        (e) => e.status === 'revealed' && !fetchedRevealedIds.has(e.id)
      );
      if (missingRevealed.length > 0) {
        missingRevealed.forEach((e) => fetchedRevealedIds.add(e.id));
        void fetchMyRevealedEncounters(uid).then((map) => {
          setRevealedByEncounterId(map);
        });
      }

      if (!initialLoaded) {
        list.forEach((e) => knownIds.add(e.id));
        initialLoaded = true;
        return;
      }

      list.forEach((e) => {
        if (!knownIds.has(e.id)) {
          knownIds.add(e.id);
          if (e.status === 'active' && e.participantA === uid) {
            showToast('Quelqu’un a ouvert votre bouteille ! Une rencontre de 7 jours commence.', 'gold');
            if (notifEnabled) {
              void showDeviceNotification(
                'DESTINA · Bouteille acceptée',
                'Votre bouteille a trouvé écho ! Une rencontre anonyme de 7 jours vient de s’ouvrir.',
                `enc-${e.id}`
              );
            }
          }
        }
      });
    };

    const processSnapshot = (snap: any) => {
      snap.docs.forEach((d: any) => {
        const parsed = parseEncounterDoc(d.id, d.data());
        encounterDocsMap.set(d.id, parsed);

        // Auto-heal missing or incomplete participants array in Firestore doc
        const raw = d.data();
        if (!Array.isArray(raw.participants) || raw.participants.length < 2) {
          const pA = raw.participantA;
          const pB = raw.participantB;
          if (pA && pB) {
            updateDoc(doc(db, 'encounters', d.id), {
              participants: [pA, pB],
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      });
      updateCombinedEncounters();
    };

    // 1. Query by participants array
    const qParticipants = query(
      collection(db, 'encounters'),
      where('participants', 'array-contains', uid),
      limit(25)
    );
    // 2. Query by participantA
    const qPartA = query(
      collection(db, 'encounters'),
      where('participantA', '==', uid),
      limit(25)
    );
    // 3. Query by participantB
    const qPartB = query(
      collection(db, 'encounters'),
      where('participantB', '==', uid),
      limit(25)
    );

    const unsub1 = onSnapshot(
      qParticipants,
      processSnapshot,
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'encounters')
    );
    const unsub2 = onSnapshot(
      qPartA,
      processSnapshot,
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'encounters')
    );
    const unsub3 = onSnapshot(
      qPartB,
      processSnapshot,
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'encounters')
    );

    // 4. Background reconciliation with all accepted bottles
    const reconcileAcceptedBottles = async () => {
      const accepted = myBottles.filter((b) => b.status === 'accepted');
      for (const b of accepted) {
        const key = b.encounterId || b.id;
        if (!encounterDocsMap.has(key)) {
          const restored = await getOrRestoreEncounterForBottle(b, uid);
          if (restored) {
            encounterDocsMap.set(restored.id, restored);
            updateCombinedEncounters();
          }
        }
      }
    };
    void reconcileAcceptedBottles();

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, myBottles, showToast]);

  // Real-time latest message listener across up to 10 conversations (preview + unread detection)
  const encounterKey = encounters.slice(0, 10).map((e) => e.id).join(',');
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid || !encounterKey) return;
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    const targetEncounters = encounters.slice(0, 10);
    const unsubs: (() => void)[] = [];

    targetEncounters.forEach((enc) => {
      let initDone = false;
      let prevLatestId = '';
      const q = query(
        collection(db, 'encounters', enc.id, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      const unsub = onSnapshot(
        q,
        (snap) => {
          const doc0 = snap.docs[0];
          const latest = doc0 ? parseMessageDoc(doc0.id, doc0.data()) : undefined;
          setLastMessagesByEncounter((prev) => ({ ...prev, [enc.id]: latest }));

          if (!initDone) {
            prevLatestId = latest?.id || '';
            initDone = true;
            return;
          }

          if (latest && latest.id !== prevLatestId) {
            prevLatestId = latest.id;
            const currentlyViewingThis =
              chatOpenRef.current &&
              screenRef.current === 'bottle' &&
              selectedEncounterIdRef.current === enc.id;
            if (latest.senderId !== uid && !currentlyViewingThis) {
              showToast('Nouveau message reçu dans vos bouteilles.', 'gold');
              if (notifEnabled) {
                void showDeviceNotification(
                  'DESTINA · Nouveau message',
                  latest.text.slice(0, 100),
                  `msg-${enc.id}`
                );
              }
            }
          }
        },
        (err) => handleListenerErrorSafe(err, OperationType.LIST, `encounters/${enc.id}/messages`)
      );
      unsubs.push(unsub);
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, encounterKey, showToast]);

  // Real-time full chat messages + decision listener for the currently selected encounter
  const currentSelectedEncId = selectedEncounter?.id || '';
  useEffect(() => {
    if (isDemoMode || !userProfile || !currentSelectedEncId) {
      if (!isDemoMode) setMessages([]);
      return;
    }

    const encUnsub = onSnapshot(
      doc(db, 'encounters', currentSelectedEncId),
      (snap) => {
        if (!snap.exists()) return;
        const enc = parseEncounterDoc(snap.id, snap.data());
        setEncounters((prev) => prev.map((item) => (item.id === enc.id ? enc : item)));
        if (enc.status === 'revealed') {
          void getRevealedEncounter(enc.id).then((rev) => {
            if (rev) {
              setRevealedData(rev);
              setRevealedByEncounterId((prev) => ({ ...prev, [enc.id]: rev }));
            }
          });
        }
      },
      (err) => handleListenerErrorSafe(err, OperationType.GET, `encounters/${currentSelectedEncId}`)
    );

    const msgQuery = query(
      collection(db, 'encounters', currentSelectedEncId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(300)
    );
    const msgUnsub = onSnapshot(
      msgQuery,
      (snap) => {
        const hiddenIds = getHiddenMessageIds(userProfile.uid, currentSelectedEncId);
        const list = snap.docs
          .map((d) => parseMessageDoc(d.id, d.data()))
          .filter((m) => !hiddenIds.has(m.id));

        setMessages(list);

        list.forEach((m) => {
          if (m.senderId !== userProfile.uid && !m.readByRecipient && !m.isDemo) {
            void markMessageAsRead(currentSelectedEncId, m.id);
          }
        });
      },
      (err) =>
        handleListenerErrorSafe(err, OperationType.LIST, `encounters/${currentSelectedEncId}/messages`)
    );

    let activeDecisionFetch = true;
    setMyDecision('pending');
    setMyDecisionLoading(true);
    void getMyDecision(
      currentSelectedEncId,
      userProfile.uid,
      selectedEncounter?.round || 1
    )
      .then((dec) => {
        if (activeDecisionFetch) setMyDecision(dec);
      })
      .catch(() => {
        if (activeDecisionFetch) setMyDecision('pending');
      })
      .finally(() => {
        if (activeDecisionFetch) setMyDecisionLoading(false);
      });

    return () => {
      activeDecisionFetch = false;
      encUnsub();
      msgUnsub();
    };
  }, [isDemoMode, userProfile?.uid, currentSelectedEncId, selectedEncounter?.round]);

  // Real-time partner typing indicator listener for the open chat
  const currentOtherUid =
    selectedEncounter && userProfile?.uid
      ? selectedEncounter.participantA === userProfile.uid
        ? selectedEncounter.participantB
        : selectedEncounter.participantA
      : '';

  useEffect(() => {
    if (
      isDemoMode ||
      !userProfile?.uid ||
      !currentSelectedEncId ||
      !currentOtherUid ||
      !(chatOpen || screen === 'chat') ||
      selectedEncounter?.isDemo
    ) {
      setPartnerTypingState({ encounterId: '', isTyping: false, updatedAtMs: 0 });
      return;
    }

    let expireTimer: number | null = null;
    const typingRef = doc(db, 'encounters', currentSelectedEncId, 'typing', currentOtherUid);
    const unsub = onSnapshot(
      typingRef,
      (snap) => {
        if (expireTimer) {
          window.clearTimeout(expireTimer);
          expireTimer = null;
        }
        if (!snap.exists()) {
          setPartnerTypingState({ encounterId: currentSelectedEncId, isTyping: false, updatedAtMs: 0 });
          return;
        }
        const d = snap.data();
        const updatedMs = toMillis(d.updatedAt);
        const active = Boolean(d.isTyping) && (updatedMs === 0 || Date.now() - updatedMs < 9500);
        setPartnerTypingState({
          encounterId: currentSelectedEncId,
          isTyping: active,
          updatedAtMs: updatedMs || Date.now(),
        });
        if (active) {
          expireTimer = window.setTimeout(() => {
            setPartnerTypingState((prev) =>
              prev.encounterId === currentSelectedEncId ? { ...prev, isTyping: false } : prev
            );
          }, 9500);
        }
      },
      () => {
        setPartnerTypingState({ encounterId: currentSelectedEncId, isTyping: false, updatedAtMs: 0 });
      }
    );

    return () => {
      if (expireTimer) window.clearTimeout(expireTimer);
      unsub();
    };
  }, [
    isDemoMode,
    userProfile?.uid,
    currentSelectedEncId,
    currentOtherUid,
    chatOpen,
    screen,
    selectedEncounter?.isDemo,
  ]);

  // Mark active open chat as read whenever chatOpen is active
  useEffect(() => {
    if (!userProfile?.uid || !chatOpen || !selectedEncounter?.id) return;
    const now = Date.now();
    setLocalSeenMs(`destina_chat_seen_${userProfile.uid}_${selectedEncounter.id}`, now);
    setChatSeenMap((prev) => ({ ...prev, [selectedEncounter.id]: now }));
  }, [userProfile?.uid, chatOpen, selectedEncounter?.id, messages.length]);

  // Real-time bottle_queue arrival listener
  useEffect(() => {
    if (
      !authReady ||
      isDemoMode ||
      !userProfile?.uid ||
      (userProfile.gender !== 'homme' && userProfile.gender !== 'femme')
    ) {
      return;
    }
    const uid = userProfile.uid;
    const userGender = userProfile.gender;
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();

    const bQuery = query(
      collection(db, 'bottle_queue'),
      where('status', '==', 'waiting'),
      where('targetGender', 'in', ['tous', userGender]),
      limit(60)
    );
    const unsub = onSnapshot(
      bQuery,
      (snap) => {
        const blockedSet = new Set(blockedIds);
        const localDeclined = getLocallyDeclinedBottleIds(uid);
        const candidates: IncomingBottle[] = [];
        snap.docs.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.senderId === uid) return;
          if (blockedSet.has(d.senderId) || excludedUserIds.has(d.senderId)) return;
          const declinedByList = Array.isArray(d.declinedBy) ? d.declinedBy : [];
          if (localDeclined.has(d.bottleId) || declinedByList.includes(uid)) return;
          if (!isBottleCompatibleWithGender(d.senderGender, d.targetGender, userGender)) return;
          if (
            d.preferredConfession &&
            d.preferredConfession !== 'Toutes' &&
            userProfile.confession !== 'Je préfère ne pas préciser' &&
            d.preferredConfession !== userProfile.confession
          ) {
            return;
          }
          if (
            userProfile.preferredConfession !== 'Toutes' &&
            d.sharedConfession &&
            d.sharedConfession !== userProfile.preferredConfession
          ) {
            return;
          }
          candidates.push({
            id: docSnap.id,
            bottleId: d.bottleId,
            senderId: d.senderId,
            senderGender: d.senderGender,
            targetGender: d.targetGender,
            targetReason: typeof d.targetReason === 'string' ? d.targetReason : '',
            content: d.content,
            category: d.category,
            sharedConfession: d.sharedConfession || '',
            preferredConfession: d.preferredConfession || 'Toutes',
            status: d.status,
            createdAtMs: toMillis(d.createdAt),
          });
        });

        setWaitingBottles(candidates);

        if (!initialLoaded) {
          candidates.forEach((b) => knownIds.add(b.id));
          initialLoaded = true;
          return;
        }

        const hasNew = candidates.some((b) => !knownIds.has(b.id));
        candidates.forEach((b) => knownIds.add(b.id));
        if (hasNew && activeEncounterCountRef.current < MAX_ACTIVE_ENCOUNTERS) {
          showToast('Une nouvelle bouteille vient d’arriver sur le rivage !', 'gold');
          if (notifEnabled) {
            void showDeviceNotification(
              'DESTINA · Bouteille arrivée',
              'Une nouvelle bouteille vous attend sur le rivage.',
              'bottle-shore'
            );
          }
        }
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'bottle_queue')
    );

    return () => unsub();
  }, [
    authReady,
    isDemoMode,
    userProfile?.uid,
    userProfile?.gender,
    userProfile?.confession,
    userProfile?.preferredConfession,
    userProfile?.notificationsEnabled,
    blockedIds,
    excludedUserIds,
    showToast,
  ]);

  // Real-time Community Wall listener (respects firestore.rules allow list constraint: reactionCount >= 0)
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid) return;
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();

    const commQuery = query(
      collection(db, 'community_posts'),
      where('reactionCount', '>=', 0),
      limit(50)
    );
    const unsub = onSnapshot(
      commQuery,
      (snap) => {
        const list = snap.docs
          .map((s) => {
            const d = s.data();
            return {
              id: s.id,
              authorId: d.authorId,
              authorPseudo:
                typeof d.authorPseudo === 'string' && d.authorPseudo ? d.authorPseudo : undefined,
              category: d.category,
              content: d.content,
              reactionCount: d.reactionCount || 0,
              reactionCounts: d.reactionCounts || {},
              commentCount: d.commentCount || 0,
              viewCount: typeof d.viewCount === 'number' ? d.viewCount : 0,
              wallpaperId:
                typeof d.wallpaperId === 'string' && d.wallpaperId
                  ? d.wallpaperId
                  : 'solid-midnight',
              createdAtMs: toMillis(d.createdAt),
            } as CommunityPost;
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);

        setCommunityPosts(list.length > 0 ? list : DEMO_COMMUNITY_POSTS);

        if (!initialLoaded) {
          list.forEach((p) => knownIds.add(p.id));
          initialLoaded = true;
          return;
        }

        const newPosts = list.filter((p) => !knownIds.has(p.id) && p.authorId !== uid);
        list.forEach((p) => knownIds.add(p.id));
        if (newPosts.length > 0 && screenRef.current !== 'community') {
          showToast('Nouvelle publication sur le mur communautaire.', 'info');
          if (notifEnabled) {
            void showDeviceNotification(
              'DESTINA · Mur communautaire',
              newPosts[0].content.slice(0, 90),
              `comm-${newPosts[0].id}`
            );
          }
        }
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'community_posts')
    );

    return () => unsub();
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, showToast]);

  // Real-time Prayer Wall listener (respects firestore.rules allow list constraint: prayerCount >= 0)
  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile?.uid) return;
    const uid = userProfile.uid;
    const notifEnabled = userProfile.notificationsEnabled;
    let initialLoaded = false;
    const knownIds = new Set<string>();

    const prayQuery = query(
      collection(db, 'prayer_requests'),
      where('prayerCount', '>=', 0),
      limit(50)
    );
    const unsub = onSnapshot(
      prayQuery,
      (snap) => {
        const list = snap.docs
          .map((s) => {
            const d = s.data();
            return {
              id: s.id,
              authorId: d.authorId,
              title: d.title || '',
              content: d.content,
              category: d.category,
              isAnonymous: Boolean(d.isAnonymous),
              displayName: d.displayName || 'Anonymat',
              status: d.status,
              prayerCount: d.prayerCount || 0,
              commentCount: d.commentCount || 0,
              createdAtMs: toMillis(d.createdAt),
            } as PrayerRequest;
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);

        setPrayerRequests(list.length > 0 ? list : DEMO_PRAYER_REQUESTS);

        if (!initialLoaded) {
          list.forEach((p) => knownIds.add(p.id));
          initialLoaded = true;
          return;
        }

        const newPrayers = list.filter((p) => !knownIds.has(p.id) && p.authorId !== uid);
        list.forEach((p) => knownIds.add(p.id));
        if (newPrayers.length > 0 && screenRef.current !== 'prayers') {
          showToast('Nouvelle demande de prière partagée.', 'gold');
          if (notifEnabled) {
            void showDeviceNotification(
              'DESTINA · Mur de prière',
              newPrayers[0].title || newPrayers[0].content.slice(0, 90),
              `pray-${newPrayers[0].id}`
            );
          }
        }
      },
      (err) => handleListenerErrorSafe(err, OperationType.LIST, 'prayer_requests')
    );

    return () => unsub();
  }, [authReady, isDemoMode, userProfile?.uid, userProfile?.notificationsEnabled, showToast]);

  // Clear unread counters when visiting Community or Prayer wall
  useEffect(() => {
    if (!userProfile?.uid) return;
    if (screen === 'community') {
      const now = Date.now();
      setLastSeenCommunityMs(now);
      setLocalSeenMs(`destina_seen_community_${userProfile.uid}`, now);
    } else if (screen === 'prayers') {
      const now = Date.now();
      setLastSeenPrayerMs(now);
      setLocalSeenMs(`destina_seen_prayer_${userProfile.uid}`, now);
    }
  }, [screen, userProfile?.uid, communityPosts.length, prayerRequests.length]);

  const unreadEncounterIds = useMemo(() => {
    const uid = userProfile?.uid;
    const set = new Set<string>();
    if (!uid) return set;
    encounters.forEach((enc) => {
      const lastMsg = lastMessagesByEncounter[enc.id];
      if (!lastMsg || lastMsg.senderId === uid) return;
      if (chatOpen && screen === 'bottle' && selectedEncounter?.id === enc.id) return;
      const seenMs =
        chatSeenMap[enc.id] ?? getLocalSeenMs(`destina_chat_seen_${uid}_${enc.id}`, 0);
      if (lastMsg.createdAtMs > seenMs) {
        set.add(enc.id);
      }
    });
    return set;
  }, [userProfile?.uid, encounters, lastMessagesByEncounter, chatOpen, screen, selectedEncounter?.id, chatSeenMap]);

  const unreadCommunityCount = useMemo(() => {
    if (!userProfile?.uid || screen === 'community') return 0;
    return communityPosts.filter(
      (p) => !p.isDemo && p.authorId !== userProfile.uid && p.createdAtMs > lastSeenCommunityMs
    ).length;
  }, [userProfile?.uid, screen, communityPosts, lastSeenCommunityMs]);

  const unreadPrayerCount = useMemo(() => {
    if (!userProfile?.uid || screen === 'prayers') return 0;
    return prayerRequests.filter(
      (p) => !p.isDemo && p.authorId !== userProfile.uid && p.createdAtMs > lastSeenPrayerMs
    ).length;
  }, [userProfile?.uid, screen, prayerRequests, lastSeenPrayerMs]);

  const combinedNotifications = useMemo(() => {
    const result: DestinaNotification[] = [...notifications];
    const hasUnreadPersisted = (types: DestinaNotification['type'][]) =>
      notifications.some((n) => !n.read && types.includes(n.type));

    if (
      activeEncounterCount < MAX_ACTIVE_ENCOUNTERS &&
      waitingBottles.length > 0 &&
      !hasUnreadPersisted(['bottle_received'])
    ) {
      result.unshift({
        id: 'live-bottle-waiting',
        userId: userProfile?.uid || '',
        type: 'bottle_received',
        title:
          waitingBottles.length > 1
            ? `${waitingBottles.length} bouteilles vous attendent sur le rivage`
            : 'Une bouteille vous attend sur le rivage',
        body: 'Touchez ici pour ouvrir et découvrir le message déposé pour vous.',
        read: false,
        createdAtMs: waitingBottles[0]?.createdAtMs || Date.now(),
      });
    }

    if (unreadEncounterIds.size > 0 && !hasUnreadPersisted(['new_message'])) {
      const firstId = Array.from(unreadEncounterIds)[0];
      const msg = lastMessagesByEncounter[firstId];
      result.unshift({
        id: 'live-unread-chat',
        userId: userProfile?.uid || '',
        type: 'new_message',
        title:
          unreadEncounterIds.size > 1
            ? `${unreadEncounterIds.size} conversations ont des messages non lus`
            : 'Nouveau message en attente de lecture',
        body: msg?.text.slice(0, 90) || 'Touchez pour ouvrir votre discussion.',
        relatedId: firstId,
        read: false,
        createdAtMs: msg?.createdAtMs || Date.now(),
      });
    }

    if (unreadCommunityCount > 0) {
      result.unshift({
        id: 'live-community',
        userId: userProfile?.uid || '',
        type: 'community_reply',
        title:
          unreadCommunityCount > 1
            ? `${unreadCommunityCount} nouvelles publications sur le mur`
            : 'Nouvelle publication sur le mur communautaire',
        body: 'Touchez pour découvrir les témoignages et partages récents.',
        read: false,
        createdAtMs: communityPosts[0]?.createdAtMs || Date.now(),
      });
    }

    if (unreadPrayerCount > 0) {
      result.unshift({
        id: 'live-prayer',
        userId: userProfile?.uid || '',
        type: 'prayer_received',
        title:
          unreadPrayerCount > 1
            ? `${unreadPrayerCount} nouvelles demandes de prière`
            : 'Nouvelle demande de prière partagée',
        body: 'Touchez pour vous unir en intercession sur le mur de prière.',
        read: false,
        createdAtMs: prayerRequests[0]?.createdAtMs || Date.now(),
      });
    }

    if (isAdmin && openReportsCount > 0) {
      result.unshift({
        id: 'live-admin-reports',
        userId: userProfile?.uid || '',
        type: 'admin_report',
        title:
          openReportsCount > 1
            ? `${openReportsCount} signalements ouverts à traiter`
            : '1 signalement ouvert à traiter',
        body: 'Touchez ici pour inspecter le contenu et modérer depuis Administration.',
        read: false,
        createdAtMs: Date.now(),
      });
    }

    return result;
  }, [
    notifications,
    activeEncounterCount,
    waitingBottles,
    unreadEncounterIds,
    lastMessagesByEncounter,
    unreadCommunityCount,
    unreadPrayerCount,
    communityPosts,
    prayerRequests,
    userProfile?.uid,
    isAdmin,
    openReportsCount,
  ]);

  // Demo mode bootstrap
  const enterDemoMode = () => {
    setIsDemoMode(true);
    setIsOfflineReader(false);
    setUserProfile(DEMO_USER);
    setEncounters([]);
    setSelectedEncounterId(null);
    setChatOpen(false);
    setRevealedByEncounterId({});
    setLastMessagesByEncounter({});
    setViewedCommunityPostIds(new Set());
    setMyCommunityReactions({});
    setCommunityPosts(DEMO_COMMUNITY_POSTS);
    const ccMap: Record<string, CommunityComment[]> = {};
    DEMO_COMMUNITY_COMMENTS.forEach((c) => {
      ccMap[c.postId] = [...(ccMap[c.postId] || []), c];
    });
    setCommentsByPost(ccMap);
    setPrayerRequests(DEMO_PRAYER_REQUESTS);
    const pcMap: Record<string, PrayerComment[]> = {};
    DEMO_PRAYER_COMMENTS.forEach((c) => {
      pcMap[c.requestId] = [...(pcMap[c.requestId] || []), c];
    });
    setCommentsByPrayer(pcMap);
    const demoEligible = getEligibleDemoBottles(DEMO_USER.gender || 'femme');
    setWaitingBottles(demoEligible);
    setIncomingBottle(demoEligible[0] || null);
    setDemoQueueIndex(0);
    setNotifications([
      {
        id: 'demo-notif-1',
        userId: DEMO_USER.uid,
        type: 'bottle_received',
        title: 'Exemple · Une bouteille est arrivée',
        body: 'Ouvrez l’onglet Bouteilles > Recevoir pour tester une rencontre anonyme de 7 jours.',
        read: false,
        createdAtMs: Date.now() - 12 * 60 * 1000,
      },
    ]);
    setScreen('home');
    showToast('Mode démonstration actif — testez librement tous les parcours.', 'info');
  };

  // Offline reading bootstrap (allows offline access to Accueil & Ma Bible without requiring network auth)
  const enterOfflineReadingMode = useCallback(
    (targetScreen: 'home' | 'bible' = 'home') => {
      setIsDemoMode(true);
      setIsOfflineReader(true);
      setUserProfile(OFFLINE_READER_USER);
      setEncounters([]);
      setSelectedEncounterId(null);
      setChatOpen(false);
      setRevealedByEncounterId({});
      setLastMessagesByEncounter({});
      setWaitingBottles([]);
      setIncomingBottle(null);
      setCommunityPosts([]);
      setPrayerRequests([]);
      setNotifications([]);
      setShowAuth(false);
      setProfileLoadError(false);
      setScreen(targetScreen);
      showToast('Mode hors ligne : accès à l’Accueil et à la Bible.', 'info');
    },
    [showToast]
  );

  // Case 4: offline with NO existing session MUST still show Welcome with the 2 clear choices
  // (Bible offline without account / Sign in), so no auto-bypass into offlineReader here.

  // Actions: Bottles
  const handleLaunchBottle = async (payload: {
    content: string;
    category: BottleCategory;
    shareConfession: boolean;
    preferredConfession: PreferredConfession;
  }): Promise<{ targetGender: TargetGender; targetReason: string }> => {
    if (!userProfile) {
      throw new Error('Profil utilisateur indisponible.');
    }
    if (isDemoMode) {
      const senderGender: Gender = userProfile.gender || 'femme';
      const filteredBottle = await runServerContactFilter(payload.content, {
        blockedNames: userProfile.firstName ? [userProfile.firstName] : [],
        maskNames: true,
      });
      const analysis = await analyzeBottleAudience({
        category: payload.category,
        content: filteredBottle.sanitizedText,
        senderGender,
      });
      const demoBottle: BottleRecord = {
        id: `demo-sent-${Date.now()}`,
        senderId: userProfile.uid,
        senderGender,
        targetGender: analysis.targetGender,
        targetReason: analysis.reason,
        recipientId: '',
        content: filteredBottle.sanitizedText,
        category: payload.category,
        confession: userProfile.confession,
        shareConfession: payload.shareConfession,
        preferredConfession: payload.preferredConfession,
        status: 'waiting',
        encounterId: '',
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        isDemo: true,
      };
      setMyBottles((prev) => [demoBottle, ...prev]);
      setUserProfile((p) => (p && !p.activeEncounterId ? { ...p, status: 'waiting_bottle' } : p));
      return { targetGender: analysis.targetGender, targetReason: analysis.reason };
    }

    const result = await launchBottle({ user: userProfile, ...payload });
    const updatedBottles = await fetchMyBottles(userProfile.uid);
    setMyBottles(updatedBottles);
    if (!userProfile.activeEncounterId) {
      setUserProfile((p) => (p ? { ...p, status: 'waiting_bottle' } : p));
    }
    showToast(
      result.targetGender === 'tous'
        ? 'Bouteille lancée · ouverte à tous (femmes et hommes).'
        : 'Bouteille lancée · destinée au sexe opposé.'
    );
    return { targetGender: result.targetGender, targetReason: result.targetReason };
  };

  const handleSearchIncoming = async () => {
    if (!userProfile) return;
    setLoadingIncoming(true);
    try {
      if (isDemoMode) {
        await new Promise((r) => window.setTimeout(r, 450));
        const pool = getEligibleDemoBottles(userProfile.gender || 'femme');
        setIncomingBottle(pool.length > 0 ? pool[demoQueueIndex % pool.length] : null);
        return;
      }
      const found = await findRandomEligibleBottle(userProfile);
      setIncomingBottle(found);
      if (!found) {
        showToast('Aucune bouteille en attente pour le moment. Vous pouvez aussi explorer les exemples en mode démonstration.', 'info');
      }
    } finally {
      setLoadingIncoming(false);
    }
  };

  const handleAcceptBottle = async (bottle: IncomingBottle) => {
    if (!userProfile) return;
    if (activeEncounterCount >= MAX_ACTIVE_ENCOUNTERS) {
      showToast(
        `Vous avez déjà atteint la limite de ${MAX_ACTIVE_ENCOUNTERS} conversations actives simultanées.`,
        'info'
      );
      return;
    }
    if (
      !userProfile.gender ||
      !isBottleCompatibleWithGender(bottle.senderGender, bottle.targetGender, userProfile.gender)
    ) {
      showToast('Cette bouteille n’est pas compatible avec votre profil.', 'info');
      return;
    }
    if (isDemoMode || bottle.isDemo) {
      const now = serverNowMs;
      const demoEnc: EncounterRecord = {
        id: `demo-enc-${Date.now()}`,
        bottleId: bottle.bottleId,
        participantA: bottle.senderId,
        participantB: userProfile.uid,
        participants: [bottle.senderId, userProfile.uid],
        category: bottle.category,
        openingMessage: bottle.content,
        sharedConfessionA: bottle.sharedConfession,
        status: 'active',
        decisionA: 'pending',
        decisionB: 'pending',
        round: 1,
        closedBy: '',
        startedAtMs: now,
        revealOpensAtMs: now + HOURS_144_MS,
        endsAtMs: now + HOURS_168_MS,
        isDemo: true,
      };
      const initMsg: ChatMessage = {
        id: `demo-msg-init-${now}`,
        encounterId: demoEnc.id,
        senderId: bottle.senderId,
        text: 'Bonjour ! Merci d’avoir ouvert ma bouteille. C’est apaisant d’échanger simplement avec les mots.',
        wasFiltered: false,
        createdAtMs: now,
        isDemo: true,
      };
      setEncounters((prev) => [demoEnc, ...prev]);
      setSelectedEncounterId(demoEnc.id);
      setMyDecision('pending');
      setMessages([initMsg]);
      setLastMessagesByEncounter((prev) => ({ ...prev, [demoEnc.id]: initMsg }));
      setWaitingBottles((prev) => prev.filter((b) => b.id !== bottle.id));
      setIncomingBottle(null);
      setUserProfile((p) => {
        if (!p) return p;
        const nextIds = Array.from(new Set([...(p.activeEncounterIds || []), demoEnc.id])).slice(
          0,
          MAX_ACTIVE_ENCOUNTERS
        );
        return {
          ...p,
          status: 'active_encounter',
          activeEncounterId: demoEnc.id,
          activeEncounterIds: nextIds,
        };
      });
      setBottleTab('hub');
      setScreen('bottle');
      setChatOpen(true);
      showToast('Rencontre anonyme ouverte pour 7 jours.');
      return;
    }

    try {
      const encId = await acceptBottleAndCreateEncounter(userProfile, bottle, serverNowMs);
      setWaitingBottles((prev) => prev.filter((b) => b.id !== bottle.id));
      setIncomingBottle(null);
      setUserProfile((p) => {
        if (!p) return p;
        const nextIds = Array.from(new Set([...(p.activeEncounterIds || []), encId])).slice(
          0,
          MAX_ACTIVE_ENCOUNTERS
        );
        return {
          ...p,
          status: 'active_encounter',
          activeEncounterId: encId,
          activeEncounterIds: nextIds,
        };
      });
      setSelectedEncounterId(encId);
      setBottleTab('hub');
      setScreen('bottle');
      setChatOpen(true);
      showToast('Rencontre anonyme ouverte pour 7 jours.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible d’ouvrir la rencontre.', 'info');
    }
  };

  const handleDeclineBottle = async (bottle: IncomingBottle) => {
    if (!userProfile) return;
    if (isDemoMode || bottle.isDemo) {
      setWaitingBottles((prev) => prev.filter((b) => b.id !== bottle.id));
      const pool = getEligibleDemoBottles(userProfile.gender || 'femme').filter(
        (b) => b.id !== bottle.id
      );
      const nextIdx = pool.length > 0 ? (demoQueueIndex + 1) % pool.length : 0;
      setDemoQueueIndex(nextIdx);
      setIncomingBottle(pool.length > 0 ? pool[nextIdx] : null);
      showToast('La bouteille est repartie en mer pour un autre cœur.', 'info');
      return;
    }
    try {
      await declineBottle(userProfile, bottle);
    } catch {
      // Local decline fallback already saved; keep UI smooth for the user
    }
    const remaining = waitingBottles.filter((b) => b.id !== bottle.id);
    setWaitingBottles(remaining);
    setIncomingBottle((prev) =>
      prev?.id === bottle.id ? (remaining[0] || null) : prev
    );
    showToast('La bouteille est repartie en mer pour un autre cœur.', 'info');
  };

  const handleDeleteSentBottle = async (bottle: BottleRecord) => {
    if (!userProfile) return;
    if (!isDemoMode && !bottle.isDemo) {
      await deleteSentBottle(bottle.id, userProfile.uid);
    }
    const nextBottles = myBottles.filter((b) => b.id !== bottle.id);
    setMyBottles(nextBottles);
    const hasWaiting = nextBottles.some((b) => b.status === 'waiting');
    if (!hasWaiting && activeEncounterCount === 0 && userProfile.status === 'waiting_bottle') {
      setUserProfile((p) => (p ? { ...p, status: 'available' } : p));
      if (!isDemoMode) {
        void updateUserProfile(userProfile.uid, { status: 'available' });
      }
    }
    showToast('Votre bouteille a été retirée de la mer.', 'info');
  };

  // Actions: Chat & Revelation
  const handleSendMessage = async (text: string) => {
    const targetEncounter = selectedEncounter;
    if (!targetEncounter || !userProfile) {
      return { wasFiltered: false, warningMessage: null };
    }
    const filterOptions = {
      blockedNames: userProfile.firstName ? [userProfile.firstName] : [],
      maskNames: targetEncounter.status !== 'revealed',
    };
    if (isDemoMode || targetEncounter.isDemo) {
      const filterRes = await runServerContactFilter(text, filterOptions);
      const newMsg: ChatMessage = {
        id: `demo-m-${Date.now()}`,
        encounterId: targetEncounter.id,
        senderId: userProfile.uid,
        text: filterRes.sanitizedText,
        wasFiltered: filterRes.wasFiltered,
        createdAtMs: Date.now(),
        isDemo: true,
      };
      setMessages((prev) => [...prev, newMsg]);
      setLastMessagesByEncounter((prev) => ({ ...prev, [targetEncounter.id]: newMsg }));
      return { wasFiltered: filterRes.wasFiltered, warningMessage: filterRes.warningMessage };
    }
    const otherUid =
      targetEncounter.participantA === userProfile.uid
        ? targetEncounter.participantB
        : targetEncounter.participantA;
    const res = await sendEncounterMessage(
      targetEncounter.id,
      userProfile.uid,
      text,
      otherUid,
      filterOptions
    );
    return { wasFiltered: res.wasFiltered, warningMessage: res.warningMessage };
  };

  const handleEditMessage = async (message: ChatMessage, newText: string) => {
    const targetEncounter = selectedEncounter;
    if (!targetEncounter || !userProfile || message.senderId !== userProfile.uid) {
      return { wasFiltered: false, warningMessage: null };
    }
    if (message.readAtMs && Date.now() - message.readAtMs > 120000) {
      showToast('Ce message a été lu il y a plus de 2 minutes et ne peut plus être modifié.', 'info');
      return { wasFiltered: false, warningMessage: null };
    }
    const filterOptions = {
      blockedNames: userProfile.firstName ? [userProfile.firstName] : [],
      maskNames: targetEncounter.status !== 'revealed',
    };
    if (isDemoMode || targetEncounter.isDemo || message.isDemo) {
      if (message.readAtMs && Date.now() - message.readAtMs > 120000) {
        showToast('Ce message a été lu il y a plus de 2 minutes et ne peut plus être modifié.', 'info');
        return { wasFiltered: false, warningMessage: null };
      }
      const filterRes = await runServerContactFilter(newText, filterOptions);
      const cleanText = filterRes.sanitizedText.trim().slice(0, 1200);
      if (!cleanText) return { wasFiltered: false, warningMessage: null };
      const updatedMsg: ChatMessage = {
        ...message,
        text: cleanText,
        wasFiltered: filterRes.wasFiltered,
        isEdited: true,
        editedAtMs: Date.now(),
      };
      setMessages((prev) => prev.map((m) => (m.id === message.id ? updatedMsg : m)));
      setLastMessagesByEncounter((prev) =>
        prev[targetEncounter.id]?.id === message.id
          ? { ...prev, [targetEncounter.id]: updatedMsg }
          : prev
      );
      showToast('Message modifié.');
      return { wasFiltered: filterRes.wasFiltered, warningMessage: filterRes.warningMessage };
    }

    try {
      const res = await updateEncounterMessage(
        targetEncounter.id,
        message.id,
        newText,
        filterOptions
      );
      showToast('Message modifié.');
      return { wasFiltered: res.wasFiltered, warningMessage: res.warningMessage };
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible de modifier ce message.', 'info');
      return { wasFiltered: false, warningMessage: null };
    }
  };

  const handleDeleteMessage = async (message: ChatMessage, deleteForEveryone: boolean) => {
    const targetEncounter = selectedEncounter;
    if (!targetEncounter || !userProfile || message.senderId !== userProfile.uid) return;

    if (deleteForEveryone && message.readAtMs) {
      showToast('Ce message a déjà été lu, il ne peut pas être supprimé pour tout le monde.', 'info');
      return;
    }

    if (isDemoMode || targetEncounter.isDemo || message.isDemo) {
      if (deleteForEveryone && message.readAtMs) {
        showToast('Ce message a déjà été lu, il ne peut pas être supprimé pour tout le monde.', 'info');
        return;
      }
      const remaining = messages.filter((m) => m.id !== message.id);
      setMessages(remaining);
      setLastMessagesByEncounter((prev) => ({
        ...prev,
        [targetEncounter.id]: remaining[remaining.length - 1],
      }));
      showToast(deleteForEveryone ? 'Message supprimé pour tout le monde.' : 'Message supprimé pour vous.', 'info');
      return;
    }

    if (!deleteForEveryone) {
      hideMessageLocally(userProfile.uid, targetEncounter.id, message.id);
      setMessages((prev) => prev.filter((m) => m.id !== message.id));
      showToast('Message supprimé pour vous.', 'info');
      return;
    }

    try {
      await deleteEncounterMessage(targetEncounter.id, message.id, true);
      showToast('Message supprimé pour tout le monde.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible de supprimer ce message.', 'info');
    }
  };

  const handleSimulateDay4 = () => {
    if (!selectedEncounter) return;
    setEncounters((prev) =>
      prev.map((enc) =>
        enc.id === selectedEncounter.id
          ? {
              ...enc,
              startedAtMs: serverNowMs - (HOURS_144_MS + 3600000),
              revealOpensAtMs: serverNowMs - 3600000,
              endsAtMs: serverNowMs + 23 * 3600000,
            }
          : enc
      )
    );
    showToast('Fin de semaine atteinte (simulation) — vous pouvez faire votre choix.', 'info');
  };

  const handleSubmitDecision = async (decision: 'accept' | 'continue_anonymous' | 'decline') => {
    const targetEncounter = selectedEncounter;
    if (!targetEncounter || !userProfile) return;
    const remainingIds = encounters
      .filter((e) => e.id !== targetEncounter.id && e.status === 'active')
      .map((e) => e.id);

    if (isDemoMode || targetEncounter.isDemo) {
      if (decision === 'decline') {
        setMyDecision(decision);
        setEncounters((prev) => prev.filter((e) => e.id !== targetEncounter.id));
        setSelectedEncounterId(remainingIds[0] || null);
        setChatOpen(false);
        setMessages([]);
        setRevealedData(null);
        setUserProfile((p) =>
          p
            ? {
                ...p,
                status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
                activeEncounterId: remainingIds[0] || '',
                activeEncounterIds: remainingIds,
              }
            : p
        );
        setScreen('bottle');
        showToast('Rencontre clôturée sans révélation. Exclusion bilatérale enregistrée.', 'info');
      } else if (decision === 'continue_anonymous') {
        const nextRound = (targetEncounter.round || 1) + 1;
        setEncounters((prev) =>
          prev.map((e) =>
            e.id === targetEncounter.id
              ? {
                  ...e,
                  round: nextRound,
                  decisionA: 'pending',
                  decisionB: 'pending',
                  startedAtMs: serverNowMs,
                  revealOpensAtMs: serverNowMs + HOURS_144_MS,
                  endsAtMs: serverNowMs + HOURS_168_MS,
                }
              : e
          )
        );
        setMyDecision('pending');
        showToast('Prolongation anonyme de 7 jours activée !');
      } else {
        setMyDecision(decision);
        const rev: RevealedEncounter = {
          encounterId: targetEncounter.id,
          participantA: targetEncounter.participantA,
          participantB: userProfile.uid,
          participants: targetEncounter.participants,
          firstNameA: userProfile.gender === 'homme' ? 'Claire (exemple)' : 'Gabriel (exemple)',
          firstNameB: userProfile.firstName,
          sharedInfoA:
            userProfile.gender === 'homme'
              ? 'Bordeaux · Passionnée de chant et de lecture biblique (donnée de démonstration).'
              : 'Lyon · Passionné de musique louange et de randonnée (donnée de démonstration).',
          sharedInfoB: '',
          isDemo: true,
        };
        setEncounters((prev) =>
          prev.map((e) => (e.id === targetEncounter.id ? { ...e, status: 'revealed' } : e))
        );
        setRevealedByEncounterId((prev) => ({ ...prev, [targetEncounter.id]: rev }));
        setRevealedData(rev);
        setChatOpen(false);
        setUserProfile((p) =>
          p
            ? {
                ...p,
                status: remainingIds.length > 0 ? 'active_encounter' : 'available',
                activeEncounterId: remainingIds[0] || '',
                activeEncounterIds: remainingIds,
              }
            : p
        );
        setScreen('revelation');
        showToast('Accord mutuel validé !');
      }
      return;
    }

    const outcome = await submitRevelationDecision({
      encounter: targetEncounter,
      uid: userProfile.uid,
      decision,
      serverNowMs,
    });

    if (outcome === 'revealed') {
      setMyDecision(decision);
      const rev = await getRevealedEncounter(targetEncounter.id);
      if (rev) {
        setRevealedData(rev);
        setRevealedByEncounterId((prev) => ({ ...prev, [targetEncounter.id]: rev }));
      }
      setUserProfile((p) =>
        p
          ? {
              ...p,
              status: remainingIds.length > 0 ? 'active_encounter' : 'available',
              activeEncounterId: remainingIds[0] || '',
              activeEncounterIds: remainingIds,
            }
          : p
      );
      setChatOpen(false);
      setScreen('revelation');
      showToast('Accord mutuel validé !');
    } else if (outcome === 'continued') {
      const nextRound = (targetEncounter.round || 1) + 1;
      const baseNow = Math.max(serverNowMs, Date.now());
      setEncounters((prev) =>
        prev.map((e) =>
          e.id === targetEncounter.id
            ? {
                ...e,
                round: nextRound,
                decisionA: 'pending',
                decisionB: 'pending',
                revealOpensAtMs: baseNow + HOURS_144_MS,
                endsAtMs: baseNow + HOURS_168_MS,
              }
            : e
        )
      );
      setMyDecision('pending');
      showToast('Prolongation anonyme de 7 jours activée !');
    } else if (outcome === 'closed') {
      setMyDecision(decision);
      setEncounters((prev) => prev.filter((e) => e.id !== targetEncounter.id));
      setSelectedEncounterId(remainingIds[0] || null);
      setChatOpen(false);
      setMessages([]);
      setUserProfile((p) =>
        p
          ? {
              ...p,
              status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
              activeEncounterId: remainingIds[0] || '',
              activeEncounterIds: remainingIds,
            }
          : p
      );
      setScreen('bottle');
      showToast('Rencontre clôturée sans révélation. Exclusion permanente enregistrée.', 'info');
    } else {
      setMyDecision(decision);
      showToast('Choix enregistré. En attente de l’autre personne.');
    }
  };

  const handleLeaveEarly = async () => {
    const targetEncounter = selectedEncounter;
    if (!targetEncounter || !userProfile) return;
    const remainingIds = encounters
      .filter((e) => e.id !== targetEncounter.id && e.status === 'active')
      .map((e) => e.id);

    if (isDemoMode || targetEncounter.isDemo) {
      setEncounters((prev) => prev.filter((e) => e.id !== targetEncounter.id));
      setSelectedEncounterId(remainingIds[0] || null);
      setChatOpen(false);
      setMessages([]);
      setRevealedData(null);
      setUserProfile((p) =>
        p
          ? {
              ...p,
              status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
              activeEncounterId: remainingIds[0] || '',
              activeEncounterIds: remainingIds,
            }
          : p
      );
      setScreen('bottle');
      showToast('Rencontre quittée et exclusion enregistrée.', 'info');
      return;
    }
    await leaveEncounterEarly(targetEncounter, userProfile.uid);
    setEncounters((prev) => prev.filter((e) => e.id !== targetEncounter.id));
    setSelectedEncounterId(remainingIds[0] || null);
    setChatOpen(false);
    setMessages([]);
    setUserProfile((p) =>
      p
        ? {
            ...p,
            status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
            activeEncounterId: remainingIds[0] || '',
            activeEncounterIds: remainingIds,
          }
        : p
    );
    setScreen('bottle');
    showToast('Rencontre clôturée. Exclusion bilatérale enregistrée.', 'info');
  };

  const handleSaveRevealedShare = async (firstName: string, sharedInfo: string) => {
    if (!revealedData || !userProfile) return;
    if (isDemoMode || revealedData.isDemo) {
      const isA = revealedData.participantA === userProfile.uid;
      setRevealedData((prev) =>
        prev
          ? isA
            ? { ...prev, firstNameA: firstName, sharedInfoA: sharedInfo }
            : { ...prev, firstNameB: firstName, sharedInfoB: sharedInfo }
          : prev
      );
      showToast('Informations partagées avec votre rencontre.');
      return;
    }
    await saveRevealedProfileShare(revealedData, userProfile.uid, firstName, sharedInfo);
    const refreshed = await getRevealedEncounter(revealedData.encounterId);
    if (refreshed) setRevealedData(refreshed);
    showToast('Informations partagées avec votre rencontre.');
  };

  // Actions: Community Wall
  const handleSaveWallPseudo = async (pseudo: string) => {
    if (!userProfile) return;
    const clean = pseudo.trim().slice(0, 32);
    setUserProfile((p) => (p ? { ...p, wallPseudo: clean } : p));
    if (!isDemoMode) {
      await updateUserProfile(userProfile.uid, { wallPseudo: clean });
    }
    showToast(
      clean
        ? `Votre pseudo sur le mur est maintenant « ${clean} ».`
        : 'Votre nom sur le mur utilisera votre identifiant anonyme par défaut.'
    );
  };

  const handleCreatePost = async (
    category: CommunityCategory,
    content: string,
    wallpaperId: string,
    authorPseudo: string
  ) => {
    if (!userProfile) return;
    if (isDemoMode) {
      const p: CommunityPost = {
        id: `demo-post-${Date.now()}`,
        authorId: userProfile.uid,
        authorPseudo,
        category,
        content,
        wallpaperId,
        reactionCount: 0,
        reactionCounts: {},
        commentCount: 0,
        createdAtMs: Date.now(),
        isDemo: true,
      };
      setCommunityPosts((prev) => [p, ...prev]);
      showToast('Publication ajoutée anonymement.');
      return;
    }
    try {
      const res = await createCommunityPost(
        userProfile.uid,
        category,
        content,
        wallpaperId,
        authorPseudo
      );
      const fresh = await fetchCommunityPosts();
      setCommunityPosts(fresh);
      if (res.wasFiltered && res.warningMessage) {
        showToast(res.warningMessage, 'info');
      } else {
        showToast('Publication ajoutée anonymement.');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de publier ce message.',
        'info'
      );
    }
  };

  const handleUpdatePost = async (
    post: CommunityPost,
    category: CommunityCategory,
    content: string,
    wallpaperId: string,
    authorPseudo: string
  ) => {
    if (!userProfile) return;
    if (isDemoMode || post.isDemo) {
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, authorPseudo, category, content, wallpaperId } : p
        )
      );
      showToast('Publication modifiée.');
      return;
    }
    try {
      const res = await updateCommunityPost(
        post.id,
        category,
        content,
        wallpaperId,
        authorPseudo
      );
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, authorPseudo, category, content: res.sanitizedText, wallpaperId }
            : p
        )
      );
      if (res.wasFiltered && res.warningMessage) {
        showToast(res.warningMessage, 'info');
      } else {
        showToast('Publication modifiée.');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de modifier la publication.',
        'info'
      );
    }
  };

  const handleReactPost = async (post: CommunityPost, type: CommunityReactionType) => {
    if (!userProfile) return;
    const prevType = myCommunityReactions[post.id] || null;
    const nextType: CommunityReactionType | null = prevType === type ? null : type;

    setMyCommunityReactions((prev) => {
      const copy = { ...prev };
      if (nextType) copy[post.id] = nextType;
      else delete copy[post.id];
      return copy;
    });

    setCommunityPosts((prev) =>
      prev.map((p) => {
        if (p.id !== post.id) return p;
        const nextCounts: Partial<Record<CommunityReactionType, number>> = {
          ...(p.reactionCounts || {}),
        };
        let nextTotal = p.reactionCount || 0;
        if (prevType) {
          const val = Math.max(0, (nextCounts[prevType] || 0) - 1);
          if (val > 0) nextCounts[prevType] = val;
          else delete nextCounts[prevType];
          nextTotal = Math.max(0, nextTotal - 1);
        }
        if (nextType) {
          nextCounts[nextType] = (nextCounts[nextType] || 0) + 1;
          nextTotal += 1;
        }
        return { ...p, reactionCount: nextTotal, reactionCounts: nextCounts };
      })
    );

    if (!isDemoMode && !post.isDemo) {
      await reactCommunityPost(post, userProfile.uid, nextType, prevType);
    }
  };

  const handleViewPost = useCallback(
    (post: CommunityPost) => {
      if (!userProfile) return;
      // Never count an author's own views on their own post
      if (post.authorId === userProfile.uid) return;
      // Never count a post already viewed by this account
      if (viewedCommunityPostIds.has(post.id)) return;

      setViewedCommunityPostIds((prev) => {
        if (prev.has(post.id)) return prev;
        const next = new Set(prev);
        next.add(post.id);
        return next;
      });

      if (isDemoMode || post.isDemo) {
        setCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === post.id ? { ...p, viewCount: (p.viewCount || 0) + 1 } : p
          )
        );
        return;
      }

      void recordCommunityPostView(post, userProfile.uid).then((recorded) => {
        if (recorded) {
          setCommunityPosts((prev) =>
            prev.map((p) =>
              p.id === post.id ? { ...p, viewCount: (p.viewCount || 0) + 1 } : p
            )
          );
        }
      });
    },
    [isDemoMode, userProfile, viewedCommunityPostIds]
  );

  const handleDeletePost = async (post: CommunityPost) => {
    setCommunityPosts((prev) => prev.filter((p) => p.id !== post.id));
    if (!isDemoMode && !post.isDemo) {
      await deleteCommunityPost(post.id);
    }
    showToast('Publication supprimée.', 'info');
  };

  const handleDeletePostComment = async (post: CommunityPost, comment: CommunityComment) => {
    setCommentsByPost((prev) => ({
      ...prev,
      [post.id]: (prev[post.id] || []).filter((c) => c.id !== comment.id),
    }));
    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, commentCount: Math.max(0, p.commentCount - 1) } : p
      )
    );
    if (!isDemoMode && !post.isDemo && !comment.isDemo) {
      await deleteCommunityComment(comment.id);
    }
    showToast('Commentaire supprimé.', 'info');
  };

  const handleLoadPostComments = async (postId: string) => {
    if (isDemoMode || postId.startsWith('demo-')) return;
    const list = await fetchCommunityComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
  };

  const handleAddPostComment = async (
    post: CommunityPost,
    content: string,
    authorPseudo: string,
    replyTo?: { parentCommentId: string; replyToAuthor: string; replyToSnippet: string }
  ) => {
    if (!userProfile) return;
    if (isDemoMode || post.isDemo) {
      const optimistic: CommunityComment = {
        id: `c-${Date.now()}`,
        postId: post.id,
        authorId: userProfile.uid,
        authorPseudo,
        parentCommentId: replyTo?.parentCommentId,
        replyToAuthor: replyTo?.replyToAuthor,
        replyToSnippet: replyTo?.replyToSnippet,
        content,
        createdAtMs: Date.now(),
        isDemo: true,
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), optimistic],
      }));
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p
        )
      );
      return;
    }
    try {
      const res = await addCommunityComment(
        post.id,
        userProfile.uid,
        content,
        authorPseudo,
        replyTo
      );
      const savedComment: CommunityComment = {
        id: res.id,
        postId: post.id,
        authorId: userProfile.uid,
        authorPseudo,
        parentCommentId: replyTo?.parentCommentId,
        replyToAuthor: replyTo?.replyToAuthor,
        replyToSnippet: replyTo?.replyToSnippet,
        content: res.sanitizedText,
        createdAtMs: Date.now(),
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), savedComment],
      }));
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p
        )
      );
      if (res.wasFiltered && res.warningMessage) {
        showToast(res.warningMessage, 'info');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Impossible de publier ce commentaire.',
        'info'
      );
    }
  };

  // Actions: Prayer Wall
  const handleCreatePrayer = async (payload: {
    title: string;
    content: string;
    category: PrayerCategory;
    isAnonymous: boolean;
  }) => {
    if (!userProfile) return;
    if (isDemoMode) {
      const req: PrayerRequest = {
        id: `demo-prayer-${Date.now()}`,
        authorId: userProfile.uid,
        title: payload.title,
        content: payload.content,
        category: payload.category,
        isAnonymous: payload.isAnonymous,
        displayName: payload.isAnonymous ? 'Anonymat' : userProfile.firstName,
        status: 'demande',
        prayerCount: 0,
        commentCount: 0,
        createdAtMs: Date.now(),
        isDemo: true,
      };
      setPrayerRequests((prev) => [req, ...prev]);
      showToast('Votre demande a été déposée sur le mur de prière.');
      return;
    }
    const createdId = await createPrayerRequest({
      authorId: userProfile.uid,
      firstName: userProfile.firstName,
      ...payload,
    });
    if (payload.isAnonymous && createdId) {
      setMyPrayerIds((prev) => new Set(prev).add(createdId));
    }
    const fresh = await fetchPrayerRequests();
    setPrayerRequests(fresh);
    showToast('Votre demande a été déposée sur le mur de prière.');
  };

  const handlePray = async (req: PrayerRequest) => {
    if (!userProfile || prayedIds.has(req.id)) return;
    setPrayedIds((prev) => new Set(prev).add(req.id));
    setPrayerRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, prayerCount: r.prayerCount + 1 } : r))
    );
    if (!isDemoMode && !req.isDemo) {
      await togglePrayForRequest(req.id, userProfile.uid, req.authorId);
    }
    showToast('Votre prière a été unie à cette demande 🙏');
  };

  const handleUpdatePrayerStatus = async (req: PrayerRequest, status: PrayerStatus) => {
    setPrayerRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
    if (!isDemoMode && !req.isDemo) {
      await updatePrayerStatus(req.id, status);
    }
    showToast(
      status === 'exaucee' ? 'Prière marquée comme exaucée !' : 'Statut de la prière mis à jour.'
    );
  };

  const handleUpdatePrayer = async (
    req: PrayerRequest,
    payload: {
      title: string;
      content: string;
      category: PrayerCategory;
      isAnonymous: boolean;
    }
  ) => {
    if (!userProfile) return;
    const displayName = payload.isAnonymous ? 'Anonymat' : userProfile.firstName;
    setPrayerRequests((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? {
              ...r,
              title: payload.title,
              content: payload.content,
              category: payload.category,
              isAnonymous: payload.isAnonymous,
              displayName,
            }
          : r
      )
    );
    if (!isDemoMode && !req.isDemo) {
      await updatePrayerRequest(req.id, {
        firstName: userProfile.firstName,
        ...payload,
      });
    }
    showToast('Sujet de prière modifié.');
  };

  const handleDeletePrayer = async (req: PrayerRequest) => {
    setPrayerRequests((prev) => prev.filter((r) => r.id !== req.id));
    if (!isDemoMode && !req.isDemo) {
      await deletePrayerRequestAdmin(req.id);
    }
    showToast('Sujet de prière supprimé.', 'info');
  };

  const handleLoadPrayerComments = async (requestId: string) => {
    if (isDemoMode || requestId.startsWith('demo-')) return;
    const list = await fetchPrayerComments(requestId);
    setCommentsByPrayer((prev) => ({ ...prev, [requestId]: list }));
  };

  const handleAddPrayerComment = async (
    req: PrayerRequest,
    content: string,
    replyTo?: { parentCommentId: string; replyToAuthor: string; replyToSnippet: string }
  ) => {
    if (!userProfile) return;
    const authorPseudo = userProfile.wallPseudo || '';
    const tempId = `pc-${Date.now()}`;
    const optimistic: PrayerComment = {
      id: tempId,
      requestId: req.id,
      authorId: userProfile.uid,
      authorPseudo: authorPseudo || undefined,
      parentCommentId: replyTo?.parentCommentId,
      replyToAuthor: replyTo?.replyToAuthor,
      replyToSnippet: replyTo?.replyToSnippet,
      content,
      createdAtMs: Date.now(),
      isDemo: req.isDemo || isDemoMode,
    };
    setCommentsByPrayer((prev) => ({ ...prev, [req.id]: [...(prev[req.id] || []), optimistic] }));
    setPrayerRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, commentCount: r.commentCount + 1 } : r))
    );
    if (!isDemoMode && !req.isDemo) {
      const realId = await addPrayerComment(req.id, userProfile.uid, content, replyTo, authorPseudo);
      setCommentsByPrayer((prev) => ({
        ...prev,
        [req.id]: (prev[req.id] || []).map((c) => (c.id === tempId ? { ...c, id: realId } : c)),
      }));
    }
  };

  const handleDeletePrayerComment = async (req: PrayerRequest, comment: PrayerComment) => {
    setCommentsByPrayer((prev) => ({
      ...prev,
      [req.id]: (prev[req.id] || []).filter((c) => c.id !== comment.id),
    }));
    setPrayerRequests((prev) =>
      prev.map((r) =>
        r.id === req.id ? { ...r, commentCount: Math.max(0, r.commentCount - 1) } : r
      )
    );
    if (!isDemoMode && !req.isDemo && !comment.isDemo) {
      await deletePrayerComment(comment.id);
    }
    showToast('Commentaire supprimé.', 'info');
  };

  // Actions: Space & Moderation
  const handleSavePreferences = async (updates: {
    firstName: string;
    wallPseudo?: string;
    gender?: Gender;
    country: string;
    confession: Confession;
    preferredConfession: PreferredConfession;
    shareConfessionDefault: boolean;
    shareAgeDefault: boolean;
    notificationsEnabled: boolean;
    msgNotifEnabled?: boolean;
    communityNotifEnabled?: boolean;
    prayerNotifEnabled?: boolean;
    dailyVerseNotifEnabled?: boolean;
    dailyVerseTime?: string;
  }) => {
    if (!userProfile) return;
    const genderChanged = isDemoMode && updates.gender && updates.gender !== userProfile.gender;
    setUserProfile((p) => {
      const next = p ? { ...p, ...updates } : p;
      if (!isDemoMode) writeCachedProfile(next);
      return next;
    });
    if (genderChanged && updates.gender) {
      const pool = getEligibleDemoBottles(updates.gender);
      setDemoQueueIndex(0);
      setIncomingBottle(pool[0] || null);
    }
    if (!isDemoMode) {
      const { gender: _ignored, ...safeUpdates } = updates;
      void _ignored;
      await updateUserProfile(userProfile.uid, safeUpdates);
    }
    showToast(
      genderChanged
        ? `Mode démonstration mis à jour : seules les bouteilles de ${updates.gender === 'femme' ? 'hommes' : 'femmes'} sont affichées.`
        : 'Préférences enregistrées.'
    );
  };

  const handleSubmitReport = async (payload: {
    targetType: ReportRecord['targetType'];
    targetId: string;
    reason: string;
    details: string;
  }) => {
    if (!userProfile) return;
    if (!isDemoMode && !payload.targetId.startsWith('demo-')) {
      await submitReport({ reporterId: userProfile.uid, ...payload });
    }
    showToast('Merci, votre signalement a été transmis à la modération.');
  };

  const handleSignOut = async () => {
    if (userProfile?.uid) {
      try {
        localStorage.removeItem(`destina_profile_cache_${userProfile.uid}`);
        localStorage.removeItem('destina_last_uid');
      } catch {
        // ignore storage errors
      }
    }
    if (!isDemoMode) {
      await fbSignOut(auth);
    }
    setIsDemoMode(false);
    setIsOfflineReader(false);
    setUserProfile(null);
    setProfileLoadError(false);
    setEncounters([]);
    setSelectedEncounterId(null);
    setChatOpen(false);
    setMessages([]);
    setRevealedData(null);
    setRevealedByEncounterId({});
    setLastMessagesByEncounter({});
    setWaitingBottles([]);
    setMyCommunityReactions({});
    setViewedCommunityPostIds(new Set());
    setShowAuth(false);
    setScreen('home');
  };

  const handleDeleteAccount = async () => {
    if (!userProfile || isDemoMode) return;
    try {
      localStorage.removeItem(`destina_profile_cache_${userProfile.uid}`);
      localStorage.removeItem('destina_last_uid');
    } catch {
      // ignore storage errors
    }
    await deleteAccountData(userProfile.uid);
    setIsOfflineReader(false);
    setUserProfile(null);
    setProfileLoadError(false);
    setShowAuth(false);
    setScreen('home');
    showToast('Votre compte a été supprimé.', 'info');
  };

  const handleNavigate = (target: AppScreen, bTab?: BottleViewMode) => {
    if (isOfflineReader && target !== 'home' && target !== 'bible') {
      const targetPath = target === 'prayers' ? '/prayer-wall' : `/${target}`;
      pendingProtectedPathRef.current = targetPath;
      try {
        sessionStorage.setItem('destina_intended_path', targetPath);
      } catch {
        // ignore storage errors
      }
      setIsDemoMode(false);
      setIsOfflineReader(false);
      setUserProfile(null);
      setAuthIntent('general');
      setShowAuth(true);
      return;
    }
    if (target === 'bottle') {
      setBottleTab(bTab || 'hub');
      if (bTab) setChatOpen(false);
    }
    setLegalPage(null);
    setIsNotFoundRoute(false);
    setScreen(target);
    const urlPath =
      target === 'prayers' ? '/prayer-wall' : target === 'home' ? '/home' : `/${target}`;
    try {
      if (window.location.pathname !== urlPath) {
        window.history.pushState({ destinaScreen: target }, '', urlPath);
      }
    } catch {
      // ignore history errors
    }
  };

  const handleBlockFromEncounter = async (enc: EncounterRecord) => {
    if (!userProfile) return;
    const otherUid = enc.participantA === userProfile.uid ? enc.participantB : enc.participantA;
    if (!otherUid) return;
    setBlockedIds((prev) => Array.from(new Set([...prev, otherUid])));
    setChatOpen(false);
    setEncounters((prev) => prev.filter((item) => item.id !== enc.id));
    setPrayerRequests((prev) => prev.filter((req) => req.authorId !== otherUid));
    if (!isDemoMode) {
      await blockUser(userProfile.uid, otherUid);
      await leaveEncounterEarly(enc, userProfile.uid, false).catch(() => {});
    }
    showToast('Utilisateur bloqué. Aucun futur échange possible.', 'info');
  };

  const handleBlockFromPrayer = async (req: PrayerRequest) => {
    if (
      !userProfile ||
      !req.authorId ||
      req.isAnonymous ||
      req.authorId.startsWith('anon_') ||
      req.authorId === userProfile.uid
    ) {
      return;
    }
    const otherUid = req.authorId;
    setBlockedIds((prev) => Array.from(new Set([...prev, otherUid])));
    setPrayerRequests((prev) => prev.filter((item) => item.authorId !== otherUid));
    if (!isDemoMode) {
      await blockUser(userProfile.uid, otherUid);
    }
    showToast('Utilisateur bloqué. Ses contenus sont masqués.', 'info');
  };

  const handleEnableDeviceNotifications = useCallback(async () => {
    const perm = await requestBrowserNotifPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      showToast('Alertes activées sur votre appareil.');
      void showDeviceNotification(
        'DESTINA',
        'Vous recevrez désormais les alertes pour vos bouteilles, messages et prières.',
        'destina-welcome-notif'
      );
    } else if (perm === 'denied') {
      showToast(
        'Les notifications ont été bloquées dans les réglages du navigateur.',
        'info'
      );
    } else {
      showToast('Les notifications système ne sont pas disponibles sur cet appareil.', 'info');
    }
  }, [showToast]);

  const handleMarkAllNotificationsRead = useCallback(() => {
    const unreadPersisted = notifications.filter((n) => !n.read);
    if (unreadPersisted.length > 0) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      if (!isDemoMode) {
        unreadPersisted.forEach((n) => {
          if (!n.id.startsWith('demo-')) void markNotificationRead(n.id);
        });
      }
    }
    if (userProfile?.uid) {
      const now = Date.now();
      setLastSeenCommunityMs(now);
      setLastSeenPrayerMs(now);
      setLocalSeenMs(`destina_seen_community_${userProfile.uid}`, now);
      setLocalSeenMs(`destina_seen_prayer_${userProfile.uid}`, now);
    }
  }, [notifications, isDemoMode, userProfile?.uid]);

  const handleNotificationClick = useCallback(
    (n: DestinaNotification) => {
      if (!n.read && !n.id.startsWith('live-')) {
        setNotifications((prev) =>
          prev.map((item) => (item.id === n.id ? { ...item, read: true } : item))
        );
        if (!isDemoMode && !n.id.startsWith('demo-')) {
          void markNotificationRead(n.id);
        }
      }

      if (n.type === 'bottle_received') {
        handleNavigate('bottle', 'receive');
        return;
      }

      if (
        n.type === 'bottle_accepted' ||
        n.type === 'new_message' ||
        n.type === 'day_4' ||
        n.type === 'ending_soon' ||
        n.type === 'revelation'
      ) {
        const targetId =
          n.relatedId ||
          Array.from(unreadEncounterIds)[0] ||
          activeAnonymousEncounter?.id ||
          encounters[0]?.id ||
          null;
        if (targetId) {
          setSelectedEncounterId(targetId);
          setChatOpen(true);
        }
        setBottleTab('hub');
        setScreen('bottle');
        return;
      }

      if (n.type === 'community_reply') {
        handleNavigate('community');
        return;
      }

      if (n.id === 'live-admin-reports' || n.type === 'admin_report') {
        setScreen('admin');
        return;
      }

      if (n.type === 'prayer_received' || n.type === 'prayer_comment') {
        handleNavigate('prayers');
      }
    },
    [
      isDemoMode,
      unreadEncounterIds,
      activeAnonymousEncounter?.id,
      encounters,
    ]
  );

  const handleOpenEncounter = useCallback((enc: EncounterRecord) => {
    setSelectedEncounterId(enc.id);
    setChatOpen(true);
    setScreen('bottle');
  }, []);

  const handleOpenEncounterFromBottle = useCallback(
    async (bottle: BottleRecord) => {
      if (!userProfile) return;
      const found = encounters.find(
        (e) => (bottle.encounterId && e.id === bottle.encounterId) || e.bottleId === bottle.id
      );
      if (found) {
        handleOpenEncounter(found);
        return;
      }
      try {
        const restored = await getOrRestoreEncounterForBottle(bottle, userProfile.uid);
        if (restored) {
          setEncounters((prev) => [restored, ...prev.filter((e) => e.id !== restored.id)]);
          handleOpenEncounter(restored);
        } else {
          showToast('Impossible d’ouvrir cette discussion pour le moment.', 'info');
        }
      } catch {
        showToast('Impossible d’ouvrir cette discussion.', 'info');
      }
    },
    [encounters, handleOpenEncounter, userProfile, showToast]
  );

  const handleOpenRevelationFromEncounter = useCallback(
    async (enc: EncounterRecord) => {
      const cached = revealedByEncounterId[enc.id];
      if (cached) {
        setRevealedData(cached);
        setChatOpen(false);
        setScreen('revelation');
        return;
      }
      if (!isDemoMode && !enc.isDemo) {
        const fetched = await getRevealedEncounter(enc.id);
        if (fetched) {
          setRevealedByEncounterId((prev) => ({ ...prev, [enc.id]: fetched }));
          setRevealedData(fetched);
          setChatOpen(false);
          setScreen('revelation');
        }
      }
    },
    [revealedByEncounterId, isDemoMode]
  );

  const handleOpenBible = useCallback((sub?: BibleSubSection, refText?: string) => {
    setBibleSubSection(sub || 'reader');
    if (refText) {
      const parsed = parseBibleReference(refText);
      setBibleTargetRef(parsed || null);
    } else {
      setBibleTargetRef(null);
    }
    setScreen('bible');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveDailyVerse = useCallback(
    async (v: { reference: string; text: string; dateKey: string }) => {
      if (!userProfile) return;
      const entry = { ...v, savedAtMs: Date.now() };
      if (isDemoMode) {
        const current = loadLocalBibleProgress(userProfile.uid);
        const filtered = current.savedDailyVerses.filter((x) => x.reference !== v.reference);
        saveLocalBibleProgress(userProfile.uid, {
          ...current,
          savedDailyVerses: [entry, ...filtered].slice(0, 50),
        });
        setBibleProgressVersion((n) => n + 1);
        showToast('Verset du jour sauvegardé dans Ma Bible.');
        return;
      }
      try {
        const current = await fetchBibleProgress(userProfile.uid);
        const filtered = current.savedDailyVerses.filter((x) => x.reference !== v.reference);
        await saveBibleProgress(userProfile.uid, {
          ...current,
          savedDailyVerses: [entry, ...filtered].slice(0, 50),
        });
        setBibleProgressVersion((n) => n + 1);
        showToast('Verset du jour sauvegardé dans Ma Bible.');
      } catch {
        showToast('Impossible de sauvegarder le verset pour le moment.', 'info');
      }
    },
    [userProfile, isDemoMode, showToast]
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyVerseOverride =
    publishedBibleResources.find(
      (r) => r.type === 'daily_verse' && r.subtitle === todayKey
    ) ||
    publishedBibleResources.find((r) => r.type === 'daily_verse') ||
    null;

  // Public "Mes créations" showcase (accessible without login)
  if (creationsOpen) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0A1633] flex items-center justify-center"><ScreenLoadingFallback /></div>}>
        <CreationsScreen onBack={closeCreationsPage} />
        <DestinaAIAssistant pageContext="creations" />
        <CookieConsentBanner onOpenPrivacy={() => { setCreationsOpen(false); openLegalPage('confidentialite'); }} />
      </Suspense>
    );
  }

  // Legal pages & 404 route (accessible whether signed in or not)
  if (legalPage) {
    return (
      <>
        <LegalPageView
          kind={legalPage}
          onBack={closeLegalPage}
          onNavigateLegal={openLegalPage}
        />
        <DestinaAIAssistant pageContext="legal" />
        <CookieConsentBanner onOpenPrivacy={() => openLegalPage('confidentialite')} />
      </>
    );
  }

  if (isNotFoundRoute) {
    return (
      <>
        <NotFoundPage
          onGoHome={() => {
            setIsNotFoundRoute(false);
            setScreen('home');
            try {
              window.history.pushState({ destinaScreen: 'home' }, '', userProfile ? '/home' : '/');
            } catch {
              // ignore history errors
            }
          }}
        />
        <CookieConsentBanner onOpenPrivacy={() => openLegalPage('confidentialite')} />
      </>
    );
  }

  // Case 1 & 3 minimal loader: only "DESTINA" until auth session check resolves
  if (!authReady) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="relative min-h-screen w-full overflow-hidden bg-[#0A1633] flex flex-col items-center justify-center text-white select-none"
      >
        <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />
        <p className="relative z-10 font-display text-4xl sm:text-5xl font-semibold tracking-[0.22em] text-[#D4AF37] animate-pulse">
          DESTINA
        </p>
      </div>
    );
  }

  // Signed in to Firebase Auth, but slow/unreachable network prevented fetching profile and no cache exists
  if (fbUser && !userProfile && !isDemoMode && profileLoadError) {
    return (
      <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#0A1633] text-white px-6 text-center">
        <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />
        <div className="relative z-10 max-w-sm w-full rounded-3xl border border-[#A9C5DC]/20 bg-[#142B50]/85 p-7 backdrop-blur-md">
          <h1 className="font-display text-3xl text-[#D4AF37]">DESTINA</h1>
          <p className="mt-3 text-sm text-[#A9C5DC] leading-relaxed">
            La connexion internet semble lente pour charger votre profil.
          </p>
          <button
            type="button"
            onClick={async () => {
              setProfileLoadError(false);
              try {
                const prof = await getUserProfile(fbUser.uid);
                setUserProfile(prof);
                writeCachedProfile(prof);
              } catch {
                setProfileLoadError(true);
              }
            }}
            className="mt-5 w-full min-h-[44px] rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A1633] transition hover:bg-[#E5CA70]"
          >
            Réessayer
          </button>
          <button
            type="button"
            onClick={() => enterOfflineReadingMode('bible')}
            className="mt-3 w-full min-h-[44px] rounded-xl border border-[#D4AF37]/40 bg-[#0A1633]/65 px-4 py-2.5 text-xs font-semibold text-[#E5CA70] transition hover:border-[#D4AF37]"
          >
            Accéder à l’Accueil &amp; à la Bible hors ligne
          </button>
          <button
            type="button"
            onClick={() => void fbSignOut(auth)}
            className="mt-3 w-full min-h-[40px] text-xs text-[#A9C5DC] hover:text-white"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  // Signed in to Firebase Auth but onboarding profile not yet completed
  if (fbUser && (!userProfile || userProfile.status === 'onboarding') && !isDemoMode) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0A1633] flex items-center justify-center"><ScreenLoadingFallback /></div>}>
        <AuthScreen
          mode="complete-profile"
          firebaseUid={fbUser.uid}
          firebaseEmail={fbUser.email || ''}
          initialDisplayName={fbUser.displayName || ''}
          onBack={() => void fbSignOut(auth)}
          onAuthenticated={async () => {
            const prof = await getUserProfile(fbUser.uid);
            if (prof) {
              setUserProfile(prof);
              writeCachedProfile(prof);
            }
          }}
          onEnterOfflineHome={() => enterOfflineReadingMode('home')}
        />
      </Suspense>
    );
  }

  // Legacy signed-in profile created before opposite-gender rule requires selecting sex once
  if (fbUser && userProfile && !isDemoMode && !userProfile.gender) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0A1633] flex items-center justify-center"><ScreenLoadingFallback /></div>}>
        <AuthScreen
          mode="complete-gender"
          firebaseUid={fbUser.uid}
          firebaseEmail={fbUser.email || ''}
          onBack={() => void fbSignOut(auth)}
          onAuthenticated={async () => {
            const prof = await getUserProfile(fbUser.uid);
            if (prof) {
              setUserProfile(prof);
              writeCachedProfile(prof);
            }
          }}
          onEnterOfflineHome={() => enterOfflineReadingMode('home')}
        />
      </Suspense>
    );
  }

  // Auth screen
  if (showAuth && !userProfile) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0A1633] flex items-center justify-center"><ScreenLoadingFallback /></div>}>
        <AuthScreen
          mode={authIntent === 'general' ? 'login' : 'register'}
          onBack={() => setShowAuth(false)}
          onAuthenticated={() => {
            setShowAuth(false);
          }}
          onEnterOfflineHome={() => {
            setShowAuth(false);
            enterOfflineReadingMode('bible');
          }}
          onOpenLegal={openLegalPage}
        />
        <CookieConsentBanner onOpenPrivacy={() => openLegalPage('confidentialite')} />
      </Suspense>
    );
  }

  // Cases 2 & 4: Welcome Screen (unauthenticated landing — online or offline)
  if (!userProfile) {
    return (
      <>
        <OfflineIndicator />
        <WelcomeScreen
          onStartAuth={(intent) => {
            setAuthIntent(intent);
            setShowAuth(true);
          }}
          onEnterDemo={enterDemoMode}
          onEnterOfflineHome={(target) => enterOfflineReadingMode(target || 'bible')}
          onOpenLegal={openLegalPage}
          onOpenCreations={openCreationsPage}
        />
        <DestinaAIAssistant pageContext="welcome" />
        <CookieConsentBanner onOpenPrivacy={() => openLegalPage('confidentialite')} />
      </>
    );
  }

  return (
    <LanguageProvider currentLang={currentLang}>
    <div className="relative min-h-screen w-full bg-[#0A1633] text-white">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />
      <OfflineIndicator />

      <NavigationBar
        currentScreen={screen}
        hasActiveEncounter={activeEncounterCount > 0}
        hideMobileBar={(chatOpen || screen === 'chat') && (screen === 'bottle' || screen === 'chat')}
        unreadBottleCount={
          unreadEncounterIds.size +
          (activeEncounterCount < MAX_ACTIVE_ENCOUNTERS && waitingBottles.length > 0 ? 1 : 0) +
          notifications.filter(
            (n) =>
              !n.read &&
              ['bottle_received', 'bottle_accepted', 'new_message', 'day_4', 'ending_soon', 'revelation'].includes(
                n.type
              )
          ).length
        }
        unreadCommunityCount={unreadCommunityCount}
        unreadPrayerCount={unreadPrayerCount}
        openReportsCount={isAdmin ? openReportsCount : 0}
        isAdmin={isAdmin}
        currentLang={currentLang}
        onSelectLang={setCurrentLang}
        onNavigate={(s) => handleNavigate(s)}
        onOpenMenu={() => setMenuOpen(true)}
      />

      <main className="relative lg:pl-64 min-h-screen">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {screen !== 'home' && screen !== 'chat' && screen !== 'revelation' && (
            <div className="lg:hidden mb-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="font-display text-2xl font-semibold tracking-[0.14em] text-[#D4AF37]"
              >
                DESTINA
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Ouvrir le menu"
                title="Menu"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-2xl border border-[#A9C5DC]/16 bg-[#102244]/85 text-[#A9C5DC] transition hover:text-white hover:border-[#D4AF37]/45 active:scale-95"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          )}
          {activeAdminNotices.length > 0 && (() => {
            const topNotice = activeAdminNotices[0];
            const isWarn = topNotice.category === 'warning';
            const isCongrats = topNotice.category === 'congratulation';
            return (
              <div
                className={`mb-4 rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 shadow-lg backdrop-blur-md ${
                  isWarn
                    ? 'border-amber-400/45 bg-amber-500/12 text-amber-100'
                    : isCongrats
                    ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-100'
                    : 'border-[#D4AF37]/45 bg-[#12264C]/95 text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isWarn
                        ? 'bg-amber-400/20 text-amber-300'
                        : isCongrats
                        ? 'bg-emerald-400/20 text-emerald-300'
                        : 'bg-[#D4AF37]/20 text-[#D4AF37]'
                    }`}
                  >
                    {isWarn ? (
                      <AlertTriangle className="h-4.5 w-4.5" />
                    ) : isCongrats ? (
                      <Award className="h-4.5 w-4.5" />
                    ) : (
                      <Megaphone className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-85">
                      {topNotice.scope === 'individual' ? 'Message personnel · Administration' : 'Annonce DESTINA'}
                      {activeAdminNotices.length > 1 ? ` · ${activeAdminNotices.length} non lus` : ''}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold truncate">{topNotice.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenedAdminNotice(topNotice)}
                  className="shrink-0 min-h-[38px] rounded-xl bg-[#D4AF37] px-3.5 text-xs font-bold text-[#0A1633] hover:bg-[#E5CA70] transition"
                >
                  Ouvrir
                </button>
              </div>
            );
          })()}

          {screen === 'home' && (
            <HomeScreen
              user={userProfile}
              activeEncounter={activeAnonymousEncounter}
              activeEncounterCount={activeEncounterCount}
              maxActiveEncounters={MAX_ACTIVE_ENCOUNTERS}
              notifications={combinedNotifications}
              waitingBottleCount={waitingBottles.length}
              unreadCommunityCount={unreadCommunityCount}
              unreadPrayerCount={unreadPrayerCount}
              notifPermission={notifPermission}
              serverNowMs={serverNowMs}
              isDemoMode={isDemoMode}
              isOfflineReader={isOfflineReader}
              onRequestSignIn={() => void handleSignOut().then(() => setShowAuth(true))}
              onNavigate={handleNavigate}
              onMarkNotificationRead={(id) => {
                setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
                if (!isDemoMode && !id.startsWith('demo-') && !id.startsWith('live-')) {
                  void markNotificationRead(id);
                }
              }}
              onNotificationClick={handleNotificationClick}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onEnableDeviceNotifications={() => void handleEnableDeviceNotifications()}
              onOpenBible={handleOpenBible}
              onSaveDailyVerse={(v) => void handleSaveDailyVerse(v)}
              onNotify={showToast}
              dailyVerseOverride={dailyVerseOverride}
              currentLang={currentLang}
              onSelectLang={setCurrentLang}
              onOpenMenu={() => setMenuOpen(true)}
            />
          )}

          <Suspense fallback={<ScreenLoadingFallback />}>
            {(screen === 'bottle' || screen === 'chat') && (
              <BottleScreen
                user={userProfile}
                initialTab={bottleTab}
                activeEncounterCount={activeEncounterCount}
                maxActiveEncounters={MAX_ACTIVE_ENCOUNTERS}
                encounters={encounters}
                selectedEncounter={selectedEncounter}
                chatOpen={chatOpen || screen === 'chat'}
                chatMessages={messages}
                myDecision={myDecision}
                decisionLoading={isDemoMode ? false : myDecisionLoading}
                revealedByEncounterId={revealedByEncounterId}
                lastMessagesByEncounter={lastMessagesByEncounter}
                unreadEncounterIds={unreadEncounterIds}
                waitingBottles={waitingBottles}
                serverNowMs={serverNowMs}
                myBottles={myBottles}
                incomingBottle={incomingBottle}
                loadingIncoming={loadingIncoming}
                isDemoMode={isDemoMode}
                onLaunchBottle={handleLaunchBottle}
                onSearchIncoming={handleSearchIncoming}
                onAcceptBottle={handleAcceptBottle}
                onDeclineBottle={handleDeclineBottle}
                onOpenEncounter={handleOpenEncounter}
                onOpenEncounterFromBottle={handleOpenEncounterFromBottle}
                onDeleteBottle={handleDeleteSentBottle}
                onCloseChat={() => {
                  setChatOpen(false);
                  if (screen === 'chat') setScreen('bottle');
                }}
                onOpenRevelation={(enc) => void handleOpenRevelationFromEncounter(enc)}
                onSendMessage={handleSendMessage}
                onEditMessage={handleEditMessage}
                onDeleteMessage={handleDeleteMessage}
                onSubmitDecision={handleSubmitDecision}
                onLeaveEarly={handleLeaveEarly}
                onReportEncounter={(enc) =>
                  setReportTarget({
                    open: true,
                    label: 'Rencontre en cours',
                    targetType: 'encounter',
                    targetId: enc.id,
                  })
                }
                onBlockEncounter={handleBlockFromEncounter}
                onSimulateDay4={isDemoMode ? handleSimulateDay4 : undefined}
                partnerIsTyping={
                  Boolean(selectedEncounter?.id) &&
                  partnerTypingState.encounterId === selectedEncounter?.id &&
                  partnerTypingState.isTyping
                }
                onTypingChange={(isTyping) => {
                  if (
                    isDemoMode ||
                    !userProfile?.uid ||
                    !selectedEncounter?.id ||
                    selectedEncounter.isDemo
                  ) {
                    return;
                  }
                  void setEncounterTypingStatus(selectedEncounter.id, userProfile.uid, isTyping);
                }}
              />
            )}

            {screen === 'revelation' && revealedData && (
              <RevelationScreen
                user={userProfile}
                revealed={revealedData}
                onSaveShare={handleSaveRevealedShare}
                onContinueChat={() => {
                  setSelectedEncounterId(revealedData.encounterId);
                  setChatOpen(true);
                  setBottleTab('hub');
                  setScreen('bottle');
                }}
              />
            )}

            {screen === 'community' && (
              <CommunityWallScreen
                currentUid={userProfile.uid}
                isAdmin={isAdmin}
                userFirstName={userProfile.firstName}
                userWallPseudo={userProfile.wallPseudo || ''}
                posts={communityPosts}
                commentsByPost={commentsByPost}
                myReactions={myCommunityReactions}
                viewedPostIds={viewedCommunityPostIds}
                onSaveWallPseudo={handleSaveWallPseudo}
                onCreatePost={handleCreatePost}
                onUpdatePost={handleUpdatePost}
                onReactPost={handleReactPost}
                onDeletePost={handleDeletePost}
                onDeleteComment={handleDeletePostComment}
                onLoadComments={handleLoadPostComments}
                onAddComment={handleAddPostComment}
                onViewPost={handleViewPost}
                onReportPost={(post) =>
                  setReportTarget({
                    open: true,
                    label: `Publication · ${post.category}`,
                    targetType: 'community_post',
                    targetId: post.id,
                  })
                }
              />
            )}

            {screen === 'prayers' && (
              <PrayerWallScreen
                currentUid={userProfile.uid}
                isAdmin={isAdmin}
                requests={prayerRequests}
                prayedIds={prayedIds}
                myPrayerIds={myPrayerIds}
                commentsByRequest={commentsByPrayer}
                onCreateRequest={handleCreatePrayer}
                onUpdateRequest={handleUpdatePrayer}
                onDeleteRequest={handleDeletePrayer}
                onPray={handlePray}
                onUpdateStatus={handleUpdatePrayerStatus}
                onLoadComments={handleLoadPrayerComments}
                onAddComment={handleAddPrayerComment}
                onDeleteComment={handleDeletePrayerComment}
                onReportRequest={(req) =>
                  setReportTarget({
                    open: true,
                    label: req.title || `Prière · ${req.category}`,
                    targetType: 'prayer_request',
                    targetId: req.id,
                  })
                }
                onBlockRequest={handleBlockFromPrayer}
              />
            )}

            {screen === 'bible' && (
              <BibleScreen
                uid={userProfile.uid}
                isDemoMode={isDemoMode}
                initialSubSection={bibleSubSection}
                initialRef={bibleTargetRef}
                onInitialConsumed={() => {
                  setBibleSubSection(undefined);
                  setBibleTargetRef(null);
                }}
                customResources={publishedBibleResources}
                onNotify={showToast}
                externalProgressVersion={bibleProgressVersion}
              />
            )}

            {screen === 'space' && (
              <MySpaceScreen
                user={userProfile}
                bottleCount={myBottles.length}
                blockedUserIds={blockedIds}
                isAdmin={isAdmin}
                adminEmailPendingVerification={adminEmailPendingVerification}
                openReportsCount={isAdmin ? openReportsCount : 0}
                isDemoMode={isDemoMode}
                onVerifyAdminGoogle={async () => {
                  try {
                    const cred = await signInWithPopup(auth, googleProvider);
                    setFbUser(cred.user);
                    setAuthVerifyTick((n) => n + 1);
                    showToast('Compte vérifié — Administration DESTINA débloquée.');
                  } catch (err) {
                    const code = (err as { code?: string })?.code || '';
                    if (code === 'auth/unauthorized-domain') {
                      const host = typeof window !== 'undefined' ? window.location.hostname : '';
                      showToast(
                        `Domaine « ${host} » non autorisé pour Google dans Firebase. Utilisez « Envoyer l’e-mail de vérification » juste à côté ou ajoutez ce domaine dans Firebase Console.`,
                        'info'
                      );
                    } else {
                      showToast(
                        err instanceof Error ? err.message : 'Connexion Google annulée.',
                        'info'
                      );
                    }
                  }
                }}
                onSendAdminVerification={async () => {
                  if (!auth.currentUser) return;
                  try {
                    await sendEmailVerification(auth.currentUser);
                    showToast(`E-mail de vérification envoyé à ${auth.currentUser.email}.`);
                  } catch (err) {
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'Impossible d’envoyer l’e-mail pour le moment.',
                      'info'
                    );
                  }
                }}
                onRefreshVerification={async () => {
                  if (!auth.currentUser) return;
                  await auth.currentUser.reload();
                  setFbUser(auth.currentUser);
                  setAuthVerifyTick((n) => n + 1);
                  if (auth.currentUser.emailVerified) {
                    showToast('Adresse vérifiée ! Administration DESTINA est maintenant visible.');
                  } else {
                    showToast(
                      'Adresse pas encore vérifiée. Cliquez sur le lien reçu par e-mail ou utilisez Google.',
                      'info'
                    );
                  }
                }}
                onSavePreferences={handleSavePreferences}
                onUnblock={async (bid) => {
                  setBlockedIds((prev) => prev.filter((id) => id !== bid));
                  if (!isDemoMode) await unblockUser(userProfile.uid, bid);
                  showToast('Compte débloqué.', 'info');
                }}
                onOpenAdmin={() => setScreen('admin')}
                onSignOut={handleSignOut}
                onDeleteAccount={handleDeleteAccount}
                onSendFeedback={async (reason, details) => {
                  await handleSubmitReport({
                    targetType: 'user',
                    targetId: userProfile.uid,
                    reason,
                    details,
                  });
                }}
                currentLang={currentLang}
                onSelectLang={setCurrentLang}
                onNavigate={handleNavigate}
                onOpenLegal={openLegalPage}
                onOpenCreations={openCreationsPage}
                initialSubView={spaceSubViewRequest}
              />
            )}

            {screen === 'admin' && isAdmin && (
              <AdminScreen
                onBack={() => setScreen('space')}
                totalCommunityPosts={communityPosts.length}
                totalPrayerRequests={prayerRequests.length}
                adminUid={userProfile.uid}
                onResourcesChanged={() => {
                  void fetchPublishedBibleResources().then(setPublishedBibleResources);
                }}
                onPostDeletedAdmin={(postId) =>
                  setCommunityPosts((prev) => prev.filter((p) => p.id !== postId))
                }
                onPrayerDeletedAdmin={(reqId) =>
                  setPrayerRequests((prev) => prev.filter((r) => r.id !== reqId))
                }
                onEncounterClosedAdmin={(encId) =>
                  setEncounters((prev) => prev.filter((e) => e.id !== encId))
                }
                onOpenReportsCountChange={setOpenReportsCount}
                onNotify={showToast}
              />
            )}
          </Suspense>
        </div>
      </main>

      {/* Ephemeral Admin Notice Modal (disappears permanently once opened and closed) */}
      {openedAdminNotice && userProfile && (() => {
        const noticeToClose = openedAdminNotice;
        const isWarn = noticeToClose.category === 'warning';
        const isCongrats = noticeToClose.category === 'congratulation';
        const handleCloseEphemeralNotice = () => {
          setDismissedNoticeIds((prev) => {
            const next = new Set(prev);
            next.add(noticeToClose.id);
            return next;
          });
          setOpenedAdminNotice(null);
          void dismissAdminNotice(userProfile.uid, noticeToClose.id);
        };
        return (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#060D20]/85 p-4 backdrop-blur-sm"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseEphemeralNotice();
            }}
          >
            <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl border border-[#D4AF37]/40 bg-[#142B50] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isWarn
                        ? 'bg-amber-400/20 text-amber-300'
                        : isCongrats
                        ? 'bg-emerald-400/20 text-emerald-300'
                        : 'bg-[#D4AF37]/20 text-[#D4AF37]'
                    }`}
                  >
                    {isWarn ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : isCongrats ? (
                      <Award className="h-5 w-5" />
                    ) : (
                      <Megaphone className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#E5CA70]">
                      {isCongrats
                        ? 'Félicitations · Administration'
                        : isWarn
                        ? 'Avertissement · Administration'
                        : noticeToClose.scope === 'individual'
                        ? 'Message personnel'
                        : 'Diffusion générale'}
                    </p>
                    <h2 className="font-display text-2xl text-white leading-tight break-words">
                      {noticeToClose.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseEphemeralNotice}
                  aria-label="Fermer ce message éphémère"
                  className="shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#A9C5DC] hover:bg-white/5 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto rounded-2xl border border-[#A9C5DC]/16 bg-[#08132B]/75 p-4 text-sm text-white/95 leading-relaxed whitespace-pre-wrap break-words">
                {noticeToClose.body}
              </div>

              <p className="text-[11px] text-[#A9C5DC]/80 leading-relaxed">
                Message éphémère : une fois lu et fermé, il disparaîtra définitivement de votre espace.
              </p>

              <button
                type="button"
                onClick={handleCloseEphemeralNotice}
                className="w-full min-h-[46px] rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0A1633] transition hover:bg-[#E5CA70]"
              >
                Compris, fermer le message
              </button>
            </div>
          </div>
        );
      })()}

      {/* Report Modal */}
      <ReportModal
        open={reportTarget.open}
        targetLabel={reportTarget.label}
        targetType={reportTarget.targetType}
        targetId={reportTarget.targetId}
        onClose={() => setReportTarget((p) => ({ ...p, open: false }))}
        onSubmit={handleSubmitReport}
      />

      {/* Slide-out Menu Drawer (3-bar button in top header / sidebar) */}
      <AppMenuDrawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        user={userProfile || DEMO_USER}
        isAdmin={isAdmin}
        currentLang={currentLang}
        onSelectLang={(l) => {
          setCurrentLang(l);
        }}
        onNavigate={(s) => {
          setMenuOpen(false);
          if (s === 'space') {
            setSpaceSubViewRequest((p) => ({ view: 'menu', tick: p.tick + 1 }));
          }
          handleNavigate(s);
        }}
        hasActiveEncounter={activeEncounterCount > 0}
        activeEncounterCount={activeEncounterCount}
        openReportsCount={isAdmin ? openReportsCount : 0}
        onSignOut={async () => {
          setMenuOpen(false);
          await handleSignOut();
        }}
        onShareApp={() => {
          const text = 'Rejoins DESTINA · Laisse Dieu écrire la rencontre. Rencontres chrétiennes par bouteilles à la mer, mur communautaire et mur de prière.';
          if (navigator.share) {
            navigator.share({ title: 'DESTINA', text, url: window.location.href }).catch(() => {});
          } else {
            navigator.clipboard.writeText(window.location.href).then(() => {
              showToast('Lien d’invitation DESTINA copié.');
            }).catch(() => {});
          }
        }}
        onOpenSettings={() => {
          setSpaceSubViewRequest((p) => ({ view: 'profile', tick: p.tick + 1 }));
          setScreen('space');
        }}
        onOpenInstall={() => {
          setSpaceSubViewRequest((p) => ({ view: 'install', tick: p.tick + 1 }));
          setScreen('space');
        }}
        onOpenHelp={() => {
          setSpaceSubViewRequest((p) => ({ view: 'help', tick: p.tick + 1 }));
          setScreen('space');
        }}
        onOpenAdmin={() => {
          setScreen('admin');
        }}
        onOpenCreations={openCreationsPage}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 z-[85] -translate-x-1/2 flex max-w-[92vw] items-center gap-2.5 rounded-2xl border border-[#D4AF37]/40 bg-[#0F2142]/96 px-4 py-3 text-xs font-medium text-white shadow-xl backdrop-blur-md"
        >
          {toast.tone === 'gold' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D4AF37]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#A9C5DC]" />
          )}
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} aria-label="Fermer" className="text-[#A9C5DC] hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* First-launch 3 community rules modal */}
      <CommunityRulesModal
        open={showRulesModal}
        onConfirm={() => setShowRulesModal(false)}
      />

      {/* Destina IA — global assistant aware of current screen context */}
      <DestinaAIAssistant
        pageContext={
          (chatOpen && screen === 'bottle'
            ? 'chat'
            : screen) as DestinaPageContext
        }
        userKey={userProfile?.uid}
        hideFloatingButton={chatOpen && screen === 'bottle'}
      />

      {/* Consent-gated analytics banner */}
      <CookieConsentBanner onOpenPrivacy={() => openLegalPage('confidentialite')} />
    </div>
    </LanguageProvider>
  );
}

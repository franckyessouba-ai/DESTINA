import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut as fbSignOut, type User as FirebaseUser } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { CheckCircle2, Info, X } from 'lucide-react';
import { AdminScreen } from './components/AdminScreen';
import { AnonymousChatScreen } from './components/AnonymousChatScreen';
import { AuthScreen } from './components/AuthScreen';
import { BibleScreen } from './components/BibleScreen';
import { BottleScreen } from './components/BottleScreen';
import { CommunityWallScreen } from './components/CommunityWallScreen';
import { HomeScreen } from './components/HomeScreen';
import { MySpaceScreen } from './components/MySpaceScreen';
import { NavigationBar } from './components/NavigationBar';
import { OceanBackdrop } from './components/OceanBackdrop';
import { PrayerWallScreen } from './components/PrayerWallScreen';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ReportModal } from './components/ReportModal';
import { RevelationScreen } from './components/RevelationScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { parseBibleReference } from './data/bibleBooks';
import { useServerClock } from './hooks/useServerClock';
import { auth, db, handleFirestoreError, isCurrentUserAdmin, OperationType, testConnection } from './lib/firebase';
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
  deleteCommunityPost,
  fetchBlockedUsers,
  fetchCommunityComments,
  fetchCommunityPosts,
  fetchMyBottles,
  fetchMyCommunityReactions,
  fetchMyCommunityViewIds,
  fetchMyPrayerReactionIds,
  fetchNotifications,
  fetchPrayerComments,
  fetchPrayerRequests,
  findRandomEligibleBottle,
  getMyDecision,
  getRevealedEncounter,
  getUserProfile,
  launchBottle,
  leaveEncounterEarly,
  markNotificationRead,
  parseEncounterDoc,
  parseMessageDoc,
  reactCommunityPost,
  recordCommunityPostView,
  runServerContactFilter,
  saveRevealedProfileShare,
  sendEncounterMessage,
  submitReport,
  submitRevelationDecision,
  togglePrayForRequest,
  unblockUser,
  updateCommunityPost,
  updatePrayerStatus,
  updateUserProfile,
} from './services/destinaService';
import {
  DEMO_COMMUNITY_COMMENTS,
  DEMO_COMMUNITY_POSTS,
  DEMO_INCOMING_BOTTLES,
  DEMO_PRAYER_COMMENTS,
  DEMO_PRAYER_REQUESTS,
  HOURS_72_MS,
  HOURS_96_MS,
  oppositeGender,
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
  type PrayerStatus,
  type PreferredConfession,
  type ReportRecord,
  type RevealedEncounter,
  type RevelationDecision,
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
};

function getEligibleDemoBottles(userGender: Gender): IncomingBottle[] {
  const requiredSender = oppositeGender(userGender);
  return DEMO_INCOMING_BOTTLES.filter(
    (b) => b.senderGender === requiredSender && b.targetGender === userGender
  );
}

export default function App() {
  const { nowMs: serverNowMs } = useServerClock();

  // Auth & Boot state
  const [authReady, setAuthReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<DestinaUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authIntent, setAuthIntent] = useState<'launch' | 'receive' | 'general'>('general');

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 1900);
    return () => window.clearTimeout(timer);
  }, []);

  // Navigation
  const [screen, setScreen] = useState<AppScreen>('home');
  const [bottleTab, setBottleTab] = useState<BottleViewMode>('write');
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
  const [bibleSubSection, setBibleSubSection] = useState<BibleSubSection | undefined>(undefined);
  const [bibleTargetRef, setBibleTargetRef] = useState<BibleReferenceTarget | null>(null);
  const [publishedBibleResources, setPublishedBibleResources] = useState<BibleResourceDoc[]>([]);
  const [bibleProgressVersion, setBibleProgressVersion] = useState(0);

  // Domain Data
  const [myBottles, setMyBottles] = useState<BottleRecord[]>([]);
  const [incomingBottle, setIncomingBottle] = useState<IncomingBottle | null>(null);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [demoQueueIndex, setDemoQueueIndex] = useState(0);

  const [activeEncounter, setActiveEncounter] = useState<EncounterRecord | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [myDecision, setMyDecision] = useState<RevelationDecision>('pending');
  const [revealedData, setRevealedData] = useState<RevealedEncounter | null>(null);

  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityComment[]>>({});
  const [myCommunityReactions, setMyCommunityReactions] = useState<
    Record<string, CommunityReactionType>
  >({});
  const [viewedCommunityPostIds, setViewedCommunityPostIds] = useState<Set<string>>(new Set());

  const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([]);
  const [prayedIds, setPrayedIds] = useState<Set<string>>(new Set());
  const [commentsByPrayer, setCommentsByPrayer] = useState<Record<string, PrayerComment[]>>({});

  const [notifications, setNotifications] = useState<DestinaNotification[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);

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

  const isAdmin = !isDemoMode && isCurrentUserAdmin(fbUser?.email, fbUser?.emailVerified);

  // Startup connection check & Auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      if (u) {
        setIsDemoMode(false);
        try {
          const prof = await getUserProfile(u.uid);
          setUserProfile(prof);
          if (prof) {
            setShowAuth(false);
            if (authIntent === 'launch') {
              setBottleTab('write');
              setScreen('bottle');
            } else if (authIntent === 'receive') {
              setBottleTab('receive');
              setScreen('bottle');
            }
          }
        } catch {
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [authIntent]);

  // Load real Firestore data when signed in with complete profile
  const loadRealData = useCallback(async (profile: DestinaUser) => {
    try {
      const [bottles, posts, myPostReactions, myViewIds, prayers, reactedPrayers, notifs, blocks, bibleRes] =
        await Promise.all([
          fetchMyBottles(profile.uid),
          fetchCommunityPosts(),
          fetchMyCommunityReactions(profile.uid),
          fetchMyCommunityViewIds(profile.uid),
          fetchPrayerRequests(),
          fetchMyPrayerReactionIds(profile.uid),
          fetchNotifications(profile.uid),
          fetchBlockedUsers(profile.uid),
          fetchPublishedBibleResources(),
        ]);
      setMyBottles(bottles);
      setCommunityPosts(posts.length > 0 ? posts : DEMO_COMMUNITY_POSTS);
      setMyCommunityReactions(myPostReactions);
      setViewedCommunityPostIds(myViewIds);
      setPrayerRequests(prayers.length > 0 ? prayers : DEMO_PRAYER_REQUESTS);
      setPrayedIds(reactedPrayers);
      setNotifications(notifs);
      setBlockedIds(blocks);
      setPublishedBibleResources(bibleRes);
    } catch {
      showToast('Certaines données n’ont pas pu être chargées.', 'info');
    }
  }, [showToast]);

  useEffect(() => {
    if (!authReady || isDemoMode || !userProfile) return;
    void loadRealData(userProfile);
  }, [authReady, isDemoMode, userProfile?.uid, loadRealData]);

  // Real-time Encounter & Messages sync (only when real encounter is active)
  const encounterId = userProfile?.activeEncounterId || '';
  useEffect(() => {
    if (isDemoMode || !userProfile || !encounterId) return;

    const encUnsub = onSnapshot(
      doc(db, 'encounters', encounterId),
      (snap) => {
        if (!snap.exists()) {
          setActiveEncounter(null);
          return;
        }
        const enc = parseEncounterDoc(snap.id, snap.data());
        setActiveEncounter(enc);
        if (enc.status === 'revealed') {
          void getRevealedEncounter(enc.id).then((rev) => setRevealedData(rev));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `encounters/${encounterId}`)
    );

    const msgQuery = query(
      collection(db, 'encounters', encounterId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(120)
    );
    const msgUnsub = onSnapshot(
      msgQuery,
      (snap) => {
        setMessages(snap.docs.map((d) => parseMessageDoc(d.id, d.data())));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `encounters/${encounterId}/messages`)
    );

    void getMyDecision(encounterId, userProfile.uid).then(setMyDecision);

    return () => {
      encUnsub();
      msgUnsub();
    };
  }, [isDemoMode, userProfile?.uid, encounterId]);

  // Demo mode bootstrap
  const enterDemoMode = () => {
    setIsDemoMode(true);
    setUserProfile(DEMO_USER);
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
    setIncomingBottle(getEligibleDemoBottles(DEMO_USER.gender || 'femme')[0] || null);
    setDemoQueueIndex(0);
    setNotifications([
      {
        id: 'demo-notif-1',
        userId: DEMO_USER.uid,
        type: 'bottle_received',
        title: 'Exemple · Une bouteille est arrivée',
        body: 'Ouvrez l’onglet Bouteille > Recevoir pour tester une rencontre anonyme de 96 heures.',
        read: false,
        createdAtMs: Date.now() - 12 * 60 * 1000,
      },
    ]);
    setScreen('home');
    showToast('Mode démonstration actif — testez librement tous les parcours.', 'info');
  };

  // Actions: Bottles
  const handleLaunchBottle = async (payload: {
    content: string;
    category: BottleCategory;
    shareConfession: boolean;
    preferredConfession: PreferredConfession;
  }) => {
    if (!userProfile) return;
    if (isDemoMode) {
      const senderGender: Gender = userProfile.gender || 'femme';
      const demoBottle: BottleRecord = {
        id: `demo-sent-${Date.now()}`,
        senderId: userProfile.uid,
        senderGender,
        targetGender: oppositeGender(senderGender),
        recipientId: '',
        content: payload.content,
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
      return;
    }

    const newId = await launchBottle({ user: userProfile, ...payload });
    const updatedBottles = await fetchMyBottles(userProfile.uid);
    setMyBottles(updatedBottles);
    if (!userProfile.activeEncounterId) {
      setUserProfile((p) => (p ? { ...p, status: 'waiting_bottle' } : p));
    }
    showToast('Votre bouteille a été confiée à la mer.');
    void newId;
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
    if (activeEncounter) {
      showToast('Une seule rencontre active est autorisée à la fois.', 'info');
      return;
    }
    if (!userProfile.gender || bottle.senderGender === userProfile.gender || bottle.targetGender !== userProfile.gender) {
      showToast('Cette bouteille n’est pas compatible avec votre profil (Homme ↔ Femme uniquement).', 'info');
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
        closedBy: '',
        startedAtMs: now,
        revealOpensAtMs: now + HOURS_72_MS,
        endsAtMs: now + HOURS_96_MS,
        isDemo: true,
      };
      setActiveEncounter(demoEnc);
      setMyDecision('pending');
      setMessages([
        {
          id: `demo-msg-init`,
          encounterId: demoEnc.id,
          senderId: bottle.senderId,
          text: 'Bonjour ! Merci d’avoir ouvert ma bouteille. C’est apaisant d’échanger simplement avec les mots.',
          wasFiltered: false,
          createdAtMs: now,
          isDemo: true,
        },
      ]);
      setIncomingBottle(null);
      setUserProfile((p) => (p ? { ...p, status: 'active_encounter', activeEncounterId: demoEnc.id } : p));
      setScreen('chat');
      showToast('Rencontre anonyme ouverte pour 96 heures.');
      return;
    }

    try {
      const encId = await acceptBottleAndCreateEncounter(userProfile, bottle, serverNowMs);
      setIncomingBottle(null);
      setUserProfile((p) => (p ? { ...p, status: 'active_encounter', activeEncounterId: encId } : p));
      setScreen('chat');
      showToast('Rencontre anonyme ouverte pour 96 heures.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible d’ouvrir la rencontre.', 'info');
    }
  };

  const handleDeclineBottle = async (bottle: IncomingBottle) => {
    if (!userProfile) return;
    if (isDemoMode || bottle.isDemo) {
      const pool = getEligibleDemoBottles(userProfile.gender || 'femme');
      const nextIdx = pool.length > 0 ? (demoQueueIndex + 1) % pool.length : 0;
      setDemoQueueIndex(nextIdx);
      setIncomingBottle(pool.length > 0 ? pool[nextIdx] : null);
      showToast('La bouteille est repartie à la mer.', 'info');
      return;
    }
    await declineBottle(userProfile, bottle);
    setIncomingBottle(null);
    showToast('La bouteille est repartie à la mer.', 'info');
  };

  // Actions: Chat & Revelation
  const handleSendMessage = async (text: string) => {
    if (!activeEncounter || !userProfile) {
      return { wasFiltered: false, warningMessage: null };
    }
    if (isDemoMode || activeEncounter.isDemo) {
      const filterRes = await runServerContactFilter(text);
      const newMsg: ChatMessage = {
        id: `demo-m-${Date.now()}`,
        encounterId: activeEncounter.id,
        senderId: userProfile.uid,
        text: filterRes.sanitizedText,
        wasFiltered: filterRes.wasFiltered,
        createdAtMs: Date.now(),
        isDemo: true,
      };
      setMessages((prev) => [...prev, newMsg]);
      return { wasFiltered: filterRes.wasFiltered, warningMessage: filterRes.warningMessage };
    }
    const res = await sendEncounterMessage(activeEncounter.id, userProfile.uid, text);
    return { wasFiltered: res.wasFiltered, warningMessage: res.warningMessage };
  };

  const handleSimulateDay4 = () => {
    setActiveEncounter((prev) =>
      prev
        ? {
            ...prev,
            startedAtMs: serverNowMs - 73 * 60 * 60 * 1000,
            revealOpensAtMs: serverNowMs - 1 * 60 * 60 * 1000,
            endsAtMs: serverNowMs + 23 * 60 * 60 * 1000,
          }
        : prev
    );
    showToast('Jour 4 atteint (simulation) — la proposition de révélation est ouverte.', 'info');
  };

  const handleSubmitDecision = async (decision: 'accept' | 'decline') => {
    if (!activeEncounter || !userProfile) return;
    if (isDemoMode || activeEncounter.isDemo) {
      setMyDecision(decision);
      if (decision === 'decline') {
        setActiveEncounter(null);
        setMessages([]);
        setRevealedData(null);
        setUserProfile((p) => (p ? { ...p, status: 'ended_encounter', activeEncounterId: '' } : p));
        setScreen('home');
        showToast('Rencontre clôturée sans révélation. Exclusion bilatérale enregistrée.', 'info');
      } else {
        // Demo simulates mutual agreement to let user experience Screen 7 immediately
        const rev: RevealedEncounter = {
          encounterId: activeEncounter.id,
          participantA: activeEncounter.participantA,
          participantB: userProfile.uid,
          participants: activeEncounter.participants,
          firstNameA: userProfile.gender === 'homme' ? 'Claire (exemple)' : 'Gabriel (exemple)',
          firstNameB: userProfile.firstName,
          sharedInfoA:
            userProfile.gender === 'homme'
              ? 'Bordeaux · Passionnée de chant et de lecture biblique (donnée de démonstration).'
              : 'Lyon · Passionné de musique louange et de randonnée (donnée de démonstration).',
          sharedInfoB: '',
          isDemo: true,
        };
        setActiveEncounter((prev) => (prev ? { ...prev, status: 'revealed' } : prev));
        setRevealedData(rev);
        setScreen('revelation');
        showToast('Accord mutuel validé !');
      }
      return;
    }

    const outcome = await submitRevelationDecision({
      encounter: activeEncounter,
      uid: userProfile.uid,
      decision,
    });
    setMyDecision(decision);
    if (outcome === 'revealed') {
      const rev = await getRevealedEncounter(activeEncounter.id);
      setRevealedData(rev);
      setScreen('revelation');
      showToast('Accord mutuel validé !');
    } else if (outcome === 'closed') {
      setActiveEncounter(null);
      setMessages([]);
      setUserProfile((p) => (p ? { ...p, status: 'ended_encounter', activeEncounterId: '' } : p));
      setScreen('home');
      showToast('Rencontre clôturée sans révélation. Exclusion permanente enregistrée.', 'info');
    } else {
      showToast('Votre décision confidentielle a bien été enregistrée.');
    }
  };

  const handleLeaveEarly = async () => {
    if (!activeEncounter || !userProfile) return;
    if (isDemoMode || activeEncounter.isDemo) {
      setActiveEncounter(null);
      setMessages([]);
      setRevealedData(null);
      setUserProfile((p) => (p ? { ...p, status: 'ended_encounter', activeEncounterId: '' } : p));
      setScreen('home');
      showToast('Rencontre quittée et exclusion enregistrée.', 'info');
      return;
    }
    await leaveEncounterEarly(activeEncounter, userProfile.uid);
    setActiveEncounter(null);
    setMessages([]);
    setUserProfile((p) => (p ? { ...p, status: 'ended_encounter', activeEncounterId: '' } : p));
    setScreen('home');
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

  const handleLoadPostComments = async (postId: string) => {
    if (isDemoMode || postId.startsWith('demo-')) return;
    const list = await fetchCommunityComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
  };

  const handleAddPostComment = async (
    post: CommunityPost,
    content: string,
    authorPseudo: string
  ) => {
    if (!userProfile) return;
    if (isDemoMode || post.isDemo) {
      const optimistic: CommunityComment = {
        id: `c-${Date.now()}`,
        postId: post.id,
        authorId: userProfile.uid,
        authorPseudo,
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
        authorPseudo
      );
      const optimistic: CommunityComment = {
        id: `c-${Date.now()}`,
        postId: post.id,
        authorId: userProfile.uid,
        authorPseudo,
        content: res.sanitizedText,
        createdAtMs: Date.now(),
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
    await createPrayerRequest({
      authorId: userProfile.uid,
      firstName: userProfile.firstName,
      ...payload,
    });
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

  const handleLoadPrayerComments = async (requestId: string) => {
    if (isDemoMode || requestId.startsWith('demo-')) return;
    const list = await fetchPrayerComments(requestId);
    setCommentsByPrayer((prev) => ({ ...prev, [requestId]: list }));
  };

  const handleAddPrayerComment = async (req: PrayerRequest, content: string) => {
    if (!userProfile) return;
    const optimistic: PrayerComment = {
      id: `pc-${Date.now()}`,
      requestId: req.id,
      authorId: userProfile.uid,
      content,
      createdAtMs: Date.now(),
      isDemo: req.isDemo || isDemoMode,
    };
    setCommentsByPrayer((prev) => ({ ...prev, [req.id]: [...(prev[req.id] || []), optimistic] }));
    setPrayerRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, commentCount: r.commentCount + 1 } : r))
    );
    if (!isDemoMode && !req.isDemo) {
      await addPrayerComment(req.id, userProfile.uid, content);
    }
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
  }) => {
    if (!userProfile) return;
    const genderChanged = isDemoMode && updates.gender && updates.gender !== userProfile.gender;
    setUserProfile((p) => (p ? { ...p, ...updates } : p));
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
    if (!isDemoMode) {
      await fbSignOut(auth);
    }
    setIsDemoMode(false);
    setUserProfile(null);
    setActiveEncounter(null);
    setMessages([]);
    setRevealedData(null);
    setMyCommunityReactions({});
    setViewedCommunityPostIds(new Set());
    setShowAuth(false);
    setScreen('home');
  };

  const handleDeleteAccount = async () => {
    if (!userProfile || isDemoMode) return;
    await deleteAccountData(userProfile.uid);
    setUserProfile(null);
    setShowAuth(false);
    setScreen('home');
    showToast('Votre compte a été supprimé.', 'info');
  };

  const handleNavigate = (target: AppScreen, bTab?: 'write' | 'receive' | 'log') => {
    if (bTab) setBottleTab(bTab);
    setScreen(target);
  };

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

  // Opening / Loading Splash with starry night ocean & subtle SEILAH mark
  if (!authReady || showSplash) {
    return (
      <div
        onClick={() => setShowSplash(false)}
        className="relative min-h-screen w-full overflow-hidden bg-[#0A1633] flex flex-col items-center justify-center text-white cursor-pointer select-none"
      >
        <OceanBackdrop imageSrc={OCEAN_IMG} intensity="hero" />

        <div className="relative z-10 flex flex-col items-center text-center px-6 animate-destina-float">
          <span className="font-display text-5xl sm:text-6xl font-semibold tracking-[0.22em] text-[#D4AF37]">
            DESTINA
          </span>
          <p className="mt-3 font-display text-lg sm:text-xl italic text-[#A9C5DC]">
            Laisse Dieu écrire la rencontre.
          </p>
        </div>

        <div className="fixed z-10 bottom-10 inset-x-0 flex flex-col items-center gap-1.5 opacity-80">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#A9C5DC]/65">
            Une création
          </span>
          <img
            src="/seilah-logo.png"
            alt="SEILAH — marque déposée"
            className="h-7 w-auto object-contain mix-blend-screen"
          />
        </div>
      </div>
    );
  }

  // Signed in to Firebase Auth but onboarding profile not yet completed
  if (fbUser && !userProfile && !isDemoMode) {
    return (
      <AuthScreen
        mode="complete-profile"
        firebaseUid={fbUser.uid}
        firebaseEmail={fbUser.email || ''}
        initialDisplayName={fbUser.displayName || ''}
        onBack={() => void fbSignOut(auth)}
        onAuthenticated={async () => {
          const prof = await getUserProfile(fbUser.uid);
          if (prof) setUserProfile(prof);
        }}
      />
    );
  }

  // Legacy signed-in profile created before opposite-gender rule requires selecting sex once
  if (fbUser && userProfile && !isDemoMode && !userProfile.gender) {
    return (
      <AuthScreen
        mode="complete-gender"
        firebaseUid={fbUser.uid}
        firebaseEmail={fbUser.email || ''}
        onBack={() => void fbSignOut(auth)}
        onAuthenticated={async () => {
          const prof = await getUserProfile(fbUser.uid);
          if (prof) setUserProfile(prof);
        }}
      />
    );
  }

  // Auth screen
  if (showAuth && !userProfile) {
    return (
      <AuthScreen
        mode={authIntent === 'general' ? 'login' : 'register'}
        onBack={() => setShowAuth(false)}
        onAuthenticated={() => {
          setShowAuth(false);
        }}
      />
    );
  }

  // Welcome Screen (unauthenticated landing)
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
        />
      </>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-[#0A1633] text-white">
      <OceanBackdrop imageSrc={OCEAN_IMG} intensity="subtle" />
      <OfflineIndicator />

      <NavigationBar
        currentScreen={screen}
        hasActiveEncounter={Boolean(activeEncounter)}
        isAdmin={isAdmin}
        currentLang={currentLang}
        onSelectLang={setCurrentLang}
        onNavigate={(s) => handleNavigate(s)}
      />

      <main className="relative z-10 lg:pl-64 min-h-screen">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {screen === 'home' && (
            <HomeScreen
              user={userProfile}
              activeEncounter={activeEncounter}
              notifications={notifications}
              serverNowMs={serverNowMs}
              isDemoMode={isDemoMode}
              onNavigate={handleNavigate}
              onMarkNotificationRead={(id) => {
                setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
                if (!isDemoMode && !id.startsWith('demo-')) {
                  void markNotificationRead(id);
                }
              }}
              onOpenBible={handleOpenBible}
              onSaveDailyVerse={(v) => void handleSaveDailyVerse(v)}
              onNotify={showToast}
              dailyVerseOverride={dailyVerseOverride}
              currentLang={currentLang}
              onSelectLang={setCurrentLang}
            />
          )}

          {screen === 'bottle' && (
            <BottleScreen
              user={userProfile}
              initialTab={bottleTab}
              hasActiveEncounter={Boolean(activeEncounter)}
              myBottles={myBottles}
              incomingBottle={incomingBottle}
              loadingIncoming={loadingIncoming}
              isDemoMode={isDemoMode}
              onLaunchBottle={handleLaunchBottle}
              onSearchIncoming={handleSearchIncoming}
              onAcceptBottle={handleAcceptBottle}
              onDeclineBottle={handleDeclineBottle}
              onGoToChat={() => setScreen('chat')}
            />
          )}

          {screen === 'chat' && activeEncounter && (
            <AnonymousChatScreen
              encounter={activeEncounter}
              currentUid={userProfile.uid}
              messages={messages}
              myDecision={myDecision}
              serverNowMs={serverNowMs}
              isDemoMode={isDemoMode}
              onBack={() => setScreen('home')}
              onSendMessage={handleSendMessage}
              onSubmitDecision={handleSubmitDecision}
              onLeaveEarly={handleLeaveEarly}
              onReportEncounter={() =>
                setReportTarget({
                  open: true,
                  label: 'Rencontre anonyme en cours',
                  targetType: 'encounter',
                  targetId: activeEncounter.id,
                })
              }
              onSimulateDay4={isDemoMode ? handleSimulateDay4 : undefined}
            />
          )}

          {screen === 'chat' && !activeEncounter && (
            <div className="rounded-3xl border border-[#A9C5DC]/18 bg-[#142B50]/70 p-8 text-center">
              <p className="font-display text-2xl text-white">Aucune rencontre active</p>
              <button
                onClick={() => handleNavigate('bottle', 'receive')}
                className="mt-4 min-h-[44px] rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#0A1633]"
              >
                Recevoir une bouteille
              </button>
            </div>
          )}

          {screen === 'revelation' && revealedData && (
            <RevelationScreen
              user={userProfile}
              revealed={revealedData}
              onSaveShare={handleSaveRevealedShare}
              onContinueChat={() => setScreen('chat')}
            />
          )}

          {screen === 'community' && (
            <CommunityWallScreen
              currentUid={userProfile.uid}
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
              requests={prayerRequests}
              prayedIds={prayedIds}
              commentsByRequest={commentsByPrayer}
              onCreateRequest={handleCreatePrayer}
              onPray={handlePray}
              onUpdateStatus={handleUpdatePrayerStatus}
              onLoadComments={handleLoadPrayerComments}
              onAddComment={handleAddPrayerComment}
              onReportRequest={(req) =>
                setReportTarget({
                  open: true,
                  label: req.title || `Prière · ${req.category}`,
                  targetType: 'prayer_request',
                  targetId: req.id,
                })
              }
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
              isDemoMode={isDemoMode}
              onSavePreferences={handleSavePreferences}
              onUnblock={async (bid) => {
                setBlockedIds((prev) => prev.filter((id) => id !== bid));
                if (!isDemoMode) await unblockUser(userProfile.uid, bid);
                showToast('Compte débloqué.', 'info');
              }}
              onOpenAdmin={() => setScreen('admin')}
              onSignOut={handleSignOut}
              onDeleteAccount={handleDeleteAccount}
              currentLang={currentLang}
              onSelectLang={setCurrentLang}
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
            />
          )}
        </div>
      </main>

      {/* Report Modal */}
      <ReportModal
        open={reportTarget.open}
        targetLabel={reportTarget.label}
        targetType={reportTarget.targetType}
        targetId={reportTarget.targetId}
        onClose={() => setReportTarget((p) => ({ ...p, open: false }))}
        onSubmit={handleSubmitReport}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 z-50 -translate-x-1/2 flex max-w-[92vw] items-center gap-2.5 rounded-2xl border border-[#D4AF37]/40 bg-[#0F2142]/96 px-4 py-3 text-xs font-medium text-white shadow-xl backdrop-blur-md"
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
    </div>
  );
}

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, getIdTokenHeader, handleFirestoreError, OperationType } from '../lib/firebase';
import { analyzeBottleAudience } from '../lib/bottleAudience';
import {
  filterContactInfo,
  type ContactFilterOptions,
  type ContactFilterResult,
} from '../lib/contactFilter';
import { BLOCKED_COMMUNITY_MESSAGE, moderateText } from '../lib/moderationFilter';
import { checkDuplicateText, checkRateLimit } from '../lib/spamGuard';
import {
  getAnonymousTag,
  HOURS_144_MS,
  HOURS_168_MS,
  isBottleCompatibleWithGender,
  makeExclusionId,
  oppositeGender,
  type AdminBottleOverview,
  type AdminNotice,
  type AdminNoticeCategory,
  type AdminNoticeScope,
  type BottleCategory,
  type BottleRecord,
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
  type TargetGender,
} from '../types/destina';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function runServerContactFilter(
  text: string,
  options?: ContactFilterOptions
): Promise<ContactFilterResult> {
  try {
    const authHeaders = await getIdTokenHeader();
    const res = await fetch('/api/filter-contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        text,
        blockedNames: options?.blockedNames,
        maskNames: options?.maskNames,
      }),
    });
    if (res.ok) {
      return (await res.json()) as ContactFilterResult;
    }
  } catch {
    // Fallback to identical client-side filter when offline
  }
  return filterContactInfo(text, options);
}

// --- Users ---
export async function getUserProfile(uid: string): Promise<DestinaUser | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      firstName: d.firstName,
      wallPseudo: typeof d.wallPseudo === 'string' ? d.wallPseudo : '',
      email: d.email,
      gender: d.gender === 'homme' || d.gender === 'femme' ? d.gender : undefined,
      birthDate: d.birthDate,
      age: d.age,
      country: d.country,
      confession: d.confession,
      shareConfessionDefault: Boolean(d.shareConfessionDefault),
      shareAgeDefault: Boolean(d.shareAgeDefault),
      preferredConfession: d.preferredConfession || 'Toutes',
      notificationsEnabled: d.notificationsEnabled !== false,
      status: d.status,
      activeEncounterId: d.activeEncounterId || '',
      activeEncounterIds: Array.isArray(d.activeEncounterIds)
        ? d.activeEncounterIds.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
        : d.activeEncounterId
        ? [d.activeEncounterId]
        : [],
      createdAt: toMs(d.createdAt),
      updatedAt: toMs(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

function mapAdminUserDoc(id: string, d: Record<string, any>): DestinaUser {
  return {
    uid: d.uid || id,
    firstName: d.firstName || '',
    wallPseudo: typeof d.wallPseudo === 'string' ? d.wallPseudo : '',
    email: d.email || '',
    gender: d.gender === 'homme' || d.gender === 'femme' ? d.gender : undefined,
    birthDate: d.birthDate || '',
    age: typeof d.age === 'number' ? d.age : 0,
    country: d.country || '',
    confession: d.confession || 'Je préfère ne pas préciser',
    shareConfessionDefault: Boolean(d.shareConfessionDefault),
    shareAgeDefault: Boolean(d.shareAgeDefault),
    preferredConfession: d.preferredConfession || 'Toutes',
    notificationsEnabled: d.notificationsEnabled !== false,
    status: d.status || 'available',
    activeEncounterId: d.activeEncounterId || '',
    activeEncounterIds: Array.isArray(d.activeEncounterIds) ? d.activeEncounterIds : [],
    createdAt: toMs(d.createdAt),
    updatedAt: toMs(d.updatedAt),
  };
}

export async function createPendingUserProfile(
  uid: string,
  email: string,
  displayName?: string
): Promise<boolean> {
  const safeEmail = email.trim().slice(0, 180);
  if (!uid || safeEmail.length < 3) return false;
  const derivedName = (displayName?.trim().split(/\s+/)[0] || safeEmail.split('@')[0] || '')
    .trim()
    .slice(0, 60);
  const userRef = doc(db, 'users', uid);
  try {
    return await runTransaction(db, async (tx) => {
      const existing = await tx.get(userRef);
      if (existing.exists()) return false;
      tx.set(userRef, {
        uid,
        firstName: derivedName,
        email: safeEmail,
        birthDate: '',
        age: 0,
        country: '',
        confession: 'Je préfère ne pas préciser',
        shareConfessionDefault: false,
        shareAgeDefault: false,
        preferredConfession: 'Toutes',
        notificationsEnabled: true,
        status: 'onboarding',
        activeEncounterId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
}

export async function createUserProfile(
  uid: string,
  payload: {
    firstName: string;
    email: string;
    gender: Gender;
    birthDate: string;
    age: number;
    country: string;
    confession: Confession;
    termsAccepted?: boolean;
    ageConfirmed18Plus?: boolean;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const completeFields: Record<string, unknown> = {
    firstName: payload.firstName.trim().slice(0, 60),
    gender: payload.gender,
    birthDate: payload.birthDate.slice(0, 10),
    age: Math.max(18, Math.min(120, Math.round(payload.age))),
    country: payload.country.trim().slice(0, 80),
    confession: payload.confession,
    status: 'available' as const,
    updatedAt: serverTimestamp(),
  };
  if (payload.termsAccepted) {
    completeFields.termsAccepted = true;
    completeFields.termsAcceptedAt = serverTimestamp();
  }
  if (payload.ageConfirmed18Plus) {
    completeFields.ageConfirmed18Plus = true;
  }
  try {
    const existing = await getDoc(userRef);
    if (existing.exists()) {
      await updateDoc(userRef, completeFields);
      return;
    }
    try {
      await setDoc(userRef, {
        uid,
        email: payload.email.trim().slice(0, 180),
        shareConfessionDefault: false,
        shareAgeDefault: false,
        preferredConfession: 'Toutes',
        notificationsEnabled: true,
        activeEncounterId: '',
        createdAt: serverTimestamp(),
        ...completeFields,
      });
    } catch (createErr) {
      // Handle race condition if onAuthStateChanged created an 'onboarding' doc right before setDoc
      const code = (createErr as { code?: string })?.code;
      if (code === 'permission-denied') {
        const retrySnap = await getDoc(userRef);
        if (retrySnap.exists()) {
          await updateDoc(userRef, completeFields);
          return;
        }
      }
      throw createErr;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<{
    firstName: string;
    wallPseudo: string;
    gender: Gender;
    birthDate: string;
    age: number;
    country: string;
    confession: Confession;
    shareConfessionDefault: boolean;
    shareAgeDefault: boolean;
    preferredConfession: PreferredConfession;
    notificationsEnabled: boolean;
    status: DestinaUser['status'];
    activeEncounterId: string;
    activeEncounterIds: string[];
  }>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Bottles ---
export async function launchBottle(params: {
  user: DestinaUser;
  content: string;
  category: BottleCategory;
  shareConfession: boolean;
  preferredConfession: PreferredConfession;
}): Promise<{ id: string; targetGender: TargetGender; targetReason: string }> {
  const senderGender = params.user.gender;
  if (senderGender !== 'homme' && senderGender !== 'femme') {
    throw new Error('Veuillez renseigner votre sexe dans votre profil avant d’envoyer une bouteille.');
  }
  const rawTrimmed = params.content.trim().slice(0, 1000);
  if (rawTrimmed.length < 10) {
    throw new Error('Votre bouteille doit contenir au moins 10 caractères.');
  }
  checkRateLimit(`bottle_${params.user.uid}`, {
    max: 4,
    windowMs: 60_000,
    cooldownMessage: 'Veuillez patienter avant de lancer une autre bouteille.',
  });
  const mod = moderateText(rawTrimmed);
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const contactFiltered = await runServerContactFilter(rawTrimmed, {
    blockedNames: params.user.firstName ? [params.user.firstName] : [],
    maskNames: true,
  });
  const trimmed = contactFiltered.sanitizedText.trim().slice(0, 1000);
  const analysis = await analyzeBottleAudience({
    category: params.category,
    content: trimmed,
    senderGender,
  });
  const targetGender: TargetGender =
    analysis.targetGender === 'tous' ? 'tous' : oppositeGender(senderGender);
  const targetReason = analysis.reason.trim().slice(0, 200);

  const uid = params.user.uid;
  const now = Date.now();
  const startOfDayMs = new Date(now).setHours(0, 0, 0, 0);
  try {
    const q = query(
      collection(db, 'bottles'),
      where('senderId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    let launchedTodayCount = 0;
    snap.docs.forEach((d) => {
      const data = d.data();
      if (toMs(data.createdAt) >= startOfDayMs) {
        launchedTodayCount++;
      }
    });
    if (launchedTodayCount >= 2) {
      throw new Error('Vous avez atteint la limite de 2 bouteilles lancées par jour. Revenez demain pour en lancer de nouvelles !');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('limite de 2 bouteilles')) {
      throw err;
    }
    // ignore query errors if offline or index building, fallback to letting launch proceed
  }

  const bottleRef = doc(collection(db, 'bottles'));
  const queueRef = doc(db, 'bottle_queue', bottleRef.id);
  const sharedConfession =
    params.shareConfession && params.user.confession !== 'Je préfère ne pas préciser'
      ? params.user.confession
      : '';

  try {
    const batch = writeBatch(db);
    batch.set(bottleRef, {
      senderId: uid,
      senderGender,
      targetGender,
      targetReason,
      recipientId: '',
      content: trimmed,
      category: params.category,
      confession: params.user.confession,
      shareConfession: params.shareConfession,
      preferredConfession: params.preferredConfession,
      status: 'waiting',
      encounterId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(queueRef, {
      bottleId: bottleRef.id,
      senderId: uid,
      senderGender,
      targetGender,
      targetReason,
      content: trimmed,
      category: params.category,
      sharedConfession,
      preferredConfession: params.preferredConfession,
      status: 'waiting',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (params.user.activeEncounterId === '') {
      batch.update(doc(db, 'users', uid), {
        status: 'waiting_bottle',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { id: bottleRef.id, targetGender, targetReason };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'bottles');
  }
}

export async function fetchMyBottles(uid: string): Promise<BottleRecord[]> {
  try {
    const sentQ = query(collection(db, 'bottles'), where('senderId', '==', uid), limit(30));
    const recvQ = query(collection(db, 'bottles'), where('recipientId', '==', uid), limit(30));
    const [sentSnap, recvSnap] = await Promise.all([getDocs(sentQ), getDocs(recvQ)]);

    const map = new Map<string, BottleRecord>();
    for (const s of [...sentSnap.docs, ...recvSnap.docs]) {
      const d = s.data();
      const sGender: Gender = d.senderGender === 'homme' ? 'homme' : 'femme';
      const tGender: TargetGender =
        d.targetGender === 'homme' || d.targetGender === 'femme' || d.targetGender === 'tous'
          ? d.targetGender
          : oppositeGender(sGender);
      map.set(s.id, {
        id: s.id,
        senderId: d.senderId,
        senderGender: sGender,
        targetGender: tGender,
        targetReason: typeof d.targetReason === 'string' ? d.targetReason : '',
        recipientId: d.recipientId || '',
        content: d.content,
        category: d.category,
        confession: d.confession,
        shareConfession: Boolean(d.shareConfession),
        preferredConfession: d.preferredConfession || 'Toutes',
        status: d.status,
        encounterId: d.encounterId || '',
        createdAtMs: toMs(d.createdAt),
        updatedAtMs: toMs(d.updatedAt),
      });
    }
    return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bottles');
  }
}

export async function deleteSentBottle(bottleId: string, uid: string): Promise<void> {
  const bottleRef = doc(db, 'bottles', bottleId);
  const queueRef = doc(db, 'bottle_queue', bottleId);
  try {
    const [bSnap, qSnap] = await Promise.all([getDoc(bottleRef), getDoc(queueRef)]);
    if (bSnap.exists()) {
      const data = bSnap.data();
      if (data.senderId !== uid) {
        throw new Error('Vous ne pouvez retirer que vos propres bouteilles.');
      }
      if (data.status === 'accepted') {
        throw new Error('Cette bouteille a déjà ouvert une rencontre et ne peut plus être retirée.');
      }
    }
    const batch = writeBatch(db);
    if (qSnap.exists()) {
      batch.delete(queueRef);
    }
    if (bSnap.exists()) {
      batch.delete(bottleRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bottles/${bottleId}`);
  }
}

export async function findRandomEligibleBottle(user: DestinaUser): Promise<IncomingBottle | null> {
  const userGender = user.gender;
  if (userGender !== 'homme' && userGender !== 'femme') {
    throw new Error('Veuillez renseigner votre sexe avant de recevoir une bouteille.');
  }

  try {
    const q = query(
      collection(db, 'bottle_queue'),
      where('status', '==', 'waiting'),
      where('targetGender', 'in', ['tous', userGender]),
      limit(60)
    );
    const exclQ = query(
      collection(db, 'encounter_exclusions'),
      where('participants', 'array-contains', user.uid),
      limit(100)
    );
    const blockQ = query(collection(db, 'blocked_users'), where('blockerId', '==', user.uid), limit(100));
    const blockedByQ = query(collection(db, 'blocked_users'), where('blockedId', '==', user.uid), limit(100));
    const declinedQ = query(collection(db, 'users', user.uid, 'declined_bottles'), limit(150));

    const [queueSnap, exclSnap, blockSnap, blockedBySnap, declinedSnap] = await Promise.all([
      getDocs(q),
      getDocs(exclQ),
      getDocs(blockQ),
      getDocs(blockedByQ),
      getDocs(declinedQ).catch(() => null),
    ]);

    const excludedUsers = new Set<string>();
    exclSnap.forEach((docSnap) => {
      const parts = docSnap.data().participants as string[];
      parts.forEach((p) => {
        if (p !== user.uid) excludedUsers.add(p);
      });
    });
    blockSnap.forEach((docSnap) => excludedUsers.add(docSnap.data().blockedId));
    blockedBySnap.forEach((docSnap) => excludedUsers.add(docSnap.data().blockerId));

    const privateDeclined = new Set<string>();
    declinedSnap?.forEach((docSnap) => {
      const bid = docSnap.data().bottleId;
      if (typeof bid === 'string' && bid) privateDeclined.add(bid);
    });
    const localDeclined = getLocallyDeclinedBottleIds(user.uid);
    const candidates: IncomingBottle[] = [];
    queueSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.senderId === user.uid) return;
      if (excludedUsers.has(d.senderId)) return;
      if (
        localDeclined.has(d.bottleId) ||
        privateDeclined.has(d.bottleId) ||
        (Array.isArray(d.declinedBy) && d.declinedBy.includes(user.uid))
      ) {
        return;
      }
      if (!isBottleCompatibleWithGender(d.senderGender, d.targetGender, userGender)) return;
      if (
        d.preferredConfession &&
        d.preferredConfession !== 'Toutes' &&
        user.confession !== 'Je préfère ne pas préciser' &&
        d.preferredConfession !== user.confession
      ) {
        return;
      }
      if (
        user.preferredConfession !== 'Toutes' &&
        d.sharedConfession &&
        d.sharedConfession !== user.preferredConfession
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
        createdAtMs: toMs(d.createdAt),
      });
    });

    if (candidates.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bottle_queue');
  }
}

export async function acceptBottleAndCreateEncounter(
  user: DestinaUser,
  bottle: IncomingBottle,
  serverNowMs: number
): Promise<string> {
  const now = Date.now();
  const startOfDayMs = new Date(now).setHours(0, 0, 0, 0);
  try {
    const acceptedSnap = await getDocs(
      query(
        collection(db, 'bottles'),
        where('recipientId', '==', user.uid),
        where('status', '==', 'accepted'),
        limit(10)
      )
    );
    let acceptedTodayCount = 0;
    acceptedSnap.docs.forEach((d) => {
      const data = d.data();
      if (toMs(data.updatedAt || data.createdAt) >= startOfDayMs) {
        acceptedTodayCount++;
      }
    });
    if (acceptedTodayCount >= 1) {
      throw new Error("Vous ne pouvez ouvrir qu'une seule bouteille par jour. Revenez demain pour une nouvelle rencontre !");
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("ne pouvez ouvrir qu'une seule")) {
      throw err;
    }
  }

  const encounterRef = doc(collection(db, 'encounters'));
  const bottleRef = doc(db, 'bottles', bottle.bottleId);
  const queueRef = doc(db, 'bottle_queue', bottle.id);
  const userRef = doc(db, 'users', user.uid);

  const revealOpensAt = Timestamp.fromMillis(serverNowMs + HOURS_144_MS);
  const endsAt = Timestamp.fromMillis(serverNowMs + HOURS_168_MS);

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Profil utilisateur introuvable.');
      const userData = userSnap.data();
      const prevIds: string[] = Array.isArray(userData.activeEncounterIds)
        ? userData.activeEncounterIds.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
        : userData.activeEncounterId && userData.status === 'active_encounter'
        ? [userData.activeEncounterId]
        : [];
      if (prevIds.length >= 5) {
        throw new Error('Vous avez atteint le maximum de 5 conversations simultanées.');
      }
      const myGender = userData.gender;
      if (myGender !== 'homme' && myGender !== 'femme') {
        throw new Error('Veuillez renseigner votre sexe avant d’accepter une bouteille.');
      }
      const qSnap = await tx.get(queueRef);
      if (!qSnap.exists() || qSnap.data().status !== 'waiting') {
        throw new Error("Cette bouteille n'est plus disponible.");
      }
      const qData = qSnap.data();
      if (!isBottleCompatibleWithGender(qData.senderGender, qData.targetGender, myGender)) {
        throw new Error('Cette bouteille n’est pas compatible avec votre profil.');
      }

      const nextIds = Array.from(new Set([...prevIds, encounterRef.id])).slice(0, 5);

      tx.set(encounterRef, {
        bottleId: bottle.bottleId,
        participantA: bottle.senderId,
        participantB: user.uid,
        participants: [bottle.senderId, user.uid],
        senderGender: bottle.senderGender,
        recipientGender: myGender,
        category: bottle.category,
        openingMessage: bottle.content.slice(0, 1000),
        sharedConfessionA: bottle.sharedConfession || '',
        status: 'active',
        decisionA: 'pending',
        decisionB: 'pending',
        round: 1,
        closedBy: '',
        startedAt: serverTimestamp(),
        revealOpensAt,
        endsAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(bottleRef, {
        recipientId: user.uid,
        status: 'accepted',
        encounterId: encounterRef.id,
        updatedAt: serverTimestamp(),
      });

      tx.update(queueRef, {
        status: 'taken',
        updatedAt: serverTimestamp(),
      });

      tx.update(userRef, {
        status: 'active_encounter',
        activeEncounterId: encounterRef.id,
        activeEncounterIds: nextIds,
        updatedAt: serverTimestamp(),
      });

      const notifRef = doc(collection(db, 'notifications'));
      tx.set(notifRef, {
        userId: bottle.senderId,
        type: 'bottle_accepted',
        title: 'Votre bouteille a trouvé un écho',
        body: "Une rencontre anonyme de 7 jours vient de s'ouvrir.",
        relatedId: encounterRef.id,
        read: false,
        createdAt: serverTimestamp(),
      });
    });

    return encounterRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'encounters');
  }
}

export function getLocallyDeclinedBottleIds(uid: string): Set<string> {
  if (!uid || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`destina_declined_bottles_${uid}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => typeof id === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function addLocallyDeclinedBottleId(uid: string, bottleId: string): void {
  if (!uid || !bottleId || typeof window === 'undefined') return;
  try {
    const set = getLocallyDeclinedBottleIds(uid);
    set.add(bottleId);
    window.localStorage.setItem(
      `destina_declined_bottles_${uid}`,
      JSON.stringify(Array.from(set).slice(-150))
    );
  } catch {
    // ignore storage errors
  }
}

export async function declineBottle(user: DestinaUser, bottle: IncomingBottle): Promise<void> {
  addLocallyDeclinedBottleId(user.uid, bottle.bottleId);
  try {
    // Store declined bottles privately per user instead of leaking UIDs inside bottle_queue.declinedBy
    await setDoc(doc(db, 'users', user.uid, 'declined_bottles', bottle.bottleId), {
      bottleId: bottle.bottleId,
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/declined_bottles/${bottle.bottleId}`);
  }
}

// --- Encounters & Chat ---
export function parseEncounterDoc(id: string, d: Record<string, any>): EncounterRecord {
  const round = typeof d.round === 'number' && d.round >= 1 ? d.round : 1;
  const fallbackNow = Date.now();
  const createdMs = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : typeof d.createdAt === 'number' ? d.createdAt : 0;
  const rawStartedMs =
    d.startedAt instanceof Timestamp
      ? d.startedAt.toMillis()
      : typeof d.startedAt === 'number'
      ? d.startedAt
      : 0;
  const rawEndsMs =
    d.endsAt instanceof Timestamp
      ? d.endsAt.toMillis()
      : typeof d.endsAt === 'number'
      ? d.endsAt
      : 0;
  const rawRevealMs =
    d.revealOpensAt instanceof Timestamp
      ? d.revealOpensAt.toMillis()
      : typeof d.revealOpensAt === 'number'
      ? d.revealOpensAt
      : 0;

  const startedAtMs =
    rawStartedMs > 0
      ? rawStartedMs
      : createdMs > 0
      ? createdMs
      : rawEndsMs > 0
      ? rawEndsMs - HOURS_168_MS
      : fallbackNow;

  const minCycleEndsMs = round > 1 && rawEndsMs > 0 ? rawEndsMs : startedAtMs + HOURS_168_MS;
  const endsAtMs = Math.max(rawEndsMs, minCycleEndsMs);
  const cycleStartMs =
    round > 1 ? Math.max(startedAtMs, endsAtMs - HOURS_168_MS) : startedAtMs;
  const minRevealMs = cycleStartMs + HOURS_144_MS;
  const revealOpensAtMs = Math.max(rawRevealMs, minRevealMs);

  return {
    id,
    bottleId: d.bottleId,
    participantA: d.participantA,
    participantB: d.participantB,
    participants: d.participants || [],
    senderGender: d.senderGender,
    recipientGender: d.recipientGender,
    category: d.category,
    openingMessage: d.openingMessage,
    sharedConfessionA: d.sharedConfessionA || '',
    status: d.status,
    decisionA: d.decisionA || 'pending',
    decisionB: d.decisionB || 'pending',
    round,
    closedBy: d.closedBy || '',
    startedAtMs,
    revealOpensAtMs,
    endsAtMs,
  };
}

export function parseMessageDoc(id: string, d: Record<string, any>): ChatMessage {
  return {
    id,
    encounterId: d.encounterId,
    senderId: d.senderId,
    text: d.text,
    wasFiltered: Boolean(d.wasFiltered),
    isEdited: Boolean(d.isEdited),
    editedAtMs: d.editedAt ? toMs(d.editedAt) : undefined,
    readByRecipient: Boolean(d.readByRecipient),
    readAtMs: d.readAt ? toMs(d.readAt) : undefined,
    createdAtMs: toMs(d.createdAt),
  };
}

export async function markMessageAsRead(encounterId: string, messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'encounters', encounterId, 'messages', messageId), {
      readByRecipient: true,
      readAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking read receipt update
  }
}

export function getHiddenMessageIds(uid: string, encounterId: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`destina_hidden_msgs_${uid}_${encounterId}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export function hideMessageLocally(uid: string, encounterId: string, messageId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const set = getHiddenMessageIds(uid, encounterId);
    set.add(messageId);
    window.localStorage.setItem(
      `destina_hidden_msgs_${uid}_${encounterId}`,
      JSON.stringify(Array.from(set).slice(-200))
    );
  } catch {
    // ignore storage errors
  }
}

export function parseNotificationDoc(id: string, d: Record<string, any>): DestinaNotification {
  return {
    id,
    userId: d.userId,
    type: d.type,
    title: d.title,
    body: d.body,
    read: Boolean(d.read),
    createdAtMs: toMs(d.createdAt),
  };
}

const lastChatNotifAt: Record<string, number> = {};

export async function sendEncounterMessage(
  encounterId: string,
  senderId: string,
  rawText: string,
  recipientId?: string,
  filterOptions?: ContactFilterOptions
): Promise<ContactFilterResult> {
  const rawClean = rawText.trim().slice(0, 1200);
  if (!rawClean) {
    return { sanitizedText: '', wasFiltered: false, reasons: [], warningMessage: null };
  }
  checkRateLimit(`chat_${senderId}`, {
    max: 20,
    windowMs: 60_000,
    cooldownMessage: 'Envoi trop rapide. Patientez quelques secondes.',
  });
  checkDuplicateText(`chat_${senderId}_${encounterId}`, rawClean);
  const mod = moderateText(rawClean);
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const filterRes = await runServerContactFilter(rawClean, filterOptions);
  const cleanText = filterRes.sanitizedText.trim().slice(0, 1200);
  if (!cleanText) return filterRes;

  try {
    await addDoc(collection(db, 'encounters', encounterId, 'messages'), {
      encounterId,
      senderId,
      text: cleanText,
      wasFiltered: filterRes.wasFiltered,
      createdAt: serverTimestamp(),
    });

    // Notify the other participant so missed messages show up immediately upon return (throttled per encounter)
    if (recipientId && recipientId !== senderId && !recipientId.startsWith('demo_')) {
      const now = Date.now();
      const prev = lastChatNotifAt[encounterId] || 0;
      if (now - prev >= 45_000) {
        lastChatNotifAt[encounterId] = now;
        const preview = cleanText.length > 90 ? `${cleanText.slice(0, 87)}…` : cleanText;
        addDoc(collection(db, 'notifications'), {
          userId: recipientId,
          type: 'new_message',
          title: `Nouveau message · ${getAnonymousTag(senderId)}`,
          body: preview || 'Vous avez reçu un nouveau message dans votre conversation.',
          relatedId: encounterId,
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {
          // Non-blocking notification write
        });
      }
    }

    return filterRes;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `encounters/${encounterId}/messages`);
  }
}

export async function updateEncounterMessage(
  encounterId: string,
  messageId: string,
  rawText: string,
  filterOptions?: ContactFilterOptions
): Promise<ContactFilterResult> {
  const rawClean = rawText.trim().slice(0, 1200);
  if (!rawClean) {
    throw new Error('Le message modifié ne peut pas être vide.');
  }
  const mod = moderateText(rawClean);
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const filterRes = await runServerContactFilter(rawClean, filterOptions);
  const cleanText = filterRes.sanitizedText.trim().slice(0, 1200);
  if (!cleanText) {
    throw new Error('Le message modifié ne peut pas être vide.');
  }

  try {
    await updateDoc(doc(db, 'encounters', encounterId, 'messages', messageId), {
      text: cleanText,
      wasFiltered: filterRes.wasFiltered,
      isEdited: true,
      editedAt: serverTimestamp(),
    });
    return filterRes;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `encounters/${encounterId}/messages/${messageId}`
    );
  }
}

export async function deleteEncounterMessage(
  encounterId: string,
  messageId: string,
  deleteForEveryone: boolean
): Promise<void> {
  if (deleteForEveryone) {
    try {
      await deleteDoc(doc(db, 'encounters', encounterId, 'messages', messageId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `encounters/${encounterId}/messages/${messageId}`
      );
    }
  }
}

export async function setEncounterTypingStatus(
  encounterId: string,
  uid: string,
  isTyping: boolean
): Promise<void> {
  if (!encounterId || !uid || encounterId.startsWith('demo_')) return;
  try {
    await setDoc(doc(db, 'encounters', encounterId, 'typing', uid), {
      encounterId,
      userId: uid,
      isTyping,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking ephemeral typing indicator
  }
}

export async function getMyDecision(
  encounterId: string,
  uid: string,
  currentRound = 1
): Promise<RevelationDecision> {
  try {
    const snap = await getDoc(doc(db, 'encounters', encounterId, 'decisions', uid));
    if (!snap.exists()) return 'pending';
    const d = snap.data();
    const docRound = typeof d.round === 'number' ? d.round : 1;
    if (docRound !== currentRound) return 'pending';
    return (d.decision as RevelationDecision) || 'pending';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `encounters/${encounterId}/decisions/${uid}`);
  }
}

function isRuleRejectionError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error || '').toLowerCase();
  return (
    code === 'permission-denied' ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

export async function submitRevelationDecision(params: {
  encounter: EncounterRecord;
  uid: string;
  decision: 'accept' | 'continue_anonymous' | 'decline';
  serverNowMs?: number;
}): Promise<'pending' | 'revealed' | 'continued' | 'closed'> {
  const { encounter, uid, decision, serverNowMs } = params;
  const currentRound = encounter.round || 1;
  const encRef = doc(db, 'encounters', encounter.id);
  const myDecRef = doc(db, 'encounters', encounter.id, 'decisions', uid);
  const userRef = doc(db, 'users', uid);

  const computeRemainingIds = (userData: Record<string, unknown>): string[] => {
    const prevIds: string[] = Array.isArray(userData.activeEncounterIds)
      ? userData.activeEncounterIds.filter(
          (id: unknown): id is string => typeof id === 'string' && id.length > 0
        )
      : typeof userData.activeEncounterId === 'string' && userData.activeEncounterId
      ? [userData.activeEncounterId]
      : [];
    return prevIds.filter((id) => id !== encounter.id);
  };

  try {
    // Decline closes immediately without ever reading the other participant's confidential decision
    if (decision === 'decline') {
      await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        const userData = (userSnap.exists() ? userSnap.data() : {}) as Record<string, unknown>;
        const remainingIds = computeRemainingIds(userData);

        tx.set(myDecRef, {
          encounterId: encounter.id,
          userId: uid,
          decision: 'decline',
          round: currentRound,
          updatedAt: serverTimestamp(),
        });
        tx.update(encRef, {
          status: 'closed',
          closedBy: uid,
          updatedAt: serverTimestamp(),
        });
        tx.update(userRef, {
          status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
          activeEncounterId: remainingIds[0] || '',
          activeEncounterIds: remainingIds,
          updatedAt: serverTimestamp(),
        });
        const exclId = makeExclusionId(encounter.participantA, encounter.participantB);
        tx.set(doc(db, 'encounter_exclusions', exclId), {
          userA: [encounter.participantA, encounter.participantB].sort()[0],
          userB: [encounter.participantA, encounter.participantB].sort()[1],
          participants: [encounter.participantA, encounter.participantB],
          reason: 'no_mutual_revelation',
          createdAt: serverTimestamp(),
        });
      });
      return 'closed';
    }

    // Step 1: Save MY confidential decision (allowed strictly for isOwner(userId))
    await setDoc(myDecRef, {
      encounterId: encounter.id,
      userId: uid,
      decision,
      round: currentRound,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `encounters/${encounter.id}/decisions/${uid}`);
  }

  // Step 2: Attempt mutual finalization atomically. Firestore rules check getAfter()
  // on both confidential decision documents server-side, without exposing the partner's choice to the client.
  if (decision === 'accept') {
    try {
      let revealOutcome: 'revealed' | 'continued' | 'closed' | 'try_continue' = 'try_continue';
      await runTransaction(db, async (tx) => {
        const [encSnap, userSnap] = await Promise.all([tx.get(encRef), tx.get(userRef)]);
        if (!encSnap.exists()) return;
        const encData = encSnap.data();
        if (encData.status === 'revealed') {
          revealOutcome = 'revealed';
          return;
        }
        if (encData.status === 'closed' || encData.status === 'expired') {
          revealOutcome = 'closed';
          return;
        }
        if ((typeof encData.round === 'number' ? encData.round : 1) > currentRound) {
          revealOutcome = 'continued';
          return;
        }

        const userData = (userSnap.exists() ? userSnap.data() : {}) as Record<string, unknown>;
        const remainingIds = computeRemainingIds(userData);

        tx.update(encRef, {
          decisionA: 'accept',
          decisionB: 'accept',
          status: 'revealed',
          updatedAt: serverTimestamp(),
        });
        tx.update(userRef, {
          status: remainingIds.length > 0 ? 'active_encounter' : 'available',
          activeEncounterId: remainingIds[0] || '',
          activeEncounterIds: remainingIds,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'revealed_encounters', encounter.id), {
          encounterId: encounter.id,
          participantA: encounter.participantA,
          participantB: encounter.participantB,
          participants: encounter.participants,
          firstNameA: '',
          firstNameB: '',
          sharedInfoA: '',
          sharedInfoB: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        revealOutcome = 'revealed';
      });
      if (revealOutcome !== 'try_continue') return revealOutcome;
    } catch (error) {
      if (!isRuleRejectionError(error)) {
        // Decision is already saved; stay safely in waiting state on transient conflict/network hiccup
        return 'pending';
      }
    }
  }

  try {
    let contOutcome: 'pending' | 'revealed' | 'continued' | 'closed' = 'pending';
    await runTransaction(db, async (tx) => {
      const encSnap = await tx.get(encRef);
      if (!encSnap.exists()) return;
      const encData = encSnap.data();
      if (encData.status === 'revealed') {
        contOutcome = 'revealed';
        return;
      }
      if (encData.status === 'closed' || encData.status === 'expired') {
        contOutcome = 'closed';
        return;
      }
      if ((typeof encData.round === 'number' ? encData.round : 1) > currentRound) {
        contOutcome = 'continued';
        return;
      }

      const baseNow = Math.max(serverNowMs || Date.now(), Date.now());
      const nextRevealMs = Math.max(
        baseNow + HOURS_144_MS,
        (encounter.revealOpensAtMs || 0) + 60_000
      );
      const nextEndsMs = Math.max(baseNow + HOURS_168_MS, (encounter.endsAtMs || 0) + 60_000);
      tx.update(encRef, {
        decisionA: 'pending',
        decisionB: 'pending',
        round: currentRound + 1,
        revealOpensAt: Timestamp.fromMillis(nextRevealMs),
        endsAt: Timestamp.fromMillis(nextEndsMs),
        updatedAt: serverTimestamp(),
      });
      contOutcome = 'continued';
    });
    return contOutcome;
  } catch {
    // Either the partner has not decided yet (rule rejection) or transient conflict — my choice is safely saved
    return 'pending';
  }
}

export async function leaveEncounterEarly(
  encounter: EncounterRecord,
  uid: string,
  isExpired = false
): Promise<void> {
  const exclId = makeExclusionId(encounter.participantA, encounter.participantB);
  const [userA, userB] = [encounter.participantA, encounter.participantB].sort();
  const userRef = doc(db, 'users', uid);
  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      const userData = userSnap.exists() ? userSnap.data() : {};
      const prevIds: string[] = Array.isArray(userData.activeEncounterIds)
        ? userData.activeEncounterIds.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
        : userData.activeEncounterId
        ? [userData.activeEncounterId]
        : [];
      const remainingIds = prevIds.filter((id) => id !== encounter.id);

      tx.update(doc(db, 'encounters', encounter.id), {
        status: isExpired ? 'expired' : 'closed',
        closedBy: uid,
        updatedAt: serverTimestamp(),
      });
      tx.update(userRef, {
        status: remainingIds.length > 0 ? 'active_encounter' : 'ended_encounter',
        activeEncounterId: remainingIds[0] || '',
        activeEncounterIds: remainingIds,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'encounter_exclusions', exclId), {
        userA,
        userB,
        participants: [userA, userB],
        reason: isExpired ? 'expired_7d' : 'early_leave',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `encounters/${encounter.id}`);
  }
}

export async function getOrRestoreEncounterForBottle(
  bottle: BottleRecord,
  currentUid: string
): Promise<EncounterRecord | null> {
  const encId = bottle.encounterId || bottle.id;
  try {
    const encRef = doc(db, 'encounters', encId);
    const snap = await getDoc(encRef);
    if (snap.exists()) {
      const data = snap.data();
      const userA = data.participantA || bottle.senderId;
      const userB = data.participantB || bottle.recipientId || currentUid;
      const parts: string[] = Array.isArray(data.participants) && data.participants.length > 0
        ? data.participants
        : [userA, userB];

      if (!Array.isArray(data.participants) || data.participants.length < 2 || !data.participants.includes(currentUid)) {
        try {
          await updateDoc(encRef, {
            participants: [userA, userB],
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking healing
        }
      }
      return parseEncounterDoc(snap.id, {
        ...data,
        participants: parts,
      });
    }

    // Encounter doc missing in Firestore: rebuild it from the accepted bottle
    if (bottle.status === 'accepted') {
      const userA = bottle.senderId;
      const userB = bottle.recipientId || currentUid;
      if (!userA || !userB || userA === userB) return null;

      const startedMs = bottle.createdAtMs || Date.now();
      const startedAt = Timestamp.fromMillis(startedMs);
      const revealOpensAt = Timestamp.fromMillis(startedMs + HOURS_144_MS);
      const endsAt = Timestamp.fromMillis(startedMs + HOURS_168_MS);

      const restoredPayload = {
        bottleId: bottle.id,
        participantA: userA,
        participantB: userB,
        participants: [userA, userB],
        senderGender: bottle.senderGender,
        category: bottle.category,
        openingMessage: bottle.content,
        sharedConfessionA: bottle.shareConfession ? (bottle.confession || '') : '',
        status: 'active',
        decisionA: 'pending',
        decisionB: 'pending',
        round: 1,
        closedBy: '',
        startedAt,
        revealOpensAt,
        endsAt,
        createdAt: startedAt,
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(encRef, restoredPayload);
        if (bottle.encounterId !== encId) {
          await updateDoc(doc(db, 'bottles', bottle.id), {
            encounterId: encId,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Non-blocking encounter restore write error:', err);
      }

      return parseEncounterDoc(encId, restoredPayload);
    }
  } catch (err) {
    console.error('Failed to get or restore encounter for bottle:', err);
  }
  return null;
}

export async function getRevealedEncounter(encounterId: string): Promise<RevealedEncounter | null> {
  try {
    const snap = await getDoc(doc(db, 'revealed_encounters', encounterId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      encounterId: d.encounterId,
      participantA: d.participantA,
      participantB: d.participantB,
      participants: d.participants || [],
      firstNameA: d.firstNameA || '',
      firstNameB: d.firstNameB || '',
      sharedInfoA: d.sharedInfoA || '',
      sharedInfoB: d.sharedInfoB || '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `revealed_encounters/${encounterId}`);
  }
}

export async function fetchMyRevealedEncounters(uid: string): Promise<Record<string, RevealedEncounter>> {
  try {
    const q = query(
      collection(db, 'revealed_encounters'),
      where('participants', 'array-contains', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const map: Record<string, RevealedEncounter> = {};
    snap.docs.forEach((s) => {
      const d = s.data();
      map[s.id] = {
        encounterId: d.encounterId || s.id,
        participantA: d.participantA,
        participantB: d.participantB,
        participants: d.participants || [],
        firstNameA: d.firstNameA || '',
        firstNameB: d.firstNameB || '',
        sharedInfoA: d.sharedInfoA || '',
        sharedInfoB: d.sharedInfoB || '',
      };
    });
    return map;
  } catch {
    return {};
  }
}

export async function fetchMyExclusionIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, 'encounter_exclusions'),
      where('participants', 'array-contains', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const set = new Set<string>();
    snap.docs.forEach((s) => {
      const parts = (s.data().participants as string[]) || [];
      parts.forEach((p) => {
        if (p !== uid) set.add(p);
      });
    });
    return set;
  } catch {
    return new Set<string>();
  }
}

export async function saveRevealedProfileShare(
  revealed: RevealedEncounter,
  uid: string,
  firstName: string,
  sharedInfo: string
): Promise<void> {
  const isA = revealed.participantA === uid;
  const payload = isA
    ? { firstNameA: firstName.trim().slice(0, 60), sharedInfoA: sharedInfo.trim().slice(0, 500) }
    : { firstNameB: firstName.trim().slice(0, 60), sharedInfoB: sharedInfo.trim().slice(0, 500) };
  try {
    await updateDoc(doc(db, 'revealed_encounters', revealed.encounterId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `revealed_encounters/${revealed.encounterId}`);
  }
}

// --- Community Wall ---
export async function fetchCommunityPosts(): Promise<CommunityPost[]> {
  try {
    const q = query(
      collection(db, 'community_posts'),
      where('reactionCount', '>=', 0),
      orderBy('reactionCount', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          authorId: d.authorId,
          authorPseudo: typeof d.authorPseudo === 'string' && d.authorPseudo ? d.authorPseudo : undefined,
          category: d.category,
          content: d.content,
          reactionCount: d.reactionCount || 0,
          reactionCounts: d.reactionCounts || {},
          commentCount: d.commentCount || 0,
          viewCount: typeof d.viewCount === 'number' ? d.viewCount : 0,
          wallpaperId: typeof d.wallpaperId === 'string' && d.wallpaperId ? d.wallpaperId : 'solid-midnight',
          createdAtMs: toMs(d.createdAt),
        } as CommunityPost;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'community_posts');
  }
}

export async function createCommunityPost(
  authorId: string,
  category: CommunityCategory,
  content: string,
  wallpaperId = 'solid-midnight',
  authorPseudo = ''
): Promise<{ id: string; wasFiltered: boolean; warningMessage: string | null }> {
  const rawClean = content.trim().slice(0, 1200);
  checkRateLimit(`post_${authorId}`, {
    max: 5,
    windowMs: 60_000,
    cooldownMessage: 'Veuillez patienter avant de publier un autre message.',
  });
  checkDuplicateText(`post_${authorId}`, rawClean);
  const mod = moderateText(rawClean);
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const contactRes = filterContactInfo(mod.sanitizedText, { maskNames: true });
  const finalContent = contactRes.sanitizedText.trim().slice(0, 1200);
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    const ref = await addDoc(collection(db, 'community_posts'), {
      authorId,
      authorPseudo: cleanPseudo,
      category,
      content: finalContent,
      wallpaperId: wallpaperId.slice(0, 60),
      reactionCount: 0,
      reactionCounts: {},
      commentCount: 0,
      viewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: ref.id,
      wasFiltered: mod.wasFiltered || contactRes.wasFiltered,
      warningMessage: contactRes.warningMessage || mod.warningMessage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'community_posts');
  }
}

export async function fetchMyCommunityViewIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, 'community_views'),
      where('userId', '==', uid),
      limit(200)
    );
    const snap = await getDocs(q);
    const ids = new Set<string>();
    snap.docs.forEach((s) => {
      const d = s.data();
      if (typeof d.postId === 'string' && d.postId) {
        ids.add(d.postId);
      }
    });
    return ids;
  } catch {
    return new Set<string>();
  }
}

export async function recordCommunityPostView(
  post: CommunityPost,
  userId: string
): Promise<boolean> {
  if (!userId || post.authorId === userId || post.isDemo) {
    return false;
  }
  const viewRef = doc(db, 'community_views', `${post.id}_${userId}`);
  const postRef = doc(db, 'community_posts', post.id);
  try {
    return await runTransaction(db, async (tx) => {
      const viewSnap = await tx.get(viewRef);
      if (viewSnap.exists()) {
        return false;
      }
      tx.set(viewRef, {
        postId: post.id,
        userId,
        createdAt: serverTimestamp(),
      });
      tx.update(postRef, {
        viewCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch {
    // Non-blocking: never disrupt reading the wall if a view transaction fails
    return false;
  }
}

export async function updateCommunityPost(
  postId: string,
  category: CommunityCategory,
  content: string,
  wallpaperId = 'solid-midnight',
  authorPseudo = ''
): Promise<{ sanitizedText: string; wasFiltered: boolean; warningMessage: string | null }> {
  const mod = moderateText(content.trim().slice(0, 1200));
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const contactRes = filterContactInfo(mod.sanitizedText, { maskNames: true });
  const finalContent = contactRes.sanitizedText.trim().slice(0, 1200);
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    await updateDoc(doc(db, 'community_posts', postId), {
      authorPseudo: cleanPseudo,
      category,
      content: finalContent,
      wallpaperId: wallpaperId.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
    return {
      sanitizedText: finalContent,
      wasFiltered: mod.wasFiltered || contactRes.wasFiltered,
      warningMessage: contactRes.warningMessage || mod.warningMessage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `community_posts/${postId}`);
  }
}

export async function fetchMyCommunityReactions(
  uid: string
): Promise<Record<string, CommunityReactionType>> {
  try {
    const q = query(
      collection(db, 'community_reactions'),
      where('userId', '==', uid),
      limit(150)
    );
    const snap = await getDocs(q);
    const map: Record<string, CommunityReactionType> = {};
    snap.docs.forEach((s) => {
      const d = s.data();
      if (d.postId && d.type) {
        map[d.postId as string] = d.type as CommunityReactionType;
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'community_reactions');
  }
}

export async function reactCommunityPost(
  post: CommunityPost,
  userId: string,
  nextType: CommunityReactionType | null,
  prevType: CommunityReactionType | null
): Promise<void> {
  const postRef = doc(db, 'community_posts', post.id);
  const reactionRef = doc(db, 'community_reactions', `${post.id}_${userId}`);
  const nextCounts: Partial<Record<CommunityReactionType, number>> = {
    ...(post.reactionCounts || {}),
  };

  let nextTotal = post.reactionCount || 0;
  if (prevType) {
    const prevVal = Math.max(0, (nextCounts[prevType] || 0) - 1);
    if (prevVal > 0) nextCounts[prevType] = prevVal;
    else delete nextCounts[prevType];
    nextTotal = Math.max(0, nextTotal - 1);
  }
  if (nextType) {
    nextCounts[nextType] = (nextCounts[nextType] || 0) + 1;
    nextTotal += 1;
  }

  try {
    const batch = writeBatch(db);
    if (!nextType) {
      batch.delete(reactionRef);
    } else if (!prevType) {
      batch.set(reactionRef, {
        postId: post.id,
        userId,
        type: nextType,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(reactionRef, {
        type: nextType,
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(postRef, {
      reactionCount: nextTotal,
      reactionCounts: nextCounts,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `community_posts/${post.id}`);
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'community_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `community_posts/${postId}`);
  }
}

export async function deleteCommunityComment(commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'community_comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `community_comments/${commentId}`);
  }
}

export async function fetchCommunityComments(postId: string): Promise<CommunityComment[]> {
  try {
    const q = query(
      collection(db, 'community_comments'),
      where('postId', '==', postId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          postId: d.postId,
          authorId: d.authorId,
          authorPseudo: typeof d.authorPseudo === 'string' && d.authorPseudo ? d.authorPseudo : undefined,
          parentCommentId: typeof d.parentCommentId === 'string' && d.parentCommentId ? d.parentCommentId : undefined,
          replyToAuthor: typeof d.replyToAuthor === 'string' && d.replyToAuthor ? d.replyToAuthor : undefined,
          replyToSnippet: typeof d.replyToSnippet === 'string' && d.replyToSnippet ? d.replyToSnippet : undefined,
          content: d.content,
          createdAtMs: toMs(d.createdAt),
        } as CommunityComment;
      })
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'community_comments');
  }
}

export async function addCommunityComment(
  postId: string,
  authorId: string,
  content: string,
  authorPseudo = '',
  replyTo?: { parentCommentId: string; replyToAuthor: string; replyToSnippet: string }
): Promise<{ id: string; sanitizedText: string; wasFiltered: boolean; warningMessage: string | null }> {
  const rawClean = content.trim().slice(0, 500);
  checkRateLimit(`comm_c_${authorId}`, {
    max: 12,
    windowMs: 60_000,
    cooldownMessage: 'Veuillez patienter avant de commenter à nouveau.',
  });
  checkDuplicateText(`comm_c_${authorId}_${postId}`, rawClean);
  const mod = moderateText(rawClean);
  if (mod.isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const contactRes = filterContactInfo(mod.sanitizedText, { maskNames: true });
  const finalContent = contactRes.sanitizedText.trim().slice(0, 500);
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    const batch = writeBatch(db);
    const cRef = doc(collection(db, 'community_comments'));
    const payload: Record<string, any> = {
      postId,
      authorId,
      authorPseudo: cleanPseudo,
      content: finalContent,
      createdAt: serverTimestamp(),
    };
    if (replyTo?.parentCommentId) {
      payload.parentCommentId = replyTo.parentCommentId.slice(0, 128);
      payload.replyToAuthor = replyTo.replyToAuthor.slice(0, 60);
      payload.replyToSnippet = replyTo.replyToSnippet.slice(0, 120);
    }
    batch.set(cRef, payload);
    batch.update(doc(db, 'community_posts', postId), {
      commentCount: increment(1),
      lastCommentId: cRef.id,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      id: cRef.id,
      sanitizedText: finalContent,
      wasFiltered: mod.wasFiltered || contactRes.wasFiltered,
      warningMessage: contactRes.warningMessage || mod.warningMessage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'community_comments');
  }
}

// --- Prayer Wall ---
export async function fetchPrayerRequests(): Promise<PrayerRequest[]> {
  try {
    const q = query(
      collection(db, 'prayer_requests'),
      where('prayerCount', '>=', 0),
      orderBy('prayerCount', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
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
          createdAtMs: toMs(d.createdAt),
        } as PrayerRequest;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'prayer_requests');
  }
}

export async function createPrayerRequest(params: {
  authorId: string;
  firstName: string;
  title: string;
  content: string;
  category: PrayerCategory;
  isAnonymous: boolean;
}): Promise<string> {
  const rawTitle = params.title.trim().slice(0, 120);
  const rawContent = params.content.trim().slice(0, 1000);
  checkRateLimit(`prayer_${params.authorId}`, {
    max: 5,
    windowMs: 60_000,
    cooldownMessage: 'Veuillez patienter avant de déposer une autre demande de prière.',
  });
  checkDuplicateText(`prayer_${params.authorId}`, rawContent);
  if (rawTitle && moderateText(rawTitle).isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  if (moderateText(rawContent).isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const filteredTitle = filterContactInfo(rawTitle, {
    blockedNames: params.isAnonymous && params.firstName ? [params.firstName] : [],
    maskNames: params.isAnonymous,
  }).sanitizedText.trim().slice(0, 120);
  const filteredContent = filterContactInfo(rawContent, {
    blockedNames: params.isAnonymous && params.firstName ? [params.firstName] : [],
    maskNames: params.isAnonymous,
  }).sanitizedText.trim().slice(0, 1000);
  try {
    const reqRef = doc(collection(db, 'prayer_requests'));
    if (params.isAnonymous) {
      // Generate a random non-correlatable authorId for anonymous prayers and keep real owner strictly private
      const bytes = new Uint8Array(12);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
      }
      const randHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      const anonAuthorId = `anon_${randHex}`;
      const batch = writeBatch(db);
      batch.set(doc(db, 'prayer_request_owners', reqRef.id), {
        requestId: reqRef.id,
        ownerId: params.authorId,
        createdAt: serverTimestamp(),
      });
      batch.set(reqRef, {
        authorId: anonAuthorId,
        title: filteredTitle,
        content: filteredContent,
        category: params.category,
        isAnonymous: true,
        displayName: 'Anonymat',
        status: 'demande',
        prayerCount: 0,
        commentCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return reqRef.id;
    }

    await setDoc(reqRef, {
      authorId: params.authorId,
      title: filteredTitle,
      content: filteredContent,
      category: params.category,
      isAnonymous: false,
      displayName: params.firstName.trim().slice(0, 60),
      status: 'demande',
      prayerCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reqRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'prayer_requests');
  }
}

export async function fetchMyPrayerRequestIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(collection(db, 'prayer_request_owners'), where('ownerId', '==', uid), limit(150));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => (d.data().requestId as string) || d.id));
  } catch {
    return new Set();
  }
}

export async function fetchMyPrayerReactionIds(uid: string): Promise<Set<string>> {
  try {
    const q = query(collection(db, 'prayer_reactions'), where('userId', '==', uid), limit(150));
    const snap = await getDocs(q);
    return new Set(snap.docs.map((d) => d.data().requestId as string));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'prayer_reactions');
  }
}

export async function togglePrayForRequest(
  requestId: string,
  userId: string,
  authorId: string
): Promise<boolean> {
  const reactionId = `${requestId}_${userId}`;
  const reactionRef = doc(db, 'prayer_reactions', reactionId);
  const requestRef = doc(db, 'prayer_requests', requestId);

  try {
    let added = false;
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(reactionRef);
      if (existing.exists()) return;
      tx.set(reactionRef, {
        requestId,
        userId,
        createdAt: serverTimestamp(),
      });
      tx.update(requestRef, {
        prayerCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      if (authorId && authorId !== userId && !authorId.startsWith('demo_') && !authorId.startsWith('anon_')) {
        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          userId: authorId,
          type: 'prayer_received',
          title: 'Quelqu’un prie pour toi',
          body: "Un membre de DESTINA s'est uni en prière pour ta demande.",
          relatedId: requestId,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
      added = true;
    });
    return added;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `prayer_reactions/${reactionId}`);
  }
}

export async function updatePrayerStatus(requestId: string, status: PrayerStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'prayer_requests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prayer_requests/${requestId}`);
  }
}

export async function updatePrayerRequest(
  requestId: string,
  params: {
    firstName: string;
    title: string;
    content: string;
    category: PrayerCategory;
    isAnonymous: boolean;
  }
): Promise<void> {
  const rawTitle = params.title.trim().slice(0, 120);
  const rawContent = params.content.trim().slice(0, 1000);
  if (rawTitle && moderateText(rawTitle).isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  if (moderateText(rawContent).isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const filteredTitle = filterContactInfo(rawTitle, {
    blockedNames: params.isAnonymous && params.firstName ? [params.firstName] : [],
    maskNames: params.isAnonymous,
  }).sanitizedText.trim().slice(0, 120);
  const filteredContent = filterContactInfo(rawContent, {
    blockedNames: params.isAnonymous && params.firstName ? [params.firstName] : [],
    maskNames: params.isAnonymous,
  }).sanitizedText.trim().slice(0, 1000);
  try {
    await updateDoc(doc(db, 'prayer_requests', requestId), {
      title: filteredTitle,
      content: filteredContent,
      category: params.category,
      isAnonymous: params.isAnonymous,
      displayName: params.isAnonymous ? 'Anonymat' : params.firstName.trim().slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prayer_requests/${requestId}`);
  }
}

export async function deletePrayerComment(commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'prayer_comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `prayer_comments/${commentId}`);
  }
}

export async function fetchPrayerComments(requestId: string): Promise<PrayerComment[]> {
  try {
    const q = query(
      collection(db, 'prayer_comments'),
      where('requestId', '==', requestId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          requestId: d.requestId,
          authorId: d.authorId,
          authorPseudo: typeof d.authorPseudo === 'string' && d.authorPseudo ? d.authorPseudo : undefined,
          parentCommentId: typeof d.parentCommentId === 'string' && d.parentCommentId ? d.parentCommentId : undefined,
          replyToAuthor: typeof d.replyToAuthor === 'string' && d.replyToAuthor ? d.replyToAuthor : undefined,
          replyToSnippet: typeof d.replyToSnippet === 'string' && d.replyToSnippet ? d.replyToSnippet : undefined,
          content: d.content,
          createdAtMs: toMs(d.createdAt),
        } as PrayerComment;
      })
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'prayer_comments');
  }
}

export async function addPrayerComment(
  requestId: string,
  authorId: string,
  content: string,
  replyTo?: { parentCommentId: string; replyToAuthor: string; replyToSnippet: string },
  authorPseudo = ''
): Promise<string> {
  const rawClean = content.trim().slice(0, 500);
  checkRateLimit(`prayer_c_${authorId}`, {
    max: 12,
    windowMs: 60_000,
    cooldownMessage: 'Veuillez patienter avant de commenter à nouveau.',
  });
  checkDuplicateText(`prayer_c_${authorId}_${requestId}`, rawClean);
  if (moderateText(rawClean).isBlocked) {
    throw new Error(BLOCKED_COMMUNITY_MESSAGE);
  }
  const filteredContent = filterContactInfo(rawClean, {
    maskNames: true,
  }).sanitizedText.trim().slice(0, 500);
  try {
    const batch = writeBatch(db);
    const cRef = doc(collection(db, 'prayer_comments'));
    const payload: Record<string, any> = {
      requestId,
      authorId,
      content: filteredContent,
      createdAt: serverTimestamp(),
    };
    if (authorPseudo.trim()) {
      payload.authorPseudo = authorPseudo.trim().slice(0, 60);
    }
    if (replyTo?.parentCommentId) {
      payload.parentCommentId = replyTo.parentCommentId.slice(0, 128);
      payload.replyToAuthor = replyTo.replyToAuthor.slice(0, 60);
      payload.replyToSnippet = replyTo.replyToSnippet.slice(0, 120);
    }
    batch.set(cRef, payload);
    batch.update(doc(db, 'prayer_requests', requestId), {
      commentCount: increment(1),
      lastCommentId: cRef.id,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return cRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'prayer_comments');
  }
}

// --- Safety, Reports, Blocks, Notifications ---
export async function submitReport(params: {
  reporterId: string;
  targetType: ReportRecord['targetType'];
  targetId: string;
  reason: string;
  details: string;
}): Promise<void> {
  checkRateLimit(`report_${params.reporterId}`, {
    max: 5,
    windowMs: 10 * 60_000,
    cooldownMessage: 'Vous avez envoyé plusieurs signalements récemment. Merci de patienter un instant.',
  });
  try {
    await addDoc(collection(db, 'reports'), {
      reporterId: params.reporterId,
      targetType: params.targetType,
      targetId: params.targetId.slice(0, 128),
      reason: params.reason.trim().slice(0, 120),
      details: params.details.trim().slice(0, 500),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reports');
  }
}

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  const blockId = `${blockerId}_${blockedId}`;
  try {
    await setDoc(doc(db, 'blocked_users', blockId), {
      blockerId,
      blockedId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `blocked_users/${blockId}`);
  }
}

export async function fetchBlockedUsers(uid: string): Promise<string[]> {
  try {
    const q = query(collection(db, 'blocked_users'), where('blockerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().blockedId as string);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blocked_users');
  }
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  const blockId = `${blockerId}_${blockedId}`;
  try {
    await deleteDoc(doc(db, 'blocked_users', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blocked_users/${blockId}`);
  }
}

export async function fetchNotifications(uid: string): Promise<DestinaNotification[]> {
  try {
    const q = query(collection(db, 'notifications'), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          userId: d.userId,
          type: d.type,
          title: d.title,
          body: d.body,
          read: Boolean(d.read),
          createdAtMs: toMs(d.createdAt),
        } as DestinaNotification;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

async function deleteDocsSafely(refs: Array<ReturnType<typeof doc>>): Promise<void> {
  const CHUNK_SIZE = 200;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit().catch(() => {
      // Best-effort cleanup for optional/already-deleted records
    });
  }
}

export async function deleteAccountData(uid: string): Promise<void> {
  try {
    // 1. Delete user-owned personal subcollections
    const refsToDelete: Array<ReturnType<typeof doc>> = [];
    const subCollections = ['bible_progress', 'bible_items', 'dismissed_notices', 'declined_bottles'];
    for (const sub of subCollections) {
      const snap = await getDocs(collection(db, 'users', uid, sub)).catch(() => null);
      if (snap) snap.docs.forEach((d) => refsToDelete.push(d.ref));
    }

    // 2. Delete user-owned waiting/expired bottles & queue entries (keep accepted encounters intact for the other participant)
    const bottlesSnap = await getDocs(
      query(collection(db, 'bottles'), where('senderId', '==', uid), limit(150))
    ).catch(() => null);
    if (bottlesSnap) {
      for (const d of bottlesSnap.docs) {
        const status = d.data()?.status;
        if (status === 'waiting' || status === 'expired') {
          refsToDelete.push(d.ref);
          refsToDelete.push(doc(db, 'bottle_queue', d.id));
        }
      }
    }

    // 3. Delete anonymous prayer ownership records & their linked prayer_requests
    const ownerSnap = await getDocs(
      query(collection(db, 'prayer_request_owners'), where('ownerId', '==', uid), limit(200))
    ).catch(() => null);
    if (ownerSnap) {
      for (const d of ownerSnap.docs) {
        const reqId = (d.data()?.requestId as string) || d.id;
        refsToDelete.push(doc(db, 'prayer_requests', reqId));
        refsToDelete.push(d.ref);
      }
    }

    // 4. Delete user-owned notifications, blocks, posts, comments, prayers, reactions, and views (loop to drain >200 docs)
    const drainQuery = async (colName: string, field: string) => {
      for (let round = 0; round < 5; round += 1) {
        const snap = await getDocs(
          query(collection(db, colName), where(field, '==', uid), limit(200))
        ).catch(() => null);
        if (!snap || snap.empty) break;
        await deleteDocsSafely(snap.docs.map((d) => d.ref));
        if (snap.size < 200) break;
      }
    };

    if (refsToDelete.length > 0) {
      await deleteDocsSafely(refsToDelete);
    }

    await Promise.all([
      drainQuery('notifications', 'userId'),
      drainQuery('blocked_users', 'blockerId'),
      drainQuery('community_posts', 'authorId'),
      drainQuery('community_comments', 'authorId'),
      drainQuery('community_reactions', 'userId'),
      drainQuery('community_views', 'userId'),
      drainQuery('prayer_requests', 'authorId'),
      drainQuery('prayer_comments', 'authorId'),
      drainQuery('prayer_reactions', 'userId'),
    ]);

    // 5. Delete root user profile document (encounters/messages shared with another member & reports are preserved)
    await deleteDoc(doc(db, 'users', uid));

    // 5. Delete Firebase Auth account
    if (auth.currentUser) {
      await auth.currentUser.delete();
    }
  } catch (error) {
    const code = (error as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      throw new Error(
        'Par sécurité, reconnectez-vous puis relancez la suppression de votre compte. Vos données personnelles Firestore ont déjà été effacées.'
      );
    }
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}

// --- Admin ---
export async function fetchAdminReports(): Promise<ReportRecord[]> {
  try {
    const q = query(collection(db, 'reports'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          reporterId: d.reporterId,
          targetType: d.targetType,
          targetId: d.targetId,
          reason: d.reason,
          details: d.details || '',
          status: d.status,
          createdAtMs: toMs(d.createdAt),
        } as ReportRecord;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function updateReportStatus(
  reportId: string,
  status: ReportRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function fetchAdminUsers(): Promise<DestinaUser[]> {
  try {
    const q = query(collection(db, 'users'), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => mapAdminUserDoc(s.id, s.data()))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export function subscribeAdminUsers(
  onUsers: (users: DestinaUser[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(collection(db, 'users'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((s) => mapAdminUserDoc(s.id, s.data()))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      onUsers(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function moderateUserStatus(uid: string, status: DestinaUser['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function deletePrayerRequestAdmin(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'prayer_requests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `prayer_requests/${requestId}`);
  }
}

export async function deleteBottleAdmin(bottleId: string, encounterId?: string): Promise<void> {
  try {
    if (encounterId) {
      await closeEncounterAdmin(encounterId).catch(() => {});
    }
    const queueRef = doc(db, 'bottle_queue', bottleId);
    const qSnap = await getDoc(queueRef);
    const batch = writeBatch(db);
    if (qSnap.exists()) {
      batch.delete(queueRef);
    }
    batch.delete(doc(db, 'bottles', bottleId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bottles/${bottleId}`);
  }
}

export async function requeueDeclinedBottleAdmin(bottleId: string): Promise<void> {
  const bottleRef = doc(db, 'bottles', bottleId);
  const queueRef = doc(db, 'bottle_queue', bottleId);
  try {
    const [bSnap, qSnap] = await Promise.all([getDoc(bottleRef), getDoc(queueRef)]);
    if (!bSnap.exists()) {
      throw new Error('Bouteille introuvable.');
    }
    const bData = bSnap.data();
    if (bData.status === 'accepted' || bData.encounterId) {
      throw new Error('Cette bouteille est déjà associée à une rencontre.');
    }
    const prevRecipient =
      typeof bData.recipientId === 'string' && bData.recipientId ? bData.recipientId : '';

    const batch = writeBatch(db);
    batch.update(bottleRef, {
      recipientId: '',
      status: 'waiting',
      encounterId: '',
      updatedAt: serverTimestamp(),
    });

    if (qSnap.exists()) {
      const qData = qSnap.data();
      const prevDeclined: string[] = Array.isArray(qData.declinedBy)
        ? qData.declinedBy.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
        : [];
      const nextDeclined =
        prevRecipient && !prevDeclined.includes(prevRecipient)
          ? [...prevDeclined, prevRecipient].slice(-100)
          : prevDeclined;
      batch.update(queueRef, {
        status: 'waiting',
        declinedBy: nextDeclined,
        updatedAt: serverTimestamp(),
      });
    } else {
      const sGender: Gender = bData.senderGender === 'homme' ? 'homme' : 'femme';
      const tGender: TargetGender =
        bData.targetGender === 'homme' || bData.targetGender === 'femme' || bData.targetGender === 'tous'
          ? bData.targetGender
          : oppositeGender(sGender);
      batch.set(queueRef, {
        bottleId,
        senderId: bData.senderId,
        senderGender: sGender,
        targetGender: tGender,
        targetReason: typeof bData.targetReason === 'string' ? bData.targetReason : '',
        content: bData.content,
        category: bData.category,
        sharedConfession: bData.shareConfession ? bData.confession || '' : '',
        preferredConfession: bData.preferredConfession || 'Toutes',
        status: 'waiting',
        declinedBy: prevRecipient ? [prevRecipient] : [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bottles/${bottleId}`);
  }
}

export async function closeEncounterAdmin(encounterId: string): Promise<void> {
  const adminUid = auth.currentUser?.uid || 'admin';
  const encRef = doc(db, 'encounters', encounterId);
  try {
    const encSnap = await getDoc(encRef);
    if (!encSnap.exists()) return;
    const d = encSnap.data();
    const pA = typeof d.participantA === 'string' ? d.participantA : '';
    const pB = typeof d.participantB === 'string' ? d.participantB : '';
    const updatePayload: Record<string, any> = {
      status: 'closed',
      closedBy: adminUid,
      updatedAt: serverTimestamp(),
    };
    if (!Array.isArray(d.participants) || d.participants.length < 2) {
      if (pA && pB) updatePayload.participants = [pA, pB];
    }
    await updateDoc(encRef, updatePayload);

    // Best-effort cleanup of both participants' activeEncounterIds slots
    const uidsToClean = Array.from(new Set([pA, pB].filter((id) => Boolean(id))));
    await Promise.all(
      uidsToClean.map(async (uid) => {
        try {
          const uRef = doc(db, 'users', uid);
          const uSnap = await getDoc(uRef);
          if (!uSnap.exists()) return;
          const ud = uSnap.data();
          const prevIds: string[] = Array.isArray(ud.activeEncounterIds)
            ? ud.activeEncounterIds.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
            : ud.activeEncounterId
            ? [ud.activeEncounterId]
            : [];
          const remaining = prevIds.filter((id) => id !== encounterId);
          await updateDoc(uRef, {
            activeEncounterId: remaining[0] || '',
            activeEncounterIds: remaining,
            status: remaining.length > 0 ? 'active_encounter' : 'ended_encounter',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking cleanup
        }
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `encounters/${encounterId}`);
  }
}

export async function fetchAdminActiveEncounters(): Promise<EncounterRecord[]> {
  try {
    const q = query(
      collection(db, 'encounters'),
      where('status', '==', 'active'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => parseEncounterDoc(s.id, s.data()))
      .sort((a, b) => b.startedAtMs - a.startedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'encounters');
  }
}

export async function deleteReportAdmin(reportId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reports/${reportId}`);
  }
}

export async function fetchAdminBottlesOverview(): Promise<AdminBottleOverview[]> {
  try {
    const bQuery = query(collection(db, 'bottles'), limit(250));
    const encQuery = query(collection(db, 'encounters'), limit(250));
    const [bSnap, encSnap] = await Promise.all([getDocs(bQuery), getDocs(encQuery)]);

    const encMap = new Map<string, {
      id: string;
      bottleId: string;
      status: string;
      participantA: string;
      participantB: string;
      startedAtMs: number;
      endsAtMs: number;
      revealOpensAtMs: number;
      decisionA: string;
      decisionB: string;
      round: number;
    }>();

    encSnap.docs.forEach((s) => {
      const d = s.data();
      encMap.set(s.id, {
        id: s.id,
        bottleId: d.bottleId,
        status: d.status,
        participantA: d.participantA,
        participantB: d.participantB,
        startedAtMs: toMs(d.startedAt),
        endsAtMs: toMs(d.endsAt),
        revealOpensAtMs: toMs(d.revealOpensAt),
        decisionA: d.decisionA || 'pending',
        decisionB: d.decisionB || 'pending',
        round: typeof d.round === 'number' ? d.round : 1,
      });
    });

    return bSnap.docs
      .map((s) => {
        const d = s.data();
        const sGender: Gender = d.senderGender === 'homme' ? 'homme' : 'femme';
        const tGender: TargetGender =
          d.targetGender === 'homme' || d.targetGender === 'femme' || d.targetGender === 'tous'
            ? d.targetGender
            : oppositeGender(sGender);

        const enc = d.encounterId ? encMap.get(d.encounterId) : undefined;
        return {
          id: s.id,
          senderId: d.senderId,
          senderGender: sGender,
          targetGender: tGender,
          targetReason: typeof d.targetReason === 'string' ? d.targetReason : '',
          recipientId: d.recipientId || '',
          content: typeof d.content === 'string' ? d.content : '',
          category: d.category,
          confession: d.confession || '',
          shareConfession: Boolean(d.shareConfession),
          preferredConfession: d.preferredConfession || 'Toutes',
          status: d.status,
          encounterId: d.encounterId || '',
          createdAtMs: toMs(d.createdAt),
          updatedAtMs: toMs(d.updatedAt),
          encounter: enc,
        } as AdminBottleOverview;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bottles');
  }
}

export type AdminReportTargetPreview =
  | {
      kind: 'community_post';
      exists: boolean;
      authorId?: string;
      authorPseudo?: string;
      category?: string;
      content?: string;
      reactionCount?: number;
      commentCount?: number;
    }
  | {
      kind: 'prayer_request';
      exists: boolean;
      authorId?: string;
      displayName?: string;
      category?: string;
      title?: string;
      content?: string;
      status?: string;
      prayerCount?: number;
    }
  | {
      kind: 'encounter';
      exists: boolean;
      status?: string;
      category?: string;
      openingMessage?: string;
      participantA?: string;
      participantB?: string;
      messages?: { id: string; senderId: string; text: string; createdAtMs: number }[];
    }
  | {
      kind: 'user';
      exists: boolean;
      uid?: string;
      firstName?: string;
      email?: string;
      country?: string;
      confession?: string;
      status?: DestinaUser['status'];
    };

export async function fetchAdminReportTarget(
  targetType: ReportRecord['targetType'],
  targetId: string
): Promise<AdminReportTargetPreview> {
  if (!targetId || targetId.startsWith('demo-')) {
    return targetType === 'community_post'
      ? { kind: 'community_post', exists: false }
      : targetType === 'prayer_request'
      ? { kind: 'prayer_request', exists: false }
      : targetType === 'user'
      ? { kind: 'user', exists: false }
      : { kind: 'encounter', exists: false };
  }

  try {
    if (targetType === 'community_post') {
      const snap = await getDoc(doc(db, 'community_posts', targetId));
      if (!snap.exists()) return { kind: 'community_post', exists: false };
      const d = snap.data();
      return {
        kind: 'community_post',
        exists: true,
        authorId: d.authorId,
        authorPseudo: d.authorPseudo || '',
        category: d.category,
        content: d.content,
        reactionCount: d.reactionCount || 0,
        commentCount: d.commentCount || 0,
      };
    }

    if (targetType === 'prayer_request') {
      const snap = await getDoc(doc(db, 'prayer_requests', targetId));
      if (!snap.exists()) return { kind: 'prayer_request', exists: false };
      const d = snap.data();
      return {
        kind: 'prayer_request',
        exists: true,
        authorId: d.authorId,
        displayName: d.displayName || 'Anonymat',
        category: d.category,
        title: d.title || '',
        content: d.content,
        status: d.status,
        prayerCount: d.prayerCount || 0,
      };
    }

    if (targetType === 'user') {
      const snap = await getDoc(doc(db, 'users', targetId));
      if (!snap.exists()) return { kind: 'user', exists: false };
      const d = snap.data();
      return {
        kind: 'user',
        exists: true,
        uid: d.uid,
        firstName: d.firstName,
        email: d.email,
        country: d.country,
        confession: d.confession,
        status: d.status,
      };
    }

    const encSnap = await getDoc(doc(db, 'encounters', targetId));
    if (!encSnap.exists()) return { kind: 'encounter', exists: false };
    const encData = encSnap.data();
    const msgSnap = await getDocs(
      query(
        collection(db, 'encounters', targetId, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(15)
      )
    );
    const messages = msgSnap.docs
      .map((m) => {
        const md = m.data();
        return {
          id: m.id,
          senderId: md.senderId as string,
          text: md.text as string,
          createdAtMs: toMs(md.createdAt),
        };
      })
      .reverse();
    return {
      kind: 'encounter',
      exists: true,
      status: encData.status,
      category: encData.category,
      openingMessage: encData.openingMessage,
      participantA: encData.participantA,
      participantB: encData.participantB,
      messages,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${targetType}/${targetId}`);
  }
}

// --- Admin Ephemeral Notices (Broadcast & Individual) ---
export function parseAdminNoticeDoc(id: string, d: Record<string, any>): AdminNotice {
  return {
    id,
    scope: d.scope === 'individual' ? 'individual' : 'broadcast',
    targetUid: typeof d.targetUid === 'string' ? d.targetUid : '',
    category:
      d.category === 'congratulation' || d.category === 'warning'
        ? d.category
        : 'announcement',
    title: typeof d.title === 'string' ? d.title : '',
    body: typeof d.body === 'string' ? d.body : '',
    createdBy: typeof d.createdBy === 'string' ? d.createdBy : '',
    createdAtMs: toMs(d.createdAt),
  };
}

export async function createAdminNoticeAdmin(
  adminUid: string,
  params: {
    scope: AdminNoticeScope;
    targetUid?: string;
    category: AdminNoticeCategory;
    title: string;
    body: string;
  }
): Promise<string> {
  const cleanTitle = params.title.trim().slice(0, 200);
  const cleanBody = params.body.trim().slice(0, 10000);
  const targetUid = params.scope === 'individual' ? (params.targetUid || '').trim().slice(0, 128) : '';
  if (params.scope === 'individual' && !targetUid) {
    throw new Error('Veuillez sélectionner un destinataire pour un message individuel.');
  }
  if (cleanTitle.length < 2 || cleanBody.length < 5) {
    throw new Error('Saisissez un titre (2+ car.) et un message (5+ car.).');
  }
  try {
    const ref = await addDoc(collection(db, 'admin_notices'), {
      scope: params.scope,
      targetUid,
      category: params.category,
      title: cleanTitle,
      body: cleanBody,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'admin_notices');
  }
}

export async function fetchAdminNoticesAdmin(): Promise<AdminNotice[]> {
  try {
    const q = query(collection(db, 'admin_notices'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => parseAdminNoticeDoc(s.id, s.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_notices');
  }
}

export async function deleteAdminNoticeAdmin(noticeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admin_notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_notices/${noticeId}`);
  }
}

export function getLocallyDismissedNoticeIds(uid: string): Set<string> {
  if (!uid || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`destina_dismissed_notices_${uid}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => typeof id === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function addLocallyDismissedNoticeId(uid: string, noticeId: string): void {
  if (!uid || !noticeId || typeof window === 'undefined') return;
  try {
    const set = getLocallyDismissedNoticeIds(uid);
    set.add(noticeId);
    window.localStorage.setItem(
      `destina_dismissed_notices_${uid}`,
      JSON.stringify(Array.from(set).slice(-150))
    );
  } catch {
    // ignore storage errors
  }
}

export async function dismissAdminNotice(uid: string, noticeId: string): Promise<void> {
  if (!uid || !noticeId) return;
  addLocallyDismissedNoticeId(uid, noticeId);
  try {
    await setDoc(doc(db, 'users', uid, 'dismissed_notices', noticeId), {
      noticeId,
      userId: uid,
      dismissedAt: serverTimestamp(),
    });
  } catch {
    // Local storage dismissal still ensures the ephemeral notice never reappears on this device
  }
}

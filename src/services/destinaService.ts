import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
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
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { analyzeBottleAudience } from '../lib/bottleAudience';
import { filterContactInfo, type ContactFilterResult } from '../lib/contactFilter';
import { moderateText } from '../lib/moderationFilter';
import {
  getAnonymousTag,
  HOURS_72_MS,
  HOURS_96_MS,
  isBottleCompatibleWithGender,
  makeExclusionId,
  oppositeGender,
  type AdminBottleOverview,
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
  type TargetGender,
} from '../types/destina';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function runServerContactFilter(text: string): Promise<ContactFilterResult> {
  try {
    const res = await fetch('/api/filter-contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      return (await res.json()) as ContactFilterResult;
    }
  } catch {
    // Fallback to identical client-side filter when offline
  }
  return filterContactInfo(text);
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
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      firstName: payload.firstName.trim().slice(0, 60),
      email: payload.email.trim().slice(0, 180),
      gender: payload.gender,
      birthDate: payload.birthDate.slice(0, 10),
      age: Math.max(18, Math.min(120, Math.round(payload.age))),
      country: payload.country.trim().slice(0, 80),
      confession: payload.confession,
      shareConfessionDefault: false,
      shareAgeDefault: false,
      preferredConfession: 'Toutes',
      notificationsEnabled: true,
      status: 'available',
      activeEncounterId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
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
  const trimmed = params.content.trim().slice(0, 600);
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

export async function findRandomEligibleBottle(user: DestinaUser): Promise<IncomingBottle | null> {
  const userGender = user.gender;
  if (userGender !== 'homme' && userGender !== 'femme') {
    throw new Error('Veuillez renseigner votre sexe avant de recevoir une bouteille.');
  }

  try {
    const q = query(
      collection(db, 'bottle_queue'),
      where('status', '==', 'waiting'),
      limit(60)
    );
    const exclQ = query(
      collection(db, 'encounter_exclusions'),
      where('participants', 'array-contains', user.uid),
      limit(100)
    );
    const blockQ = query(collection(db, 'blocked_users'), where('blockerId', '==', user.uid), limit(100));
    const blockedByQ = query(collection(db, 'blocked_users'), where('blockedId', '==', user.uid), limit(100));

    const [queueSnap, exclSnap, blockSnap, blockedBySnap] = await Promise.all([
      getDocs(q),
      getDocs(exclQ),
      getDocs(blockQ),
      getDocs(blockedByQ),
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

    const candidates: IncomingBottle[] = [];
    queueSnap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.senderId === user.uid) return;
      if (excludedUsers.has(d.senderId)) return;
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

  const revealOpensAt = Timestamp.fromMillis(serverNowMs + HOURS_72_MS);
  const endsAt = Timestamp.fromMillis(serverNowMs + HOURS_96_MS);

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
        openingMessage: bottle.content.slice(0, 600),
        sharedConfessionA: bottle.sharedConfession || '',
        status: 'active',
        decisionA: 'pending',
        decisionB: 'pending',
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
        body: "Une rencontre anonyme de 96 heures vient de s'ouvrir.",
        read: false,
        createdAt: serverTimestamp(),
      });
    });

    return encounterRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'encounters');
  }
}

export async function declineBottle(user: DestinaUser, bottle: IncomingBottle): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bottles', bottle.bottleId), {
      recipientId: user.uid,
      status: 'declined',
      encounterId: '',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'bottle_queue', bottle.id), {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bottles/${bottle.bottleId}`);
  }
}

// --- Encounters & Chat ---
export function parseEncounterDoc(id: string, d: Record<string, any>): EncounterRecord {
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
    closedBy: d.closedBy || '',
    startedAtMs: toMs(d.startedAt),
    revealOpensAtMs: toMs(d.revealOpensAt),
    endsAtMs: toMs(d.endsAt),
  };
}

export function parseMessageDoc(id: string, d: Record<string, any>): ChatMessage {
  return {
    id,
    encounterId: d.encounterId,
    senderId: d.senderId,
    text: d.text,
    wasFiltered: Boolean(d.wasFiltered),
    createdAtMs: toMs(d.createdAt),
  };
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
  recipientId?: string
): Promise<ContactFilterResult> {
  const filterRes = await runServerContactFilter(rawText);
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

export async function getMyDecision(
  encounterId: string,
  uid: string
): Promise<'pending' | 'accept' | 'decline'> {
  try {
    const snap = await getDoc(doc(db, 'encounters', encounterId, 'decisions', uid));
    if (!snap.exists()) return 'pending';
    return snap.data().decision;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `encounters/${encounterId}/decisions/${uid}`);
  }
}

export async function submitRevelationDecision(params: {
  encounter: EncounterRecord;
  uid: string;
  decision: 'accept' | 'decline';
}): Promise<'pending' | 'revealed' | 'closed'> {
  const { encounter, uid, decision } = params;
  const encRef = doc(db, 'encounters', encounter.id);
  const myDecRef = doc(db, 'encounters', encounter.id, 'decisions', uid);
  const otherUid = encounter.participantA === uid ? encounter.participantB : encounter.participantA;
  const otherDecRef = doc(db, 'encounters', encounter.id, 'decisions', otherUid);
  const userRef = doc(db, 'users', uid);

  try {
    let outcome: 'pending' | 'revealed' | 'closed' = 'pending';
    await runTransaction(db, async (tx) => {
      const [otherSnap, userSnap] = await Promise.all([tx.get(otherDecRef), tx.get(userRef)]);
      const otherDecision = otherSnap.exists() ? otherSnap.data().decision : 'pending';
      const userData = userSnap.exists() ? userSnap.data() : {};
      const prevIds: string[] = Array.isArray(userData.activeEncounterIds)
        ? userData.activeEncounterIds.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0)
        : userData.activeEncounterId
        ? [userData.activeEncounterId]
        : [];
      const remainingIds = prevIds.filter((id) => id !== encounter.id);

      tx.set(myDecRef, {
        encounterId: encounter.id,
        userId: uid,
        decision,
        updatedAt: serverTimestamp(),
      });

      if (decision === 'decline') {
        outcome = 'closed';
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
      } else if (otherDecision === 'accept') {
        outcome = 'revealed';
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
      }
    });
    return outcome;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `encounters/${encounter.id}/decisions/${uid}`);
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
        reason: isExpired ? 'expired_96h' : 'early_leave',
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
      const revealOpensAt = Timestamp.fromMillis(startedMs + HOURS_72_MS);
      const endsAt = Timestamp.fromMillis(startedMs + HOURS_96_MS);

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
  const mod = moderateText(content.trim().slice(0, 1200));
  if (mod.containsSevereThreat) {
    throw new Error(
      'Ce message contient des propos graves ou menaçants et ne peut pas être publié. Merci de garder des paroles respectueuses.'
    );
  }
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    const ref = await addDoc(collection(db, 'community_posts'), {
      authorId,
      authorPseudo: cleanPseudo,
      category,
      content: mod.sanitizedText,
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
      wasFiltered: mod.wasFiltered,
      warningMessage: mod.warningMessage,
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
  if (mod.containsSevereThreat) {
    throw new Error(
      'Ce message contient des propos graves ou menaçants et ne peut pas être publié.'
    );
  }
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    await updateDoc(doc(db, 'community_posts', postId), {
      authorPseudo: cleanPseudo,
      category,
      content: mod.sanitizedText,
      wallpaperId: wallpaperId.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
    return {
      sanitizedText: mod.sanitizedText,
      wasFiltered: mod.wasFiltered,
      warningMessage: mod.warningMessage,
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
  authorPseudo = ''
): Promise<{ sanitizedText: string; wasFiltered: boolean; warningMessage: string | null }> {
  const mod = moderateText(content.trim().slice(0, 500));
  if (mod.containsSevereThreat) {
    throw new Error(
      'Ce commentaire contient des propos graves ou menaçants et ne peut pas être publié.'
    );
  }
  const cleanPseudo = authorPseudo.trim().slice(0, 32);
  try {
    const batch = writeBatch(db);
    const cRef = doc(collection(db, 'community_comments'));
    batch.set(cRef, {
      postId,
      authorId,
      authorPseudo: cleanPseudo,
      content: mod.sanitizedText,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'community_posts', postId), {
      commentCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      sanitizedText: mod.sanitizedText,
      wasFiltered: mod.wasFiltered,
      warningMessage: mod.warningMessage,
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
  try {
    const ref = await addDoc(collection(db, 'prayer_requests'), {
      authorId: params.authorId,
      title: params.title.trim().slice(0, 120),
      content: params.content.trim().slice(0, 1000),
      category: params.category,
      isAnonymous: params.isAnonymous,
      displayName: params.isAnonymous ? 'Anonymat' : params.firstName.trim().slice(0, 60),
      status: 'demande',
      prayerCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'prayer_requests');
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
      if (authorId && authorId !== userId && !authorId.startsWith('demo_')) {
        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          userId: authorId,
          type: 'prayer_received',
          title: 'Quelqu’un prie pour toi',
          body: "Un membre de DESTINA s'est uni en prière pour ta demande.",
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
  content: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const cRef = doc(collection(db, 'prayer_comments'));
    batch.set(cRef, {
      requestId,
      authorId,
      content: content.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'prayer_requests', requestId), {
      commentCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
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

export async function deleteAccountData(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid));
    if (auth.currentUser) {
      await auth.currentUser.delete();
    }
  } catch (error) {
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
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((s) => {
      const d = s.data();
      return {
        uid: d.uid,
        firstName: d.firstName,
        wallPseudo: typeof d.wallPseudo === 'string' ? d.wallPseudo : '',
        email: d.email,
        gender: d.gender === 'homme' || d.gender === 'femme' ? d.gender : undefined,
        age: d.age,
        country: d.country,
        confession: d.confession,
        shareConfessionDefault: Boolean(d.shareConfessionDefault),
        shareAgeDefault: Boolean(d.shareAgeDefault),
        preferredConfession: d.preferredConfession || 'Toutes',
        notificationsEnabled: d.notificationsEnabled !== false,
        status: d.status,
        activeEncounterId: d.activeEncounterId || '',
        activeEncounterIds: Array.isArray(d.activeEncounterIds) ? d.activeEncounterIds : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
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

export async function closeEncounterAdmin(encounterId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'encounters', encounterId), {
      status: 'closed',
      closedBy: auth.currentUser?.uid || 'admin',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `encounters/${encounterId}`);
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

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  BibleProgressState,
  BibleResourceDoc,
  BibleResourceType,
  BibleUserItem,
} from '../types/bible';

const LOCAL_PROGRESS_PREFIX = 'destina_bible_progress_';
const LOCAL_ITEMS_PREFIX = 'destina_bible_items_';

export const DEFAULT_BIBLE_PROGRESS: BibleProgressState = {
  readChapters: {},
  completedStudies: {},
  readingPlans: {},
  sabbathProgress: {},
  history: [],
  savedDailyVerses: [],
  preferredTranslation: 'ls1910',
  fontSize: 18,
  comfortMode: false,
};

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function loadLocalBibleProgress(uid: string): BibleProgressState {
  try {
    const raw = localStorage.getItem(`${LOCAL_PROGRESS_PREFIX}${uid}`);
    if (!raw) return DEFAULT_BIBLE_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<BibleProgressState>;
    return { ...DEFAULT_BIBLE_PROGRESS, ...parsed };
  } catch {
    return DEFAULT_BIBLE_PROGRESS;
  }
}

export function saveLocalBibleProgress(uid: string, state: BibleProgressState): void {
  try {
    localStorage.setItem(`${LOCAL_PROGRESS_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function loadLocalBibleItems(uid: string): BibleUserItem[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_ITEMS_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BibleUserItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalBibleItems(uid: string, items: BibleUserItem[]): void {
  try {
    localStorage.setItem(`${LOCAL_ITEMS_PREFIX}${uid}`, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Reads the user's compact Bible progress document (1 single Firestore read!).
 */
export async function fetchBibleProgress(uid: string): Promise<BibleProgressState> {
  const path = `users/${uid}/bible_progress/state`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'bible_progress', 'state'));
    if (!snap.exists()) {
      return loadLocalBibleProgress(uid);
    }
    const d = snap.data();
    const state: BibleProgressState = {
      readChapters: (d.readChapters && typeof d.readChapters === 'object' ? d.readChapters : {}) as Record<string, boolean>,
      completedStudies: (d.completedStudies && typeof d.completedStudies === 'object' ? d.completedStudies : {}) as Record<string, boolean>,
      readingPlans: (d.readingPlans && typeof d.readingPlans === 'object' ? d.readingPlans : {}) as BibleProgressState['readingPlans'],
      sabbathProgress: (d.sabbathProgress && typeof d.sabbathProgress === 'object' ? d.sabbathProgress : {}) as BibleProgressState['sabbathProgress'],
      history: Array.isArray(d.history) ? d.history.slice(0, 25) : [],
      savedDailyVerses: Array.isArray(d.savedDailyVerses) ? d.savedDailyVerses.slice(0, 50) : [],
      preferredTranslation: typeof d.preferredTranslation === 'string' ? d.preferredTranslation : 'ls1910',
      fontSize: typeof d.fontSize === 'number' ? Math.max(14, Math.min(26, Math.round(d.fontSize))) : 18,
      comfortMode: Boolean(d.comfortMode),
    };
    saveLocalBibleProgress(uid, state);
    return state;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBibleProgress(uid: string, state: BibleProgressState): Promise<void> {
  saveLocalBibleProgress(uid, state);
  const path = `users/${uid}/bible_progress/state`;
  const trimmedState = {
    userId: uid,
    readChapters: state.readChapters,
    completedStudies: state.completedStudies,
    readingPlans: state.readingPlans,
    sabbathProgress: state.sabbathProgress,
    history: state.history.slice(0, 25),
    savedDailyVerses: state.savedDailyVerses.slice(0, 50),
    preferredTranslation: state.preferredTranslation.slice(0, 24),
    fontSize: Math.max(14, Math.min(26, Math.round(state.fontSize))),
    comfortMode: Boolean(state.comfortMode),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'bible_progress', 'state'), trimmedState, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Fetches user's favorites & notes (bounded query, max 150 docs).
 */
export async function fetchBibleUserItems(uid: string): Promise<BibleUserItem[]> {
  const path = `users/${uid}/bible_items`;
  try {
    const q = query(collection(db, 'users', uid, 'bible_items'), limit(150));
    const snap = await getDocs(q);
    const items = snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          userId: d.userId,
          kind: d.kind === 'note' ? 'note' : 'favorite',
          bookNr: Number(d.bookNr || 1),
          bookName: String(d.bookName || 'Genèse'),
          chapter: Number(d.chapter || 1),
          verse: Number(d.verse || 1),
          verseEnd: typeof d.verseEnd === 'number' ? d.verseEnd : undefined,
          translation: String(d.translation || 'ls1910'),
          reference: String(d.reference || ''),
          verseText: String(d.verseText || ''),
          noteText: String(d.noteText || ''),
          createdAtMs: toMs(d.createdAt),
          updatedAtMs: toMs(d.updatedAt),
        } as BibleUserItem;
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    saveLocalBibleItems(uid, items);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addBibleUserItem(
  uid: string,
  payload: Omit<BibleUserItem, 'id' | 'userId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<string> {
  const path = `users/${uid}/bible_items`;
  try {
    const docRef = await addDoc(collection(db, 'users', uid, 'bible_items'), {
      userId: uid,
      kind: payload.kind,
      bookNr: payload.bookNr,
      bookName: payload.bookName.slice(0, 60),
      chapter: payload.chapter,
      verse: payload.verse,
      verseEnd: payload.verseEnd && payload.verseEnd > payload.verse ? payload.verseEnd : payload.verse,
      translation: payload.translation.slice(0, 24),
      reference: payload.reference.slice(0, 120),
      verseText: payload.verseText.slice(0, 1200),
      noteText: payload.noteText.slice(0, 2000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBibleUserItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/bible_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bible_items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin-managed Bible resources (single bounded query, 0 real-time listeners!) ---
export async function fetchPublishedBibleResources(): Promise<BibleResourceDoc[]> {
  try {
    const q = query(
      collection(db, 'bible_resources'),
      where('status', '==', 'published'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => {
        const d = s.data();
        return {
          id: s.id,
          type: d.type as BibleResourceType,
          title: String(d.title || ''),
          subtitle: String(d.subtitle || ''),
          reference: String(d.reference || ''),
          content: String(d.content || ''),
          extra: String(d.extra || ''),
          theme: String(d.theme || ''),
          status: d.status === 'draft' ? 'draft' : 'published',
          createdBy: String(d.createdBy || ''),
          createdAtMs: toMs(d.createdAt),
          updatedAtMs: toMs(d.updatedAt),
        } as BibleResourceDoc;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    // Non-blocking: built-in static content remains fully available offline or before admin seeds anything
    return [];
  }
}

export async function fetchAllBibleResourcesAdmin(): Promise<BibleResourceDoc[]> {
  const q = query(collection(db, 'bible_resources'), limit(100));
  const snap = await getDocs(q);
  return snap.docs
    .map((s) => {
      const d = s.data();
      return {
        id: s.id,
        type: d.type as BibleResourceType,
        title: String(d.title || ''),
        subtitle: String(d.subtitle || ''),
        reference: String(d.reference || ''),
        content: String(d.content || ''),
        extra: String(d.extra || ''),
        theme: String(d.theme || ''),
        status: d.status === 'draft' ? 'draft' : 'published',
        createdBy: String(d.createdBy || ''),
        createdAtMs: toMs(d.createdAt),
        updatedAtMs: toMs(d.updatedAt),
      } as BibleResourceDoc;
    })
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function createBibleResourceAdmin(
  uid: string,
  payload: {
    type: BibleResourceType;
    title: string;
    subtitle: string;
    reference: string;
    content: string;
    extra: string;
    theme: string;
    status: 'published' | 'draft';
  }
): Promise<string> {
  const ref = await addDoc(collection(db, 'bible_resources'), {
    type: payload.type,
    title: payload.title.trim().slice(0, 160),
    subtitle: payload.subtitle.trim().slice(0, 200),
    reference: payload.reference.trim().slice(0, 120),
    content: payload.content.trim().slice(0, 6000),
    extra: payload.extra.trim().slice(0, 2000),
    theme: payload.theme.trim().slice(0, 80),
    status: payload.status,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteBibleResourceAdmin(resourceId: string): Promise<void> {
  await deleteDoc(doc(db, 'bible_resources', resourceId));
}

import type { BibleChapterData } from '../types/bible';

const DB_NAME = 'destina_bible_db';
const DB_VERSION = 1;
const STORE_CHAPTERS = 'chapters';
const STORE_META = 'meta';

export interface BibleOfflineMeta {
  id: string;
  version: string;
  translation: string;
  completedBooks: number[];
  totalBooks: number;
  isComplete: boolean;
  updatedAtMs: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openBibleDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_CHAPTERS)) {
          db.createObjectStore(STORE_CHAPTERS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export function idbChapterKey(translation: string, bookNr: number, chapter: number): string {
  return `${translation}_${bookNr}_${chapter}`;
}

export async function readIdbChapter(
  translation: string,
  bookNr: number,
  chapter: number
): Promise<BibleChapterData | null> {
  const db = await openBibleDb();
  if (!db) return null;
  const key = idbChapterKey(translation, bookNr, chapter);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const req = tx.objectStore(STORE_CHAPTERS).get(key);
      req.onsuccess = () => {
        const rec = req.result as { key: string; data: BibleChapterData } | undefined;
        if (rec?.data && Array.isArray(rec.data.verses) && rec.data.verses.length > 0) {
          resolve({ ...rec.data, fromCache: true });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeIdbChapter(data: BibleChapterData): Promise<void> {
  const db = await openBibleDb();
  if (!db) return;
  const key = idbChapterKey(data.translation, data.bookNr, data.chapter);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
      tx.objectStore(STORE_CHAPTERS).put({
        key,
        translation: data.translation,
        bookNr: data.bookNr,
        chapter: data.chapter,
        data: { ...data, fromCache: false },
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function writeIdbChaptersBatch(chapters: BibleChapterData[]): Promise<void> {
  if (chapters.length === 0) return;
  const db = await openBibleDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_CHAPTERS, 'readwrite');
      const store = tx.objectStore(STORE_CHAPTERS);
      for (const data of chapters) {
        const key = idbChapterKey(data.translation, data.bookNr, data.chapter);
        store.put({
          key,
          translation: data.translation,
          bookNr: data.bookNr,
          chapter: data.chapter,
          data: { ...data, fromCache: false },
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function readIdbMeta(translation: string): Promise<BibleOfflineMeta | null> {
  const db = await openBibleDb();
  if (!db) return null;
  const id = `sync_${translation}`;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(id);
      req.onsuccess = () => resolve((req.result as BibleOfflineMeta) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeIdbMeta(meta: BibleOfflineMeta): Promise<void> {
  const db = await openBibleDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(meta);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function searchIdbBible(
  translation: string,
  normalizedQuery: string,
  limit = 25
): Promise<Array<{ translation: string; bookNr: number; bookName: string; chapter: number; verse: number; text: string }>> {
  const db = await openBibleDb();
  if (!db || normalizedQuery.length < 2) return [];
  return new Promise((resolve) => {
    const results: Array<{
      translation: string;
      bookNr: number;
      bookName: string;
      chapter: number;
      verse: number;
      text: string;
    }> = [];
    try {
      const tx = db.transaction(STORE_CHAPTERS, 'readonly');
      const cursorReq = tx.objectStore(STORE_CHAPTERS).openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor || results.length >= limit) {
          resolve(results);
          return;
        }
        const rec = cursor.value as { translation?: string; data?: BibleChapterData };
        if (rec?.data && (!translation || rec.translation === translation)) {
          for (const v of rec.data.verses) {
            const hay = v.text
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            if (hay.includes(normalizedQuery)) {
              results.push({
                translation: rec.data.translation,
                bookNr: rec.data.bookNr,
                bookName: rec.data.bookName,
                chapter: rec.data.chapter,
                verse: v.verse,
                text: v.text,
              });
              if (results.length >= limit) {
                resolve(results);
                return;
              }
            }
          }
        }
        cursor.continue();
      };
      cursorReq.onerror = () => resolve(results);
    } catch {
      resolve(results);
    }
  });
}

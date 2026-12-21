import { BIBLE_BOOKS, getTranslationById } from '../data/bibleBooks';
import {
  readIdbMeta,
  writeIdbChaptersBatch,
  writeIdbMeta,
  type BibleOfflineMeta,
} from '../lib/bibleIdb';
import type { BibleChapterData } from '../types/bible';

export const BIBLE_OFFLINE_VERSION = 'v1';
export const DEFAULT_OFFLINE_TRANSLATION = 'ls1910';

export type BibleSyncStatus = 'idle' | 'downloading' | 'complete' | 'error';

export interface BibleSyncState {
  status: BibleSyncStatus;
  translation: string;
  downloadedBooks: number;
  totalBooks: number;
  percent: number;
  error: string | null;
}

const listeners = new Set<(state: BibleSyncState) => void>();

let currentState: BibleSyncState = {
  status: 'idle',
  translation: DEFAULT_OFFLINE_TRANSLATION,
  downloadedBooks: 0,
  totalBooks: BIBLE_BOOKS.length,
  percent: 0,
  error: null,
};

let activeRunPromise: Promise<void> | null = null;
let onlineListenerBound = false;

function emit(patch: Partial<BibleSyncState>): void {
  currentState = { ...currentState, ...patch };
  for (const cb of listeners) {
    try {
      cb(currentState);
    } catch {
      // Ignore subscriber error
    }
  }
}

export function getBibleSyncState(): BibleSyncState {
  return currentState;
}

export function subscribeBibleSync(cb: (state: BibleSyncState) => void): () => void {
  listeners.add(cb);
  cb(currentState);
  return () => {
    listeners.delete(cb);
  };
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function yieldToUi(ms = 80): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function fetchFullBook(
  translationId: string,
  bookNr: number,
  bookName: string,
  translationName: string
): Promise<BibleChapterData[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18000);
  try {
    const url = `https://api.getbible.net/v2/${encodeURIComponent(translationId)}/${bookNr}.json`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as {
      chapters?: Array<{
        chapter: number;
        verses?: Array<{ chapter?: number; verse: number; name?: string; text?: string }>;
      }>;
    };
    const rawChapters = Array.isArray(json.chapters) ? json.chapters : [];
    const now = Date.now();
    const out: BibleChapterData[] = [];
    for (const ch of rawChapters) {
      const chNum = Number(ch.chapter);
      if (!Number.isFinite(chNum) || chNum < 1) continue;
      const verses = Array.isArray(ch.verses)
        ? ch.verses.map((v) => ({
            chapter: Number(v.chapter || chNum),
            verse: Number(v.verse),
            name: v.name || `${bookName} ${chNum}:${v.verse}`,
            text: stripHtmlTags(String(v.text || '')),
          }))
        : [];
      if (verses.length === 0) continue;
      out.push({
        translation: translationId,
        translationName,
        bookNr,
        bookName,
        chapter: chNum,
        name: `${bookName} ${chNum}`,
        verses,
        fromCache: false,
        fetchedAtMs: now,
      });
    }
    if (out.length === 0) throw new Error('Livre vide');
    return out;
  } finally {
    window.clearTimeout(timeout);
  }
}

function bindOnlineResume(translationId: string): void {
  if (onlineListenerBound || typeof window === 'undefined') return;
  onlineListenerBound = true;
  window.addEventListener('online', () => {
    if (currentState.status !== 'complete') {
      void startBibleOfflineSync(translationId);
    }
  });
}

/**
 * Starts (or resumes) silent background download of the entire public-domain Bible (LS 1910)
 * into IndexedDB without blocking the UI. Safe on slow connections: 1 request per book,
 * saves progress after each book, pauses automatically offline, and skips when complete.
 */
export function startBibleOfflineSync(
  translationId = DEFAULT_OFFLINE_TRANSLATION
): Promise<void> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve();
  }
  bindOnlineResume(translationId);
  if (activeRunPromise) return activeRunPromise;

  activeRunPromise = (async () => {
    const translation = getTranslationById(translationId);
    const totalBooks = BIBLE_BOOKS.length;

    const existingMeta = await readIdbMeta(translation.id);
    const sameVersion = existingMeta?.version === BIBLE_OFFLINE_VERSION;
    const completedSet = new Set<number>(
      sameVersion && Array.isArray(existingMeta?.completedBooks) ? existingMeta.completedBooks : []
    );

    if (sameVersion && existingMeta?.isComplete && completedSet.size >= totalBooks) {
      emit({
        status: 'complete',
        translation: translation.id,
        downloadedBooks: totalBooks,
        totalBooks,
        percent: 100,
        error: null,
      });
      return;
    }

    const initialPct = Math.round((completedSet.size / totalBooks) * 100);
    if (!navigator.onLine) {
      emit({
        status: 'idle',
        translation: translation.id,
        downloadedBooks: completedSet.size,
        totalBooks,
        percent: initialPct,
        error: null,
      });
      return;
    }

    emit({
      status: 'downloading',
      translation: translation.id,
      downloadedBooks: completedSet.size,
      totalBooks,
      percent: initialPct,
      error: null,
    });

    let failedBooks = 0;
    for (const book of BIBLE_BOOKS) {
      if (completedSet.has(book.nr)) continue;
      if (!navigator.onLine) {
        emit({
          status: 'idle',
          translation: translation.id,
          downloadedBooks: completedSet.size,
          totalBooks,
          percent: Math.round((completedSet.size / totalBooks) * 100),
          error: null,
        });
        return;
      }

      try {
        const chapters = await fetchFullBook(
          translation.id,
          book.nr,
          book.name,
          translation.name
        );
        await writeIdbChaptersBatch(chapters);
        completedSet.add(book.nr);
        const isDone = completedSet.size >= totalBooks;
        const meta: BibleOfflineMeta = {
          id: `sync_${translation.id}`,
          version: BIBLE_OFFLINE_VERSION,
          translation: translation.id,
          completedBooks: Array.from(completedSet).sort((a, b) => a - b),
          totalBooks,
          isComplete: isDone,
          updatedAtMs: Date.now(),
        };
        await writeIdbMeta(meta);
        emit({
          status: isDone ? 'complete' : 'downloading',
          translation: translation.id,
          downloadedBooks: completedSet.size,
          totalBooks,
          percent: Math.round((completedSet.size / totalBooks) * 100),
          error: null,
        });
      } catch {
        failedBooks += 1;
        // Stop cleanly after 3 consecutive failures on unstable networks; user can retry anytime
        if (failedBooks >= 3) {
          emit({
            status: 'error',
            translation: translation.id,
            downloadedBooks: completedSet.size,
            totalBooks,
            percent: Math.round((completedSet.size / totalBooks) * 100),
            error: 'Le téléchargement hors-ligne a été interrompu.',
          });
          return;
        }
      }

      // Yield briefly so scrolling, reading, and chats stay silky-smooth on low-end phones
      await yieldToUi(120);
    }

    if (completedSet.size >= totalBooks) {
      emit({
        status: 'complete',
        translation: translation.id,
        downloadedBooks: totalBooks,
        totalBooks,
        percent: 100,
        error: null,
      });
    } else if (failedBooks > 0) {
      emit({
        status: 'error',
        translation: translation.id,
        downloadedBooks: completedSet.size,
        totalBooks,
        percent: Math.round((completedSet.size / totalBooks) * 100),
        error: 'Certains livres n’ont pas pu être téléchargés.',
      });
    }
  })().finally(() => {
    activeRunPromise = null;
  });

  return activeRunPromise;
}

export function retryBibleOfflineSync(
  translationId = DEFAULT_OFFLINE_TRANSLATION
): Promise<void> {
  return startBibleOfflineSync(translationId);
}

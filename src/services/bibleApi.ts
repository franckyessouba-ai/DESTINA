import { getBookByNr, getTranslationById } from '../data/bibleBooks';
import { readIdbChapter, searchIdbBible, writeIdbChapter } from '../lib/bibleIdb';
import type { BibleChapterData, BibleSearchResult } from '../types/bible';

const CACHE_KEY_PREFIX = 'destina_bible_ch_';
const CACHE_INDEX_KEY = 'destina_bible_cache_idx';
const MAX_CACHED_CHAPTERS = 120;

const STARTER_REFS_BY_TRANSLATION: Record<string, ReadonlyArray<readonly [number, number]>> = {
  ls1910: [
    [1, 1],
    [2, 20],
    [19, 1],
    [19, 23],
    [19, 51],
    [19, 91],
    [19, 121],
    [20, 3],
    [23, 40],
    [23, 53],
    [40, 5],
    [40, 6],
    [40, 7],
    [42, 15],
    [43, 1],
    [43, 3],
    [43, 14],
    [43, 15],
    [44, 2],
    [45, 8],
    [45, 12],
    [46, 13],
    [48, 5],
    [49, 6],
    [50, 4],
    [58, 11],
    [59, 1],
    [66, 21],
  ],
  web: [
    [1, 1],
    [19, 23],
    [40, 5],
    [43, 3],
    [45, 8],
    [46, 13],
    [50, 4],
  ],
};

function cacheKey(translation: string, bookNr: number, chapter: number): string {
  return `${CACHE_KEY_PREFIX}${translation}_${bookNr}_${chapter}`;
}

function readCachedChapter(
  translation: string,
  bookNr: number,
  chapter: number
): BibleChapterData | null {
  try {
    const raw = localStorage.getItem(cacheKey(translation, bookNr, chapter));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BibleChapterData;
    if (!parsed || !Array.isArray(parsed.verses) || parsed.verses.length === 0) return null;
    return { ...parsed, fromCache: true };
  } catch {
    return null;
  }
}

async function readStarterChapter(
  translationId: string,
  bookNr: number,
  chapter: number
): Promise<BibleChapterData | null> {
  const translation = getTranslationById(translationId);
  const book = getBookByNr(bookNr);

  const exactKey = `${translation.id}_${book.nr}_${chapter}`;
  const fallbackKey = translation.lang === 'fr' ? `ls1910_${book.nr}_${chapter}` : '';

  const starterMod = await import('../data/bibleOfflineStarter');
  const bundled =
    starterMod.OFFLINE_STARTER_CHAPTERS[exactKey] ||
    (fallbackKey ? starterMod.OFFLINE_STARTER_CHAPTERS[fallbackKey] : undefined);

  if (!bundled || bundled.length === 0) return null;

  const usingFallback = !starterMod.OFFLINE_STARTER_CHAPTERS[exactKey] && Boolean(fallbackKey);
  const effectiveTrans = usingFallback ? getTranslationById('ls1910') : translation;

  return {
    translation: effectiveTrans.id,
    translationName: effectiveTrans.name,
    bookNr: book.nr,
    bookName: book.name,
    chapter,
    name: `${book.name} ${chapter}`,
    verses: bundled.map((v) => ({
      chapter,
      verse: v.v,
      name: `${book.name} ${chapter}:${v.v}`,
      text: v.t,
    })),
    fromCache: true,
    fetchedAtMs: Date.now(),
  };
}

function writeCachedChapter(data: BibleChapterData): void {
  const key = cacheKey(data.translation, data.bookNr, data.chapter);
  try {
    const rawIdx = localStorage.getItem(CACHE_INDEX_KEY);
    let idx: string[] = rawIdx ? (JSON.parse(rawIdx) as string[]) : [];
    idx = [key, ...idx.filter((k) => k !== key)];
    while (idx.length > MAX_CACHED_CHAPTERS) {
      const removed = idx.pop();
      if (removed) localStorage.removeItem(removed);
    }
    localStorage.setItem(key, JSON.stringify({ ...data, fromCache: false }));
    localStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(idx));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCachedChaptersCount(): number {
  try {
    const raw = localStorage.getItem(CACHE_INDEX_KEY);
    if (!raw) return 0;
    const idx = JSON.parse(raw) as string[];
    return Array.isArray(idx) ? idx.length : 0;
  } catch {
    return 0;
  }
}

export interface OfflineChapterRef {
  bookNr: number;
  chapter: number;
  source: 'cached' | 'starter';
}

/**
 * Returns all chapters available immediately offline (from user's visited localStorage cache + bundled starter chapters).
 */
export function getAvailableOfflineChapterRefs(translationId: string): OfflineChapterRef[] {
  const translation = getTranslationById(translationId);
  const seen = new Set<string>();
  const refs: OfflineChapterRef[] = [];

  try {
    const rawIdx = localStorage.getItem(CACHE_INDEX_KEY);
    const idx: string[] = rawIdx ? (JSON.parse(rawIdx) as string[]) : [];
    const prefix = `${CACHE_KEY_PREFIX}${translation.id}_`;
    for (const k of idx) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const [bStr, cStr] = rest.split('_');
      const b = Number(bStr);
      const c = Number(cStr);
      if (!Number.isFinite(b) || !Number.isFinite(c)) continue;
      const id = `${b}_${c}`;
      if (!seen.has(id)) {
        seen.add(id);
        refs.push({ bookNr: b, chapter: c, source: 'cached' });
      }
    }
  } catch {
    // Ignore storage read errors
  }

  const starterKey = STARTER_REFS_BY_TRANSLATION[translation.id]
    ? translation.id
    : translation.lang === 'fr'
    ? 'ls1910'
    : 'web';
  const starters = STARTER_REFS_BY_TRANSLATION[starterKey] || [];
  for (const [b, c] of starters) {
    const id = `${b}_${c}`;
    if (!seen.has(id)) {
      seen.add(id);
      refs.push({ bookNr: b, chapter: c, source: 'starter' });
    }
  }

  return refs;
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

/**
 * Fetches a full chapter from the open GetBible v2 API (no key required, CORS enabled).
 * Always checks the local offline cache first, and serves bundled starter chapters immediately when offline.
 */
export async function fetchBibleChapter(
  translationId: string,
  bookNr: number,
  chapter: number,
  options?: { forceRefresh?: boolean }
): Promise<BibleChapterData> {
  const translation = getTranslationById(translationId);
  const book = getBookByNr(bookNr);

  if (!options?.forceRefresh) {
    const idbCached = await readIdbChapter(translation.id, book.nr, chapter);
    if (idbCached) return idbCached;
    const cached = readCachedChapter(translation.id, book.nr, chapter);
    if (cached) return cached;
  }

  // When offline, serve bundled starter chapters immediately with zero network wait
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const starter = await readStarterChapter(translation.id, book.nr, chapter);
    if (starter) return starter;
    throw new Error(
      'Ce chapitre n’est pas encore enregistré hors ligne. Sélectionnez un chapitre disponible hors ligne ci-dessous ou ouvrez-le une fois avec connexion.'
    );
  }

  const url = `https://api.getbible.net/v2/${encodeURIComponent(translation.id)}/${book.nr}/${chapter}.json`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      translation?: string;
      abbreviation?: string;
      book_nr?: number;
      book_name?: string;
      chapter?: number;
      name?: string;
      verses?: Array<{ chapter: number; verse: number; name?: string; text?: string }>;
    };

    const verses = Array.isArray(json.verses)
      ? json.verses.map((v) => ({
          chapter: Number(v.chapter || chapter),
          verse: Number(v.verse),
          name: v.name || `${book.name} ${chapter}:${v.verse}`,
          text: stripHtmlTags(String(v.text || '')),
        }))
      : [];

    if (verses.length === 0) {
      throw new Error('Aucun verset trouvé pour ce chapitre.');
    }

    const chapterData: BibleChapterData = {
      translation: translation.id,
      translationName: translation.name,
      bookNr: book.nr,
      bookName: book.name,
      chapter,
      name: `${book.name} ${chapter}`,
      verses,
      fromCache: false,
      fetchedAtMs: Date.now(),
    };

    writeCachedChapter(chapterData);
    void writeIdbChapter(chapterData);
    return chapterData;
  } catch (err) {
    const idbFallback = await readIdbChapter(translation.id, book.nr, chapter);
    if (idbFallback) return idbFallback;
    const fallback = readCachedChapter(translation.id, book.nr, chapter);
    if (fallback) return fallback;
    const starter = await readStarterChapter(translation.id, book.nr, chapter);
    if (starter) return starter;
    throw err instanceof Error
      ? new Error('Impossible de charger ce chapitre. Vérifiez votre connexion Internet.')
      : new Error('Erreur lors du chargement du chapitre.');
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Full-text keyword search across the entire 66-book Bible using bolls.life
 * strictly for public-domain / freely distributed translations (FRLSG, FRDBY, WEB).
 * Falls back to searching locally cached & bundled starter chapters when offline or for unsupported translations.
 */
export async function searchBibleKeywords(
  queryText: string,
  translationId: string
): Promise<{ results: BibleSearchResult[]; source: 'remote' | 'cache' }> {
  const cleaned = queryText.trim();
  if (cleaned.length < 2) return { results: [], source: 'cache' };

  const translation = getTranslationById(translationId);
  const bollsCode = translation.bollsSearchCode;

  if (bollsCode && (typeof navigator === 'undefined' || navigator.onLine)) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 9000);
    try {
      const url = `https://bolls.life/v2/find/${encodeURIComponent(
        bollsCode
      )}?search=${encodeURIComponent(cleaned)}&match_case=false&match_whole=false&limit=30`;
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) {
        const json = (await res.json()) as {
          results?: Array<{ book: number; chapter: number; verse: number; text: string }>;
        };
        const rawResults = Array.isArray(json.results) ? json.results : [];
        const results: BibleSearchResult[] = rawResults
          .filter((r) => r.book >= 1 && r.book <= 66 && r.chapter >= 1 && r.verse >= 1)
          .map((r) => ({
            translation: translation.id,
            bookNr: r.book,
            bookName: getBookByNr(r.book).name,
            chapter: r.chapter,
            verse: r.verse,
            text: stripHtmlTags(String(r.text || '')),
          }));
        return { results, source: 'remote' };
      }
    } catch {
      // Fall through to local cache search
    } finally {
      window.clearTimeout(timeout);
    }
  }

  // Fallback: search locally cached chapters + bundled starter chapters offline
  const normalizedQuery = cleaned
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const localResults: BibleSearchResult[] = [];
  const seenVerseKeys = new Set<string>();

  try {
    const idbMatches = await searchIdbBible(translation.id, normalizedQuery, 25);
    for (const m of idbMatches) {
      const vKey = `${m.bookNr}_${m.chapter}_${m.verse}`;
      if (!seenVerseKeys.has(vKey)) {
        seenVerseKeys.add(vKey);
        localResults.push(m);
      }
    }
    if (localResults.length >= 25) return { results: localResults, source: 'cache' };
  } catch {
    // Continue to localStorage/starter fallback
  }

  try {
    const rawIdx = localStorage.getItem(CACHE_INDEX_KEY);
    const idx: string[] = rawIdx ? (JSON.parse(rawIdx) as string[]) : [];
    for (const k of idx) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const ch = JSON.parse(raw) as BibleChapterData;
      for (const v of ch.verses) {
        const hay = v.text
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (hay.includes(normalizedQuery)) {
          seenVerseKeys.add(`${ch.bookNr}_${ch.chapter}_${v.verse}`);
          localResults.push({
            translation: ch.translation,
            bookNr: ch.bookNr,
            bookName: ch.bookName,
            chapter: ch.chapter,
            verse: v.verse,
            text: v.text,
          });
          if (localResults.length >= 25) return { results: localResults, source: 'cache' };
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const starterMod = await import('../data/bibleOfflineStarter');
    const starterPrefix =
      translation.id === 'web' ? 'web_' : translation.lang === 'fr' ? 'ls1910_' : `${translation.id}_`;
    for (const [key, verses] of Object.entries(starterMod.OFFLINE_STARTER_CHAPTERS)) {
      if (!key.startsWith(starterPrefix)) continue;
      const parts = key.split('_');
      const bNr = Number(parts[1]);
      const chNr = Number(parts[2]);
      const bMeta = getBookByNr(bNr);
      for (const v of verses) {
        const vKey = `${bNr}_${chNr}_${v.v}`;
        if (seenVerseKeys.has(vKey)) continue;
        const hay = v.t
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (hay.includes(normalizedQuery)) {
          seenVerseKeys.add(vKey);
          localResults.push({
            translation: translation.id,
            bookNr: bNr,
            bookName: bMeta.name,
            chapter: chNr,
            verse: v.v,
            text: v.t,
          });
          if (localResults.length >= 25) return { results: localResults, source: 'cache' };
        }
      }
    }
  } catch {
    // Ignore starter chunk errors
  }

  return { results: localResults, source: 'cache' };
}

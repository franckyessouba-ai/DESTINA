import { getBookByNr, getTranslationById } from '../data/bibleBooks';
import type { BibleChapterData, BibleSearchResult } from '../types/bible';

const CACHE_KEY_PREFIX = 'destina_bible_ch_';
const CACHE_INDEX_KEY = 'destina_bible_cache_idx';
const MAX_CACHED_CHAPTERS = 45;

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
 * Always checks the local offline cache first if preferOffline or when network fails.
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
    const cached = readCachedChapter(translation.id, book.nr, chapter);
    if (cached) return cached;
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
    return chapterData;
  } catch (err) {
    const fallback = readCachedChapter(translation.id, book.nr, chapter);
    if (fallback) return fallback;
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
 * Falls back to searching locally cached chapters when offline or for unsupported translations.
 */
export async function searchBibleKeywords(
  queryText: string,
  translationId: string
): Promise<{ results: BibleSearchResult[]; source: 'remote' | 'cache' }> {
  const cleaned = queryText.trim();
  if (cleaned.length < 2) return { results: [], source: 'cache' };

  const translation = getTranslationById(translationId);
  const bollsCode = translation.bollsSearchCode;

  if (bollsCode) {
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

  // Fallback: search locally cached chapters offline
  const normalizedQuery = cleaned
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const localResults: BibleSearchResult[] = [];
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
  return { results: localResults, source: 'cache' };
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Search,
  Share2,
  StickyNote,
  SunMoon,
  WifiOff,
  X,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_CATEGORIES_AT,
  BIBLE_CATEGORIES_NT,
  BIBLE_TRANSLATIONS,
  formatVerseReference,
  getAdjacentChapter,
  getBookByNr,
  getTranslationById,
  parseBibleReference,
} from '../../data/bibleBooks';
import {
  getBibleUI,
  getLocalizedBookName,
  getLocalizedCategory,
  getLocalizedLicenseNote,
  getLocalizedTestament,
} from '../../data/bibleLocalizedBooks';
import { useUI } from '../../context/LanguageContext';
import { useOnlineStatus } from '../../hooks/usePWAInstall';
import {
  fetchBibleChapter,
  getAvailableOfflineChapterRefs,
  searchBibleKeywords,
} from '../../services/bibleApi';
import type {
  BibleChapterData,
  BibleReferenceTarget,
  BibleSearchResult,
  BibleTestament,
  BibleUserItem,
  BibleVerseItem,
} from '../../types/bible';

interface BibleReaderTabProps {
  targetRef: BibleReferenceTarget | null;
  onTargetConsumed: () => void;
  translation: string;
  onChangeTranslation: (id: string) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  comfortMode: boolean;
  onToggleComfortMode: () => void;
  readChapters: Record<string, boolean>;
  onToggleChapterRead: (bookNr: number, chapter: number, bookName: string) => void;
  onRecordHistory: (bookNr: number, bookName: string, chapter: number) => void;
  userItems: BibleUserItem[];
  onSaveFavorite: (payload: {
    bookNr: number;
    bookName: string;
    chapter: number;
    verse: number;
    translation: string;
    reference: string;
    verseText: string;
  }) => Promise<void>;
  onSaveNote: (payload: {
    bookNr: number;
    bookName: string;
    chapter: number;
    verse: number;
    translation: string;
    reference: string;
    verseText: string;
    noteText: string;
  }) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'gold' | 'info') => void;
}

export const BibleReaderTab: React.FC<BibleReaderTabProps> = ({
  targetRef,
  onTargetConsumed,
  translation,
  onChangeTranslation,
  fontSize,
  onChangeFontSize,
  comfortMode,
  onToggleComfortMode,
  readChapters,
  onToggleChapterRead,
  onRecordHistory,
  userItems,
  onSaveFavorite,
  onSaveNote,
  onDeleteItem,
  onNotify,
}) => {
  const { lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const isOnline = useOnlineStatus();

  const [bookNr, setBookNr] = useState(43); // Jean par défaut
  const [chapter, setChapter] = useState(3);
  const [highlightVerse, setHighlightVerse] = useState<number | null>(null);
  const [chapterData, setChapterData] = useState<BibleChapterData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Book / chapter picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTestament, setPickerTestament] = useState<BibleTestament>('NT');
  const [pickerBookNr, setPickerBookNr] = useState<number | null>(null);

  // Search bar
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BibleSearchResult[] | null>(null);
  const [searchSource, setSearchSource] = useState<'remote' | 'cache'>('remote');

  // Selected verse actions & note modal
  const [selectedVerse, setSelectedVerse] = useState<BibleVerseItem | null>(null);
  const [noteModalVerse, setNoteModalVerse] = useState<BibleVerseItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const verseRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const book = getBookByNr(bookNr);
  const bookDisplayName = getLocalizedBookName(book.nr, book.name, lang);
  const currentTranslation = getTranslationById(translation);
  const chapterKey = `${bookNr}_${chapter}`;
  const isChapterRead = Boolean(readChapters[chapterKey]);
  const offlineRefs = useMemo(
    () => getAvailableOfflineChapterRefs(translation),
    [translation, chapterData]
  );
  const offlineRefSet = useMemo(
    () => new Set(offlineRefs.map((r) => `${r.bookNr}_${r.chapter}`)),
    [offlineRefs]
  );
  const offlineBookSet = useMemo(
    () => new Set(offlineRefs.map((r) => r.bookNr)),
    [offlineRefs]
  );

  const favoriteByRef = useMemo(() => {
    const map = new Map<string, BibleUserItem>();
    userItems.forEach((it) => {
      if (it.kind === 'favorite') {
        map.set(`${it.bookNr}_${it.chapter}_${it.verse}`, it);
      }
    });
    return map;
  }, [userItems]);

  const noteVerseSet = useMemo(() => {
    const s = new Set<string>();
    userItems.forEach((it) => {
      if (it.kind === 'note') s.add(`${it.bookNr}_${it.chapter}_${it.verse}`);
    });
    return s;
  }, [userItems]);

  // Apply external jump-to-reference from Studies / Sabbath School / Plans / Home
  useEffect(() => {
    if (!targetRef) return;
    setBookNr(targetRef.bookNr);
    setChapter(targetRef.chapter);
    setHighlightVerse(targetRef.verse || null);
    setSearchResults(null);
    onTargetConsumed();
  }, [targetRef, onTargetConsumed]);

  // Load chapter from GetBible API (with offline LRU cache)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelectedVerse(null);

    fetchBibleChapter(translation, bookNr, chapter)
      .then((data) => {
        if (cancelled) return;
        setChapterData(data);
        onRecordHistory(data.bookNr, data.bookName, data.chapter);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Erreur de chargement du chapitre.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [translation, bookNr, chapter]);

  // Scroll to highlighted verse when loaded
  useEffect(() => {
    if (!highlightVerse || !chapterData) return;
    const node = verseRefs.current[highlightVerse];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const vObj = chapterData.verses.find((v) => v.verse === highlightVerse);
      if (vObj) setSelectedVerse(vObj);
    }
  }, [highlightVerse, chapterData]);

  const goTo = (nextBookNr: number, nextChapter: number, nextVerse?: number) => {
    setBookNr(nextBookNr);
    setChapter(nextChapter);
    setHighlightVerse(nextVerse || null);
    setPickerOpen(false);
    setPickerBookNr(null);
    setSearchResults(null);
  };

  const handleAdjacent = (delta: -1 | 1) => {
    const next = getAdjacentChapter(bookNr, chapter, delta);
    if (!next) return;
    goTo(next.bookNr, next.chapter);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = searchInput.trim();
    if (!raw) {
      setSearchResults(null);
      return;
    }

    // 1. Try direct Bible reference first (e.g. "Jean 3:16", "Exode 20:8-11", "Ps 23")
    const parsedRef = parseBibleReference(raw);
    if (parsedRef) {
      goTo(parsedRef.bookNr, parsedRef.chapter, parsedRef.verse);
      const targetBook = getBookByNr(parsedRef.bookNr);
      const targetName = getLocalizedBookName(targetBook.nr, targetBook.name, lang);
      onNotify(
        bui.openingRef(`${targetName} ${parsedRef.chapter}${parsedRef.verse ? `:${parsedRef.verse}` : ''}`)
      );
      return;
    }

    // 2. Otherwise run full-text keyword search
    setSearching(true);
    try {
      const res = await searchBibleKeywords(raw, translation);
      setSearchResults(res.results);
      setSearchSource(res.source);
    } finally {
      setSearching(false);
    }
  };

  const handleToggleFavorite = async (v: BibleVerseItem) => {
    const key = `${bookNr}_${chapter}_${v.verse}`;
    const existing = favoriteByRef.get(key);
    if (existing) {
      await onDeleteItem(existing.id);
      onNotify(bui.verseRemovedFav, 'info');
      return;
    }
    await onSaveFavorite({
      bookNr,
      bookName: bookDisplayName,
      chapter,
      verse: v.verse,
      translation,
      reference: formatVerseReference(bookDisplayName, chapter, v.verse),
      verseText: v.text,
    });
    onNotify(bui.verseAddedFav);
  };

  const handleCopyVerse = async (v: BibleVerseItem) => {
    const ref = formatVerseReference(bookDisplayName, chapter, v.verse);
    const full = `« ${v.text} » — ${ref} (${currentTranslation.shortName})`;
    try {
      await navigator.clipboard.writeText(full);
      onNotify(bui.copied);
    } catch {
      onNotify(bui.copyUnavailable, 'info');
    }
  };

  const handleShareVerse = async (v: BibleVerseItem) => {
    const ref = formatVerseReference(bookDisplayName, chapter, v.verse);
    const full = `« ${v.text} » — ${ref} (${currentTranslation.shortName}) · DESTINA`;
    if (navigator.share) {
      try {
        await navigator.share({ title: ref, text: full });
        return;
      } catch {
        // User cancelled share
      }
    }
    await handleCopyVerse(v);
  };

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModalVerse || !noteDraft.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await onSaveNote({
        bookNr,
        bookName: bookDisplayName,
        chapter,
        verse: noteModalVerse.verse,
        translation,
        reference: formatVerseReference(bookDisplayName, chapter, noteModalVerse.verse),
        verseText: noteModalVerse.text,
        noteText: noteDraft.trim(),
      });
      setNoteDraft('');
      setNoteModalVerse(null);
      onNotify(bui.noteSavedToast);
    } finally {
      setSavingNote(false);
    }
  };

  const categoriesForPicker = pickerTestament === 'AT' ? BIBLE_CATEGORIES_AT : BIBLE_CATEGORIES_NT;
  const activePickerBook = pickerBookNr ? getBookByNr(pickerBookNr) : null;

  return (
    <div className="space-y-4">
      {/* Search bar: reference OR keyword */}
      <form onSubmit={(e) => void handleSearch(e)} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A9C5DC]/75" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={bui.searchPlaceholder}
            className="w-full min-h-[46px] rounded-xl border border-[#A9C5DC]/22 bg-[#0A1633]/85 pl-10 pr-9 text-sm text-white placeholder-[#A9C5DC]/55 focus:border-[#D4AF37] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchResults(null);
              }}
              aria-label={bui.clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-[#A9C5DC] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={searching}
          className="min-h-[46px] shrink-0 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#0A1633] transition hover:bg-[#E5CA70] disabled:opacity-50"
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : bui.searchBtn}
        </button>
      </form>

      {/* Search results panel */}
      {searchResults !== null && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#142B50]/90 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#E5CA70] font-medium">
              {bui.resultsCount(searchResults.length, searchInput)}
              {searchSource === 'cache' ? bui.offlineCacheTag : ''}
            </span>
            <button
              type="button"
              onClick={() => setSearchResults(null)}
              className="text-[#A9C5DC] hover:text-white"
            >
              {bui.close}
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-xs text-[#A9C5DC]">{bui.noResults}</p>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.bookNr}_${res.chapter}_${res.verse}_${idx}`}
                  type="button"
                  onClick={() => goTo(res.bookNr, res.chapter, res.verse)}
                  className="w-full rounded-xl border border-[#A9C5DC]/15 bg-[#0A1633]/75 p-3 text-left transition hover:border-[#D4AF37]/50"
                >
                  <p className="text-xs font-semibold text-[#D4AF37]">
                    {getLocalizedBookName(res.bookNr, res.bookName, lang)} {res.chapter}:{res.verse}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/90">{res.text}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Compact reader toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#A9C5DC]/18 bg-[#142B50]/75 p-2.5">
        <button
          type="button"
          onClick={() => {
            setPickerTestament(book.testament);
            setPickerBookNr(null);
            setPickerOpen(true);
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0A1633]/90 px-3.5 text-sm font-semibold text-white hover:border-[#D4AF37]"
        >
          <BookOpen className="h-4 w-4 text-[#D4AF37]" />
          <span>
            {bookDisplayName} {chapter}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={bui.chooseTranslationAria}
            value={translation}
            onChange={(e) => onChangeTranslation(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633]/90 px-2.5 text-xs font-medium text-[#E5CA70] focus:border-[#D4AF37] focus:outline-none"
          >
            {BIBLE_TRANSLATIONS.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.shortName}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-xl border border-[#A9C5DC]/20 bg-[#0A1633]/90">
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.max(14, fontSize - 2))}
              aria-label={bui.decreaseFontAria}
              className="min-h-[42px] min-w-[38px] text-xs font-semibold text-[#A9C5DC] hover:text-white"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.min(26, fontSize + 2))}
              aria-label={bui.increaseFontAria}
              className="min-h-[42px] min-w-[38px] border-l border-[#A9C5DC]/15 text-sm font-semibold text-[#A9C5DC] hover:text-white"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleComfortMode}
            title={comfortMode ? bui.comfortOnTitle : bui.comfortOffTitle}
            aria-label={bui.comfortToggleAria}
            className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition ${
              comfortMode
                ? 'border-[#D4AF37] bg-[#F5EFE0] text-[#2C2217]'
                : 'border-[#A9C5DC]/20 bg-[#0A1633]/90 text-[#A9C5DC] hover:text-white'
            }`}
          >
            <SunMoon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Chapter metadata line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#A9C5DC]">
        <div className="flex items-center gap-2">
          <span>{getLocalizedTestament(book.testament, lang)}</span>
          <span aria-hidden="true">·</span>
          <span>{getLocalizedCategory(book.category, lang)}</span>
          <span aria-hidden="true">·</span>
          <span>{currentTranslation.name}</span>
          {chapterData?.fromCache && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#E5CA70]">
                <WifiOff className="h-3 w-3" />
                {bui.offline}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleChapterRead(book.nr, chapter, bookDisplayName)}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition ${
            isChapterRead
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
              : 'border border-[#A9C5DC]/22 text-[#A9C5DC] hover:text-white'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{isChapterRead ? bui.chapterRead : bui.markAsRead}</span>
        </button>
      </div>

      {/* Chapter Reader Canvas */}
      <article
        className={`rounded-3xl border p-5 sm:p-8 transition-colors ${
          comfortMode
            ? 'border-[#D8CBB0] bg-[#F7F1E3] text-[#2A2218]'
            : 'border-[#A9C5DC]/18 bg-[#0E1E3C]/90 text-white/95'
        }`}
      >
        <div className="mb-5 flex items-baseline justify-between gap-3 border-b pb-4 border-current/10">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            {bookDisplayName} {chapter}
          </h2>
          <span className="text-xs opacity-70 tabular-nums">
            {bui.chapterOf(chapter, book.chapters)}
          </span>
        </div>

        {!isOnline && offlineRefs.length > 0 && (
          <div className="mb-4 rounded-2xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#E5CA70]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                {offlineRefs.length} chapitres disponibles hors ligne
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {offlineRefs.slice(0, 14).map((ref) => {
                const refBook = getBookByNr(ref.bookNr);
                const refName = getLocalizedBookName(refBook.nr, refBook.name, lang);
                const isActive = ref.bookNr === bookNr && ref.chapter === chapter;
                return (
                  <button
                    key={`${ref.bookNr}_${ref.chapter}`}
                    type="button"
                    onClick={() => goTo(ref.bookNr, ref.chapter)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0A1633]'
                        : comfortMode
                        ? 'border border-[#8C6A11]/30 bg-[#EFE6D2] text-[#2A2218]'
                        : 'border border-[#A9C5DC]/20 bg-[#0A1633]/80 text-white hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {refName} {ref.chapter}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 opacity-80">
            <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
            <p className="text-sm">{bui.loadingText}</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-400/35 bg-rose-500/12 p-6 text-center space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{error}</p>
              <p className="text-xs opacity-80">{bui.offlineReadableHint}</p>
            </div>
            {offlineRefs.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <p className="text-xs font-semibold text-[#E5CA70]">
                  Ouvrir un chapitre disponible hors ligne :
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {offlineRefs.slice(0, 14).map((ref) => {
                    const refBook = getBookByNr(ref.bookNr);
                    const refName = getLocalizedBookName(refBook.nr, refBook.name, lang);
                    return (
                      <button
                        key={`err-${ref.bookNr}_${ref.chapter}`}
                        type="button"
                        onClick={() => goTo(ref.bookNr, ref.chapter)}
                        className="min-h-[36px] rounded-xl border border-[#D4AF37]/40 bg-[#0A1633]/85 px-3 text-xs font-medium text-[#E5CA70] transition hover:border-[#D4AF37] hover:bg-[#142B50]"
                      >
                        {refName} {ref.chapter}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : chapterData ? (
          <div className="space-y-1.5 leading-relaxed" style={{ fontSize: `${fontSize}px`, lineHeight: 1.72 }}>
            {chapterData.verses.map((v) => {
              const vKey = `${bookNr}_${chapter}_${v.verse}`;
              const isFav = favoriteByRef.has(vKey);
              const hasNote = noteVerseSet.has(vKey);
              const isSelected = selectedVerse?.verse === v.verse || highlightVerse === v.verse;

              return (
                <div key={v.verse} className="space-y-1.5">
                  <button
                    ref={(el) => {
                      verseRefs.current[v.verse] = el;
                    }}
                    type="button"
                    onClick={() => {
                      setHighlightVerse(null);
                      setSelectedVerse(selectedVerse?.verse === v.verse ? null : v);
                    }}
                    className={`w-full text-left rounded-xl px-2.5 py-1.5 transition ${
                      isSelected
                        ? comfortMode
                          ? 'bg-[#D4AF37]/25 ring-1 ring-[#B89226]/50'
                          : 'bg-[#D4AF37]/18 ring-1 ring-[#D4AF37]/50'
                        : comfortMode
                        ? 'hover:bg-black/5'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <sup
                      className={`mr-2 font-sans text-[11px] font-bold tabular-nums ${
                        comfortMode ? 'text-[#8C6A11]' : 'text-[#D4AF37]'
                      }`}
                    >
                      {v.verse}
                    </sup>
                    <span className="font-display tracking-[0.005em]">{v.text}</span>
                    {(isFav || hasNote) && (
                      <span className="ml-2 inline-flex items-center gap-1 align-middle text-[11px] opacity-80">
                        {isFav && <BookmarkCheck className="inline h-3.5 w-3.5 text-[#D4AF37]" />}
                        {hasNote && <StickyNote className="inline h-3.5 w-3.5 text-[#A9C5DC]" />}
                      </span>
                    )}
                  </button>

                  {selectedVerse?.verse === v.verse && (
                    <div
                      className={`flex flex-wrap items-center gap-1.5 px-2 py-2 rounded-xl border ${
                        comfortMode
                          ? 'border-[#D4AF37]/40 bg-[#EFE6D2]'
                          : 'border-[#D4AF37]/30 bg-[#0A1633]/90'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(v)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium bg-[#D4AF37]/18 text-[#D4AF37] hover:bg-[#D4AF37]/28"
                      >
                        {isFav ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                        <span>{isFav ? bui.favRemove : bui.favAdd}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteDraft('');
                          setNoteModalVerse(v);
                        }}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                          comfortMode
                            ? 'border-[#8C6A11]/30 text-[#2A2218]'
                            : 'border-[#A9C5DC]/25 text-white'
                        }`}
                      >
                        <StickyNote className="h-3.5 w-3.5" />
                        <span>{bui.addNote}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyVerse(v)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                          comfortMode
                            ? 'border-[#8C6A11]/30 text-[#2A2218]'
                            : 'border-[#A9C5DC]/25 text-white'
                        }`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{bui.copy}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareVerse(v)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                          comfortMode
                            ? 'border-[#8C6A11]/30 text-[#2A2218]'
                            : 'border-[#A9C5DC]/25 text-white'
                        }`}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>{bui.share}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Previous / Next chapter navigation */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-current/12 pt-5">
          <button
            type="button"
            disabled={bookNr === 1 && chapter === 1}
            onClick={() => handleAdjacent(-1)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition disabled:opacity-35 ${
              comfortMode
                ? 'border-[#8C6A11]/35 text-[#2A2218] hover:bg-black/5'
                : 'border-[#A9C5DC]/25 text-white hover:border-[#D4AF37]'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{bui.prevChapter}</span>
          </button>
          <button
            type="button"
            disabled={bookNr === 66 && chapter === 22}
            onClick={() => handleAdjacent(1)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition disabled:opacity-35 ${
              comfortMode
                ? 'border-[#8C6A11]/35 text-[#2A2218] hover:bg-black/5'
                : 'border-[#A9C5DC]/25 text-white hover:border-[#D4AF37]'
            }`}
          >
            <span>{bui.nextChapter}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-[11px] opacity-60">
          {bui.sourceLabel}: {currentTranslation.name} —{' '}
          {getLocalizedLicenseNote(currentTranslation.id, currentTranslation.licenseNote, lang)}.
        </p>
      </article>

      {/* Book & Chapter Picker Modal (66 books organized by testament & category) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#060D20]/85 p-0 sm:p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/25 bg-[#0F2142] shadow-2xl overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#A9C5DC]/30 sm:hidden shrink-0" />
            <div className="flex items-center justify-between border-b border-[#A9C5DC]/15 px-5 py-3.5 shrink-0">
              <h2 className="font-display text-2xl text-white">
                {activePickerBook
                  ? bui.pickerChapterTitle(
                      getLocalizedBookName(activePickerBook.nr, activePickerBook.name, lang)
                    )
                  : bui.pickerBooksTitle}
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label={bui.close}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#A9C5DC] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {activePickerBook ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <button
                  type="button"
                  onClick={() => setPickerBookNr(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>{bui.backToBooks}</span>
                </button>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                  {Array.from({ length: activePickerBook.chapters }, (_, i) => i + 1).map((ch) => {
                    const isRead = Boolean(readChapters[`${activePickerBook.nr}_${ch}`]);
                    const isCurrent = activePickerBook.nr === bookNr && ch === chapter;
                    const isOfflineReady = offlineRefSet.has(`${activePickerBook.nr}_${ch}`);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => goTo(activePickerBook.nr, ch)}
                        className={`relative min-h-[44px] rounded-xl border text-sm font-semibold tabular-nums transition ${
                          isCurrent
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A1633]'
                            : isRead
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                            : isOfflineReady
                            ? 'border-[#D4AF37]/45 bg-[#142B50] text-[#E5CA70]'
                            : 'border-[#A9C5DC]/20 bg-[#0A1633]/75 text-white hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {ch}
                        {isOfflineReady && !isCurrent && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#D4AF37]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 p-4 pb-2 shrink-0">
                  {([
                    { id: 'AT', label: bui.otTab },
                    { id: 'NT', label: bui.ntTab },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPickerTestament(t.id)}
                      className={`min-h-[44px] rounded-xl border text-xs font-semibold transition ${
                        pickerTestament === t.id
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#E5CA70]'
                          : 'border-[#A9C5DC]/20 bg-[#0A1633]/60 text-[#A9C5DC] hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto px-4 pb-5 space-y-5">
                  {!isOnline && offlineRefs.length > 0 && (
                    <p className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-2 text-[11px] text-[#E5CA70]">
                      Hors ligne : les livres et chapitres marqués d’un point doré sont prêts à être lus sans connexion.
                    </p>
                  )}
                  {categoriesForPicker.map((cat) => {
                    const booksInCat = BIBLE_BOOKS.filter((b) => b.category === cat);
                    return (
                      <div key={cat} className="space-y-2">
                        <h3 className="text-xs font-semibold text-[#D4AF37]">
                          {getLocalizedCategory(cat, lang)}
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {booksInCat.map((b) => {
                            const hasOfflineBook = offlineBookSet.has(b.nr);
                            return (
                              <button
                                key={b.nr}
                                type="button"
                                onClick={() => setPickerBookNr(b.nr)}
                                className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 text-left text-xs font-medium transition ${
                                  b.nr === bookNr
                                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#E5CA70]'
                                    : hasOfflineBook && !isOnline
                                    ? 'border-[#D4AF37]/40 bg-[#142B50]/90 text-white'
                                    : 'border-[#A9C5DC]/16 bg-[#0A1633]/70 text-white hover:border-[#D4AF37]/50'
                                }`}
                              >
                                <span className="truncate">
                                  {getLocalizedBookName(b.nr, b.name, lang)}
                                </span>
                                <span className="ml-1.5 inline-flex items-center gap-1.5 shrink-0 text-[10px] text-[#A9C5DC]/75 tabular-nums">
                                  {hasOfflineBook && (
                                    <span
                                      aria-hidden="true"
                                      className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]"
                                    />
                                  )}
                                  {b.chapters}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Personal Note Modal */}
      {noteModalVerse && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNoteModalVerse(null);
          }}
        >
          <form
            onSubmit={(e) => void handleSubmitNote(e)}
            className="w-full max-w-md rounded-3xl border border-[#A9C5DC]/25 bg-[#142B50] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl text-white">
                {bui.noteTitle(formatVerseReference(bookDisplayName, chapter, noteModalVerse.verse))}
              </h3>
              <button
                type="button"
                onClick={() => setNoteModalVerse(null)}
                aria-label={bui.close}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#A9C5DC] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rounded-xl bg-[#0A1633]/70 p-3 text-xs italic text-[#A9C5DC] leading-relaxed">
              « {noteModalVerse.text} »
            </p>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={bui.notePlaceholder}
              className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] p-3 text-sm text-white placeholder-[#A9C5DC]/50 focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setNoteModalVerse(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                {bui.cancel}
              </button>
              <button
                type="submit"
                disabled={savingNote || !noteDraft.trim()}
                className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] text-xs font-bold text-[#0A1633] hover:bg-[#E5CA70] disabled:opacity-50"
              >
                {savingNote ? bui.savingNote : bui.saveNote}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

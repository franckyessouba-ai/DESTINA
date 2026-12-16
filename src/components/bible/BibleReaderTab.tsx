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
import { fetchBibleChapter, searchBibleKeywords } from '../../services/bibleApi';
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
  const currentTranslation = getTranslationById(translation);
  const chapterKey = `${bookNr}_${chapter}`;
  const isChapterRead = Boolean(readChapters[chapterKey]);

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
      onNotify(
        `Ouverture de ${getBookByNr(parsedRef.bookNr).name} ${parsedRef.chapter}${
          parsedRef.verse ? `:${parsedRef.verse}` : ''
        }`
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
      onNotify('Verset retiré des favoris.', 'info');
      return;
    }
    await onSaveFavorite({
      bookNr,
      bookName: book.name,
      chapter,
      verse: v.verse,
      translation,
      reference: formatVerseReference(book.name, chapter, v.verse),
      verseText: v.text,
    });
    onNotify('Verset ajouté à tes favoris.');
  };

  const handleCopyVerse = async (v: BibleVerseItem) => {
    const ref = formatVerseReference(book.name, chapter, v.verse);
    const full = `« ${v.text} » — ${ref} (${currentTranslation.shortName})`;
    try {
      await navigator.clipboard.writeText(full);
      onNotify('Verset copié.');
    } catch {
      onNotify('Copie non disponible sur ce navigateur.', 'info');
    }
  };

  const handleShareVerse = async (v: BibleVerseItem) => {
    const ref = formatVerseReference(book.name, chapter, v.verse);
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
        bookName: book.name,
        chapter,
        verse: noteModalVerse.verse,
        translation,
        reference: formatVerseReference(book.name, chapter, noteModalVerse.verse),
        verseText: noteModalVerse.text,
        noteText: noteDraft.trim(),
      });
      setNoteDraft('');
      setNoteModalVerse(null);
      onNotify('Note personnelle enregistrée.');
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
            placeholder="Référence (ex. Jean 3:16) ou mot-clé (ex. sabbat, paix)…"
            className="w-full min-h-[46px] rounded-xl border border-[#A9C5DC]/22 bg-[#0A1633]/85 pl-10 pr-9 text-sm text-white placeholder-[#A9C5DC]/55 focus:border-[#D4AF37] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchResults(null);
              }}
              aria-label="Effacer la recherche"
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
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Chercher'}
        </button>
      </form>

      {/* Search results panel */}
      {searchResults !== null && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#142B50]/90 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#E5CA70] font-medium">
              {searchResults.length} résultat{searchResults.length > 1 ? 's' : ''} pour « {searchInput} »
              {searchSource === 'cache' ? ' (hors connexion · cache local)' : ''}
            </span>
            <button
              type="button"
              onClick={() => setSearchResults(null)}
              className="text-[#A9C5DC] hover:text-white"
            >
              Fermer
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-xs text-[#A9C5DC]">
              Aucun verset trouvé. Essayez un autre mot-clé ou une référence précise (ex. Exode 20:8).
            </p>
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
                    {res.bookName} {res.chapter}:{res.verse}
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
            {book.name} {chapter}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choisir la traduction biblique"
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
              aria-label="Réduire la taille du texte"
              className="min-h-[42px] min-w-[38px] text-xs font-semibold text-[#A9C5DC] hover:text-white"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.min(26, fontSize + 2))}
              aria-label="Agrandir la taille du texte"
              className="min-h-[42px] min-w-[38px] border-l border-[#A9C5DC]/15 text-sm font-semibold text-[#A9C5DC] hover:text-white"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleComfortMode}
            title={comfortMode ? 'Revenir au thème bleu nuit' : 'Mode lecture confortable'}
            aria-label="Basculer le mode lecture confortable"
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
          <span>{book.testament === 'AT' ? 'Ancien Testament' : 'Nouveau Testament'}</span>
          <span aria-hidden="true">·</span>
          <span>{book.category}</span>
          <span aria-hidden="true">·</span>
          <span>{currentTranslation.name}</span>
          {chapterData?.fromCache && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#E5CA70]">
                <WifiOff className="h-3 w-3" />
                Hors connexion
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleChapterRead(book.nr, chapter, book.name)}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition ${
            isChapterRead
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
              : 'border border-[#A9C5DC]/22 text-[#A9C5DC] hover:text-white'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{isChapterRead ? 'Chapitre lu' : 'Marquer comme lu'}</span>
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
            {book.name} {chapter}
          </h2>
          <span className="text-xs opacity-70 tabular-nums">
            Chapitre {chapter} / {book.chapters}
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 opacity-80">
            <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37]" />
            <p className="text-sm">Chargement du texte biblique…</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-400/35 bg-rose-500/12 p-6 text-center space-y-2">
            <p className="text-sm font-medium">{error}</p>
            <p className="text-xs opacity-80">
              Les chapitres déjà consultés restent lisibles hors connexion.
            </p>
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
                        <span>{isFav ? 'Retirer' : 'Favori'}</span>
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
                        <span>Ajouter une note</span>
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
                        <span>Copier</span>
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
                        <span>Partager</span>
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
            <span>Chapitre précédent</span>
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
            <span>Chapitre suivant</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-[11px] opacity-60">
          Source : {currentTranslation.name} — {currentTranslation.licenseNote}.
        </p>
      </article>

      {/* Book & Chapter Picker Modal (66 books organized by testament & category) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-[#060D20]/85 p-0 sm:p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[86dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#A9C5DC]/25 bg-[#0F2142] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#A9C5DC]/15 px-5 py-3.5 shrink-0">
              <h2 className="font-display text-2xl text-white">
                {activePickerBook ? `${activePickerBook.name} · Choisir un chapitre` : 'Les 66 livres de la Bible'}
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Fermer"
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
                  <span>Retour aux livres</span>
                </button>
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                  {Array.from({ length: activePickerBook.chapters }, (_, i) => i + 1).map((ch) => {
                    const isRead = Boolean(readChapters[`${activePickerBook.nr}_${ch}`]);
                    const isCurrent = activePickerBook.nr === bookNr && ch === chapter;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => goTo(activePickerBook.nr, ch)}
                        className={`min-h-[44px] rounded-xl border text-sm font-semibold tabular-nums transition ${
                          isCurrent
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0A1633]'
                            : isRead
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                            : 'border-[#A9C5DC]/20 bg-[#0A1633]/75 text-white hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 p-4 pb-2 shrink-0">
                  {([
                    { id: 'AT', label: 'Ancien Testament (39)' },
                    { id: 'NT', label: 'Nouveau Testament (27)' },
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
                  {categoriesForPicker.map((cat) => {
                    const booksInCat = BIBLE_BOOKS.filter((b) => b.category === cat);
                    return (
                      <div key={cat} className="space-y-2">
                        <h3 className="text-xs font-semibold text-[#D4AF37]">{cat}</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {booksInCat.map((b) => (
                            <button
                              key={b.nr}
                              type="button"
                              onClick={() => setPickerBookNr(b.nr)}
                              className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 text-left text-xs font-medium transition ${
                                b.nr === bookNr
                                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#E5CA70]'
                                  : 'border-[#A9C5DC]/16 bg-[#0A1633]/70 text-white hover:border-[#D4AF37]/50'
                              }`}
                            >
                              <span className="truncate">{b.name}</span>
                              <span className="ml-1 shrink-0 text-[10px] text-[#A9C5DC]/75 tabular-nums">
                                {b.chapters}
                              </span>
                            </button>
                          ))}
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
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#060D20]/80 p-4 backdrop-blur-sm"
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
                Note · {formatVerseReference(book.name, chapter, noteModalVerse.verse)}
              </h3>
              <button
                type="button"
                onClick={() => setNoteModalVerse(null)}
                aria-label="Fermer"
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
              placeholder="Écrivez votre méditation, une prière ou ce que ce verset vous inspire…"
              className="w-full rounded-xl border border-[#A9C5DC]/25 bg-[#0A1633] p-3 text-sm text-white placeholder-[#A9C5DC]/50 focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setNoteModalVerse(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#A9C5DC]/25 text-xs font-medium text-[#A9C5DC] hover:text-white"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={savingNote || !noteDraft.trim()}
                className="flex-1 min-h-[44px] rounded-xl bg-[#D4AF37] text-xs font-bold text-[#0A1633] hover:bg-[#E5CA70] disabled:opacity-50"
              >
                {savingNote ? 'Enregistrement…' : 'Enregistrer la note'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  GraduationCap,
  Heart,
  Library,
  Sparkles,
} from 'lucide-react';
import { parseBibleReference } from '../data/bibleBooks';
import { getBibleUI } from '../data/bibleLocalizedBooks';
import { useUI } from '../context/LanguageContext';
import {
  addBibleUserItem,
  DEFAULT_BIBLE_PROGRESS,
  deleteBibleUserItem,
  fetchBibleProgress,
  fetchBibleUserItems,
  loadLocalBibleItems,
  loadLocalBibleProgress,
  saveBibleProgress,
  saveLocalBibleItems,
  saveLocalBibleProgress,
} from '../services/bibleFirestoreService';
import type {
  BibleProgressState,
  BibleReferenceTarget,
  BibleResourceDoc,
  BibleSubSection,
  BibleUserItem,
} from '../types/bible';
import { BibleReaderTab } from './bible/BibleReaderTab';
import {
  AdventistStudiesTab,
  BibleLibraryTab,
  EGWLibraryTab,
  MeditationsTab,
  ReadingPlansTab,
} from './bible/BibleSections';

const BIBLE_HERO_IMG = '/src/assets/images/destina_bible_hero_1797434329135.jpg';

interface BibleScreenProps {
  uid: string;
  isDemoMode: boolean;
  initialSubSection?: BibleSubSection;
  initialRef?: BibleReferenceTarget | null;
  onInitialConsumed: () => void;
  customResources: BibleResourceDoc[];
  onNotify: (text: string, tone?: 'gold' | 'info') => void;
  externalProgressVersion?: number;
}

const SUB_TABS: {
  id: BibleSubSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'reader', label: 'Ma Bible', icon: BookOpen },
  { id: 'studies', label: 'Études (28)', icon: GraduationCap },
  { id: 'meditations', label: 'Méditations', icon: Sparkles },
  { id: 'plans', label: 'Plans (8)', icon: CalendarDays },
  { id: 'egw', label: 'Ellen G. White', icon: Library },
  { id: 'library', label: 'Favoris & Notes', icon: Bookmark },
];

export const BibleScreen: React.FC<BibleScreenProps> = ({
  uid,
  isDemoMode,
  initialSubSection,
  initialRef,
  onInitialConsumed,
  customResources,
  onNotify,
  externalProgressVersion = 0,
}) => {
  const { ui, lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const [subTab, setSubTab] = useState<BibleSubSection>(initialSubSection || 'reader');
  const [targetRef, setTargetRef] = useState<BibleReferenceTarget | null>(initialRef || null);
  const [progress, setProgress] = useState<BibleProgressState>(() =>
    uid ? loadLocalBibleProgress(uid) : DEFAULT_BIBLE_PROGRESS
  );
  const [userItems, setUserItems] = useState<BibleUserItem[]>(() =>
    uid ? loadLocalBibleItems(uid) : []
  );
  const [syncing, setSyncing] = useState(false);
  const [sessionTranslation, setSessionTranslation] = useState<string | null>(null);

  // Switch seamlessly to World English Bible when app language is English without forcing a Firestore write
  const effectiveTranslation =
    sessionTranslation ||
    (lang === 'en' && progress.preferredTranslation === 'ls1910'
      ? 'web'
      : progress.preferredTranslation);

  // Sync external initial navigation intents (e.g. from HomeScreen daily verse)
  useEffect(() => {
    if (initialSubSection || initialRef) {
      if (initialSubSection) setSubTab(initialSubSection);
      if (initialRef) setTargetRef(initialRef);
      onInitialConsumed();
    }
  }, [initialSubSection, initialRef, onInitialConsumed]);

  // Load persisted progress & favorites/notes (single bounded read batch, 0 listeners)
  useEffect(() => {
    if (!uid) return;
    if (isDemoMode) {
      setProgress(loadLocalBibleProgress(uid));
      setUserItems(loadLocalBibleItems(uid));
      return;
    }
    let cancelled = false;
    setSyncing(true);
    Promise.all([fetchBibleProgress(uid), fetchBibleUserItems(uid)])
      .then(([p, items]) => {
        if (cancelled) return;
        setProgress(p);
        setUserItems(items);
      })
      .catch(() => {
        if (cancelled) return;
        setProgress(loadLocalBibleProgress(uid));
        setUserItems(loadLocalBibleItems(uid));
      })
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid, isDemoMode, externalProgressVersion]);

  const persistProgress = useCallback(
    (updater: (prev: BibleProgressState) => BibleProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        if (isDemoMode) {
          saveLocalBibleProgress(uid, next);
        } else {
          void saveBibleProgress(uid, next).catch(() => {
            onNotify(bui.progressLocalOnly, 'info');
          });
        }
        return next;
      });
    },
    [uid, isDemoMode, onNotify, bui]
  );

  const handleOpenRef = useCallback(
    (refText: string) => {
      const parsed = parseBibleReference(refText);
      if (!parsed) {
        onNotify(bui.refNotFound(refText), 'info');
        return;
      }
      setTargetRef(parsed);
      setSubTab('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [onNotify, bui]
  );

  const handleToggleChapterRead = useCallback(
    (bookNr: number, chapter: number, bookName: string) => {
      const key = `${bookNr}_${chapter}`;
      let markedRead = false;
      persistProgress((prev) => {
        const nextRead = { ...prev.readChapters };
        if (nextRead[key]) {
          delete nextRead[key];
          markedRead = false;
        } else {
          nextRead[key] = true;
          markedRead = true;
        }
        return { ...prev, readChapters: nextRead };
      });
      onNotify(
        markedRead
          ? bui.chapterMarkedRead(bookName, chapter)
          : bui.chapterUnmarkedRead(bookName, chapter),
        markedRead ? 'gold' : 'info'
      );
    },
    [persistProgress, onNotify, bui]
  );

  const handleRecordHistory = useCallback(
    (bookNr: number, bookName: string, chapter: number) => {
      persistProgress((prev) => {
        const filtered = prev.history.filter(
          (h) => !(h.bookNr === bookNr && h.chapter === chapter)
        );
        return {
          ...prev,
          history: [
            { bookNr, bookName, chapter, visitedAtMs: Date.now() },
            ...filtered,
          ].slice(0, 25),
        };
      });
    },
    [persistProgress]
  );

  const handleSaveFavorite = useCallback(
    async (payload: {
      bookNr: number;
      bookName: string;
      chapter: number;
      verse: number;
      translation: string;
      reference: string;
      verseText: string;
    }) => {
      const now = Date.now();
      if (isDemoMode) {
        const item: BibleUserItem = {
          id: `local-fav-${now}`,
          userId: uid,
          kind: 'favorite',
          ...payload,
          noteText: '',
          createdAtMs: now,
          updatedAtMs: now,
        };
        setUserItems((prev) => {
          const next = [item, ...prev];
          saveLocalBibleItems(uid, next);
          return next;
        });
        onNotify(bui.favAdded(payload.reference));
        return;
      }
      try {
        const id = await addBibleUserItem(uid, {
          kind: 'favorite',
          ...payload,
          noteText: '',
        });
        const item: BibleUserItem = {
          id,
          userId: uid,
          kind: 'favorite',
          ...payload,
          noteText: '',
          createdAtMs: now,
          updatedAtMs: now,
        };
        setUserItems((prev) => {
          const next = [item, ...prev];
          saveLocalBibleItems(uid, next);
          return next;
        });
        onNotify(bui.favSaved(payload.reference));
      } catch {
        onNotify(bui.favError, 'info');
      }
    },
    [uid, isDemoMode, onNotify, bui]
  );

  const handleSaveNote = useCallback(
    async (payload: {
      bookNr: number;
      bookName: string;
      chapter: number;
      verse: number;
      translation: string;
      reference: string;
      verseText: string;
      noteText: string;
    }) => {
      const now = Date.now();
      if (isDemoMode) {
        const item: BibleUserItem = {
          id: `local-note-${now}`,
          userId: uid,
          kind: 'note',
          ...payload,
          createdAtMs: now,
          updatedAtMs: now,
        };
        setUserItems((prev) => {
          const next = [item, ...prev];
          saveLocalBibleItems(uid, next);
          return next;
        });
        onNotify(bui.noteSavedOn(payload.reference));
        return;
      }
      try {
        const id = await addBibleUserItem(uid, {
          kind: 'note',
          ...payload,
        });
        const item: BibleUserItem = {
          id,
          userId: uid,
          kind: 'note',
          ...payload,
          createdAtMs: now,
          updatedAtMs: now,
        };
        setUserItems((prev) => {
          const next = [item, ...prev];
          saveLocalBibleItems(uid, next);
          return next;
        });
        onNotify(bui.noteSavedOn(payload.reference));
      } catch {
        onNotify(bui.noteError, 'info');
      }
    },
    [uid, isDemoMode, onNotify, bui]
  );

  const handleDeleteItem = useCallback(
    async (itemId: string) => {
      setUserItems((prev) => {
        const next = prev.filter((i) => i.id !== itemId);
        saveLocalBibleItems(uid, next);
        return next;
      });
      if (!isDemoMode && !itemId.startsWith('local-')) {
        try {
          await deleteBibleUserItem(uid, itemId);
        } catch {
          onNotify(bui.deletedLocal, 'info');
          return;
        }
      }
      onNotify(bui.itemRemoved, 'info');
    },
    [uid, isDemoMode, onNotify, bui]
  );

  const handleToggleStudy = useCallback(
    (studyId: string) => {
      let done = false;
      persistProgress((prev) => {
        const next = { ...prev.completedStudies };
        if (next[studyId]) {
          delete next[studyId];
          done = false;
        } else {
          next[studyId] = true;
          done = true;
        }
        return { ...prev, completedStudies: next };
      });
      onNotify(done ? bui.studyDone : bui.studyReopened, done ? 'gold' : 'info');
    },
    [persistProgress, onNotify, bui]
  );

  const handleTogglePlanDay = useCallback(
    (planId: string, day: number) => {
      persistProgress((prev) => {
        const existing = prev.readingPlans[planId] || {
          completedDays: [],
          updatedAtMs: Date.now(),
        };
        const setDays = new Set(existing.completedDays);
        if (setDays.has(day)) setDays.delete(day);
        else setDays.add(day);
        return {
          ...prev,
          readingPlans: {
            ...prev.readingPlans,
            [planId]: {
              completedDays: Array.from(setDays).sort((a, b) => a - b),
              updatedAtMs: Date.now(),
            },
          },
        };
      });
    },
    [persistProgress]
  );

  const readChaptersCount = useMemo(
    () => Object.values(progress.readChapters).filter(Boolean).length,
    [progress.readChapters]
  );

  const completedStudiesCount = useMemo(
    () => Object.values(progress.completedStudies).filter(Boolean).length,
    [progress.completedStudies]
  );

  return (
    <div className="space-y-5 pb-10">
      {/* Serene Hero Banner */}
      <header className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/25 bg-[#0F2142]">
        <div className="relative h-36 sm:h-44 overflow-hidden">
          <img
            src={BIBLE_HERO_IMG}
            alt={bui.heroImgAlt}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1633] via-[#0A1633]/60 to-[#0A1633]/25" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF37] font-medium">
                {ui.bibleHeroKicker}
              </p>
              <h1 className="mt-0.5 font-display text-3xl sm:text-4xl font-semibold text-white">
                {ui.bibleTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#A9C5DC]">
                {ui.bibleSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#A9C5DC] shrink-0">
              <span className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A1633]/75 px-3 py-1.5 tabular-nums">
                <BookOpen className="h-3.5 w-3.5 text-[#D4AF37]" />
                {readChaptersCount} {bui.chShort}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A1633]/75 px-3 py-1.5 tabular-nums">
                <Heart className="h-3.5 w-3.5 text-[#D4AF37]" />
                {userItems.length}
              </span>
              {completedStudiesCount > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/30 bg-[#0A1633]/75 px-3 py-1.5 tabular-nums">
                  <GraduationCap className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {completedStudiesCount}/28
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Sub-navigation bar */}
        <nav
          aria-label={bui.subNavAria}
          className="flex items-center gap-1.5 overflow-x-auto border-t border-[#A9C5DC]/15 bg-[#0A1633]/85 px-3 py-2.5 no-scrollbar"
        >
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            const localizedLabel =
              t.id === 'reader'
                ? ui.bibleTabReader
                : t.id === 'studies'
                ? ui.bibleTabStudies
                : t.id === 'meditations'
                ? ui.bibleTabMeditations
                : t.id === 'plans'
                ? ui.bibleTabPlans
                : t.id === 'egw'
                ? ui.bibleTabEgw
                : ui.bibleTabLibrary;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-medium transition whitespace-nowrap ${
                  active
                    ? 'bg-[#D4AF37] text-[#0A1633] font-semibold'
                    : 'text-[#A9C5DC] hover:bg-[#142B50] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{localizedLabel}</span>
              </button>
            );
          })}
          {syncing && (
            <span className="ml-auto shrink-0 px-2 text-[11px] text-[#A9C5DC]/70">
              Sync…
            </span>
          )}
        </nav>
      </header>

      {/* Active section content */}
      {subTab === 'reader' && (
        <BibleReaderTab
          targetRef={targetRef}
          onTargetConsumed={() => setTargetRef(null)}
          translation={effectiveTranslation}
          onChangeTranslation={(id) => {
            setSessionTranslation(id);
            persistProgress((prev) => ({ ...prev, preferredTranslation: id }));
          }}
          fontSize={progress.fontSize}
          onChangeFontSize={(size) =>
            persistProgress((prev) => ({ ...prev, fontSize: Math.max(14, Math.min(26, size)) }))
          }
          comfortMode={progress.comfortMode}
          onToggleComfortMode={() =>
            persistProgress((prev) => ({ ...prev, comfortMode: !prev.comfortMode }))
          }
          readChapters={progress.readChapters}
          onToggleChapterRead={handleToggleChapterRead}
          onRecordHistory={handleRecordHistory}
          userItems={userItems}
          onSaveFavorite={handleSaveFavorite}
          onSaveNote={handleSaveNote}
          onDeleteItem={handleDeleteItem}
          onNotify={onNotify}
        />
      )}

      {subTab === 'studies' && (
        <AdventistStudiesTab
          completedStudies={progress.completedStudies}
          onToggleComplete={handleToggleStudy}
          onOpenRef={handleOpenRef}
          customResources={customResources}
        />
      )}

      {subTab === 'meditations' && (
        <MeditationsTab
          onOpenRef={handleOpenRef}
          customResources={customResources}
        />
      )}

      {subTab === 'plans' && (
        <ReadingPlansTab
          readingPlansProgress={progress.readingPlans}
          onTogglePlanDay={handleTogglePlanDay}
          onOpenRef={handleOpenRef}
          customResources={customResources}
        />
      )}

      {subTab === 'egw' && (
        <EGWLibraryTab
          onOpenRef={handleOpenRef}
          customResources={customResources}
        />
      )}

      {subTab === 'library' && (
        <BibleLibraryTab
          progress={progress}
          userItems={userItems}
          onDeleteItem={handleDeleteItem}
          onOpenRef={handleOpenRef}
        />
      )}
    </div>
  );
};

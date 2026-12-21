import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  GraduationCap,
  Library,
  RefreshCw,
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
import {
  getBibleSyncState,
  retryBibleOfflineSync,
  subscribeBibleSync,
  type BibleSyncState,
} from '../services/bibleOfflineSync';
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
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'reader', icon: BookOpen },
  { id: 'studies', icon: GraduationCap },
  { id: 'meditations', icon: Sparkles },
  { id: 'plans', icon: CalendarDays },
  { id: 'egw', icon: Library },
  { id: 'library', icon: Bookmark },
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
  const { ui, x, lang } = useUI();
  const bui = useMemo(() => getBibleUI(lang), [lang]);
  const [subTab, setSubTab] = useState<BibleSubSection>(initialSubSection || 'reader');
  const [subMenuOpen, setSubMenuOpen] = useState(false);
  const subMenuRef = useRef<HTMLDivElement>(null);
  const [targetRef, setTargetRef] = useState<BibleReferenceTarget | null>(initialRef || null);
  const [progress, setProgress] = useState<BibleProgressState>(() =>
    uid ? loadLocalBibleProgress(uid) : DEFAULT_BIBLE_PROGRESS
  );
  const [userItems, setUserItems] = useState<BibleUserItem[]>(() =>
    uid ? loadLocalBibleItems(uid) : []
  );
  const [, setSyncing] = useState(false);
  const [sessionTranslation, setSessionTranslation] = useState<string | null>(null);
  const [offlineSync, setOfflineSync] = useState<BibleSyncState>(() => getBibleSyncState());

  useEffect(() => {
    return subscribeBibleSync(setOfflineSync);
  }, []);

  useEffect(() => {
    if (!subMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (subMenuRef.current && !subMenuRef.current.contains(e.target as Node)) {
        setSubMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSubMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [subMenuOpen]);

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

  const getTabLabel = (id: BibleSubSection): string => {
    const raw =
      id === 'reader'
        ? ui.bibleTabReader
        : id === 'studies'
        ? x.bibleStudiesLabel
        : id === 'meditations'
        ? ui.bibleTabMeditations
        : id === 'plans'
        ? x.biblePlansLabel
        : id === 'egw'
        ? ui.bibleTabEgw
        : ui.bibleTabLibrary;
    return raw.replace(/\s*\(\d+\)\s*/g, '').trim();
  };

  const activeTabMeta = SUB_TABS.find((t) => t.id === subTab) || SUB_TABS[0];
  const ActiveTabIcon = activeTabMeta.icon;

  return (
    <div className="space-y-5 pb-10">
      {/* Serene Hero Banner */}
      <header className="relative overflow-visible rounded-3xl border border-[#D4AF37]/25 bg-[#0F2142]">
        <div className="relative h-36 sm:h-44 overflow-hidden rounded-t-3xl">
          <img
            src={BIBLE_HERO_IMG}
            alt={bui.heroImgAlt}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1633] via-[#0A1633]/60 to-[#0A1633]/25" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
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
        </div>

        {/* Single compact Section dropdown button (closed by default) */}
        <div
          ref={subMenuRef}
          className="relative flex flex-wrap items-center justify-between gap-2 border-t border-[#A9C5DC]/15 bg-[#0A1633]/85 px-4 py-2.5 rounded-b-3xl"
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setSubMenuOpen((v) => !v)}
              aria-expanded={subMenuOpen}
              aria-label={bui.subNavAria}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                subMenuOpen
                  ? 'border-[#D4AF37]/70 bg-[#D4AF37]/16 text-[#F2CE5B]'
                  : 'border-[#A9C5DC]/22 bg-[#102244]/90 text-[#F5D76E] hover:border-[#D4AF37]/50'
              }`}
            >
              <ActiveTabIcon className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
              <span>
                {x.bibleSectionLabel} : {getTabLabel(subTab)}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#D4AF37] transition-transform duration-200 ${
                  subMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {subMenuOpen && (
              <div className="absolute left-0 mt-2 w-60 rounded-2xl border border-[#D4AF37]/30 bg-[#0D1D3B]/98 p-1.5 shadow-2xl backdrop-blur-md z-30 space-y-0.5">
                {SUB_TABS.map((t) => {
                  const Icon = t.icon;
                  const active = subTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSubTab(t.id);
                        setSubMenuOpen(false);
                      }}
                      className={`flex w-full min-h-[40px] items-center justify-between gap-2 rounded-xl px-3 text-left text-xs font-medium transition ${
                        active
                          ? 'bg-[#D4AF37]/20 text-[#F2CE5B]'
                          : 'text-[#A9C5DC] hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{getTabLabel(t.id)}</span>
                      </span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {offlineSync.status === 'downloading' && (
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 text-[11px] text-[#E5CA70]"
            >
              <Download className="h-3.5 w-3.5 shrink-0 animate-pulse" aria-hidden="true" />
              <span>Téléchargement de la Bible pour lecture hors-ligne... {offlineSync.percent} %</span>
            </div>
          )}
          {offlineSync.status === 'complete' && (
            <div
              role="status"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300"
            >
              <span>Bible disponible hors-ligne ✓</span>
            </div>
          )}
          {offlineSync.status === 'error' && (
            <button
              type="button"
              onClick={() => void retryBibleOfflineSync()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 text-[11px] font-medium text-amber-200 transition hover:bg-amber-400/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
            >
              <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Réessayer le téléchargement</span>
            </button>
          )}
        </div>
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

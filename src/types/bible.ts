export type BibleTestament = 'AT' | 'NT';

export type BibleCategory =
  | 'Pentateuque'
  | 'Livres historiques'
  | 'Livres poétiques'
  | 'Grands prophètes'
  | 'Petits prophètes'
  | 'Évangiles'
  | 'Actes'
  | 'Épîtres de Paul'
  | 'Épîtres générales'
  | 'Apocalypse';

export interface BibleBookMeta {
  nr: number; // 1..66 canonical order (matches api.getbible.net/v2)
  name: string;
  abbrev: string;
  aliases: string[];
  testament: BibleTestament;
  category: BibleCategory;
  chapters: number;
}

export interface BibleTranslation {
  id: string; // api.getbible.net translation code
  name: string;
  shortName: string;
  lang: string;
  licenseNote: string;
  bollsSearchCode?: string; // only legal public-domain / free distribution translations
}

export interface BibleVerseItem {
  chapter: number;
  verse: number;
  name: string;
  text: string;
}

export interface BibleChapterData {
  translation: string;
  translationName: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  name: string;
  verses: BibleVerseItem[];
  fromCache?: boolean;
  fetchedAtMs: number;
}

export interface BibleSearchResult {
  translation: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string; // plain text, stripped of any markup
}

export interface BibleReferenceTarget {
  bookNr: number;
  chapter: number;
  verse?: number;
  verseEnd?: number;
}

export interface BibleUserItem {
  id: string;
  userId: string;
  kind: 'favorite' | 'note';
  bookNr: number;
  bookName: string;
  chapter: number;
  verse: number;
  verseEnd?: number;
  translation: string;
  reference: string;
  verseText: string;
  noteText: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BibleHistoryEntry {
  bookNr: number;
  bookName: string;
  chapter: number;
  visitedAtMs: number;
}

export interface SavedDailyVerse {
  reference: string;
  text: string;
  dateKey: string;
  savedAtMs: number;
}

export interface ReadingPlanProgress {
  completedDays: number[];
  updatedAtMs: number;
}

export interface SabbathLessonProgress {
  completedDays: number[];
  notes: Record<string, string>;
  updatedAtMs: number;
}

export interface BibleProgressState {
  readChapters: Record<string, boolean>; // key: "bookNr_chapter"
  completedStudies: Record<string, boolean>;
  readingPlans: Record<string, ReadingPlanProgress>;
  sabbathProgress: Record<string, SabbathLessonProgress>;
  history: BibleHistoryEntry[];
  savedDailyVerses: SavedDailyVerse[];
  preferredTranslation: string;
  fontSize: number; // 14..26
  comfortMode: boolean;
}

export interface AdventistStudy {
  id: string;
  number: number; // 1..28
  title: string;
  group: string;
  intro: string;
  passages: string[]; // clickable refs like "2 Timothée 3:16-17"
  sections: { heading: string; content: string }[];
  extraRefs: string[];
  questions: string[];
  application: string;
  conclusion: string;
  isCustom?: boolean;
}

export interface SabbathLessonDay {
  dayIndex: number; // 0 = Samedi .. 6 = Vendredi
  dayLabel: string;
  title: string;
  passages: string[];
  commentary: string;
  question: string;
}

export interface SabbathLesson {
  id: string;
  weekLabel: string;
  quarterLabel: string;
  title: string;
  memoryVerseRef: string;
  memoryVerseText: string;
  introduction: string;
  days: SabbathLessonDay[];
  isCurrent?: boolean;
  isCustom?: boolean;
}

export interface MeditationItem {
  id: string;
  theme: string;
  title: string;
  verseRef: string;
  verseText: string;
  body: string;
  explanation: string;
  application: string;
  prayer: string;
  isCustom?: boolean;
}

export interface ReadingPlanDay {
  day: number;
  title: string;
  passages: string[];
}

export interface ReadingPlan {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  category: string;
  days: ReadingPlanDay[];
  isCustom?: boolean;
}

export interface EGWBookEntry {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  category: string;
  summary: string;
  chaptersOutline: string[];
  biblicalThemes: string[];
  officialUrl: string;
  bibliographicNote: string;
  isCustomExcerpt?: boolean;
  excerptText?: string;
  excerptChapter?: string;
}

export interface DailyVerseEnriched {
  dateKey: string;
  reference: string;
  text: string;
  theme: string;
  meditation: string;
  explanation: string;
  application: string;
  prayer: string;
  isAdminOverride?: boolean;
}

export type BibleResourceType =
  | 'daily_verse'
  | 'meditation'
  | 'bible_study'
  | 'reading_plan'
  | 'sabbath_lesson'
  | 'egw_resource';

export interface BibleResourceDoc {
  id: string;
  type: BibleResourceType;
  title: string;
  subtitle: string;
  reference: string;
  content: string;
  extra: string;
  theme: string;
  status: 'published' | 'draft';
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type BibleSubSection =
  | 'reader'
  | 'studies'
  | 'meditations'
  | 'plans'
  | 'egw'
  | 'library';

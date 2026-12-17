import type { BibleBookMeta, BibleCategory, BibleReferenceTarget, BibleTranslation } from '../types/bible';

export const BIBLE_TRANSLATIONS: BibleTranslation[] = [
  {
    id: 'ls1910',
    name: 'Louis Segond (1910)',
    shortName: 'LSG 1910',
    lang: 'fr',
    licenseNote: 'Édition historique libre de diffusion (CrossWire / domaine public en France)',
    bollsSearchCode: 'FRLSG',
  },
  {
    id: 'darby',
    name: 'Bible de Darby (1890)',
    shortName: 'Darby',
    lang: 'fr',
    licenseNote: 'Domaine public',
    bollsSearchCode: 'FRDBY',
  },
  {
    id: 'martin',
    name: 'Bible David Martin (1744)',
    shortName: 'Martin 1744',
    lang: 'fr',
    licenseNote: 'Domaine public',
  },
  {
    id: 'web',
    name: 'World English Bible',
    shortName: 'WEB (EN)',
    lang: 'en',
    licenseNote: 'Domaine public (Anglais)',
    bollsSearchCode: 'WEB',
  },
  {
    id: 'valera',
    name: 'Reina Valera (1909)',
    shortName: 'RV 1909 (ES)',
    lang: 'es',
    licenseNote: 'Libre de diffusion CrossWire (Espagnol)',
  },
  {
    id: 'almeida',
    name: 'Almeida Atualizada',
    shortName: 'Almeida (PT)',
    lang: 'pt',
    licenseNote: 'Licence GPL (Portugais)',
  },
];

export const BIBLE_CATEGORIES_AT: BibleCategory[] = [
  'Pentateuque',
  'Livres historiques',
  'Livres poétiques',
  'Grands prophètes',
  'Petits prophètes',
];

export const BIBLE_CATEGORIES_NT: BibleCategory[] = [
  'Évangiles',
  'Actes',
  'Épîtres de Paul',
  'Épîtres générales',
  'Apocalypse',
];

// Canonical 66 books (39 Old Testament + 27 New Testament = 1,189 chapters)
export const BIBLE_BOOKS: BibleBookMeta[] = [
  // Pentateuque (5)
  { nr: 1, name: 'Genèse', abbrev: 'Gen', aliases: ['genese', 'gen', 'gn', 'genesis'], testament: 'AT', category: 'Pentateuque', chapters: 50 },
  { nr: 2, name: 'Exode', abbrev: 'Ex', aliases: ['exode', 'exo', 'ex', 'exodus'], testament: 'AT', category: 'Pentateuque', chapters: 40 },
  { nr: 3, name: 'Lévitique', abbrev: 'Lév', aliases: ['levitique', 'lev', 'lv', 'leviticus'], testament: 'AT', category: 'Pentateuque', chapters: 27 },
  { nr: 4, name: 'Nombres', abbrev: 'Nom', aliases: ['nombres', 'nom', 'nb', 'num', 'numbers'], testament: 'AT', category: 'Pentateuque', chapters: 36 },
  { nr: 5, name: 'Deutéronome', abbrev: 'Deut', aliases: ['deuteronome', 'deut', 'dt', 'deuteronomy'], testament: 'AT', category: 'Pentateuque', chapters: 34 },

  // Livres historiques (12)
  { nr: 6, name: 'Josué', abbrev: 'Jos', aliases: ['josue', 'jos', 'joshua'], testament: 'AT', category: 'Livres historiques', chapters: 24 },
  { nr: 7, name: 'Juges', abbrev: 'Jug', aliases: ['juges', 'jug', 'jg', 'judges'], testament: 'AT', category: 'Livres historiques', chapters: 21 },
  { nr: 8, name: 'Ruth', abbrev: 'Ruth', aliases: ['ruth', 'rt', 'ru'], testament: 'AT', category: 'Livres historiques', chapters: 4 },
  { nr: 9, name: '1 Samuel', abbrev: '1 Sam', aliases: ['1samuel', '1sam', '1s', '1 sa'], testament: 'AT', category: 'Livres historiques', chapters: 31 },
  { nr: 10, name: '2 Samuel', abbrev: '2 Sam', aliases: ['2samuel', '2sam', '2s', '2 sa'], testament: 'AT', category: 'Livres historiques', chapters: 24 },
  { nr: 11, name: '1 Rois', abbrev: '1 R', aliases: ['1rois', '1r', '1ro', '1kings'], testament: 'AT', category: 'Livres historiques', chapters: 22 },
  { nr: 12, name: '2 Rois', abbrev: '2 R', aliases: ['2rois', '2r', '2ro', '2kings'], testament: 'AT', category: 'Livres historiques', chapters: 25 },
  { nr: 13, name: '1 Chroniques', abbrev: '1 Chr', aliases: ['1chroniques', '1chr', '1ch', '1chronicles', '1chron'], testament: 'AT', category: 'Livres historiques', chapters: 29 },
  { nr: 14, name: '2 Chroniques', abbrev: '2 Chr', aliases: ['2chroniques', '2chr', '2ch', '2chronicles', '2chron'], testament: 'AT', category: 'Livres historiques', chapters: 36 },
  { nr: 15, name: 'Esdras', abbrev: 'Esd', aliases: ['esdras', 'esd', 'ezra'], testament: 'AT', category: 'Livres historiques', chapters: 10 },
  { nr: 16, name: 'Néhémie', abbrev: 'Néh', aliases: ['nehemie', 'neh', 'ne', 'nehemiah'], testament: 'AT', category: 'Livres historiques', chapters: 13 },
  { nr: 17, name: 'Esther', abbrev: 'Est', aliases: ['esther', 'est', 'es'], testament: 'AT', category: 'Livres historiques', chapters: 10 },

  // Livres poétiques (5)
  { nr: 18, name: 'Job', abbrev: 'Job', aliases: ['job', 'jb'], testament: 'AT', category: 'Livres poétiques', chapters: 42 },
  { nr: 19, name: 'Psaumes', abbrev: 'Ps', aliases: ['psaumes', 'psaume', 'ps', 'psa', 'psalms', 'psalm'], testament: 'AT', category: 'Livres poétiques', chapters: 150 },
  { nr: 20, name: 'Proverbes', abbrev: 'Prov', aliases: ['proverbes', 'proverbe', 'prov', 'pr', 'proverbs'], testament: 'AT', category: 'Livres poétiques', chapters: 31 },
  { nr: 21, name: 'Ecclésiaste', abbrev: 'Ecc', aliases: ['ecclesiaste', 'ecc', 'ec', 'ecclesiastes'], testament: 'AT', category: 'Livres poétiques', chapters: 12 },
  { nr: 22, name: 'Cantique des cantiques', abbrev: 'Cant', aliases: ['cantique des cantiques', 'cantique', 'cant', 'ct', 'songofsolomon', 'song'], testament: 'AT', category: 'Livres poétiques', chapters: 8 },

  // Grands prophètes (5)
  { nr: 23, name: 'Ésaïe', abbrev: 'És', aliases: ['esaie', 'es', 'isa', 'isaiah'], testament: 'AT', category: 'Grands prophètes', chapters: 66 },
  { nr: 24, name: 'Jérémie', abbrev: 'Jér', aliases: ['jeremie', 'jer', 'jr', 'jeremiah'], testament: 'AT', category: 'Grands prophètes', chapters: 52 },
  { nr: 25, name: 'Lamentations', abbrev: 'Lam', aliases: ['lamentations', 'lam', 'la'], testament: 'AT', category: 'Grands prophètes', chapters: 5 },
  { nr: 26, name: 'Ézéchiel', abbrev: 'Éz', aliases: ['ezechiel', 'ez', 'eze', 'ezekiel'], testament: 'AT', category: 'Grands prophètes', chapters: 48 },
  { nr: 27, name: 'Daniel', abbrev: 'Dan', aliases: ['daniel', 'dan', 'dn'], testament: 'AT', category: 'Grands prophètes', chapters: 12 },

  // Petits prophètes (12)
  { nr: 28, name: 'Osée', abbrev: 'Os', aliases: ['osee', 'os', 'hosea'], testament: 'AT', category: 'Petits prophètes', chapters: 14 },
  { nr: 29, name: 'Joël', abbrev: 'Joël', aliases: ['joel', 'jl'], testament: 'AT', category: 'Petits prophètes', chapters: 3 },
  { nr: 30, name: 'Amos', abbrev: 'Am', aliases: ['amos', 'am'], testament: 'AT', category: 'Petits prophètes', chapters: 9 },
  { nr: 31, name: 'Abdias', abbrev: 'Abd', aliases: ['abdias', 'abd', 'obadiah'], testament: 'AT', category: 'Petits prophètes', chapters: 1 },
  { nr: 32, name: 'Jonas', abbrev: 'Jon', aliases: ['jonas', 'jon', 'jonah'], testament: 'AT', category: 'Petits prophètes', chapters: 4 },
  { nr: 33, name: 'Michée', abbrev: 'Mic', aliases: ['michee', 'mic', 'mi', 'micah'], testament: 'AT', category: 'Petits prophètes', chapters: 7 },
  { nr: 34, name: 'Nahum', abbrev: 'Nah', aliases: ['nahum', 'nah', 'na'], testament: 'AT', category: 'Petits prophètes', chapters: 3 },
  { nr: 35, name: 'Habacuc', abbrev: 'Hab', aliases: ['habacuc', 'habakuk', 'hab', 'habakkuk'], testament: 'AT', category: 'Petits prophètes', chapters: 3 },
  { nr: 36, name: 'Sophonie', abbrev: 'Soph', aliases: ['sophonie', 'soph', 'so', 'zephaniah'], testament: 'AT', category: 'Petits prophètes', chapters: 3 },
  { nr: 37, name: 'Aggée', abbrev: 'Agg', aliases: ['aggee', 'agg', 'ag', 'haggai'], testament: 'AT', category: 'Petits prophètes', chapters: 2 },
  { nr: 38, name: 'Zacharie', abbrev: 'Zach', aliases: ['zacharie', 'zach', 'za', 'zechariah'], testament: 'AT', category: 'Petits prophètes', chapters: 14 },
  { nr: 39, name: 'Malachie', abbrev: 'Mal', aliases: ['malachie', 'mal', 'ml', 'malachi'], testament: 'AT', category: 'Petits prophètes', chapters: 4 },

  // Évangiles (4)
  { nr: 40, name: 'Matthieu', abbrev: 'Matt', aliases: ['matthieu', 'matt', 'mat', 'mt', 'matthew'], testament: 'NT', category: 'Évangiles', chapters: 28 },
  { nr: 41, name: 'Marc', abbrev: 'Mc', aliases: ['marc', 'mc', 'mr', 'mark'], testament: 'NT', category: 'Évangiles', chapters: 16 },
  { nr: 42, name: 'Luc', abbrev: 'Lc', aliases: ['luc', 'lc', 'luke'], testament: 'NT', category: 'Évangiles', chapters: 24 },
  { nr: 43, name: 'Jean', abbrev: 'Jn', aliases: ['jean', 'jn', 'john'], testament: 'NT', category: 'Évangiles', chapters: 21 },

  // Actes (1)
  { nr: 44, name: 'Actes', abbrev: 'Ac', aliases: ['actes', 'ac', 'act', 'acts'], testament: 'NT', category: 'Actes', chapters: 28 },

  // Épîtres de Paul (14 including Hébreux in traditional ordering)
  { nr: 45, name: 'Romains', abbrev: 'Rom', aliases: ['romains', 'rom', 'rm', 'romans'], testament: 'NT', category: 'Épîtres de Paul', chapters: 16 },
  { nr: 46, name: '1 Corinthiens', abbrev: '1 Cor', aliases: ['1corinthiens', '1cor', '1co', '1corinthians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 16 },
  { nr: 47, name: '2 Corinthiens', abbrev: '2 Cor', aliases: ['2corinthiens', '2cor', '2co', '2corinthians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 13 },
  { nr: 48, name: 'Galates', abbrev: 'Gal', aliases: ['galates', 'gal', 'ga', 'galatians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 6 },
  { nr: 49, name: 'Éphésiens', abbrev: 'Éph', aliases: ['ephesiens', 'eph', 'ep', 'ephesians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 6 },
  { nr: 50, name: 'Philippiens', abbrev: 'Phil', aliases: ['philippiens', 'phil', 'ph', 'philippians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 4 },
  { nr: 51, name: 'Colossiens', abbrev: 'Col', aliases: ['colossiens', 'col', 'colossians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 4 },
  { nr: 52, name: '1 Thessaloniciens', abbrev: '1 Thess', aliases: ['1thessaloniciens', '1thess', '1th', '1thessalonians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 5 },
  { nr: 53, name: '2 Thessaloniciens', abbrev: '2 Thess', aliases: ['2thessaloniciens', '2thess', '2th', '2thessalonians'], testament: 'NT', category: 'Épîtres de Paul', chapters: 3 },
  { nr: 54, name: '1 Timothée', abbrev: '1 Tim', aliases: ['1timothee', '1tim', '1ti', '1timothy'], testament: 'NT', category: 'Épîtres de Paul', chapters: 6 },
  { nr: 55, name: '2 Timothée', abbrev: '2 Tim', aliases: ['2timothee', '2tim', '2ti', '2timothy'], testament: 'NT', category: 'Épîtres de Paul', chapters: 4 },
  { nr: 56, name: 'Tite', abbrev: 'Tite', aliases: ['tite', 'tit', 'tt', 'titus'], testament: 'NT', category: 'Épîtres de Paul', chapters: 3 },
  { nr: 57, name: 'Philémon', abbrev: 'Phm', aliases: ['philemon', 'phm'], testament: 'NT', category: 'Épîtres de Paul', chapters: 1 },
  { nr: 58, name: 'Hébreux', abbrev: 'Héb', aliases: ['hebreux', 'heb', 'he', 'hebrews'], testament: 'NT', category: 'Épîtres de Paul', chapters: 13 },

  // Épîtres générales (7)
  { nr: 59, name: 'Jacques', abbrev: 'Jac', aliases: ['jacques', 'jac', 'jc', 'james'], testament: 'NT', category: 'Épîtres générales', chapters: 5 },
  { nr: 60, name: '1 Pierre', abbrev: '1 Pi', aliases: ['1pierre', '1pi', '1p', '1pet', '1peter'], testament: 'NT', category: 'Épîtres générales', chapters: 5 },
  { nr: 61, name: '2 Pierre', abbrev: '2 Pi', aliases: ['2pierre', '2pi', '2p', '2pet', '2peter'], testament: 'NT', category: 'Épîtres générales', chapters: 3 },
  { nr: 62, name: '1 Jean', abbrev: '1 Jn', aliases: ['1jean', '1jn', '1j', '1john'], testament: 'NT', category: 'Épîtres générales', chapters: 5 },
  { nr: 63, name: '2 Jean', abbrev: '2 Jn', aliases: ['2jean', '2jn', '2j', '2john'], testament: 'NT', category: 'Épîtres générales', chapters: 1 },
  { nr: 64, name: '3 Jean', abbrev: '3 Jn', aliases: ['3jean', '3jn', '3j', '3john'], testament: 'NT', category: 'Épîtres générales', chapters: 1 },
  { nr: 65, name: 'Jude', abbrev: 'Jude', aliases: ['jude', 'jd'], testament: 'NT', category: 'Épîtres générales', chapters: 1 },

  // Apocalypse (1)
  { nr: 66, name: 'Apocalypse', abbrev: 'Apoc', aliases: ['apocalypse', 'apoc', 'ap', 'rev', 'revelation'], testament: 'NT', category: 'Apocalypse', chapters: 22 },
];

export const TOTAL_BIBLE_CHAPTERS = BIBLE_BOOKS.reduce((acc, b) => acc + b.chapters, 0);

export function getBookByNr(nr: number): BibleBookMeta {
  return BIBLE_BOOKS.find((b) => b.nr === nr) || BIBLE_BOOKS[0];
}

export function getTranslationById(id: string): BibleTranslation {
  return BIBLE_TRANSLATIONS.find((t) => t.id === id) || BIBLE_TRANSLATIONS[0];
}

function normalizeBookKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, '')
    .replace(/\s+/g, '');
}

/**
 * Parses French/English references like:
 * - "Jean 3:16"
 * - "Exode 20:8-11"
 * - "Psaume 23"
 * - "1 Corinthiens 13:4-7"
 * - "Apoc 14.6"
 */
export function parseBibleReference(input: string): BibleReferenceTarget | null {
  const cleaned = input.trim();
  if (!cleaned) return null;

  const match = cleaned.match(
    /^([1-3]?\s*[A-Za-zÀ-ÿ]+(?:\s+(?:des|of)\s+[A-Za-zÀ-ÿ]+)?)\s+(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/i
  );
  if (!match) return null;

  const bookRaw = normalizeBookKey(match[1]);
  const chapter = Number(match[2]);
  const verse = match[3] ? Number(match[3]) : undefined;
  const verseEnd = match[4] ? Number(match[4]) : undefined;

  if (!Number.isFinite(chapter) || chapter < 1) return null;

  const found = BIBLE_BOOKS.find((b) => {
    if (normalizeBookKey(b.name) === bookRaw) return true;
    if (normalizeBookKey(b.abbrev) === bookRaw) return true;
    return b.aliases.some((a) => normalizeBookKey(a) === bookRaw);
  });

  // Prefix fallback for queries like "Apocal 14:6" or "Matt 5"
  const book =
    found ||
    BIBLE_BOOKS.find(
      (b) => bookRaw.length >= 3 && normalizeBookKey(b.name).startsWith(bookRaw)
    );

  if (!book || chapter > book.chapters) return null;

  return {
    bookNr: book.nr,
    chapter,
    verse: verse && verse > 0 ? verse : undefined,
    verseEnd: verseEnd && verseEnd > 0 ? verseEnd : undefined,
  };
}

export function getAdjacentChapter(
  bookNr: number,
  chapter: number,
  delta: -1 | 1
): { bookNr: number; chapter: number } | null {
  const book = getBookByNr(bookNr);
  if (delta === 1) {
    if (chapter < book.chapters) return { bookNr, chapter: chapter + 1 };
    if (bookNr < 66) return { bookNr: bookNr + 1, chapter: 1 };
    return null;
  }
  if (chapter > 1) return { bookNr, chapter: chapter - 1 };
  if (bookNr > 1) {
    const prevBook = getBookByNr(bookNr - 1);
    return { bookNr: prevBook.nr, chapter: prevBook.chapters };
  }
  return null;
}

export function formatVerseReference(
  bookName: string,
  chapter: number,
  verse: number,
  verseEnd?: number
): string {
  if (verseEnd && verseEnd > verse) {
    return `${bookName} ${chapter}:${verse}-${verseEnd}`;
  }
  return `${bookName} ${chapter}:${verse}`;
}

import type { BibleCategory, BibleTestament } from '../types/bible';

export const BIBLE_BOOK_NAMES_EN: Record<number, string> = {
  1: 'Genesis',
  2: 'Exodus',
  3: 'Leviticus',
  4: 'Numbers',
  5: 'Deuteronomy',
  6: 'Joshua',
  7: 'Judges',
  8: 'Ruth',
  9: '1 Samuel',
  10: '2 Samuel',
  11: '1 Kings',
  12: '2 Kings',
  13: '1 Chronicles',
  14: '2 Chronicles',
  15: 'Ezra',
  16: 'Nehemiah',
  17: 'Esther',
  18: 'Job',
  19: 'Psalms',
  20: 'Proverbs',
  21: 'Ecclesiastes',
  22: 'Song of Solomon',
  23: 'Isaiah',
  24: 'Jeremiah',
  25: 'Lamentations',
  26: 'Ezekiel',
  27: 'Daniel',
  28: 'Hosea',
  29: 'Joel',
  30: 'Amos',
  31: 'Obadiah',
  32: 'Jonah',
  33: 'Micah',
  34: 'Nahum',
  35: 'Habakkuk',
  36: 'Zephaniah',
  37: 'Haggai',
  38: 'Zechariah',
  39: 'Malachi',
  40: 'Matthew',
  41: 'Mark',
  42: 'Luke',
  43: 'John',
  44: 'Acts',
  45: 'Romans',
  46: '1 Corinthians',
  47: '2 Corinthians',
  48: 'Galatians',
  49: 'Ephesians',
  50: 'Philippians',
  51: 'Colossians',
  52: '1 Thessalonians',
  53: '2 Thessalonians',
  54: '1 Timothy',
  55: '2 Timothy',
  56: 'Titus',
  57: 'Philemon',
  58: 'Hebrews',
  59: 'James',
  60: '1 Peter',
  61: '2 Peter',
  62: '1 John',
  63: '2 John',
  64: '3 John',
  65: 'Jude',
  66: 'Revelation',
};

export const BIBLE_CATEGORIES_EN: Record<BibleCategory, string> = {
  Pentateuque: 'Pentateuch',
  'Livres historiques': 'Historical Books',
  'Livres poétiques': 'Poetic Books',
  'Grands prophètes': 'Major Prophets',
  'Petits prophètes': 'Minor Prophets',
  Évangiles: 'Gospels',
  Actes: 'Acts',
  'Épîtres de Paul': 'Pauline Epistles',
  'Épîtres générales': 'General Epistles',
  Apocalypse: 'Revelation',
};

export const BIBLE_TESTAMENT_EN: Record<BibleTestament, string> = {
  AT: 'Old Testament',
  NT: 'New Testament',
};

export const BIBLE_TRANSLATION_LICENSE_EN: Record<string, string> = {
  ls1910: 'Historical freely distributed edition (CrossWire / public domain in France)',
  darby: 'Public domain',
  martin: 'Public domain',
  web: 'Public domain (English)',
  valera: 'Freely distributed by CrossWire (Spanish)',
  almeida: 'GPL license (Portuguese)',
};

export function getLocalizedBookName(bookNr: number, fallbackName: string, lang: string): string {
  if (lang === 'en') {
    return BIBLE_BOOK_NAMES_EN[bookNr] || fallbackName;
  }
  return fallbackName;
}

export function getLocalizedCategory(category: BibleCategory, lang: string): string {
  if (lang === 'en') {
    return BIBLE_CATEGORIES_EN[category] || category;
  }
  return category;
}

export function getLocalizedTestament(testament: BibleTestament, lang: string): string {
  if (lang === 'en') {
    return BIBLE_TESTAMENT_EN[testament];
  }
  return testament === 'AT' ? 'Ancien Testament' : 'Nouveau Testament';
}

export function getLocalizedLicenseNote(translationId: string, fallbackNote: string, lang: string): string {
  if (lang === 'en') {
    return BIBLE_TRANSLATION_LICENSE_EN[translationId] || fallbackNote;
  }
  return fallbackNote;
}

/**
 * Translates a French Bible reference display string like "2 Timothée 3:16-17"
 * into English ("2 Timothy 3:16-17") when lang === 'en'.
 */
const FR_TO_EN_REF_MAP: Array<[string, string]> = [
  ['Cantique des cantiques', 'Song of Solomon'],
  ['1 Thessaloniciens', '1 Thessalonians'],
  ['2 Thessaloniciens', '2 Thessalonians'],
  ['1 Corinthiens', '1 Corinthians'],
  ['2 Corinthiens', '2 Corinthians'],
  ['1 Chroniques', '1 Chronicles'],
  ['2 Chroniques', '2 Chronicles'],
  ['Deutéronome', 'Deuteronomy'],
  ['Ecclésiaste', 'Ecclesiastes'],
  ['Philippiens', 'Philippians'],
  ['Lamentations', 'Lamentations'],
  ['Apocalypse', 'Revelation'],
  ['1 Timothée', '1 Timothy'],
  ['2 Timothée', '2 Timothy'],
  ['Colossiens', 'Colossians'],
  ['Éphésiens', 'Ephesians'],
  ['Lévitique', 'Leviticus'],
  ['1 Samuel', '1 Samuel'],
  ['2 Samuel', '2 Samuel'],
  ['1 Pierre', '1 Peter'],
  ['2 Pierre', '2 Peter'],
  ['Ézéchiel', 'Ezekiel'],
  ['Sophonie', 'Zephaniah'],
  ['Zacharie', 'Zechariah'],
  ['Malachie', 'Malachi'],
  ['Matthieu', 'Matthew'],
  ['Proverbes', 'Proverbs'],
  ['Néhémie', 'Nehemiah'],
  ['Philémon', 'Philemon'],
  ['Psaumes', 'Psalms'],
  ['Psaume', 'Psalm'],
  ['Romains', 'Romans'],
  ['Galates', 'Galatians'],
  ['Nombres', 'Numbers'],
  ['Jérémie', 'Jeremiah'],
  ['Hébreux', 'Hebrews'],
  ['Jacques', 'James'],
  ['Habacuc', 'Habakkuk'],
  ['1 Rois', '1 Kings'],
  ['2 Rois', '2 Kings'],
  ['1 Jean', '1 John'],
  ['2 Jean', '2 John'],
  ['3 Jean', '3 John'],
  ['Genèse', 'Genesis'],
  ['Exode', 'Exodus'],
  ['Esdras', 'Ezra'],
  ['Esther', 'Esther'],
  ['Abdias', 'Obadiah'],
  ['Michée', 'Micah'],
  ['Daniel', 'Daniel'],
  ['Actes', 'Acts'],
  ['Aggée', 'Haggai'],
  ['Josué', 'Joshua'],
  ['Juges', 'Judges'],
  ['Jonas', 'Jonah'],
  ['Ésaïe', 'Isaiah'],
  ['Osée', 'Hosea'],
  ['Joël', 'Joel'],
  ['Tite', 'Titus'],
  ['Jean', 'John'],
  ['Marc', 'Mark'],
  ['Luc', 'Luke'],
];

export function localizeBibleRef(refText: string, lang: string): string {
  if (lang !== 'en') return refText;
  let out = refText;
  for (const [fr, en] of FR_TO_EN_REF_MAP) {
    if (out.startsWith(fr + ' ') || out === fr) {
      out = en + out.slice(fr.length);
      break;
    }
  }
  return out;
}

export interface BibleUI {
  // Header & notifications
  heroImgAlt: string;
  chShort: string;
  subNavAria: string;
  refNotFound: (ref: string) => string;
  progressLocalOnly: string;
  chapterMarkedRead: (book: string, ch: number) => string;
  chapterUnmarkedRead: (book: string, ch: number) => string;
  favAdded: (ref: string) => string;
  favSaved: (ref: string) => string;
  favError: string;
  noteSavedOn: (ref: string) => string;
  noteError: string;
  deletedLocal: string;
  itemRemoved: string;
  studyDone: string;
  studyReopened: string;

  // Reader tab
  searchPlaceholder: string;
  clearSearch: string;
  searchBtn: string;
  resultsCount: (n: number, q: string) => string;
  offlineCacheTag: string;
  close: string;
  noResults: string;
  openingRef: (ref: string) => string;
  chooseTranslationAria: string;
  decreaseFontAria: string;
  increaseFontAria: string;
  comfortOnTitle: string;
  comfortOffTitle: string;
  comfortToggleAria: string;
  offline: string;
  chapterRead: string;
  markAsRead: string;
  chapterOf: (ch: number, total: number) => string;
  loadingText: string;
  offlineReadableHint: string;
  favRemove: string;
  favAdd: string;
  addNote: string;
  copy: string;
  share: string;
  copied: string;
  copyUnavailable: string;
  prevChapter: string;
  nextChapter: string;
  sourceLabel: string;
  pickerBooksTitle: string;
  pickerChapterTitle: (book: string) => string;
  backToBooks: string;
  otTab: string;
  ntTab: string;
  noteTitle: (ref: string) => string;
  notePlaceholder: string;
  cancel: string;
  savingNote: string;
  saveNote: string;
  verseRemovedFav: string;
  verseAddedFav: string;
  noteSavedToast: string;

  // Studies tab
  allFeminine: string;
  backToStudies: string;
  studyLabel: (n: number, group: string) => string;
  studyDoneBtn: string;
  markStudyDoneBtn: string;
  passagesToRead: string;
  extraRefs: string;
  reflectionQuestions: string;
  practicalApplication: string;
  spiritualConclusion: string;
  studiesProgress: (done: number, total: number) => string;

  // Meditations tab
  allMasculine: string;
  concreteApplication: string;
  prayerLabel: string;

  // Reading plans tab
  backToPlans: string;
  dayLabel: (d: number) => string;
  prevDays: string;
  nextDays: string;
  daysRange: (from: number, to: number) => string;

  // EGW tab
  egwNoticeTitle: string;
  egwNoticeBody: string;
  chaptersOutline: string;
  readOfficially: string;

  // Library tab
  kpiReadChapters: string;
  kpiFavorites: string;
  kpiNotes: string;
  kpiStudiesDone: string;
  syncedLine: (count: number) => string;
  favoritesHeading: string;
  favoritesEmpty: string;
  deleteFavAria: string;
  notesHeading: string;
  notesEmpty: string;
  deleteNoteAria: string;
  savedDailyVersesHeading: string;
  recentHistoryHeading: string;
}

const BIBLE_UI_FR: BibleUI = {
  heroImgAlt: "Bible ouverte près d'une lampe à huile sous un ciel étoilé",
  chShort: 'ch.',
  subNavAria: 'Rubriques Espace Bible',
  refNotFound: (ref) => `Référence introuvable : « ${ref} ».`,
  progressLocalOnly: 'Progression enregistrée localement (synchronisation en attente).',
  chapterMarkedRead: (book, ch) => `${book} ${ch} marqué comme lu.`,
  chapterUnmarkedRead: (book, ch) => `${book} ${ch} retiré des chapitres lus.`,
  favAdded: (ref) => `${ref} ajouté aux favoris.`,
  favSaved: (ref) => `${ref} sauvegardé dans vos favoris.`,
  favError: 'Impossible de sauvegarder ce favori pour le moment.',
  noteSavedOn: (ref) => `Note enregistrée sur ${ref}.`,
  noteError: 'Impossible d’enregistrer la note pour le moment.',
  deletedLocal: 'Suppression effectuée localement.',
  itemRemoved: 'Élément retiré de votre bibliothèque.',
  studyDone: 'Étude biblique marquée comme terminée.',
  studyReopened: 'Étude réouverte.',

  searchPlaceholder: 'Référence (ex. Jean 3:16) ou mot-clé (ex. sabbat, paix)…',
  clearSearch: 'Effacer la recherche',
  searchBtn: 'Chercher',
  resultsCount: (n, q) => `${n} résultat${n > 1 ? 's' : ''} pour « ${q} »`,
  offlineCacheTag: ' (hors connexion · cache local)',
  close: 'Fermer',
  noResults: 'Aucun verset trouvé. Essayez un autre mot-clé ou une référence précise (ex. Exode 20:8).',
  openingRef: (ref) => `Ouverture de ${ref}`,
  chooseTranslationAria: 'Choisir la traduction biblique',
  decreaseFontAria: 'Réduire la taille du texte',
  increaseFontAria: 'Agrandir la taille du texte',
  comfortOnTitle: 'Revenir au thème bleu nuit',
  comfortOffTitle: 'Mode lecture confortable',
  comfortToggleAria: 'Basculer le mode lecture confortable',
  offline: 'Hors connexion',
  chapterRead: 'Chapitre lu',
  markAsRead: 'Marquer comme lu',
  chapterOf: (ch, total) => `Chapitre ${ch} / ${total}`,
  loadingText: 'Chargement du texte biblique…',
  offlineReadableHint: 'Les chapitres déjà consultés restent lisibles hors connexion.',
  favRemove: 'Retirer',
  favAdd: 'Favori',
  addNote: 'Ajouter une note',
  copy: 'Copier',
  share: 'Partager',
  copied: 'Verset copié.',
  copyUnavailable: 'Copie non disponible sur ce navigateur.',
  prevChapter: 'Chapitre précédent',
  nextChapter: 'Chapitre suivant',
  sourceLabel: 'Source',
  pickerBooksTitle: 'Les 66 livres de la Bible',
  pickerChapterTitle: (book) => `${book} · Choisir un chapitre`,
  backToBooks: 'Retour aux livres',
  otTab: 'Ancien Testament (39)',
  ntTab: 'Nouveau Testament (27)',
  noteTitle: (ref) => `Note · ${ref}`,
  notePlaceholder: 'Écrivez votre méditation, une prière ou ce que ce verset vous inspire…',
  cancel: 'Annuler',
  savingNote: 'Enregistrement…',
  saveNote: 'Enregistrer la note',
  verseRemovedFav: 'Verset retiré des favoris.',
  verseAddedFav: 'Verset ajouté à tes favoris.',
  noteSavedToast: 'Note personnelle enregistrée.',

  allFeminine: 'Toutes',
  backToStudies: 'Retour aux études bibliques',
  studyLabel: (n, group) => `Étude n° ${n} · ${group}`,
  studyDoneBtn: 'Étude terminée',
  markStudyDoneBtn: 'Marquer comme terminée',
  passagesToRead: 'Passages bibliques à lire',
  extraRefs: 'Références complémentaires',
  reflectionQuestions: 'Questions de réflexion',
  practicalApplication: 'Application pratique',
  spiritualConclusion: 'Conclusion spirituelle',
  studiesProgress: (done, total) => `Progression : ${done} / ${total} études terminées`,

  allMasculine: 'Tous',
  concreteApplication: 'Application concrète',
  prayerLabel: 'Prière',

  backToPlans: 'Retour aux plans de lecture',
  dayLabel: (d) => `Jour ${d}`,
  prevDays: 'Jours précédents',
  nextDays: 'Jours suivants',
  daysRange: (from, to) => `Jours ${from} – ${to}`,

  egwNoticeTitle: 'Rubrique facultative · Distinction claire avec la Bible',
  egwNoticeBody:
    'La Bible demeure la seule règle infaillible de foi. Les ouvrages d’Ellen G. White présentés ici sont des commentaires spirituels distincts des Écritures : afin de respecter pleinement les droits d’auteur de l’Ellen G. White Estate, aucun texte protégé n’est reproduit automatiquement — les liens ci-dessous mènent directement vers les éditions françaises officielles gratuites sur ',
  chaptersOutline: 'Aperçu des chapitres',
  readOfficially: 'Lire officiellement',

  kpiReadChapters: 'Chapitres lus',
  kpiFavorites: 'Versets favoris',
  kpiNotes: 'Notes personnelles',
  kpiStudiesDone: 'Études terminées',
  syncedLine: (count) =>
    `Synchronisé avec Firebase · ${count} chapitre${count > 1 ? 's' : ''} mis en cache localement pour une lecture hors connexion.`,
  favoritesHeading: 'Versets favoris',
  favoritesEmpty: 'Aucun favori pour l’instant. Touchez un verset dans « Ma Bible » pour l’enregistrer.',
  deleteFavAria: 'Supprimer le favori',
  notesHeading: 'Notes personnelles',
  notesEmpty: 'Aucune note enregistrée. Touchez un verset pour y associer vos réflexions.',
  deleteNoteAria: 'Supprimer la note',
  savedDailyVersesHeading: 'Versets du jour sauvegardés',
  recentHistoryHeading: 'Historique récent',
};

const BIBLE_UI_EN: BibleUI = {
  heroImgAlt: 'Open Bible beside an oil lamp under a starry night sky',
  chShort: 'ch.',
  subNavAria: 'Bible Hub sections',
  refNotFound: (ref) => `Reference not found: "${ref}".`,
  progressLocalOnly: 'Progress saved locally (sync pending).',
  chapterMarkedRead: (book, ch) => `${book} ${ch} marked as read.`,
  chapterUnmarkedRead: (book, ch) => `${book} ${ch} removed from read chapters.`,
  favAdded: (ref) => `${ref} added to favorites.`,
  favSaved: (ref) => `${ref} saved to your favorites.`,
  favError: 'Unable to save this favorite right now.',
  noteSavedOn: (ref) => `Note saved on ${ref}.`,
  noteError: 'Unable to save the note right now.',
  deletedLocal: 'Deleted locally.',
  itemRemoved: 'Item removed from your library.',
  studyDone: 'Bible study marked as completed.',
  studyReopened: 'Bible study reopened.',

  searchPlaceholder: 'Reference (e.g. John 3:16) or keyword (e.g. sabbath, peace)…',
  clearSearch: 'Clear search',
  searchBtn: 'Search',
  resultsCount: (n, q) => `${n} result${n !== 1 ? 's' : ''} for "${q}"`,
  offlineCacheTag: ' (offline · local cache)',
  close: 'Close',
  noResults: 'No verses found. Try another keyword or a specific reference (e.g. Exodus 20:8).',
  openingRef: (ref) => `Opening ${ref}`,
  chooseTranslationAria: 'Choose Bible translation',
  decreaseFontAria: 'Decrease text size',
  increaseFontAria: 'Increase text size',
  comfortOnTitle: 'Return to midnight blue theme',
  comfortOffTitle: 'Comfort reading mode',
  comfortToggleAria: 'Toggle comfort reading mode',
  offline: 'Offline',
  chapterRead: 'Chapter read',
  markAsRead: 'Mark as read',
  chapterOf: (ch, total) => `Chapter ${ch} / ${total}`,
  loadingText: 'Loading Bible text…',
  offlineReadableHint: 'Previously opened chapters remain readable offline.',
  favRemove: 'Remove',
  favAdd: 'Favorite',
  addNote: 'Add a note',
  copy: 'Copy',
  share: 'Share',
  copied: 'Verse copied.',
  copyUnavailable: 'Copy is not available on this browser.',
  prevChapter: 'Previous chapter',
  nextChapter: 'Next chapter',
  sourceLabel: 'Source',
  pickerBooksTitle: 'The 66 Books of the Bible',
  pickerChapterTitle: (book) => `${book} · Choose a chapter`,
  backToBooks: 'Back to books',
  otTab: 'Old Testament (39)',
  ntTab: 'New Testament (27)',
  noteTitle: (ref) => `Note · ${ref}`,
  notePlaceholder: 'Write your reflection, a prayer, or what this verse inspires in you…',
  cancel: 'Cancel',
  savingNote: 'Saving…',
  saveNote: 'Save note',
  verseRemovedFav: 'Verse removed from favorites.',
  verseAddedFav: 'Verse added to your favorites.',
  noteSavedToast: 'Personal note saved.',

  allFeminine: 'All',
  backToStudies: 'Back to Bible studies',
  studyLabel: (n, group) => `Study #${n} · ${group}`,
  studyDoneBtn: 'Study completed',
  markStudyDoneBtn: 'Mark as completed',
  passagesToRead: 'Bible passages to read',
  extraRefs: 'Additional references',
  reflectionQuestions: 'Reflection questions',
  practicalApplication: 'Practical application',
  spiritualConclusion: 'Spiritual conclusion',
  studiesProgress: (done, total) => `Progress: ${done} / ${total} studies completed`,

  allMasculine: 'All',
  concreteApplication: 'Practical application',
  prayerLabel: 'Prayer',

  backToPlans: 'Back to reading plans',
  dayLabel: (d) => `Day ${d}`,
  prevDays: 'Previous days',
  nextDays: 'Next days',
  daysRange: (from, to) => `Days ${from} – ${to}`,

  egwNoticeTitle: 'Optional section · Clear distinction from the Bible',
  egwNoticeBody:
    'The Bible remains the sole infallible rule of faith. Ellen G. White’s writings listed here are spiritual commentaries distinct from Scripture: to fully respect Ellen G. White Estate copyright, no protected text is automatically reproduced — the links below lead directly to the official free English editions on ',
  chaptersOutline: 'Chapter overview',
  readOfficially: 'Read officially',

  kpiReadChapters: 'Chapters read',
  kpiFavorites: 'Favorite verses',
  kpiNotes: 'Personal notes',
  kpiStudiesDone: 'Studies completed',
  syncedLine: (count) =>
    `Synced with Firebase · ${count} chapter${count !== 1 ? 's' : ''} cached locally for offline reading.`,
  favoritesHeading: 'Favorite verses',
  favoritesEmpty: 'No favorites yet. Tap a verse in “My Bible” to save it.',
  deleteFavAria: 'Delete favorite',
  notesHeading: 'Personal notes',
  notesEmpty: 'No notes saved yet. Tap a verse to attach your reflections.',
  deleteNoteAria: 'Delete note',
  savedDailyVersesHeading: 'Saved daily verses',
  recentHistoryHeading: 'Recent history',
};

export function getBibleUI(lang: string): BibleUI {
  return lang === 'en' ? BIBLE_UI_EN : BIBLE_UI_FR;
}

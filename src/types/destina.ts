export const BOTTLE_CATEGORIES = [
  'Prière',
  'Témoignage',
  'Amitié',
  'Romance chrétienne',
  'Communication',
  'Conseil',
  'Juste parler',
  'Réflexion biblique',
  'Encouragement',
] as const;

export type BottleCategory = (typeof BOTTLE_CATEGORIES)[number];

export const GENDERS = ['femme', 'homme'] as const;

export type Gender = (typeof GENDERS)[number];

export type TargetGender = Gender | 'tous';
export type BottleAudienceMode = 'opposite' | 'all';

export const GENDER_LABELS: Record<Gender, string> = {
  femme: 'Femme',
  homme: 'Homme',
};

export function oppositeGender(gender: Gender): Gender {
  return gender === 'femme' ? 'homme' : 'femme';
}

export function getGenderSymbol(gender?: Gender): string {
  if (gender === 'homme') return '♂️';
  if (gender === 'femme') return '♀️';
  return '';
}

export function getPartnerGenderForEncounter(enc: { participantA: string; participantB: string; senderGender?: Gender; recipientGender?: Gender }, currentUid: string): Gender | undefined {
  const isUserA = enc.participantA === currentUid;
  if (isUserA) {
    return enc.recipientGender || (enc.senderGender === 'homme' ? 'femme' : 'homme');
  } else {
    return enc.senderGender;
  }
}

export function isBottleCompatibleWithGender(
  senderGender: Gender,
  targetGender: TargetGender,
  recipientGender?: Gender
): boolean {
  if (recipientGender !== 'homme' && recipientGender !== 'femme') return false;
  if (targetGender === 'tous') return true;
  return targetGender === recipientGender && senderGender !== recipientGender;
}

export const CONFESSIONS = [
  'Adventiste',
  'Catholique',
  'Évangélique',
  'Protestant',
  'Orthodoxe',
  'Autre',
  'Je préfère ne pas préciser',
] as const;

export type Confession = (typeof CONFESSIONS)[number];

export const PREFERRED_CONFESSIONS = [
  'Toutes',
  'Adventiste',
  'Catholique',
  'Évangélique',
  'Protestant',
  'Orthodoxe',
  'Autre',
] as const;

export type PreferredConfession = (typeof PREFERRED_CONFESSIONS)[number];

export const COMMUNITY_CATEGORIES = [
  'Témoignage',
  'Reconnaissance',
  'Réflexion biblique',
  'Question de foi',
  'Encouragement',
  'Expérience',
  'Pensée',
  'Discussion',
  'Difficulté',
  'Conseil',
] as const;

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];

export const PRAYER_CATEGORIES = [
  'Santé',
  'Famille',
  'Études',
  'Travail',
  'Vie spirituelle',
  'Relations',
  'Difficultés personnelles',
  'Reconnaissance',
  'Autres',
] as const;

export type PrayerCategory = (typeof PRAYER_CATEGORIES)[number];

export type PrayerStatus = 'demande' | 'en_cours' | 'exaucee';

export type UserStatus =
  | 'onboarding'
  | 'available'
  | 'waiting_bottle'
  | 'active_encounter'
  | 'pending_revelation'
  | 'ended_encounter'
  | 'suspended'
  | 'banned';

export type BottleStatus = 'waiting' | 'assigned' | 'accepted' | 'declined' | 'expired';

export type EncounterStatus = 'active' | 'revealed' | 'closed' | 'expired';

export type RevelationDecision = 'pending' | 'accept' | 'continue_anonymous' | 'decline';

export type AppScreen =
  | 'home'
  | 'bottle'
  | 'chat'
  | 'revelation'
  | 'community'
  | 'prayers'
  | 'bible'
  | 'space'
  | 'admin';

export type BottleViewMode = 'hub' | 'write' | 'receive' | 'log';

export const MAX_ACTIVE_ENCOUNTERS = 5;

export interface DestinaUser {
  uid: string;
  firstName: string;
  wallPseudo?: string;
  email: string;
  gender?: Gender;
  birthDate?: string;
  age: number;
  country: string;
  confession: Confession;
  shareConfessionDefault: boolean;
  shareAgeDefault: boolean;
  preferredConfession: PreferredConfession;
  notificationsEnabled: boolean;
  msgNotifEnabled?: boolean;
  communityNotifEnabled?: boolean;
  prayerNotifEnabled?: boolean;
  dailyVerseNotifEnabled?: boolean;
  dailyVerseTime?: string;
  status: UserStatus;
  activeEncounterId: string;
  activeEncounterIds?: string[];
  createdAt?: number;
  updatedAt?: number;
}

export interface BottleRecord {
  id: string;
  senderId: string;
  senderGender: Gender;
  targetGender: TargetGender;
  targetReason?: string;
  recipientId: string;
  content: string;
  category: BottleCategory;
  confession: Confession;
  shareConfession: boolean;
  preferredConfession: PreferredConfession;
  status: BottleStatus;
  encounterId: string;
  createdAtMs: number;
  updatedAtMs: number;
  isDemo?: boolean;
}

export interface IncomingBottle {
  id: string; // queueId or bottleId
  bottleId: string;
  senderId: string;
  senderGender: Gender;
  targetGender: TargetGender;
  targetReason?: string;
  content: string;
  category: BottleCategory;
  sharedConfession: string; // "" if hidden
  preferredConfession: string;
  status: 'waiting' | 'taken' | 'closed';
  createdAtMs: number;
  isDemo?: boolean;
}

export interface EncounterRecord {
  id: string;
  bottleId: string;
  participantA: string;
  participantB: string;
  participants: string[];
  senderGender?: Gender;
  recipientGender?: Gender;
  category: string;
  openingMessage: string;
  sharedConfessionA: string;
  status: EncounterStatus;
  decisionA: RevelationDecision;
  decisionB: RevelationDecision;
  round?: number;
  closedBy: string;
  startedAtMs: number;
  revealOpensAtMs: number;
  endsAtMs: number;
  isDemo?: boolean;
}

export interface ChatMessage {
  id: string;
  encounterId: string;
  senderId: string;
  text: string;
  wasFiltered: boolean;
  isEdited?: boolean;
  editedAtMs?: number;
  readByRecipient?: boolean;
  readAtMs?: number;
  createdAtMs: number;
  isDemo?: boolean;
}

export interface RevealedEncounter {
  encounterId: string;
  participantA: string;
  participantB: string;
  participants: string[];
  firstNameA: string;
  firstNameB: string;
  sharedInfoA: string;
  sharedInfoB: string;
  isDemo?: boolean;
}

export interface AdminBottleOverview {
  id: string;
  senderId: string;
  senderGender: Gender;
  targetGender: TargetGender;
  targetReason?: string;
  recipientId?: string;
  content?: string;
  category: BottleCategory;
  confession?: string;
  shareConfession?: boolean;
  preferredConfession?: string;
  status: BottleRecord['status'];
  encounterId?: string;
  createdAtMs: number;
  updatedAtMs: number;
  encounter?: {
    id: string;
    status: string;
    participantA: string;
    participantB: string;
    startedAtMs: number;
    endsAtMs: number;
    revealOpensAtMs: number;
    decisionA: string;
    decisionB: string;
    round?: number;
  };
}

export type AdminNoticeScope = 'broadcast' | 'individual';
export type AdminNoticeCategory = 'congratulation' | 'warning' | 'announcement';

export interface AdminNotice {
  id: string;
  scope: AdminNoticeScope;
  targetUid: string;
  category: AdminNoticeCategory;
  title: string;
  body: string;
  createdBy: string;
  createdAtMs: number;
}

export const COMMUNITY_REACTION_TYPES = [
  'like',
  'heart',
  'amen',
  'encourage',
  'support',
  'joy',
] as const;

export type CommunityReactionType = (typeof COMMUNITY_REACTION_TYPES)[number];

export const COMMUNITY_REACTION_META: Record<
  CommunityReactionType,
  { emoji: string; label: string }
> = {
  like: { emoji: '👍', label: "J'aime" },
  heart: { emoji: '❤️', label: 'Amour' },
  amen: { emoji: '🙏', label: 'Amen' },
  encourage: { emoji: '✨', label: 'Courage' },
  support: { emoji: '🤝', label: 'Soutien' },
  joy: { emoji: '😊', label: 'Joie' },
};

export interface CommunityPost {
  id: string;
  authorId: string;
  authorPseudo?: string;
  category: CommunityCategory;
  content: string;
  reactionCount: number;
  reactionCounts?: Partial<Record<CommunityReactionType, number>>;
  commentCount: number;
  viewCount?: number;
  createdAtMs: number;
  wallpaperId?: string;
  isDemo?: boolean;
}

export interface CommunityComment {
  id: string;
  postId: string;
  authorId: string;
  authorPseudo?: string;
  parentCommentId?: string;
  replyToAuthor?: string;
  replyToSnippet?: string;
  content: string;
  createdAtMs: number;
  isDemo?: boolean;
}

export interface PrayerRequest {
  id: string;
  authorId: string;
  title: string;
  content: string;
  category: PrayerCategory;
  isAnonymous: boolean;
  displayName: string;
  status: PrayerStatus;
  prayerCount: number;
  commentCount: number;
  createdAtMs: number;
  isDemo?: boolean;
}

export interface PrayerComment {
  id: string;
  requestId: string;
  authorId: string;
  authorPseudo?: string;
  parentCommentId?: string;
  replyToAuthor?: string;
  replyToSnippet?: string;
  content: string;
  createdAtMs: number;
  isDemo?: boolean;
}

export interface DestinaNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  relatedId?: string;
  read: boolean;
  createdAtMs: number;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: 'user' | 'message' | 'community_post' | 'prayer_request' | 'encounter';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAtMs: number;
}

export const DAILY_VERSES = [
  {
    reference: 'Jérémie 29:11',
    text: 'Car je connais les projets que j’ai formés sur vous, dit l’Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l’espérance.',
  },
  {
    reference: 'Psaume 37:5',
    text: 'Recommande ton sort à l’Éternel, mets en lui ta confiance, et il agira.',
  },
  {
    reference: '1 Corinthiens 13:7',
    text: 'Elle excuse tout, elle croit tout, elle espère tout, elle supporte tout.',
  },
  {
    reference: 'Proverbes 3:5',
    text: 'Confie-toi en l’Éternel de tout ton cœur, et ne t’appuie pas sur ta sagesse.',
  },
  {
    reference: 'Matthieu 18:20',
    text: 'Car là où deux ou trois sont assemblés en mon nom, je suis au milieu d’eux.',
  },
  {
    reference: 'Ésaïe 40:31',
    text: 'Mais ceux qui se confient en l’Éternel renouvellent leur force.',
  },
];

import { getDailyVerse } from '../data/bibleVerses365';
export { getDailyVerse };

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  onboarding: 'Profil incomplet',
  available: 'Disponible',
  waiting_bottle: 'Bouteille en attente',
  active_encounter: 'Rencontre en cours',
  pending_revelation: 'Révélation en attente',
  ended_encounter: 'Rencontre terminée',
  suspended: 'Compte suspendu',
  banned: 'Compte banni',
};

export const PRAYER_STATUS_LABELS: Record<PrayerStatus, string> = {
  demande: 'Demande de prière',
  en_cours: 'En cours de prière',
  exaucee: 'Prière exaucée',
};

export const HOURS_72_MS = 72 * 60 * 60 * 1000;
export const HOURS_96_MS = 96 * 60 * 60 * 1000;
export const HOURS_144_MS = 144 * 60 * 60 * 1000;
export const HOURS_168_MS = 168 * 60 * 60 * 1000;

export function formatRelativeDate(timestampMs: number): string {
  const diffMs = Math.max(0, Date.now() - timestampMs);
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays} jours`;
  return new Date(timestampMs).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function formatTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export function formatCountdownDuration(ms: number): string {
  if (ms <= 0) return 'Échéance atteinte';
  const totalMinutes = Math.floor(ms / (60 * 1000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}j ${hours}h ${String(minutes).padStart(2, '0')}m`;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return `${Math.max(1, minutes)} min`;
}

export function getCountdownState(
  startedAtMs: number,
  endsAtMs: number,
  nowMs: number,
  revealOpensAtMs?: number
) {
  const totalDurationMs = Math.max(24 * 60 * 60 * 1000, endsAtMs - startedAtMs);
  const totalDays = Math.max(1, Math.round(totalDurationMs / (24 * 60 * 60 * 1000)));
  const effectiveRevealAtMs =
    revealOpensAtMs && revealOpensAtMs > startedAtMs
      ? revealOpensAtMs
      : Math.max(startedAtMs, endsAtMs - 24 * 60 * 60 * 1000);

  const elapsedMs = Math.max(0, nowMs - startedAtMs);
  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const msUntilReveal = Math.max(0, effectiveRevealAtMs - nowMs);
  const elapsedHours = Math.min(totalDays * 24, elapsedMs / (60 * 60 * 1000));
  const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
  const remainingDays = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const remHoursMod = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const remMinutesMod = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

  const dayNumber = Math.min(totalDays, Math.floor(elapsedMs / (24 * 60 * 60 * 1000)) + 1);
  const isRevealWindow = nowMs >= effectiveRevealAtMs && remainingMs > 0;
  const isExpired = remainingMs <= 0;

  let summary = `Jour ${dayNumber}/${totalDays} · ${formatCountdownDuration(remainingMs)}`;
  if (isExpired) {
    summary = `Temps écoulé · ${totalDays} jours atteints`;
  } else if (isRevealWindow) {
    summary = `Jour ${totalDays} · Décision ouverte (${formatCountdownDuration(remainingMs)})`;
  }

  return {
    totalDays,
    elapsedHours,
    remainingMs,
    msUntilReveal,
    remainingHours,
    remainingDays,
    remHoursMod,
    remMinutesMod,
    dayNumber,
    isRevealWindow,
    isExpired,
    summary,
    progressPct: Math.min(100, Math.max(0, (elapsedMs / totalDurationMs) * 100)),
  };
}

export function makeExclusionId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function getAnonymousNumber(uid: string): number {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return 1000 + (hash % 9000);
}

export function getAnonymousTag(uid: string): string {
  return `Anonyme #${getAnonymousNumber(uid)}`;
}

function normalizeNameForCompare(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '');
}

export function validateWallPseudo(
  pseudo: string,
  realFirstName: string
): { valid: boolean; error: string | null } {
  const trimmed = pseudo.trim();
  if (!trimmed) {
    return { valid: true, error: null };
  }
  if (trimmed.length < 2) {
    return {
      valid: false,
      error: 'Le pseudo doit contenir au moins 2 caractères.',
    };
  }
  if (trimmed.length > 32) {
    return {
      valid: false,
      error: 'Le pseudo ne doit pas dépasser 32 caractères.',
    };
  }
  const normPseudo = normalizeNameForCompare(trimmed);
  const normReal = normalizeNameForCompare(realFirstName || '');
  if (normReal.length >= 2 && (normPseudo === normReal || normPseudo.includes(normReal))) {
    return {
      valid: false,
      error: 'Votre pseudo anonyme doit être différent de votre vrai prénom.',
    };
  }
  return { valid: true, error: null };
}

export function calculateAge(birthDateStr: string): number {
  const birth = new Date(birthDateStr);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export const DEMO_BANNER_LABEL = 'Données de démonstration';

export const DEMO_INCOMING_BOTTLES: IncomingBottle[] = [
  {
    id: 'demo-bottle-m-1',
    bottleId: 'demo-bottle-m-1',
    senderId: 'demo_sender_m1',
    senderGender: 'homme',
    targetGender: 'tous',
    targetReason: 'Réflexion biblique ouverte à tous (femmes et hommes).',
    content:
      "Bonjour à toi qui trouveras cette bouteille. En ce moment, j'apprends à lâcher prise et à faire confiance au temps de Dieu plutôt qu'au mien. Comment gardes-tu la paix quand tu attends une réponse importante ?",
    category: 'Réflexion biblique',
    sharedConfession: 'Catholique',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 45 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-bottle-m-2',
    bottleId: 'demo-bottle-m-2',
    senderId: 'demo_sender_m2',
    senderGender: 'homme',
    targetGender: 'femme',
    targetReason: 'Rencontre chrétienne orientée vers le sexe opposé.',
    content:
      "Je n'ai jamais écrit dans une bouteille auparavant, mais l'idée de parler simplement, sans image ni jugement, me touche beaucoup. Si tu cherches un échange chrétien sincère pour bâtir une belle histoire dans le respect, je serais heureux de te lire.",
    category: 'Romance chrétienne',
    sharedConfession: '',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 3 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-bottle-m-3',
    bottleId: 'demo-bottle-m-3',
    senderId: 'demo_sender_m3',
    senderGender: 'homme',
    targetGender: 'tous',
    targetReason: 'Demande de conseil ouverte à tous (femmes et hommes).',
    content:
      "J'hésite entre deux orientations professionnelles importantes cette année et j'aimerais recueillir un regard extérieur bienveillant. Quel conseil t'a le plus aidé lors d'un grand choix de vie ?",
    category: 'Conseil',
    sharedConfession: 'Évangélique',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 6 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-bottle-f-1',
    bottleId: 'demo-bottle-f-1',
    senderId: 'demo_sender_f1',
    senderGender: 'femme',
    targetGender: 'tous',
    targetReason: 'Échange fraternel ouvert à tous (femmes et hommes).',
    content:
      "Bonsoir à toi qui ouvres ce message. J'aime la simplicité d'une conversation où l'on partage nos lectures, notre foi et nos encouragements. Quel passage biblique t'accompagne en ce moment ?",
    category: 'Communication',
    sharedConfession: 'Protestant',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 55 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-bottle-f-2',
    bottleId: 'demo-bottle-f-2',
    senderId: 'demo_sender_f2',
    senderGender: 'femme',
    targetGender: 'homme',
    targetReason: 'Démarche sentimentale destinée au sexe opposé.',
    content:
      "Je confie ces lignes à la mer avec paix. J'aimerais échanger dans le respect et la prière avec quelqu'un qui souhaite construire quelque chose de vrai, sans précipitation.",
    category: 'Romance chrétienne',
    sharedConfession: 'Catholique',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 4 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-bottle-f-3',
    bottleId: 'demo-bottle-f-3',
    senderId: 'demo_sender_f3',
    senderGender: 'femme',
    targetGender: 'tous',
    targetReason: 'Témoignage ouvert à tous (femmes et hommes).',
    content:
      "Aujourd'hui je rends grâce pour une petite victoire toute simple : avoir pris le temps de prier avant de répondre avec impatience. Et toi, quelle petite grâce as-tu remarquée cette semaine ?",
    category: 'Témoignage',
    sharedConfession: '',
    preferredConfession: 'Toutes',
    status: 'waiting',
    createdAtMs: Date.now() - 7 * 60 * 60 * 1000,
    isDemo: true,
  },
];

export const DEMO_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'demo-post-1',
    authorId: 'demo_author_1',
    authorPseudo: 'ÉtoileDuMatin',
    category: 'Témoignage',
    content:
      "Après deux années de recherche d'emploi et beaucoup de moments de découragement, j'ai finalement signé un contrat dans une équipe respectueuse. Je veux remercier tous ceux qui ont prié avec moi dans le silence. Dieu est fidèle même quand le chemin semble long.",
    reactionCount: 28,
    reactionCounts: { amen: 14, heart: 9, like: 5 },
    commentCount: 2,
    viewCount: 142,
    createdAtMs: Date.now() - 2 * 60 * 60 * 1000,
    wallpaperId: 'grad-gold-beige',
    isDemo: true,
  },
  {
    id: 'demo-post-2',
    authorId: 'demo_author_2',
    authorPseudo: 'ColombeDePaix',
    category: 'Réflexion biblique',
    content:
      "« Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces. » (Philippiens 4:6). Ce verset m'a rappelé aujourd'hui que la gratitude précède souvent la paix du cœur.",
    reactionCount: 41,
    reactionCounts: { amen: 21, encourage: 12, heart: 8 },
    commentCount: 1,
    viewCount: 219,
    createdAtMs: Date.now() - 7 * 60 * 60 * 1000,
    wallpaperId: 'grad-ocean-turq',
    isDemo: true,
  },
  {
    id: 'demo-post-3',
    authorId: 'demo_author_3',
    authorPseudo: 'PèlerinSerein',
    category: 'Question de foi',
    content:
      "Comment faites-vous pour préserver un vrai temps de silence et de prière quotidienne quand vos journées de travail et de famille sont très chargées ? Vos conseils pratiques m'aideraient beaucoup.",
    reactionCount: 19,
    reactionCounts: { like: 9, support: 7, amen: 3 },
    commentCount: 1,
    viewCount: 87,
    createdAtMs: Date.now() - 18 * 60 * 60 * 1000,
    wallpaperId: 'solid-midnight',
    isDemo: true,
  },
];

export const DEMO_COMMUNITY_COMMENTS: CommunityComment[] = [
  {
    id: 'demo-cc-1',
    postId: 'demo-post-1',
    authorId: 'demo_c_1',
    authorPseudo: 'BriseDouce',
    content: "Quelle joie de lire ce témoignage ! Félicitations, cela redonne beaucoup d'espérance à ceux qui attendent encore.",
    createdAtMs: Date.now() - 90 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-cc-2',
    postId: 'demo-post-1',
    authorId: 'demo_c_2',
    authorPseudo: 'EspoirFidèle',
    content: 'Sois béni(e) dans cette nouvelle étape !',
    createdAtMs: Date.now() - 40 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-cc-3',
    postId: 'demo-post-2',
    authorId: 'demo_c_3',
    authorPseudo: 'PhareDeNuit',
    content: "Merci pour ce rappel, j'avais besoin de lire ce verset ce soir.",
    createdAtMs: Date.now() - 4 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-cc-4',
    postId: 'demo-post-3',
    authorId: 'demo_c_4',
    authorPseudo: 'SourceDeJoie',
    content: "Dix minutes le matin avant même de regarder mon téléphone ont transformé mes journées.",
    createdAtMs: Date.now() - 10 * 60 * 60 * 1000,
    isDemo: true,
  },
];

export const DEMO_PRAYER_REQUESTS: PrayerRequest[] = [
  {
    id: 'demo-prayer-1',
    authorId: 'demo_p_1',
    title: 'Intervention chirurgicale de ma mère',
    content:
      "Ma mère passe une opération délicate jeudi matin. Merci de porter avec moi cette intention pour que les médecins soient guidés et qu'elle retrouve toute sa force.",
    category: 'Santé',
    isAnonymous: true,
    displayName: 'Anonymat',
    status: 'en_cours',
    prayerCount: 34,
    commentCount: 2,
    createdAtMs: Date.now() - 3 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-prayer-2',
    authorId: 'demo_p_2',
    title: 'Paix et réconciliation en famille',
    content:
      "Un malentendu ancien a éloigné deux personnes que j'aime profondément. Je prie pour des paroles douces et un cœur prêt au pardon.",
    category: 'Famille',
    isAnonymous: true,
    displayName: 'Anonymat',
    status: 'demande',
    prayerCount: 21,
    commentCount: 1,
    createdAtMs: Date.now() - 12 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-prayer-3',
    authorId: 'demo_p_3',
    title: 'Examens réussis avec sérénité',
    content:
      "Merci à tous ceux qui ont prié pour mes soutenances : les résultats sont tombés ce matin et tout est validé ! Gloire à Dieu.",
    category: 'Reconnaissance',
    isAnonymous: true,
    displayName: 'Anonymat',
    status: 'exaucee',
    prayerCount: 47,
    commentCount: 1,
    createdAtMs: Date.now() - 26 * 60 * 60 * 1000,
    isDemo: true,
  },
];

export const DEMO_PRAYER_COMMENTS: PrayerComment[] = [
  {
    id: 'demo-pc-1',
    requestId: 'demo-prayer-1',
    authorId: 'demo_pc_1',
    content: "En union de prière pour ta maman et toute votre famille. Que la paix du Christ vous enveloppe.",
    createdAtMs: Date.now() - 2 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-pc-2',
    requestId: 'demo-prayer-1',
    authorId: 'demo_pc_2',
    content: 'Je prie avec toi pour une guérison rapide et paisible.',
    createdAtMs: Date.now() - 45 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-pc-3',
    requestId: 'demo-prayer-2',
    authorId: 'demo_pc_3',
    content: "Que l'Esprit de sagesse prépare les cœurs au dialogue et au pardon.",
    createdAtMs: Date.now() - 8 * 60 * 60 * 1000,
    isDemo: true,
  },
  {
    id: 'demo-pc-4',
    requestId: 'demo-prayer-3',
    authorId: 'demo_pc_4',
    content: 'Quelle belle nouvelle ! Merci pour ce retour qui fortifie notre foi.',
    createdAtMs: Date.now() - 20 * 60 * 60 * 1000,
    isDemo: true,
  },
];

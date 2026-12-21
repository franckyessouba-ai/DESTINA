export type CreationStatus = 'disponible' | 'en_developpement' | 'bientot_disponible';

export interface CreationAppItem {
  id: string;
  name: string;
  description: string;
  url: string;
  /** Chemin de l’image ou de la capture réelle (remplacer par une capture réelle dès qu’elle est disponible). */
  image: string;
  imageAlt: string;
  status: CreationStatus;
  /** Indique s’il s’agit d’une illustration sobre temporaire à remplacer plus tard par une capture réelle. */
  isTemporaryIllustration?: boolean;
}

export const CREATION_STATUS_LABELS: Record<CreationStatus, string> = {
  disponible: 'Disponible',
  en_developpement: 'En développement',
  bientot_disponible: 'Bientôt disponible',
};

/**
 * Liste centralisée des applications créées par l’auteur de Destina.
 * Pour ajouter une nouvelle application ultérieurement, il suffit d’ajouter une entrée à ce tableau.
 */
export const CREATIONS_LIST: CreationAppItem[] = [
  {
    id: 'gabon-mots',
    name: 'Gabon Mots',
    description:
      'Un jeu de mots mêlés pour se divertir, enrichir son vocabulaire et stimuler son esprit.',
    url: 'https://gabon-mots.vercel.app',
    image: '/src/assets/images/creation_gabon_mots_1797889416729.jpg',
    imageAlt: 'Illustration sobre évoquant le jeu de mots mêlés Gabon Mots',
    status: 'disponible',
    isTemporaryIllustration: true,
  },
  {
    id: 'quiz-africa',
    name: 'Quiz Africa',
    description:
      'Testez vos connaissances sur l’Afrique à travers des quiz ludiques et enrichissants.',
    url: 'https://quiz-africa.vercel.app',
    image: '/src/assets/images/creation_quiz_africa_1797889418858.jpg',
    imageAlt: 'Illustration sobre représentant le continent africain pour Quiz Africa',
    status: 'disponible',
    isTemporaryIllustration: true,
  },
  {
    id: 'selah-showdown',
    name: 'SELAH SHOWDOWN',
    description:
      'Une expérience de mini-jeux et de défis multijoueurs pour s’amuser et relever des challenges entre amis.',
    url: 'https://selah-showdown.vercel.app',
    image: '/src/assets/images/creation_selah_showdown_1797889418115.jpg',
    imageAlt: 'Illustration sobre évoquant les défis multijoueurs de SELAH SHOWDOWN',
    status: 'disponible',
    isTemporaryIllustration: true,
  },
];

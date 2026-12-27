export type DestinaPageContext =
  | 'welcome'
  | 'home'
  | 'bottle'
  | 'chat'
  | 'revelation'
  | 'community'
  | 'prayers'
  | 'bible'
  | 'space'
  | 'creations'
  | 'admin'
  | 'legal';

export type DestinaAiMode =
  | 'chat'
  | 'correct'
  | 'reformulate'
  | 'warm'
  | 'respectful'
  | 'shorten'
  | 'expand'
  | 'clarify'
  | 'alternatives'
  | 'draft_bottle'
  | 'draft_community'
  | 'draft_prayer'
  | 'draft_chat'
  | 'bible';

export interface KnowledgeSection {
  id: string;
  title: string;
  keywords: string[];
  pages: DestinaPageContext[];
  content: string;
}

/**
 * Documentation officielle et structurée de Destina.
 * Source unique utilisée côté serveur pour n'envoyer à Gemini que les sections
 * pertinentes à chaque requête (économie de quota gratuit).
 *
 * Pour faire évoluer Destina IA lors d'une nouvelle fonctionnalité :
 * ajoutez ou mettez à jour une entrée dans DESTINA_KNOWLEDGE_SECTIONS.
 */
export const DESTINA_KNOWLEDGE_SECTIONS: KnowledgeSection[] = [
  {
    id: 'mission',
    title: 'Mission et principes de Destina',
    keywords: [
      'destina',
      'mission',
      'slogan',
      'principe',
      'c est quoi',
      'fonctionnement',
      'photo',
      'swipe',
      'recherche',
      'gratuit',
      'orientation',
      'chretien',
      'adventiste',
    ],
    pages: ['welcome', 'home', 'space'],
    content: [
      'DESTINA est une application chrétienne sociale et de rencontres anonymes. Slogan officiel : « Laisse Dieu écrire la rencontre. »',
      'Identité : bleu nuit (#0A1633), or (#D4AF37) et blanc, ambiance sobre et apaisante.',
      'Principes clés : pas de photos au début, pas de swipe, pas de recherche manuelle de correspondants.',
      'Les rencontres se font par bouteilles anonymes attribuées automatiquement. Les échanges restent anonymes pendant 7 jours complets avant tout choix de révélation.',
      'La section Bible est accessible même sans compte et hors connexion Internet (après mise en cache locale).',
      'Espaces disponibles : Accueil, Bouteilles (et Discussions), Mur communautaire, Mur de prière, Bible, Plus (profil, paramètres, aide, langues, mentions légales), Mes créations, et Administration (réservé aux administrateurs).',
    ].join('\n'),
  },
  {
    id: 'auth',
    title: 'Inscription, connexion et langues',
    keywords: [
      'inscription',
      'connexion',
      'compte',
      'creer',
      'connecter',
      'mot de passe',
      'oublie',
      'email',
      'google',
      'sexe',
      'genre',
      'langue',
      'deconnexion',
      'supprimer compte',
      'demo',
      'hors ligne',
    ],
    pages: ['welcome', 'space'],
    content: [
      'Depuis l’écran d’accueil, l’utilisateur peut créer un compte, se connecter (Firebase Authentication), explorer la Bible sans compte, ou découvrir « Mes créations ».',
      'Lors de la première inscription, un profil minimal est complété (notamment le sexe, indispensable au routage des bouteilles sentimentales vers le sexe opposé).',
      'Une charte de 3 règles s’affiche au premier lancement : respect et bienveillance, anonymat préservé pendant 7 jours (pas de téléphone, WhatsApp ni réseau social avant révélation), zéro arnaque ni spam.',
      'Langues gérées dans « Plus » ou le menu latéral : Français, English, Mandarin, Português, Español, العربية, Русский, Fang, Wolof, Lingala.',
      'Pour supprimer son compte : aller dans « Plus » → « Supprimer mon compte », puis confirmer. Les données personnelles liées au profil, bouteilles en attente, notifications, blocages, publications, demandes de prière et favoris bibliques sont supprimées.',
    ].join('\n'),
  },
  {
    id: 'profile_settings',
    title: 'Profil, paramètres et navigation Plus',
    keywords: [
      'profil',
      'parametre',
      'reglage',
      'modifier',
      'pseudo',
      'confession',
      'installer',
      'pwa',
      'cookie',
      'bloque',
      'aide',
      'feedback',
      'avis',
      'partager',
      'confidentialite',
      'mentions',
      'cgu',
    ],
    pages: ['space', 'home', 'legal'],
    content: [
      'L’espace « Plus » (accessible depuis la navigation principale et le menu latéral) regroupe :',
      '- Partager DESTINA (lien d’invitation).',
      '- Compte : Profil & préférences (modifier ses informations), Installer l’application (PWA sur mobile/ordinateur), Utilisateurs bloqués (consulter/débloquer), Administration (visible uniquement pour les comptes administrateurs).',
      '- Aide & informations : Aide & fonctionnement, À propos, Confidentialité, Conditions d’utilisation, Donner un avis / retour.',
      '- Langue : menu déroulant compact fermé par défaut.',
      '- Mes créations : accès aux autres applications indépendantes du créateur (Gabon Mots, Quiz Africa, SELAH SHOWDOWN).',
      '- Préférences cookies & statistiques, Mentions légales, Politique de confidentialité, CGU.',
      '- Déconnexion et Suppression du compte.',
    ].join('\n'),
  },
  {
    id: 'bottles',
    title: 'Bouteilles anonymes et Carnet',
    keywords: [
      'bouteille',
      'ecrire',
      'lancer',
      'recevoir',
      'ouvrir',
      'carnet',
      'categorie',
      'attente',
      'cloture',
      'routage',
      'sexe oppose',
      'confession',
      'dictee',
      'vocal',
      'micro',
    ],
    pages: ['bottle', 'home'],
    content: [
      'La page « Bouteilles » affiche la liste épurée des conversations (Nom anonyme + aperçu du dernier message sur une ligne).',
      'Pour écrire ou recevoir une bouteille, ouvrir le bouton « Carnet » : le menu compact propose « Écrire une bouteille », « Recevoir une bouteille », ainsi que les onglets d’historique (« En attente », « Ouvert », « Clôturé »).',
      'Dans « Écrire une bouteille », le message peut être saisi ou dicté via le micro (si le navigateur le permet).',
      'Un bouton « Catégorie : Choisir… » ouvre la liste des thèmes disponibles. Le bouton « Options » permet de choisir une préférence de confession et si l’utilisateur partage la sienne.',
      'Le routage analyse le thème et le contenu : les bouteilles sentimentales (ou s’adressant au sexe opposé) vont vers le sexe opposé ; les thèmes généraux (prière, encouragement, foi, amitié) sont ouverts à tous.',
      'Il ne faut jamais inclure de numéro de téléphone, email, WhatsApp ni réseau social dans une bouteille : le filtre automatique protège l’anonymat.',
    ].join('\n'),
  },
  {
    id: 'chat_7days',
    title: 'Conversations anonymes et règle des 7 jours',
    keywords: [
      'conversation',
      'discussion',
      'chat',
      'message',
      '7 jours',
      'sept jours',
      'duree',
      'anonyme',
      'supprimer message',
      'modifier message',
      'appui prolonge',
      'audio',
      'dicter',
      'contact',
      'telephone',
      'whatsapp',
    ],
    pages: ['chat', 'bottle'],
    content: [
      'Chaque rencontre anonyme dure 7 jours complets. Pendant toute cette période, les participants restent 100 % anonymes.',
      'Aucun bouton « Révéler mon prénom » / « Continuer anonymement » / « Laisser partir » n’apparaît avant la fin du 7ᵉ jour (à partir du début de la dernière heure / fin de la période complète prévue par l’horloge serveur).',
      'Tous les messages sont conservés pendant les 7 jours ; rien n’est supprimé automatiquement avant la fin du cycle.',
      'Action sur un message (modifier ou supprimer) : faire un appui prolongé sur le message pour ouvrir le menu d’action.',
      'Le partage automatique de coordonnées (numéros, liens, emails, réseaux sociaux, prénoms bloqués) est filtré tant que la révélation mutuelle n’a pas eu lieu.',
      'La dictée vocale (bouton micro) est disponible si supportée par le navigateur.',
      'Rappel sécurité : Destina IA n’envoie jamais un message à votre place et ne lit jamais vos conversations privées automatiquement.',
    ].join('\n'),
  },
  {
    id: 'revelation',
    title: 'Révélation mutuelle en fin de 7ᵉ jour',
    keywords: [
      'revelation',
      'reveler',
      'prenom',
      'accepter',
      'refuser',
      'continuer anonymement',
      'laisser partir',
      'mutuel',
      'coordonnees',
      'partager identite',
    ],
    pages: ['revelation', 'chat', 'bottle'],
    content: [
      'À la fin des 7 jours complets (au moment prévu par le serveur), trois choix indépendants s’affichent dans la conversation :',
      '1) « Révéler mon prénom »',
      '2) « Continuer anonymement »',
      '3) « Laisser partir »',
      'La révélation mutuelle n’a lieu que si les deux participants choisissent de révéler leur identité.',
      'Sur l’écran de révélation, aucune coordonnée d’inscription n’est transmise automatiquement : chacun choisit librement ce qu’il souhaite partager.',
      'Si un utilisateur choisit « Continuer anonymement », la conversation se poursuit et les messages restent conservés.',
      'Si un utilisateur choisit « Laisser partir », la rencontre se clôture avec respect.',
    ].join('\n'),
  },
  {
    id: 'community',
    title: 'Mur communautaire, réactions et commentaires',
    keywords: [
      'communaute',
      'mur communautaire',
      'publication',
      'publier',
      'temoignage',
      'reflexion',
      'encouragement',
      'theme',
      'fond',
      'couleur',
      'commentaire',
      'repondre',
      'reaction',
      'pseudo',
      'modifier',
      'supprimer',
    ],
    pages: ['community'],
    content: [
      'Le « Mur communautaire » permet de publier anonymement ou sous un pseudo libre des témoignages, réflexions, encouragements, questions et partages bibliques.',
      'Pour publier : toucher la barre de rédaction en haut du mur, choisir éventuellement un pseudo (sinon un identifiant anonyme par défaut est utilisé), écrire le message (max 1200 caractères), choisir un « Thème » visuel (fond coloré/dégradé optionnel), puis toucher « Publier ».',
      'Interactions : réactions par émojis, commentaires et réponses imbriquées (avec citation du commentaire parent).',
      'Un auteur peut modifier ou supprimer ses propres publications et commentaires.',
      'Les signalements et blocages restent disponibles en cas de contenu inapproprié.',
    ].join('\n'),
  },
  {
    id: 'prayer',
    title: 'Mur de prière',
    keywords: [
      'priere',
      'mur de priere',
      'demande',
      'intercession',
      'exaucee',
      'prier pour',
      'intention',
      'temoignage',
      'reconnaissance',
      'anonyme',
    ],
    pages: ['prayers'],
    content: [
      'Le « Mur de prière » permet de partager une demande de prière, une intention, une difficulté ou un témoignage de reconnaissance (jusqu’à 1000 caractères), avec un titre facultatif et une catégorie.',
      'L’utilisateur peut cocher la case d’anonymat pour publier sans afficher son nom.',
      'Les autres membres peuvent indiquer qu’ils prient pour la demande et laisser un message d’encouragement en commentaire (avec réponses possibles).',
      'Les demandes peuvent être marquées comme « exaucées » lorsqu’une prière a été répondue, et filtrées par catégorie ou statut.',
      'Un auteur peut modifier ou supprimer ses propres demandes et commentaires.',
    ].join('\n'),
  },
  {
    id: 'moderation',
    title: 'Signalement, blocage et règles de modération',
    keywords: [
      'signaler',
      'signalement',
      'bloquer',
      'blocage',
      'debloquer',
      'moderation',
      'harcelement',
      'arnaque',
      'spam',
      'insulte',
      'charte',
      'regles',
      'securite',
    ],
    pages: ['chat', 'community', 'prayers', 'space', 'admin'],
    content: [
      'Charte de Destina : 1) Respect et bienveillance (aucune insulte, menace, harcèlement ou contenu inapproprié) ; 2) Anonymat préservé pendant 7 jours (pas de coordonnées avant révélation mutuelle) ; 3) Zéro arnaque ni spam (sollicitations financières interdites).',
      'Pour signaler un contenu ou un utilisateur : utiliser l’action « Signaler » sur la conversation, la publication ou la demande de prière, puis préciser le motif. Le signalement est transmis à l’équipe de modération.',
      'Pour bloquer un utilisateur : utiliser l’action « Bloquer » sur le contenu ou la conversation concernée. Pour retrouver ou débloquer une personne : « Plus » → « Utilisateurs bloqués ».',
      'Un filtrage automatique de sécurité analyse également les messages pour détecter les coordonnées interdites et les abus courants.',
    ].join('\n'),
  },
  {
    id: 'bible',
    title: 'Bible, études adventistes et mode hors ligne',
    keywords: [
      'bible',
      'verset',
      'chapitre',
      'etude',
      'adventiste',
      'meditation',
      'plan',
      'lecture',
      '365',
      'egw',
      'ellen white',
      'favori',
      'note',
      'surligner',
      'marque-page',
      'hors ligne',
      'offline',
      'telecharger',
      'traduction',
      'audio',
      'recherche',
    ],
    pages: ['bible', 'home'],
    content: [
      'La section « Bible » est accessible avec ou sans compte et reste consultable hors connexion Internet après téléchargement local (indicateur de disponibilité hors-ligne dans l’en-tête).',
      'Dans l’en-tête de la Bible, un bouton déroulant « Section : … » regroupe les 6 onglets réels :',
      '1) Lecteur biblique : lecture par livre/chapitre, traductions disponibles, favoris, notes personnelles, surlignages et marque-pages.',
      '2) Études bibliques (études adventistes) : leçons structurées avec suivi de progression, application pratique et conclusion.',
      '3) Méditations : méditations quotidiennes avec verset, explication, application concrète et prière.',
      '4) Plans de lecture : plusieurs parcours dont le plan Bible en 365 jours avec suivi des jours cochés.',
      '5) Bibliothèque EGW (Ellen G. White) : présentations, résumés, plans de chapitres et extraits ajoutés.',
      '6) Bibliothèque personnelle (Signets / Favoris / Notes) : retrouve vos versets enregistrés et notes personnelles.',
      'Les favoris, notes et progressions sont sauvegardés localement et synchronisés avec Firestore lorsqu’un compte est connecté.',
    ].join('\n'),
  },
  {
    id: 'creations',
    title: 'Espace Mes créations',
    keywords: [
      'creation',
      'mes creations',
      'gabon mots',
      'quiz africa',
      'selah showdown',
      'autre application',
      'jeu',
      'createur',
    ],
    pages: ['creations', 'welcome', 'space'],
    content: [
      'La page « Mes créations » est accessible sans connexion depuis l’écran d’accueil, le menu latéral ou « Plus ».',
      'Elle présente 3 applications indépendantes du créateur de Destina (liens externes ouverts dans un nouvel onglet, sans mélanger leurs comptes) :',
      '- Gabon Mots (https://gabon-mots.vercel.app) : jeu de mots mêlés.',
      '- Quiz Africa (https://quiz-africa.vercel.app) : quiz sur l’Afrique.',
      '- SELAH SHOWDOWN (https://selah-showdown.vercel.app) : mini-jeux et défis multijoueurs.',
    ].join('\n'),
  },
  {
    id: 'admin',
    title: 'Espace Administration',
    keywords: [
      'admin',
      'administration',
      'moderateur',
      'rapport',
      'utilisateur',
      'annonce',
      'notification',
      'diffusion',
      'avertissement',
      'felicitation',
      'ressource',
      'statistique',
    ],
    pages: ['admin'],
    content: [
      'L’espace « Administration » n’est visible et accessible qu’aux comptes administrateurs authentifiés.',
      'Il permet notamment de consulter les utilisateurs, traiter les signalements ouverts, gérer la modération, publier des annonces/messages éphémères ou personnels (information, avertissement, félicitations) et administrer les ressources bibliques.',
      'Rappel de sécurité strict : Destina IA n’a AUCUN accès à Firestore ni aux privilèges administratifs. Il ne peut ni modifier un compte, ni bannir un utilisateur, ni publier ou supprimer un contenu.',
    ].join('\n'),
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sélectionne uniquement les sections documentaires pertinentes pour réduire
 * la taille des prompts et préserver le quota gratuit de Gemini.
 */
export function selectRelevantKnowledge(
  pageContext: DestinaPageContext,
  mode: DestinaAiMode,
  userMessage: string,
  maxSections = 3
): KnowledgeSection[] {
  const norm = normalizeText(userMessage);

  if (mode === 'draft_bottle') {
    return DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === 'bottles' || s.id === 'moderation').slice(0, 2);
  }
  if (mode === 'draft_community') {
    return DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === 'community' || s.id === 'moderation').slice(0, 2);
  }
  if (mode === 'draft_prayer') {
    return DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === 'prayer').slice(0, 1);
  }
  if (mode === 'draft_chat') {
    return DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === 'chat_7days' || s.id === 'moderation').slice(0, 2);
  }
  if (
    mode === 'correct' ||
    mode === 'reformulate' ||
    mode === 'warm' ||
    mode === 'respectful' ||
    mode === 'shorten' ||
    mode === 'expand' ||
    mode === 'clarify' ||
    mode === 'alternatives'
  ) {
    const mapPage: Partial<Record<DestinaPageContext, string>> = {
      bottle: 'bottles',
      community: 'community',
      prayers: 'prayer',
      chat: 'chat_7days',
    };
    const matchId = mapPage[pageContext];
    return matchId ? DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === matchId) : [];
  }
  if (mode === 'bible') {
    return DESTINA_KNOWLEDGE_SECTIONS.filter((s) => s.id === 'bible');
  }

  // Check if the user is asking about Destina app features or navigation
  const destinaTriggerKeywords = [
    'destina',
    'bouteille',
    'carnet',
    'mur',
    'priere',
    'revelation',
    'compte',
    'profil',
    'connexion',
    'inscription',
    '7 jours',
    'sept jours',
    'bloquer',
    'signaler',
    'admin',
    'creations',
    'application',
    'menu',
  ];
  const isAskingAboutDestina = destinaTriggerKeywords.some((kw) => norm.includes(normalizeText(kw)));

  if (!isAskingAboutDestina && pageContext !== 'admin' && pageContext !== 'bottle' && pageContext !== 'revelation') {
    // General question: do not force Destina app docs into prompt, let Gemini answer with general knowledge
    return [];
  }

  const scored = DESTINA_KNOWLEDGE_SECTIONS.map((section) => {
    let score = 0;
    if (section.pages.includes(pageContext)) {
      score += 1;
    }
    for (const kw of section.keywords) {
      const nkw = normalizeText(kw);
      if (nkw && norm.includes(nkw)) {
        score += nkw.includes(' ') ? 4 : 2;
      }
    }
    return { section, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const selected = scored.filter((item) => item.score > 0).slice(0, maxSections).map((item) => item.section);

  return selected;
}

export const PAGE_LABELS_FR: Record<DestinaPageContext, string> = {
  welcome: 'Accueil public',
  home: 'Accueil',
  bottle: 'Bouteilles & Carnet',
  chat: 'Conversation anonyme',
  revelation: 'Révélation mutuelle',
  community: 'Mur communautaire',
  prayers: 'Mur de prière',
  bible: 'Bible & Études',
  space: 'Plus & Paramètres',
  creations: 'Mes créations',
  admin: 'Administration',
  legal: 'Pages légales',
};

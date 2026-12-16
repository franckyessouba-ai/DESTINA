import { BIBLE_BOOKS } from './bibleBooks';
import { getDailyVerse as getBaseDailyVerse } from './bibleVerses365';
import type {
  DailyVerseEnriched,
  EGWBookEntry,
  MeditationItem,
  ReadingPlan,
  ReadingPlanDay,
} from '../types/bible';

export const MEDITATION_THEMES = [
  'La foi',
  'La prière',
  'Le pardon',
  'L’amour',
  'La fidélité',
  'Le sabbat',
  'L’espérance',
  'La seconde venue du Christ',
  'La famille',
  'La sanctification',
  'Le service',
  'La relation personnelle avec Jésus',
] as const;

export const MEDITATIONS: MeditationItem[] = [
  {
    id: 'med-foi',
    theme: 'La foi',
    title: 'Avancer même dans le brouillard',
    verseRef: 'Hébreux 11:1',
    verseText: 'Or la foi est une ferme assurance des choses qu’on espère, une démonstration de celles qu’on ne voit pas.',
    body: 'La foi biblique ne consiste pas à ignorer les réalités difficiles, mais à choisir de faire confiance au caractère fidèle de Dieu lorsque nos yeux ne voient pas encore l’issue.',
    explanation: 'Tout au long d’Hébreux 11, des hommes et des femmes ordinaires ont marché pas à pas non parce que tout était clair, mais parce que la promesse de Dieu était solide.',
    application: 'Identifie aujourd’hui une situation qui t’inquiète et confie-la explicitement à Dieu sans chercher à tout contrôler immédiatement.',
    prayer: 'Seigneur, fortifie ma confiance en toi même quand la route me semble incertaine. Je m’appuie sur ta fidélité. Amen.',
  },
  {
    id: 'med-priere',
    theme: 'La prière',
    title: 'Le souffle de l’âme',
    verseRef: 'Philippiens 4:6-7',
    verseText: 'Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces.',
    body: 'Prier, c’est ouvrir son cœur à Dieu comme à un ami. Avant même de changer nos circonstances, la prière transforme notre paix intérieure.',
    explanation: 'Paul associe la prière à la gratitude : remercier Dieu pour ses fidélités passées aide notre cœur à accueillir sa paix pour le présent.',
    application: 'Fais aujourd’hui une pause de cinq minutes, note trois sujets de reconnaissance et présente calmement ton besoin principal à Dieu.',
    prayer: 'Père céleste, merci de m’écouter avec tant de patience. Dépose ta paix qui surpasse toute intelligence sur mes pensées. Amen.',
  },
  {
    id: 'med-pardon',
    theme: 'Le pardon',
    title: 'Déposer le fardeau de l’amertume',
    verseRef: 'Colossiens 3:13',
    verseText: 'Supportez-vous les uns les autres, et, si l’un a sujet de se plaindre de l’autre, pardonnez-vous réciproquement. De même que Christ vous a pardonné, pardonnez-vous aussi.',
    body: 'Pardonner ne signifie pas excuser une blessure ni oublier la prudence nécessaire, mais refuser que la rancœur gouverne plus longtemps notre cœur.',
    explanation: 'La source du pardon chrétien se trouve dans la grâce immense que Jésus nous a lui-même accordée à la croix.',
    application: 'Si un souvenir blessant revient aujourd’hui, remets la personne et la situation à la justice de Dieu et demande-lui la guérison de ton cœur.',
    prayer: 'Jésus, toi qui m’as tant pardonné, apprends-moi à lâcher prise et guéris les blessures que je porte encore. Amen.',
  },
  {
    id: 'med-amour',
    theme: 'L’amour',
    title: 'La marque authentique des disciples',
    verseRef: '1 Corinthiens 13:4',
    verseText: 'La charité est patiente, elle est pleine de bonté ; la charité n’est point envieuse.',
    body: 'L’amour biblique (agapè) n’est pas seulement une émotion passagère : c’est un choix concret de douceur, de patience et de respect envers l’autre.',
    explanation: 'Dans un monde pressé, la patience et la bonté deviennent les témoignages les plus parlants de la présence de Dieu.',
    application: 'Choisis aujourd’hui une parole encourageante ou un geste de patience envers une personne qui te met habituellement à l’épreuve.',
    prayer: 'Seigneur, remplis mon cœur de ton amour patient et sincère afin que mes paroles bâtissent au lieu de blesser. Amen.',
  },
  {
    id: 'med-fidelite',
    theme: 'La fidélité',
    title: 'Fidèle dans les petites choses',
    verseRef: 'Lamentations 3:22-23',
    verseText: 'Les bontés de l’Éternel ne sont pas épuisées, ses compassions ne sont pas à leur terme ; elles se renouvellent chaque matin. Oh ! que ta fidélité est grande !',
    body: 'La fidélité de Dieu ne dépend pas de la météo ni de nos réussites : chaque matin porte une grâce nouvelle pour repartir.',
    explanation: 'Parce que Dieu tient ses promesses, nous sommes invités à cultiver la constance et l’intégrité dans nos propres engagements.',
    application: 'Tiens aujourd’hui une petite promesse que tu as faite à Dieu ou à un proche, même si personne ne le remarque.',
    prayer: 'Dieu fidèle, merci pour tes compassions nouvelles ce matin. Aide-moi à être digne de confiance dans les petites choses. Amen.',
  },
  {
    id: 'med-sabbat',
    theme: 'Le sabbat',
    title: 'Un sanctuaire de paix dans le temps',
    verseRef: 'Exode 20:8',
    verseText: 'Souviens-toi du jour du repos, pour le sanctifier.',
    body: 'Chaque semaine, le sabbat nous invite à déposer nos outils, nos inquiétudes et notre course à la performance pour nous souvenir que Dieu est le Créateur et notre refuge.',
    explanation: 'Dans la compréhension adventiste, le repos du septième jour célèbre à la fois l’œuvre parfaite de la création et le salut accompli par grâce en Jésus-Christ.',
    application: 'Prépare ton prochain sabbat dès le jeudi ou le vendredi afin de libérer ton esprit pour la prière, la nature et la communion fraternelle.',
    prayer: 'Créateur aimant, apprends-moi à entrer pleinement dans ton repos et à savourer ta présence chaque sabbat. Amen.',
  },
  {
    id: 'med-esperance',
    theme: 'L’espérance',
    title: 'Une ancre solide dans la tempête',
    verseRef: 'Romains 15:13',
    verseText: 'Que le Dieu de l’espérance vous remplisse de toute joie et de toute paix dans la foi, pour que vous abondiez en espérance, par la puissance du Saint-Esprit !',
    body: 'L’espérance chrétienne n’est pas un optimisme naïf : c’est la certitude que Dieu écrit encore l’avenir, même dans nos saisons d’hiver.',
    explanation: 'La joie et la paix s’enracinent dans une espérance qui dépasse les limites de ce monde présent.',
    application: 'Écris un verset d’espérance sur un carnet ou dans tes favoris Destina et relis-le chaque fois que le doute surgit.',
    prayer: 'Dieu de l’espérance, relève mes yeux vers tes promesses lorsque la fatigue ou le doute assombrissent mon horizon. Amen.',
  },
  {
    id: 'med-retour',
    theme: 'La seconde venue du Christ',
    title: 'Attendre le matin qui vient',
    verseRef: 'Tite 2:13',
    verseText: 'En attendant la bienheureuse espérance, et la manifestation de la gloire de notre grand Dieu et Sauveur Jésus-Christ.',
    body: 'La promesse du retour de Jésus nous rappelle que la souffrance, la solitude et l’injustice auront une fin définitive.',
    explanation: 'Vivre dans cette attente nous garde vigilants, généreux et attachés à l’essentiel plutôt qu’aux choses éphémères.',
    application: 'Pose-toi simplement cette question aujourd’hui : « Si Jésus revenait bientôt, quelle réconciliation ou quelle parole d’amour ne voudrais-je pas remettre à demain ? »',
    prayer: 'Seigneur Jésus, garde mon cœur éveillé dans l’amour et la paix en attendant le jour glorieux de ton retour. Amen.',
  },
  {
    id: 'med-famille',
    theme: 'La famille',
    title: 'Bâtir un foyer de douceur',
    verseRef: 'Proverbes 15:1',
    verseText: 'Une réponse douce calme la fureur, mais une parole dure excite la colère.',
    body: 'Les relations familiales demandent une dose quotidienne de grâce, d’écoute et d’humilité. Un mot doux peut apaiser une tension en quelques secondes.',
    explanation: 'Le Christ nous invite à refléter sa bienveillance d’abord envers ceux qui partagent notre quotidien.',
    application: 'Prends quelques minutes aujourd’hui pour écouter un membre de ta famille sans l’interrompre ni chercher à avoir raison.',
    prayer: 'Seigneur, bénis ma famille et protège nos foyers. Fais de nos paroles des sources de paix et de consolation. Amen.',
  },
  {
    id: 'med-sanctification',
    theme: 'La sanctification',
    title: 'Façonné chaque jour par la grâce',
    verseRef: '2 Corinthiens 3:18',
    verseText: 'Nous tous qui, le visage découvert, contemplons comme dans un miroir la gloire du Seigneur, nous sommes transformés en la même image, de gloire en gloire.',
    body: 'La sanctification n’est pas un effort solitaire pour paraître irréprochable : c’est la transformation progressive que produit la contemplation de Jésus.',
    explanation: 'En contemplant la bonté et la vérité de Christ dans les Évangiles, notre caractère s’harmonise doucement avec le sien.',
    application: 'Lis un court passage de la vie de Jésus aujourd’hui en observant un trait de son caractère que tu désires refléter.',
    prayer: 'Esprit Saint, poursuis patiemment ton œuvre en moi et rends ma vie plus semblable à celle de Jésus. Amen.',
  },
  {
    id: 'med-service',
    theme: 'Le service',
    title: 'Des mains ouvertes pour autrui',
    verseRef: 'Marc 10:45',
    verseText: 'Car le Fils de l’homme est venu, non pour être servi, mais pour servir et donner sa vie comme la rançon de plusieurs.',
    body: 'Jésus redéfinit la grandeur humaine : servir humblement ceux qui ont besoin d’écoute, de soutien ou d’un coup de main est le plus beau témoignage de l’Évangile.',
    explanation: 'Aucun geste n’est trop petit lorsqu’il est offert avec sincérité au nom du Christ.',
    application: 'Accomplis aujourd’hui un service discret pour quelqu’un de ton entourage sans chercher à être remercié.',
    prayer: 'Seigneur, ouvre mes yeux aux besoins silencieux autour de moi et donne-moi la joie d’être tes mains sur cette terre. Amen.',
  },
  {
    id: 'med-relation',
    theme: 'La relation personnelle avec Jésus',
    title: 'L’intimité avant l’agitation',
    verseRef: 'Jean 15:5',
    verseText: 'Je suis le cep, vous êtes les sarments. Celui qui demeure en moi et en qui je demeure porte beaucoup de fruit.',
    body: 'Le christianisme est avant tout une amitié vivante avec Jésus-Christ. Tout fruit durable jaillit de notre communion sincère avec lui.',
    explanation: 'Un sarment ne lutte pas pour produire des raisins : il demeure simplement attaché au cep qui le nourrit.',
    application: 'Démarre demain matin en saluant Jésus comme un ami et en lui lisant une courte prière ou un Psaume.',
    prayer: 'Jésus, je désire demeurer en toi aujourd’hui. Parle à mon cœur et conduis chaque étape de ma journée. Amen.',
  },
];

// Programmatically build a genuine 365-day Bible reading plan covering ALL 1,189 chapters of the 66 books
function buildOneYearBiblePlan(): ReadingPlanDay[] {
  const allChapters: string[] = [];
  for (const book of BIBLE_BOOKS) {
    for (let ch = 1; ch <= book.chapters; ch += 1) {
      allChapters.push(`${book.name} ${ch}`);
    }
  }
  const days: ReadingPlanDay[] = [];
  let cursor = 0;
  for (let day = 1; day <= 365; day += 1) {
    const remainingChapters = allChapters.length - cursor;
    const remainingDays = 365 - day + 1;
    const count = Math.ceil(remainingChapters / remainingDays);
    const slice = allChapters.slice(cursor, cursor + count);
    cursor += count;
    const title = slice.length > 1 ? `${slice[0]} — ${slice[slice.length - 1]}` : slice[0];
    days.push({
      day,
      title,
      passages: slice,
    });
  }
  return days;
}

const JESUS_30_REFS: [string, string][] = [
  ['La Parole faite chair', 'Jean 1:1-18'],
  ['La naissance de Jésus', 'Luc 2:1-20'],
  ['Le baptême de Jésus', 'Matthieu 3:1-17'],
  ['La tentation au désert', 'Matthieu 4:1-11'],
  ['Nicodème et la nouvelle naissance', 'Jean 3:1-21'],
  ['La femme samaritaine', 'Jean 4:1-30'],
  ['Le sermon sur la montagne', 'Matthieu 5:1-20'],
  ['La prière selon Jésus', 'Matthieu 6:1-15'],
  ['Ne vous inquiétez pas', 'Matthieu 6:25-34'],
  ['La maison bâtie sur le roc', 'Matthieu 7:24-29'],
  ['La tempête apaisée', 'Marc 4:35-41'],
  ['La multiplication des pains', 'Jean 6:1-15'],
  ['Le bon Samaritain', 'Luc 10:25-37'],
  ['Le bon berger', 'Jean 10:1-18'],
  ['La brebis et le fils retrouvés', 'Luc 15:1-32'],
  ['La résurrection de Lazare', 'Jean 11:1-44'],
  ['Jésus et Zachée', 'Luc 19:1-10'],
  ['Le lavement des pieds', 'Jean 13:1-17'],
  ['Je suis le chemin, la vérité et la vie', 'Jean 14:1-14'],
  ['La promesse du Saint-Esprit', 'Jean 14:15-31'],
  ['Le cep et les sarments', 'Jean 15:1-17'],
  ['La prière de Jésus pour nous', 'Jean 17:1-26'],
  ['Gethsémané', 'Matthieu 26:36-46'],
  ['La croix et le pardon', 'Luc 23:32-49'],
  ['Le tombeau vide', 'Jean 20:1-18'],
  ['Sur la route d’Emmaüs', 'Luc 24:13-35'],
  ['Jésus restaure Pierre', 'Jean 21:15-22'],
  ['La grande commission', 'Matthieu 28:16-20'],
  ['L’ascension', 'Actes 1:1-11'],
  ['Jésus règne et revient', 'Apocalypse 1:4-18'],
];

export const READING_PLANS: ReadingPlan[] = [
  {
    id: 'plan-bible-year',
    title: 'Lire toute la Bible en un an',
    subtitle: 'Les 66 livres et 1 189 chapitres répartis sur 365 lectures progressives.',
    durationLabel: '365 jours',
    category: 'Parcours intégral',
    days: buildOneYearBiblePlan(),
  },
  {
    id: 'plan-jesus-30',
    title: 'Découvrir Jésus en 30 jours',
    subtitle: 'Un mois pour marcher avec le Christ à travers les récits clés des Évangiles.',
    durationLabel: '30 jours',
    category: 'Évangiles',
    days: JESUS_30_REFS.map(([title, ref], idx) => ({
      day: idx + 1,
      title,
      passages: [ref],
    })),
  },
  {
    id: 'plan-28-beliefs',
    title: 'Approfondir les 28 croyances fondamentales adventistes',
    subtitle: 'Un parcours de 28 jours relié aux fondements bibliques de la foi adventiste.',
    durationLabel: '28 jours',
    category: 'Doctrine',
    days: [
      { day: 1, title: 'La Sainte Bible', passages: ['2 Timothée 3:16-17'] },
      { day: 2, title: 'La Trinité', passages: ['Matthieu 28:19'] },
      { day: 3, title: 'Dieu le Père', passages: ['Jean 3:16'] },
      { day: 4, title: 'Jésus-Christ', passages: ['Jean 1:1-14'] },
      { day: 5, title: 'Le Saint-Esprit', passages: ['Galates 5:22-23'] },
      { day: 6, title: 'La création', passages: ['Genèse 1:1-31'] },
      { day: 7, title: 'La nature humaine', passages: ['Genèse 2:7'] },
      { day: 8, title: 'Le grand conflit', passages: ['Éphésiens 6:10-18'] },
      { day: 9, title: 'Vie, mort et résurrection du Christ', passages: ['1 Corinthiens 15:3-8'] },
      { day: 10, title: 'L’expérience du salut', passages: ['Éphésiens 2:4-10'] },
      { day: 11, title: 'La croissance en Christ', passages: ['Jean 15:4-8'] },
      { day: 12, title: 'L’Église', passages: ['Actes 2:42-47'] },
      { day: 13, title: 'Le reste et sa mission', passages: ['Apocalypse 14:6-12'] },
      { day: 14, title: 'L’unité du corps du Christ', passages: ['Galates 3:26-29'] },
      { day: 15, title: 'Le baptême', passages: ['Romains 6:1-6'] },
      { day: 16, title: 'La Sainte-Cène', passages: ['1 Corinthiens 11:23-26'] },
      { day: 17, title: 'Les dons spirituels', passages: ['1 Corinthiens 12:4-11'] },
      { day: 18, title: 'Le don de prophétie', passages: ['1 Thessaloniciens 5:19-21'] },
      { day: 19, title: 'La loi de Dieu', passages: ['Exode 20:1-17'] },
      { day: 20, title: 'Le sabbat', passages: ['Genèse 2:1-3'] },
      { day: 21, title: 'Gestion chrétienne de la vie', passages: ['2 Corinthiens 9:6-8'] },
      { day: 22, title: 'La conduite chrétienne', passages: ['Romains 12:1-2'] },
      { day: 23, title: 'Le mariage et la famille', passages: ['Éphésiens 5:21-33'] },
      { day: 24, title: 'Sanctuaire céleste', passages: ['Hébreux 4:14-16'] },
      { day: 25, title: 'Le retour de Jésus', passages: ['1 Thessaloniciens 4:16-18'] },
      { day: 26, title: 'La mort et la résurrection', passages: ['1 Corinthiens 15:51-55'] },
      { day: 27, title: 'Le millénium', passages: ['Apocalypse 20:1-6'] },
      { day: 28, title: 'La nouvelle terre', passages: ['Apocalypse 21:1-5'] },
    ],
  },
  {
    id: 'plan-sabbath',
    title: 'Comprendre le sabbat',
    subtitle: '7 lectures bibliques pour découvrir le repos et la joie du septième jour.',
    durationLabel: '7 jours',
    category: 'Vie spirituelle',
    days: [
      { day: 1, title: 'Institué dès la création', passages: ['Genèse 2:1-3'] },
      { day: 2, title: 'Au cœur des Dix Commandements', passages: ['Exode 20:8-11'] },
      { day: 3, title: 'Signe de délivrance et de sanctification', passages: ['Deutéronome 5:12-15', 'Ézéchiel 20:12'] },
      { day: 4, title: 'Le sabbat, un délice', passages: ['Ésaïe 58:13-14'] },
      { day: 5, title: 'Jésus, Maître du sabbat', passages: ['Marc 2:27-28', 'Luc 4:16'] },
      { day: 6, title: 'Un jour pour guérir et faire du bien', passages: ['Luc 13:10-17'] },
      { day: 7, title: 'Un repos qui demeure', passages: ['Hébreux 4:1-11'] },
    ],
  },
  {
    id: 'plan-prophecy',
    title: 'Étudier les prophéties bibliques',
    subtitle: 'Les grandes clés bibliques de l’espérance prophétique dans Daniel et l’Apocalypse.',
    durationLabel: '14 jours',
    category: 'Prophéties',
    days: [
      { day: 1, title: 'Une lampe dans un lieu obscur', passages: ['2 Pierre 1:19-21'] },
      { day: 2, title: 'La statue et le rocher', passages: ['Daniel 2'] },
      { day: 3, title: 'Les quatre empires', passages: ['Daniel 7'] },
      { day: 4, title: 'Le sanctuaire purifié', passages: ['Daniel 8'] },
      { day: 5, title: 'La prière et les 70 semaines', passages: ['Daniel 9'] },
      { day: 6, title: 'Révélation de Jésus-Christ', passages: ['Apocalypse 1'] },
      { day: 7, title: 'Lettres aux Églises (1)', passages: ['Apocalypse 2'] },
      { day: 8, title: 'Lettres aux Églises (2)', passages: ['Apocalypse 3'] },
      { day: 9, title: 'Le trône et l’Agneau', passages: ['Apocalypse 4', 'Apocalypse 5'] },
      { day: 10, title: 'Le peuple scellé', passages: ['Apocalypse 7'] },
      { day: 11, title: 'Le grand conflit', passages: ['Apocalypse 12'] },
      { day: 12, title: 'Le message des trois anges', passages: ['Apocalypse 14'] },
      { day: 13, title: 'Le retour du Roi', passages: ['Apocalypse 19'] },
      { day: 14, title: 'Toute chose nouvelle', passages: ['Apocalypse 21', 'Apocalypse 22'] },
    ],
  },
  {
    id: 'plan-daniel',
    title: 'Découvrir le livre de Daniel',
    subtitle: 'Les 12 chapitres du livre de Daniel, chapitre par chapitre.',
    durationLabel: '12 jours',
    category: 'Ancien Testament',
    days: Array.from({ length: 12 }, (_, i) => ({
      day: i + 1,
      title: `Daniel chapitre ${i + 1}`,
      passages: [`Daniel ${i + 1}`],
    })),
  },
  {
    id: 'plan-revelation',
    title: 'Découvrir l’Apocalypse',
    subtitle: 'Les 22 chapitres de la Révélation de Jésus-Christ, pour lire avec espérance.',
    durationLabel: '22 jours',
    category: 'Nouveau Testament',
    days: Array.from({ length: 22 }, (_, i) => ({
      day: i + 1,
      title: `Apocalypse chapitre ${i + 1}`,
      passages: [`Apocalypse ${i + 1}`],
    })),
  },
  {
    id: 'plan-prayer-life',
    title: 'Développer sa vie de prière',
    subtitle: '14 lectures pour renouveler son dialogue quotidien avec Dieu.',
    durationLabel: '14 jours',
    category: 'Vie spirituelle',
    days: [
      { day: 1, title: 'Prier dans le secret', passages: ['Matthieu 6:5-15'] },
      { day: 2, title: 'Psaume du bon berger', passages: ['Psaume 23'] },
      { day: 3, title: 'Confiance totale', passages: ['Psaume 91'] },
      { day: 4, title: 'Dieu me connaît', passages: ['Psaume 139'] },
      { day: 5, title: 'La prière de reconnaissance', passages: ['Psaume 103'] },
      { day: 6, title: 'Demander la sagesse', passages: ['Jacques 1:5-8'] },
      { day: 7, title: 'La prière fervente', passages: ['Jacques 5:13-18'] },
      { day: 8, title: 'Persévérer sans se lasser', passages: ['Luc 18:1-8'] },
      { day: 9, title: 'La paix de Dieu', passages: ['Philippiens 4:4-9'] },
      { day: 10, title: 'La prière de Jésus', passages: ['Jean 17'] },
      { day: 11, title: 'L’Esprit intercède pour nous', passages: ['Romains 8:26-28'] },
      { day: 12, title: 'S’approcher avec assurance', passages: ['Hébreux 4:14-16'] },
      { day: 13, title: 'La prière de Daniel', passages: ['Daniel 9:1-19'] },
      { day: 14, title: 'Prier sans cesse', passages: ['1 Thessaloniciens 5:16-24'] },
    ],
  },
];

// Legally clean bibliographic catalog pointing ONLY to official White Estate free-reading portals (no invented quotes, no unauthorized copyrighted text reproduction)
export const EGW_CATALOG: EGWBookEntry[] = [
  {
    id: 'egw-steps-to-christ',
    title: 'Vers Jésus',
    originalTitle: 'Steps to Christ',
    year: 1892,
    category: 'Vie chrétienne',
    summary:
      'Ouvrage classique présentant le chemin vers une relation personnelle, confiante et joyeuse avec Jésus-Christ : l’amour de Dieu, la repentance, la confession, la prière et la croissance chrétienne.',
    chaptersOutline: [
      'L’amour de Dieu pour l’homme',
      'Le pécheur a besoin du Christ',
      'La repentance & la confession',
      'Consécration, foi et acceptation',
      'Le privilège de la prière',
      'La joie en Jésus',
    ],
    biblicalThemes: ['Jean 3:16', '1 Jean 1:9', 'Matthieu 11:28-30', 'Philippiens 4:6-7'],
    officialUrl: 'https://m.egwwritings.org/fr/book/260/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
  {
    id: 'egw-desire-of-ages',
    title: 'Jésus-Christ',
    originalTitle: 'The Desire of Ages',
    year: 1898,
    category: 'Vie du Christ',
    summary:
      'Méditation narrative sur les Évangiles retraçant la vie, l’enseignement, les guérisons, la mort et la résurrection de Jésus-Christ.',
    chaptersOutline: [
      'Dieu avec nous',
      'L’enfance et le baptême de Jésus',
      'Les béatitudes & paraboles',
      'Le bon berger et la résurrection de Lazare',
      'Gethsémané, le Calvaire et le tombeau vide',
    ],
    biblicalThemes: ['Jean 1:14', 'Matthieu 5:1-12', 'Jean 14:1-3', 'Luc 24:1-35'],
    officialUrl: 'https://m.egwwritings.org/fr/book/233/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
  {
    id: 'egw-patriarchs-prophets',
    title: 'Patriarches et Prophètes',
    originalTitle: 'Patriarchs and Prophets',
    year: 1890,
    category: 'Histoire biblique',
    summary:
      'Parcours de l’Ancien Testament depuis l’origine du grand conflit et la création jusqu’au règne du roi David.',
    chaptersOutline: [
      'La création & la semaine de la création',
      'La chute et le plan de la rédemption',
      'Abraham, Joseph et Moïse',
      'Le Sinaï, le sabbat et le sanctuaire',
      'Josué, les juges, Samuel et David',
    ],
    biblicalThemes: ['Genèse 1:1-31', 'Exode 20:8-11', 'Hébreux 11:1-32'],
    officialUrl: 'https://m.egwwritings.org/fr/book/247/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
  {
    id: 'egw-prophets-kings',
    title: 'Prophètes et Rois',
    originalTitle: 'Prophets and Kings',
    year: 1917,
    category: 'Histoire biblique',
    summary:
      'Suite historique couvrant la période de Salomon, les prophètes d’Israël et de Juda, la captivité et l’espérance messianique.',
    chaptersOutline: [
      'La sagesse de Salomon',
      'Élie, Élisée et la fidélité',
      'Ésaïe, Jérémie et la promesse',
      'Daniel et ses compagnons à Babylone',
      'Esdras, Néhémie et la restauration',
    ],
    biblicalThemes: ['1 Rois 18:21', 'Daniel 2:44', 'Ésaïe 53:4-6'],
    officialUrl: 'https://m.egwwritings.org/fr/book/249/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
  {
    id: 'egw-great-controversy',
    title: 'La Tragédie des Siècles',
    originalTitle: 'The Great Controversy',
    year: 1888,
    category: 'Histoire et espérance',
    summary:
      'Perspective historique et prophétique du conflit entre le bien et le mal, de la chute de Jérusalem jusqu’au retour glorieux du Christ et la nouvelle terre.',
    chaptersOutline: [
      'Les premiers chrétiens et la Réforme',
      'La redécouverte des Écritures',
      'Le sanctuaire céleste et l’espérance du retour',
      'La libération finale et la nouvelle terre',
    ],
    biblicalThemes: ['Apocalypse 12:17', 'Apocalypse 14:6-12', 'Apocalypse 21:1-5'],
    officialUrl: 'https://m.egwwritings.org/fr/book/254/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
  {
    id: 'egw-ministry-healing',
    title: 'Le Ministère de la Guérison',
    originalTitle: 'The Ministry of Healing',
    year: 1905,
    category: 'Santé et service',
    summary:
      'Principes bibliques de compassion, d’aide aux souffrants, d’équilibre familial et d’hygiène de vie physique, mentale et spirituelle.',
    chaptersOutline: [
      'Notre Exemple dans le service',
      'Au service des malades et des éprouvés',
      'La santé du corps et de l’esprit',
      'Le foyer chrétien',
    ],
    biblicalThemes: ['3 Jean 1:2', '1 Corinthiens 6:19-20', 'Matthieu 25:34-40'],
    officialUrl: 'https://m.egwwritings.org/fr/book/242/toc',
    bibliographicNote: 'Édition officielle française consultable gratuitement sur EGWWritings.org (Ellen G. White Estate).',
  },
];

// Enrich daily verse from existing DAILY_VERSES_365 with meditation, explanation, application, and prayer
export function getEnrichedDailyVerse(): DailyVerseEnriched {
  const base = getBaseDailyVerse();
  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
  const dayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      (24 * 60 * 60 * 1000)
  );
  const matched = MEDITATIONS[dayOfYear % MEDITATIONS.length];

  return {
    dateKey,
    reference: base.reference,
    text: base.text,
    theme: matched.theme,
    meditation: matched.body,
    explanation: `Ce verset (${base.reference}) éclaire aujourd’hui le thème « ${matched.theme} ». ${matched.explanation}`,
    application: matched.application,
    prayer: matched.prayer,
  };
}

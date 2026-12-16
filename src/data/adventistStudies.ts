import type { AdventistStudy } from '../types/bible';

export const ADVENTIST_DOCTRINAL_DISCLAIMER =
  "Ces 28 études présentent la compréhension adventiste du septième jour des Écritures. Elles sont proposées avec humilité et respect pour la foi et la conscience de chaque chrétien, toutes confessions confondues.";

export const ADVENTIST_STUDIES: AdventistStudy[] = [
  {
    id: 'study-1',
    number: 1,
    group: 'Dieu et sa révélation',
    title: 'La Sainte Bible',
    intro: 'Selon la compréhension adventiste, les Saintes Écritures — Ancien et Nouveau Testaments — sont la Parole écrite de Dieu, inspirée par le Saint-Esprit et norme infaillible de la foi et de la vie chrétienne.',
    passages: ['2 Timothée 3:16-17', '2 Pierre 1:20-21', 'Psaume 119:105'],
    sections: [
      {
        heading: 'Une inspiration divine et humaine',
        content: 'Dieu a communiqué ses pensées à des auteurs humains qui ont exprimé son message avec leurs propres mots, sous la conduite du Saint-Esprit. La Bible porte ainsi à la fois l’empreinte de Dieu et la sensibilité de ses messagers.',
      },
      {
        heading: 'L’autorité finale en matière de foi',
        content: 'La Bible s’interprète elle-même : comparer les passages bibliques entre eux dans la prière permet d’éviter les interprétations isolées et de discerner la volonté de Dieu pour aujourd’hui.',
      },
    ],
    extraRefs: ['Jean 17:17', 'Ésaïe 8:20', 'Hébreux 4:12', 'Actes 17:11'],
    questions: [
      'Quelle place accordes-tu à la lecture quotidienne de la Bible dans tes décisions importantes ?',
      'Comment lis-tu un passage difficile en demandant la lumière du Saint-Esprit ?',
    ],
    application: 'Choisis un moment fixe de 15 minutes chaque jour pour lire un chapitre biblique dans la prière et note une vérité à vivre concrètement.',
    conclusion: 'La Parole de Dieu est une lampe sur notre sentier : elle nous révèle le cœur du Père et nous conduit vers Jésus-Christ.',
  },
  {
    id: 'study-2',
    number: 2,
    group: 'Dieu et sa révélation',
    title: 'La Trinité',
    intro: 'Les adventistes confessent un seul Dieu éternel, unité de trois personnes coéternelles : le Père, le Fils et le Saint-Esprit, unis dans un amour parfait et dans l’œuvre de la rédemption.',
    passages: ['Deutéronome 6:4', 'Matthieu 28:19', '2 Corinthiens 13:13'],
    sections: [
      {
        heading: 'Un seul Dieu, trois personnes unies',
        content: 'Les Écritures affirment à la fois l’unicité de Dieu et la présence distincte du Père qui envoie, du Fils qui sauve et du Saint-Esprit qui console et sanctifie.',
      },
      {
        heading: 'Un modèle d’amour et de communion',
        content: 'Parce que Dieu est éternellement relation et amour, il nous invite à refléter cette unité bienveillante dans nos familles, nos amitiés et l’Église.',
      },
    ],
    extraRefs: ['Éphésiens 4:4-6', 'Genèse 1:26', 'Jean 14:16-17', 'Apocalypse 1:4-5'],
    questions: [
      'Comment la communion d’amour entre le Père, le Fils et le Saint-Esprit éclaire-t-elle ta vision des relations chrétiennes ?',
      'À quelle occasion as-tu ressenti l’action distincte du Père, du Fils et de l’Esprit dans ta vie ?',
    ],
    application: 'Aujourd’hui, adresse ta prière au Père, au nom de Jésus, en demandant au Saint-Esprit de transformer ton attitude envers un proche.',
    conclusion: 'Le mystère de Dieu dépasse notre logique, mais son amour trinitaire nous accueille pleinement comme ses enfants.',
  },
  {
    id: 'study-3',
    number: 3,
    group: 'Dieu et sa révélation',
    title: 'Dieu le Père',
    intro: 'Dieu le Père éternel est le Créateur, la Source, le Soutien et le Souverain de toute la création. Il est juste, saint, miséricordieux et lent à la colère.',
    passages: ['Genèse 1:1', 'Exode 34:6-7', 'Jean 3:16'],
    sections: [
      {
        heading: 'Un Père créateur et bienveillant',
        content: 'La Bible ne présente pas Dieu comme une force impersonnelle, mais comme un Père aimant qui connaît chacun par son nom et veille sur ses créatures.',
      },
      {
        heading: 'Révélé parfaitement par le Fils',
        content: 'En Jésus-Christ, nous voyons le visage du Père : sa compassion envers les faibles, sa patience envers les pécheurs et sa justice envers le mal.',
      },
    ],
    extraRefs: ['Psaume 103:13', '1 Corinthiens 8:6', 'Jean 14:9', '1 Jean 3:1'],
    questions: [
      'Quelles images humaines de la paternité influencent parfois ta manière de voir Dieu ?',
      'Quel aspect du caractère de Dieu le Père t’apporte le plus de paix aujourd’hui ?',
    ],
    application: 'Relis la prière du Notre Père (Matthieu 6:9-13) lentement en méditant sur la proximité du Père céleste.',
    conclusion: 'Être connu et aimé de Dieu le Père nous libère de la peur et fonde notre véritable sécurité intérieure.',
  },
  {
    id: 'study-4',
    number: 4,
    group: 'Dieu et sa révélation',
    title: 'Jésus-Christ',
    intro: 'Dieu le Fils éternel s’est incarné en Jésus-Christ. Par lui tout a été créé, le caractère de Dieu est révélé, le salut de l’humanité est accompli et le monde est jugé.',
    passages: ['Jean 1:1-14', 'Philippiens 2:5-11', 'Colossiens 1:15-20'],
    sections: [
      {
        heading: 'Pleinement Dieu et pleinement homme',
        content: 'Conçu du Saint-Esprit et né de la vierge Marie, Jésus a vécu une vie humaine authentique, a souffert, a été tenté sans jamais pécher, afin de devenir notre Sauveur et notre exemple.',
      },
      {
        heading: 'Seigneur vivant et intercesseur',
        content: 'Ressuscité et monté au ciel, il intercède pour nous auprès du Père et reviendra bientôt dans la gloire pour achever l’œuvre de la rédemption.',
      },
    ],
    extraRefs: ['Ésaïe 53:4-6', '1 Corinthiens 15:3-4', 'Hébreux 4:15', '1 Jean 5:20'],
    questions: [
      'Que signifie personnellement pour toi que Jésus ait choisi de partager notre humanité ?',
      'Comment imiter davantage l’humilité du Christ décrite en Philippiens 2 ?',
    ],
    application: 'Consacre cette semaine à méditer sur un récit des Évangiles en observant comment Jésus regarde et écoute les personnes.',
    conclusion: 'Jésus-Christ est le cœur de toute la Bible : le connaître personnellement est la source de la vie éternelle.',
  },
  {
    id: 'study-5',
    number: 5,
    group: 'Dieu et sa révélation',
    title: 'Le Saint-Esprit',
    intro: 'Dieu l’Esprit éternel était actif avec le Père et le Fils lors de la création, de l’incarnation et de la rédemption. Il inspire les Écritures, régénère les cœurs et distribue des dons spirituels.',
    passages: ['Jean 16:7-14', 'Actes 1:8', 'Galates 5:22-23'],
    sections: [
      {
        heading: 'Le Consolateur qui nous guide',
        content: 'Le Saint-Esprit convainc de péché, de justice et de jugement. Il attire doucement vers Jésus et éclaire notre conscience sans jamais forcer notre liberté.',
      },
      {
        heading: 'La puissance pour une vie transformée',
        content: 'Le fruit de l’Esprit — amour, joie, paix, patience, bonté, fidélité, douceur, maîtrise de soi — manifeste la présence de Dieu dans le quotidien du croyant.',
      },
    ],
    extraRefs: ['Genèse 1:2', 'Romains 8:14-16', 'Éphésiens 4:30', 'Luc 11:13'],
    questions: [
      'Quel fruit de l’Esprit désires-tu voir grandir particulièrement dans ta vie cette semaine ?',
      'Comment rester attentif à la voix douce de l’Esprit dans un quotidien très bruyant ?',
    ],
    application: 'Chaque matin avant d’ouvrir ton téléphone, demande simplement : « Saint-Esprit, conduis mes paroles et mes choix aujourd’hui. »',
    conclusion: 'Nous ne sommes jamais laissés orphelins : Dieu lui-même demeure auprès de nous par son Esprit.',
  },
  {
    id: 'study-6',
    number: 6,
    group: 'L’humanité et le conflit cosmique',
    title: 'La création',
    intro: 'Selon la compréhension adventiste, Dieu a créé l’univers et toute vie sur terre par sa parole puissante en six jours littéraux, puis il s’est reposé le septième jour en instituant le sabbat.',
    passages: ['Genèse 1:1-31', 'Genèse 2:1-3', 'Exode 20:8-11'],
    sections: [
      {
        heading: 'Une œuvre intentionnelle et déclarée très bonne',
        content: 'Le monde n’est pas le produit du hasard aveugle : il reflète l’intelligence, la beauté et la générosité du Créateur. Chaque être humain porte une valeur inestimable.',
      },
      {
        heading: 'La responsabilité envers la nature',
        content: 'Créés intendants de la terre, nous sommes appelés à respecter la vie, la création et notre prochain dans un esprit de gratitude.',
      },
    ],
    extraRefs: ['Psaume 33:6-9', 'Hébreux 11:3', 'Apocalypse 14:7', 'Néhémie 9:6'],
    questions: [
      'Comment la conviction d’être créé(e) par Dieu change-t-elle ton regard sur toi-même et sur les autres ?',
      'Quelles merveilles de la nature t’invitent spontanément à louer le Créateur ?',
    ],
    application: 'Prends un moment pour contempler la création cette semaine et remercie Dieu pour un détail précis que tu n’avais pas encore remarqué.',
    conclusion: 'Adorer le Créateur donne un sens profond à notre existence et enracine notre espérance dans sa puissance.',
  },
  {
    id: 'study-7',
    number: 7,
    group: 'L’humanité et le conflit cosmique',
    title: 'La nature humaine',
    intro: 'L’homme et la femme ont été créés à l’image de Dieu, en tant qu’unités indivisibles de corps, d’âme et d’esprit, libres de choisir d’aimer et d’obéir. Par la chute, la nature humaine est devenue sujette au péché et à la mort.',
    passages: ['Genèse 1:26-27', 'Genèse 2:7', 'Romains 3:23'],
    sections: [
      {
        heading: 'Une dignité originelle préservée par la grâce',
        content: 'Même marquée par la chute, chaque personne conserve une valeur sacrée aux yeux de Dieu et demeure aimée au point que le Christ a donné sa vie pour elle.',
      },
      {
        heading: 'L’unité de tout l’être',
        content: 'La Bible décrit la personne humaine comme un tout : notre santé physique, notre équilibre émotionnel et notre vie spirituelle sont profondément liés.',
      },
    ],
    extraRefs: ['Psaume 8:4-6', '1 Thessaloniciens 5:23', 'Romains 6:23', '2 Corinthiens 5:17'],
    questions: [
      'Comment prends-tu soin de l’équilibre entre ton corps, tes émotions et ta vie spirituelle ?',
      'Pourquoi est-il important de reconnaître à la fois notre fragilité et notre immense valeur aux yeux de Dieu ?',
    ],
    application: 'Identifie une habitude simple de repos, d’hydratation ou de calme qui honore ton corps comme temple de l’Esprit.',
    conclusion: 'Dieu nous connaît pleinement dans notre faiblesse et nous restaure progressivement à son image par la grâce.',
  },
  {
    id: 'study-8',
    number: 8,
    group: 'L’humanité et le conflit cosmique',
    title: 'Le grand conflit',
    intro: 'La compréhension adventiste souligne que toute l’humanité est impliquée dans un grand conflit entre le Christ et Satan concernant le caractère de Dieu, sa loi et sa souveraineté sur l’univers.',
    passages: ['Apocalypse 12:7-9', 'Éphésiens 6:10-18', 'Job 1:6-12'],
    sections: [
      {
        heading: 'L’origine et la nature du mal',
        content: 'Créé parfait mais libre, Lucifer s’est rebellé contre l’amour de Dieu en mettant en doute sa justice. Le mal n’est donc pas éternel : il aura une fin définitive.',
      },
      {
        heading: 'La victoire déjà acquise à la croix',
        content: 'À travers la vie, la mort et la résurrection de Jésus, la vérité sur le caractère d’amour de Dieu a été manifestée devant l’univers entier.',
      },
    ],
    extraRefs: ['Ésaïe 14:12-14', 'Ézéchiel 28:12-15', 'Jean 12:31', 'Romains 8:37-39'],
    questions: [
      'Comment la perspective du grand conflit aide-t-elle à traverser l’injustice sans perdre la foi en la bonté de Dieu ?',
      'Quelle pièce de l’armure spirituelle d’Éphésiens 6 souhaites-tu revêtir davantage cette semaine ?',
    ],
    application: 'Face à une tentation ou un découragement, choisis consciemment de répondre par une promesse biblique et la prière.',
    conclusion: 'L’issue du conflit est déjà assurée en Christ : l’amour, la vérité et la vie auront le dernier mot.',
  },
  {
    id: 'study-9',
    number: 9,
    group: 'Le salut en Jésus-Christ',
    title: 'La vie, la mort et la résurrection du Christ',
    intro: 'Par sa vie d’obéissance parfaite, son sacrifice expiatoire sur la croix et sa résurrection glorieuse, Jésus-Christ offre le seul moyen de rédemption pour l’humanité pécheresse.',
    passages: ['1 Corinthiens 15:3-8', '2 Corinthiens 5:18-21', 'Romains 5:6-10'],
    sections: [
      {
        heading: 'La croix, sommet de l’amour divin',
        content: 'À Golgotha, Dieu lui-même en Christ portait le poids du péché afin que la justice et la miséricorde se rencontrent pour nous offrir le pardon gratuit.',
      },
      {
        heading: 'Le tombeau vide, gage de notre avenir',
        content: 'La résurrection du Christ prouve la victoire de la vie sur la mort et garantit la résurrection de tous ceux qui placent leur foi en lui.',
      },
    ],
    extraRefs: ['Jean 19:30', 'Ésaïe 53:5-6', '1 Pierre 2:24', 'Romains 4:25'],
    questions: [
      'Que ressens-tu en relisant les paroles de Jésus sur la croix : « Tout est accompli » ?',
      'En quoi la résurrection change-t-elle notre rapport à la souffrance et au deuil ?',
    ],
    application: 'Écris une courte lettre de gratitude à Dieu pour ce que le sacrifice de Jésus signifie dans ton histoire personnelle.',
    conclusion: 'La grâce n’est pas un concept abstrait : elle porte un nom, Jésus-Christ crucifié et ressuscité pour toi.',
  },
  {
    id: 'study-10',
    number: 10,
    group: 'Le salut en Jésus-Christ',
    title: 'L’expérience du salut',
    intro: 'Le salut est un don gratuit de la grâce de Dieu, reçu par la foi seule et non par les mérites humains. En Christ, nous sommes pardonnés, justifiés, adoptés et régénérés par le Saint-Esprit.',
    passages: ['Éphésiens 2:4-10', 'Jean 3:3-7', 'Romains 8:1'],
    sections: [
      {
        heading: 'Justifiés par grâce, au moyen de la foi',
        content: 'Nous ne travaillons pas pour gagner l’amour de Dieu : nous recevons son pardon comme un cadeau et les bonnes œuvres deviennent le fruit naturel de la gratitude.',
      },
      {
        heading: 'Une nouvelle naissance',
        content: 'L’Esprit transforme nos désirs et nos pensées de l’intérieur, remplaçant la culpabilité par la paix et la peur par la confiance filiale.',
      },
    ],
    extraRefs: ['Tite 3:4-7', '1 Jean 1:9', 'Galates 2:20', '2 Corinthiens 5:17'],
    questions: [
      'T’arrive-t-il encore d’essayer de « mériter » l’approbation de Dieu plutôt que d’accueillir sa grâce ?',
      'Comment distinguer la repentance sincère (qui libère) de la culpabilité qui écrase ?',
    ],
    application: 'Dépose dans la prière un fardeau ou une erreur passée et accepte pleinement la promesse de 1 Jean 1:9.',
    conclusion: 'En Jésus-Christ, il n’y a plus de condamnation : tu es accueilli(e) et aimé(e) dès aujourd’hui.',
  },
  {
    id: 'study-11',
    number: 11,
    group: 'Le salut en Jésus-Christ',
    title: 'La croissance en Christ',
    intro: 'La vie chrétienne est un chemin de sanctification quotidienne où, libérés de la peur, nous grandissons à la ressemblance de Jésus par la communion avec lui.',
    passages: ['Colossiens 2:6-7', 'Jean 15:4-8', 'Philippiens 1:6'],
    sections: [
      {
        heading: 'Demeurer dans le cep',
        content: 'La croissance spirituelle ne naît pas de la crispation humaine, mais de notre attachement constant à Jésus par la prière, la Parole et la louange.',
      },
      {
        heading: 'Une progression patiente',
        content: 'Celui qui a commencé en nous une bonne œuvre la poursuivra fidèlement jusqu’au jour du Christ, même à travers nos hauts et nos bas.',
      },
    ],
    extraRefs: ['2 Pierre 3:18', 'Galates 5:16', 'Psaume 1:1-3', '1 Thessaloniciens 5:16-18'],
    questions: [
      'Quelles habitudes nourrissent le plus ta paix intérieure et ta croissance spirituelle ?',
      'Comment accueilles-tu la patience de Dieu lorsque tu chutes sur le chemin ?',
    ],
    application: 'Choisis une pratique spirituelle simple (lecture, journal de gratitude, marche de prière) à tenir pendant sept jours.',
    conclusion: 'Grandir en Christ est une aventure de relation vivante, portée par la fidélité de Dieu.',
  },
  {
    id: 'study-12',
    number: 12,
    group: 'L’Église et sa mission',
    title: 'L’Église',
    intro: 'L’Église est la communauté des croyants qui confessent Jésus-Christ comme Seigneur et Sauveur. Elle est appelée le corps du Christ, unie pour l’adoration, la fraternité, l’instruction et le service.',
    passages: ['Éphésiens 1:22-23', 'Actes 2:42-47', 'Matthieu 16:18'],
    sections: [
      {
        heading: 'Une famille spirituelle',
        content: 'Dieu n’a pas voulu que ses enfants marchent seuls : l’Église rassemble des générations et des cultures diverses autour du même amour.',
      },
      {
        heading: 'Une communauté de service et de vérité',
        content: 'En servant les plus vulnérables et en annonçant l’Évangile, l’Église témoigne concrètement du royaume de Dieu.',
      },
    ],
    extraRefs: ['1 Corinthiens 12:12-27', 'Hébreux 10:24-25', '1 Pierre 2:9', 'Éphésiens 4:11-16'],
    questions: [
      'Que t’apporte la communion fraternelle dans les moments de joie comme dans les épreuves ?',
      'Comment peux-tu être une source d’encouragement pour quelqu’un dans ta communauté cette semaine ?',
    ],
    application: 'Prends l’initiative d’envoyer un message d’encouragement sincère ou de prier pour une personne de ta communauté.',
    conclusion: 'Même imparfaite, l’Église reste précieuse aux yeux du Christ qui en est le chef aimant.',
  },
  {
    id: 'study-13',
    number: 13,
    group: 'L’Église et sa mission',
    title: 'Le reste et sa mission',
    intro: 'Dans la compréhension adventiste des prophéties, l’Église universelle est composée de tous ceux qui croient vraiment en Christ ; aux derniers jours, un « reste » est appelé à garder les commandements de Dieu et la foi de Jésus.',
    passages: ['Apocalypse 12:17', 'Apocalypse 14:6-12', 'Matthieu 28:18-20'],
    sections: [
      {
        heading: 'Le message des trois anges',
        content: 'Ce message appelle chaque nation à adorer le Créateur, à revenir à la pureté de l’Évangile éternel et à se préparer avec espérance au retour du Christ.',
      },
      {
        heading: 'Une vocation d’humilité, non de supériorité',
        content: 'Être appelé à une mission particulière n’implique aucun mépris envers les autres croyants : Dieu seul connaît parfaitement ceux qui lui appartiennent.',
      },
    ],
    extraRefs: ['2 Pierre 3:9', 'Marc 16:15', 'Jude 1:3', 'Jean 10:16'],
    questions: [
      'Comment annoncer sa foi avec conviction tout en restant profondément doux et respectueux ?',
      'Que signifie garder « la foi de Jésus » au cœur de notre époque ?',
    ],
    application: 'Prie aujourd’hui pour une personne autour de toi qui cherche un sens à sa vie, et demande à Dieu des occasions de témoignage bienveillant.',
    conclusion: 'La mission de Dieu est une invitation joyeuse offerte à tous : nul n’est exclu de son amour.',
  },
  {
    id: 'study-14',
    number: 14,
    group: 'L’Église et sa mission',
    title: 'L’unité du corps du Christ',
    intro: 'En Christ nous sommes une nouvelle création : les distinctions de race, de culture, de nationalité, de niveau social ou de genre ne doivent jamais diviser la famille de Dieu.',
    passages: ['Galates 3:26-29', 'Jean 17:20-23', 'Éphésiens 4:1-6'],
    sections: [
      {
        heading: 'Unité dans la diversité',
        content: 'Comme un corps possède plusieurs membres aux fonctions différentes, la diversité des cultures et des dons enrichit le témoignage de l’Église.',
      },
      {
        heading: 'La réconciliation comme témoignage',
        content: 'Jésus a prié pour que notre unité permette au monde de reconnaître que le Père l’a envoyé.',
      },
    ],
    extraRefs: ['Colossiens 3:11-15', 'Psaume 133:1', 'Romains 12:4-5', 'Actes 17:26'],
    questions: [
      'Existe-t-il un préjugé ou une barrière culturelle que Dieu t’invite à dépasser ?',
      'Comment cultiver la paix lorsqu’un désaccord survient entre croyants ?',
    ],
    application: 'Cherche cette semaine à mieux écouter et comprendre une personne dont le parcours ou la culture diffère des tiens.',
    conclusion: 'Là où l’amour du Christ unit des cœurs différents, l’Évangile devient visible.',
  },
  {
    id: 'study-15',
    number: 15,
    group: 'L’Église et sa mission',
    title: 'Le baptême',
    intro: 'Selon la pratique adventiste, le baptême par immersion symbolise l’union avec la mort et la résurrection de Jésus-Christ, la confession publique de la foi et la réception du pardon des péchés.',
    passages: ['Romains 6:1-6', 'Matthieu 28:19-20', 'Actes 2:38'],
    sections: [
      {
        heading: 'Un choix personnel et conscient',
        content: 'Le baptême suit l’enseignement, la repentance et l’adhésion volontaire au Christ : c’est un engagement de cœur envers Dieu.',
      },
      {
        heading: 'Un nouveau départ en Christ',
        content: 'Plonger dans l’eau symbolise l’ensevelissement de la vie ancienne ; en ressortir exprime la marche en nouveauté de vie par l’Esprit.',
      },
    ],
    extraRefs: ['Marc 1:9-11', 'Actes 8:36-38', 'Colossiens 2:12', 'Galates 3:27'],
    questions: [
      'Que représente le symbole de la mort à soi-même et de la résurrection avec Christ ?',
      'Où en es-tu aujourd’hui dans ton chemin d’engagement personnel envers Jésus ?',
    ],
    application: 'Si tu es baptisé(e), remémore-toi ce jour avec reconnaissance. Sinon, prends le temps de discuter en prière de cette étape avec un pasteur ou un mentor.',
    conclusion: 'Le baptême n’est pas la fin de la route, mais le joyeux commencement d’une marche accompagnée par Dieu.',
  },
  {
    id: 'study-16',
    number: 16,
    group: 'L’Église et sa mission',
    title: 'La Sainte-Cène',
    intro: 'La Sainte-Cène est une célébration de communion avec le corps et le sang de Jésus. Précédée dans la tradition adventiste du lavement des pieds, elle invite à l’humilité, au pardon et à l’attente du retour du Christ.',
    passages: ['1 Corinthiens 11:23-26', 'Jean 13:1-17', 'Matthieu 26:26-29'],
    sections: [
      {
        heading: 'Le lavement des pieds : l’amour qui sert',
        content: 'Avant de partager le pain et le vin, Jésus s’est abaissé pour laver les pieds de ses disciples, enseignant l’humilité et la réconciliation fraternelle.',
      },
      {
        heading: 'Mémoire et espérance',
        content: 'Le pain sans levain et le jus de raisin rappellent le sacrifice du Christ et tournent notre regard vers le banquet du royaume à venir.',
      },
    ],
    extraRefs: ['Luc 22:14-20', '1 Corinthiens 10:16-17', 'Marc 14:22-25', 'Exode 12:14'],
    questions: [
      'En quoi le geste du lavement des pieds bouleverse-t-il nos notions habituelles de grandeur ?',
      'Y a-t-il une relation où Dieu t’appelle à faire un premier pas vers le pardon ?',
    ],
    application: 'Choisis un acte de service discret à accomplir cette semaine sans attendre de reconnaissance.',
    conclusion: 'À la table du Seigneur, nous nous rappelons que nous sommes tous accueillis par la même grâce.',
  },
  {
    id: 'study-17',
    number: 17,
    group: 'L’Église et sa mission',
    title: 'Les dons spirituels',
    intro: 'Dieu répand sur tous les membres de son Église des dons spirituels variés pour l’édification mutuelle, le service des autres et l’accomplissement de la mission évangélique.',
    passages: ['1 Corinthiens 12:4-11', 'Éphésiens 4:11-13', 'Romains 12:4-8'],
    sections: [
      {
        heading: 'Chaque croyant a une place utile',
        content: 'Aucun don n’est insignifiant : l’hospitalité, l’écoute, l’enseignement, le réconfort, la musique ou l’administration servent tous à manifester l’amour de Dieu.',
      },
      {
        heading: 'L’amour comme fil conducteur',
        content: 'Les dons spirituels prennent toute leur valeur lorsqu’ils sont exercés avec l’amour décrit en 1 Corinthiens 13.',
      },
    ],
    extraRefs: ['1 Pierre 4:10-11', '1 Corinthiens 13:1-8', '1 Corinthiens 14:12', 'Actes 6:1-7'],
    questions: [
      'Quelles aptitudes ou passions Dieu semble-t-il avoir déposées en toi pour faire du bien autour de toi ?',
      'Comment éviter la comparaison lorsque tu admires les dons des autres ?',
    ],
    application: 'Demande à un proche de confiance quel talent il perçoit en toi et mets-le au service d’une action bienveillante cette semaine.',
    conclusion: 'Dieu n’appelle pas les parfaits : il équipe ceux qui lui offrent simplement un cœur disponible.',
  },
  {
    id: 'study-18',
    number: 18,
    group: 'L’Église et sa mission',
    title: 'Le don de prophétie',
    intro: 'Dans la compréhension adventiste, le don de prophétie est l’un des dons du Saint-Esprit promis à l’Église. Les adventistes reconnaissent son expression dans le ministère d’Ellen G. White, tout en soulignant que ses écrits restent toujours subordonnés à l’autorité suprême de la Bible.',
    passages: ['Joël 2:28-29', 'Apocalypse 19:10', '1 Thessaloniciens 5:19-21'],
    sections: [
      {
        heading: 'Une lumière qui renvoie toujours à la Bible',
        content: 'Tout témoignage prophétique doit être éprouvé par les Écritures. La Bible demeure la seule règle infaillible de foi et de doctrine.',
      },
      {
        heading: 'Encouragement et guidance',
        content: 'Le rôle du don prophétique est de fortifier l’Église, de ramener les regards vers Jésus et de stimuler une vie chrétienne sincère et pratique.',
      },
    ],
    extraRefs: ['Ésaïe 8:20', 'Éphésiens 4:11-14', '1 Corinthiens 14:3', 'Matthieu 7:15-20'],
    questions: [
      'Pourquoi est-il sain d’éprouver toute parole ou tout enseignement spirituel à la lumière de la Bible ?',
      'En quoi la distinction claire entre la Bible et les écrits d’encouragement protège-t-elle notre foi ?',
    ],
    application: 'Lis un court passage de 1 Thessaloniciens 5:16-24 et demande à Dieu le discernement spirituel dans tout ce que tu écoutes.',
    conclusion: 'Dieu continue d’éclairer son peuple avec sagesse, sans jamais remplacer la centralité unique de sa Parole écrite.',
  },
  {
    id: 'study-19',
    number: 19,
    group: 'La vie chrétienne',
    title: 'La loi de Dieu',
    intro: 'Les grands principes de la loi de Dieu sont exprimés dans les Dix Commandements et résumés dans la vie du Christ : aimer Dieu de tout son cœur et son prochain comme soi-même.',
    passages: ['Exode 20:1-17', 'Matthieu 22:36-40', 'Romains 7:12'],
    sections: [
      {
        heading: 'Le reflet du caractère d’amour de Dieu',
        content: 'La loi ne sert pas à mériter le salut : elle révèle ce qui protège la vie, la vérité, la famille et la dignité humaine. Elle est comme un miroir qui montre notre besoin de grâce.',
      },
      {
        heading: 'Gravée dans le cœur par l’Esprit',
        content: 'Sous la nouvelle alliance, Dieu promet d’écrire sa loi non plus seulement sur la pierre, mais dans nos cœurs, faisant de l’obéissance un fruit de l’amour.',
      },
    ],
    extraRefs: ['Jérémie 31:33', 'Jean 14:15', 'Psaume 119:97', 'Matthieu 5:17-19'],
    questions: [
      'En quoi vois-tu la loi de Dieu comme un espace de protection et de liberté plutôt qu’un fardeau ?',
      'Quel commandement résume le mieux ce que Dieu te demande dans ta situation actuelle ?',
    ],
    application: 'Relis Exode 20:1-17 en remplaçant dans ton cœur chaque « Tu ne… » par une promesse de respect et d’amour.',
    conclusion: 'L’amour accomplit la loi : plus nous connaissons le cœur de Jésus, plus nous désirons marcher dans ses voies.',
  },
  {
    id: 'study-20',
    number: 20,
    group: 'La vie chrétienne',
    title: 'Le sabbat',
    intro: 'Selon la compréhension adventiste, après les six jours de la création, le Créateur s’est reposé le septième jour (du vendredi soir au samedi soir) et a institué le sabbat pour toute l’humanité comme mémorial de la création et signe de repos en Dieu.',
    passages: ['Genèse 2:1-3', 'Exode 20:8-11', 'Marc 2:27-28'],
    sections: [
      {
        heading: 'Un rendez-vous de liberté et de repos',
        content: 'Le sabbat n’est pas une contrainte légaliste : c’est un sanctuaire dans le temps offert par Dieu pour s’arrêter, respirer, adorer et rappeler que notre valeur ne dépend pas de notre productivité.',
      },
      {
        heading: 'Célébré et éclairé par Jésus',
        content: 'Jésus observait le sabbat et y accomplissait le bien, montrant que ce jour est dédié à la guérison, à la miséricorde, à la famille et à la communion avec le Créateur.',
      },
    ],
    extraRefs: ['Ésaïe 58:13-14', 'Luc 4:16', 'Ézéchiel 20:12', 'Hébreux 4:9-10'],
    questions: [
      'Dans un monde hyperconnecté, que représente l’idée d’un jour entier consacré au repos et à Dieu ?',
      'Comment préparer le vendredi soir pour vivre le sabbat comme une vraie source de joie et de paix ?',
    ],
    application: 'Prévois dès maintenant un moment sans écran ni souci professionnel pour te reposer en présence de Dieu et de tes proches.',
    conclusion: 'Le sabbat nous rappelle chaque semaine que nous sommes aimés pour ce que nous sommes, non pour ce que nous produisons.',
  },
  {
    id: 'study-21',
    number: 21,
    group: 'La vie chrétienne',
    title: 'La gestion chrétienne de la vie',
    intro: 'Nous sommes les intendants de Dieu : il nous confie notre temps, notre santé, nos talents, la création et nos ressources matérielles afin que nous les gérions avec sagesse, gratitude et générosité.',
    passages: ['Psaume 24:1', 'Malachie 3:10', '2 Corinthiens 9:6-8'],
    sections: [
      {
        heading: 'Reconnaître Dieu comme Source',
        content: 'La dîme et les offrandes volontaires expriment dans la tradition adventiste la confiance en la fidélité de Dieu et soutiennent l’œuvre de l’Évangile.',
      },
      {
        heading: 'Gérer aussi son temps et son énergie',
        content: 'Être un bon intendant, c’est aussi apprendre à dire non à ce qui épuise inutilement afin de dire oui à l’essentiel.',
      },
    ],
    extraRefs: ['Matthieu 6:19-21', 'Proverbes 3:9-10', '1 Corinthiens 4:2', 'Luc 16:10'],
    questions: [
      'Quel domaine (temps, talents, finances, repos) te demande aujourd’hui un meilleur équilibre ?',
      'Comment cultiver un cœur joyeux et généreux plutôt que l’inquiétude matérielle ?',
    ],
    application: 'Prends 10 minutes pour revoir l’emploi de ta semaine et réserve un temps clair pour Dieu, ta famille et un geste généreux.',
    conclusion: 'La vraie richesse réside dans un cœur libre et reconnaissant qui sait tout recevoir de Dieu.',
  },
  {
    id: 'study-22',
    number: 22,
    group: 'La vie chrétienne',
    title: 'La conduite chrétienne',
    intro: 'Appelés à être des disciples joyeux et authentiques, nous cherchons à ce que nos pensées, nos paroles, nos loisirs, notre alimentation et notre hygiène de vie reflètent la paix et la sagesse du Christ.',
    passages: ['Romains 12:1-2', '1 Corinthiens 10:31', 'Philippiens 4:8'],
    sections: [
      {
        heading: 'Un corps honoré comme temple de l’Esprit',
        content: 'Les adventistes accordent une importance particulière à la santé holistique : repos, air pur, activité physique, alimentation équilibrée et sobriété favorisent la clarté d’esprit.',
      },
      {
        heading: 'La bienveillance dans les paroles et les choix',
        content: 'La maturité spirituelle ne se mesure pas aux apparences extérieures, mais à la cohérence entre notre foi et notre façon de traiter les autres.',
      },
    ],
    extraRefs: ['1 Corinthiens 6:19-20', '3 Jean 1:2', 'Colossiens 3:17', 'Michée 6:8'],
    questions: [
      'Quels contenus ou environnements apaisent ton esprit, et lesquels t’éloignent de la paix ?',
      'Quelle petite habitude saine pourrais-tu adopter durablement dès cette semaine ?',
    ],
    application: 'Fais le tri dans ce que tu regardes et écoutes aujourd’hui en t’inspirant du filtre de Philippiens 4:8.',
    conclusion: 'Suivre Jésus ne rétrécit pas la vie : cela la rend plus saine, plus libre et profondément lumineuse.',
  },
  {
    id: 'study-23',
    number: 23,
    group: 'La vie chrétienne',
    title: 'Le mariage et la famille',
    intro: 'Institué par Dieu en Éden, le mariage unit un homme et une femme dans une alliance d’amour, de fidélité et de respect mutuel. La famille est le premier lieu où se transmettent la tendresse, le pardon et la foi.',
    passages: ['Genèse 2:24', 'Éphésiens 5:21-33', 'Proverbes 22:6'],
    sections: [
      {
        heading: 'Une alliance fondée sur l’écoute et le respect',
        content: 'Dans une relation chrétienne saine, chacun cherche le bien de l’autre, communique avec douceur et cultive la patience et le pardon quotidien.',
      },
      {
        heading: 'Un foyer ouvert à la grâce',
        content: 'Que l’on soit célibataire, marié ou parent, la famille de Dieu accueille chaque histoire avec compassion et soutient les foyers dans leurs défis.',
      },
    ],
    extraRefs: ['1 Corinthiens 13:4-7', 'Colossiens 3:12-14', 'Deutéronome 6:6-7', 'Hébreux 13:4'],
    questions: [
      'Quelles qualités essentielles recherches-tu ou cultives-tu dans une relation durable ?',
      'Comment préparer ou préserver la paix et la confiance au sein d’un foyer ?',
    ],
    application: 'Prie aujourd’hui pour ta famille (ou ta future famille) et exprime clairement ta gratitude à un être cher.',
    conclusion: 'Lorsque le Christ habite au centre de nos relations, l’amour devient patient, fidèle et réparateur.',
  },
  {
    id: 'study-24',
    number: 24,
    group: 'Les derniers événements et l’espérance',
    title: 'Le ministère du Christ dans le sanctuaire céleste',
    intro: 'Selon la compréhension adventiste, il existe un sanctuaire dans le ciel où Jésus-Christ officie en notre faveur comme Grand Prêtre. Son œuvre d’intercession révèle à la fois la grâce qui pardonne et la justice du jugement final.',
    passages: ['Hébreux 8:1-2', 'Hébreux 4:14-16', 'Daniel 8:14'],
    sections: [
      {
        heading: 'Un avocat plein de compassion',
        content: 'Nous pouvons nous approcher avec assurance du trône de la grâce parce que Jésus connaît nos faiblesses et intercède constamment pour nous.',
      },
      {
        heading: 'Une bonne nouvelle avant le retour',
        content: 'Dans la théologie adventiste, le ministère céleste du Christ et le jugement investigatif préparent la vindication finale des rachetés et la disparition définitive du mal.',
      },
    ],
    extraRefs: ['Lévitique 16:30', 'Daniel 7:9-14', 'Hébreux 9:24', '1 Jean 2:1-2'],
    questions: [
      'Quelle différence cela fait-il de savoir que tu as un avocat compatissant auprès du Père ?',
      'Comment vivre sereinement l’idée que Dieu met toute chose en lumière avec justice et amour ?',
    ],
    application: 'Approche-toi aujourd’hui du trône de la grâce en toute transparence, sans masque ni crainte.',
    conclusion: 'Jésus au sanctuaire céleste est l’assurance que notre salut est activement porté par son amour fidèle.',
  },
  {
    id: 'study-25',
    number: 25,
    group: 'Les derniers événements et l’espérance',
    title: 'Le retour de Jésus',
    intro: 'La seconde venue du Christ est la bienheureuse espérance de l’Église. Selon les Écritures, son retour sera personnel, visible, littéral et glorieux, mettant fin à la souffrance et à la mort.',
    passages: ['Jean 14:1-3', 'Actes 1:9-11', '1 Thessaloniciens 4:16-18'],
    sections: [
      {
        heading: 'Une promesse personnelle de retrouvailles',
        content: 'Jésus a promis : « Je reviendrai et je vous prendrai avec moi. » Son retour n’est pas destiné à effrayer ses enfants, mais à les consoler et à les délivrer.',
      },
      {
        heading: 'Veiller dans la paix et le service',
        content: 'Attendre Jésus ne consiste pas à calculer des dates, mais à vivre chaque jour avec fidélité, amour et espérance.',
      },
    ],
    extraRefs: ['Tite 2:13', 'Apocalypse 1:7', 'Matthieu 24:27', 'Matthieu 24:36'],
    questions: [
      'Comment l’espérance du retour de Jésus t’aide-t-elle à relativiser les angoisses du présent ?',
      'Que voudrais-tu voir prêt dans ton cœur si Jésus revenait bientôt ?',
    ],
    application: 'Encourage aujourd’hui une personne fatiguée en lui rappelant que la nuit ne durera pas toujours.',
    conclusion: 'Viens, Seigneur Jésus ! Telle est la prière joyeuse et confiante de ceux qui aiment sa lumière.',
  },
  {
    id: 'study-26',
    number: 26,
    group: 'Les derniers événements et l’espérance',
    title: 'La mort et la résurrection',
    intro: 'Dans la compréhension adventiste, la mort est un état d’inconscience — comparable à un sommeil paisible — jusqu’au jour glorieux de la résurrection lors du retour du Christ.',
    passages: ['Ecclésiaste 9:5-6', 'Jean 11:11-14', '1 Corinthiens 15:51-55'],
    sections: [
      {
        heading: 'Le sommeil de la mort',
        content: 'Jésus lui-même parlait de la mort de Lazare comme d’un sommeil. Le croyant qui s’éteint attend en paix la voix de celui qui est la résurrection et la vie.',
      },
      {
        heading: 'La victoire définitive de la vie',
        content: 'À la trompette finale, les morts en Christ ressusciteront incorruptibles, et nous serons réunis pour toujours auprès du Seigneur.',
      },
    ],
    extraRefs: ['Psaume 146:4', '1 Thessaloniciens 4:13-16', 'Jean 5:28-29', '1 Timothée 6:15-16'],
    questions: [
      'En quoi l’image biblique de la mort comme un sommeil apporte-t-elle du réconfort face à la perte d’un proche ?',
      'Comment la certitude de la résurrection transforme-t-elle notre espérance aujourd’hui ?',
    ],
    application: 'Prie avec tendresse pour une famille en deuil et confie ton avenir entre les mains de celui qui vainquit la mort.',
    conclusion: 'En Christ, l’au revoir n’est jamais définitif : le matin de la résurrection arrive.',
  },
  {
    id: 'study-27',
    number: 27,
    group: 'Les derniers événements et l’espérance',
    title: 'Le millénium',
    intro: 'Selon la lecture adventiste d’Apocalypse 20, le millénium est la période de mille ans qui suit le retour du Christ, durant laquelle les rachetés règnent avec lui au ciel et constatent la justice et l’amour de Dieu dans ses décisions.',
    passages: ['Apocalypse 20:1-6', '1 Corinthiens 6:2-3', 'Jérémie 4:23-26'],
    sections: [
      {
        heading: 'La transparence du jugement de Dieu',
        content: 'Pendant ces mille ans, toutes les questions des rachetés sur les mystères de la vie trouvent une réponse claire : chacun reconnaîtra que Dieu a toujours agi avec justice et compassion.',
      },
      {
        heading: 'La fin définitive du mal',
        content: 'Au terme du millénium, Dieu purifiera la terre et fera disparaître le mal et la souffrance à jamais, sans jamais les laisser ressurgir.',
      },
    ],
    extraRefs: ['Apocalypse 20:7-15', 'Apocalypse 15:3-4', 'Nahum 1:9', 'Malachie 4:1'],
    questions: [
      'Pourquoi est-il rassurant de voir que Dieu invite les rachetés à comprendre sa justice ?',
      'Que signifie pour toi la promesse que le mal n’existera plus jamais ?',
    ],
    application: 'Abandonne aujourd’hui tout désir de vengeance et choisis de remettre chaque injustice entre les mains du juste Juge.',
    conclusion: 'La justice de Dieu n’est jamais froide : elle est la garantie d’une paix éternelle et inaltérable.',
  },
  {
    id: 'study-28',
    number: 28,
    group: 'Les derniers événements et l’espérance',
    title: 'La nouvelle terre',
    intro: 'Sur la nouvelle terre où la justice habite, Dieu préparera une demeure éternelle pour les rachetés : plus de deuil, plus de cri, plus de douleur, car les premières choses auront disparu.',
    passages: ['Apocalypse 21:1-5', 'Ésaïe 65:17-25', '2 Pierre 3:13'],
    sections: [
      {
        heading: 'Dieu habitera avec son peuple',
        content: 'La plus grande joie de l’éternité ne réside pas seulement dans la beauté des lieux, mais dans la communion directe, sans voile ni séparation, avec Dieu lui-même.',
      },
      {
        heading: 'Une vie créative, paisible et fraternelle',
        content: 'Ésaïe décrit un monde concret et joyeux où l’on construit, plante, chante et aime dans une harmonie parfaite avec Dieu et toute la création.',
      },
    ],
    extraRefs: ['Apocalypse 22:1-5', '1 Corinthiens 2:9', 'Ésaïe 11:6-9', 'Matthieu 5:5'],
    questions: [
      'Qu’attends-tu avec le plus de joie dans la promesse de la nouvelle terre ?',
      'Comment cette espérance colore-t-elle ta façon d’aimer et de servir dès aujourd’hui ?',
    ],
    application: 'Termine cette série en remerciant Dieu pour le futur lumineux qu’il prépare et partage une parole d’espérance autour de toi.',
    conclusion: '« Voici, je fais toutes choses nouvelles » : notre histoire avec Dieu ne fait que commencer.',
  },
];

export const STUDY_GROUPS = [
  'Dieu et sa révélation',
  'L’humanité et le conflit cosmique',
  'Le salut en Jésus-Christ',
  'L’Église et sa mission',
  'La vie chrétienne',
  'Les derniers événements et l’espérance',
] as const;

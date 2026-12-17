// Context-accurate theme, meditation, explanation, application, and prayer derived directly from each Daily Verse text

export interface VerseThemeProfile {
  themeFr: string;
  themeEn: string;
  meditationFr: string;
  meditationEn: string;
  explanationFr: (ref: string, text: string) => string;
  explanationEn: (ref: string, text: string) => string;
  applicationFr: string;
  applicationEn: string;
  prayerFr: string;
  prayerEn: string;
}

const PROFILES: Record<string, VerseThemeProfile> = {
  salvation_jesus: {
    themeFr: 'Le salut en Jésus-Christ',
    themeEn: 'Salvation in Jesus Christ',
    meditationFr:
      'Le nom même de Jésus (« l’Éternel sauve ») résume le cœur de l’Évangile : Dieu n’est pas venu seulement améliorer nos circonstances, mais nous sauver et nous libérer de nos péchés.',
    meditationEn:
      'The very name Jesus (“The Lord saves”) sums up the heart of the gospel: God came not merely to improve our circumstances, but to save and forgive His people from their sins.',
    explanationFr: (ref) =>
      `Ce passage (${ref}) révèle le sens profond du salut offert par Jésus-Christ : la délivrance du péché et la réconciliation avec Dieu par sa grâce.`,
    explanationEn: (ref) =>
      `This verse (${ref}) highlights the core meaning of salvation in Jesus Christ: forgiveness of sins and reconciliation with God by His grace.`,
    applicationFr:
      'Prends un moment aujourd’hui pour remercier Jésus personnellement pour son salut et dépose devant lui un poids ou une faute que tu ne veux plus porter seul.',
    applicationEn:
      'Take a quiet moment today to thank Jesus personally for His salvation and surrender any burden or sin you no longer want to carry alone.',
    prayerFr:
      'Seigneur Jésus, merci d’être venu pour sauver ton peuple de ses péchés. Purifie mon cœur et renouvelle ma joie en ton salut. Amen.',
    prayerEn:
      'Lord Jesus, thank You for coming to save Your people from their sins. Cleanse my heart and renew my joy in Your salvation. Amen.',
  },
  creation: {
    themeFr: 'La Création et la grandeur de Dieu',
    themeEn: 'Creation & God’s Majesty',
    meditationFr:
      'Tout ce qui existe trouve son origine dans la parole aimante du Créateur. Reconnaître Dieu comme Créateur redonne du sens, de la valeur et de la stabilité à notre vie.',
    meditationEn:
      'Everything that exists finds its origin in the loving word of the Creator. Recognizing God as Creator restores meaning, value, and stability to our lives.',
    explanationFr: (ref) =>
      `Dans ${ref}, l’Écriture affirme la souveraineté créatrice de Dieu : c’est lui qui donne la vie, l’ordre et le souffle à toute sa création.`,
    explanationEn: (ref) =>
      `In ${ref}, Scripture affirms God’s creative sovereignty: He is the One who gives life, order, and breath to all creation.`,
    applicationFr:
      'Prends quelques minutes aujourd’hui pour observer la nature ou remercier Dieu pour le don merveilleux de la vie.',
    applicationEn:
      'Spend a few minutes today observing creation and thanking God for the wonderful gift of life.',
    prayerFr:
      'Dieu Créateur, devant la grandeur de tes œuvres je m’incline avec reconnaissance. Merci pour le souffle de vie que tu me donnes aujourd’hui. Amen.',
    prayerEn:
      'Creator God, before the beauty of Your works I bow in gratitude. Thank You for the gift of life You give me today. Amen.',
  },
  peace_rest: {
    themeFr: 'La paix et le repos en Dieu',
    themeEn: 'Peace & Rest in God',
    meditationFr:
      'La paix que Jésus offre ne dépend pas du silence autour de nous, mais de sa présence au-dedans de nous. Auprès de lui, l’âme fatiguée trouve un véritable refuge.',
    meditationEn:
      'The peace Jesus offers does not depend on silence around us, but on His presence within us. In Him, the weary soul finds true rest.',
    explanationFr: (ref) =>
      `${ref} nous rappelle que Dieu lui-même est la source d’un repos et d’une paix intérieure que les circonstances humaines ne peuvent ni fabriquer ni détruire.`,
    explanationEn: (ref) =>
      `${ref} reminds us that God Himself is the source of an inner rest and peace that human circumstances can neither manufacture nor destroy.`,
    applicationFr:
      'Dépose volontairement aujourd’hui une inquiétude qui pèse sur tes épaules et accorde-toi un temps calme dans la présence de Dieu.',
    applicationEn:
      'Intentionally lay down one heavy worry today and take a quiet moment in God’s presence.',
    prayerFr:
      'Seigneur, je viens à toi avec mes fatigues et mes préoccupations. Accorde-moi ton repos et garde mon cœur dans ta paix. Amen.',
    prayerEn:
      'Lord, I come to You with my weariness and worries. Grant me Your rest and guard my heart in Your peace. Amen.',
  },
  shepherd_care: {
    themeFr: 'Dieu, notre Bon Berger',
    themeEn: 'God, Our Good Shepherd',
    meditationFr:
      'Comme un berger attentif connaît chacune de ses brebis, le Seigneur veille sur nos pas, pourvoit à nos besoins essentiels et reste à nos côtés jusque dans les vallées difficiles.',
    meditationEn:
      'Like an attentive shepherd who knows each sheep, the Lord watches over our steps, provides what we truly need, and walks beside us even through dark valleys.',
    explanationFr: (ref) =>
      `${ref} met en lumière la sollicitude personnelle de Dieu : il ne dirige pas de loin, il accompagne, protège et restaure ceux qui se confient en lui.`,
    explanationEn: (ref) =>
      `${ref} highlights God’s personal care: He does not lead from afar; He walks beside, protects, and restores those who trust Him.`,
    applicationFr:
      'Écoute aujourd’hui la voix du Berger à travers la lecture d’un passage biblique et avance sans céder à la peur.',
    applicationEn:
      'Listen for the Shepherd’s voice in Scripture today and step forward without giving in to fear.',
    prayerFr:
      'Éternel, mon Berger, merci de marcher avec moi à chaque instant. Conduis mes pas dans ta lumière. Amen.',
    prayerEn:
      'Lord, my Shepherd, thank You for walking with me every step of the way. Guide me in Your light. Amen.',
  },
  courage_presence: {
    themeFr: 'Courage et présence de Dieu',
    themeEn: 'Courage & God’s Presence',
    meditationFr:
      'Le courage biblique ne naît pas de notre propre force, mais de la promesse répétée de Dieu : « Je suis avec toi ». Savoir qu’il marche devant nous dissipe la peur.',
    meditationEn:
      'Biblical courage does not come from our own strength, but from God’s repeated promise: “I am with you.” Knowing He goes before us drives away fear.',
    explanationFr: (ref) =>
      `À travers ${ref}, Dieu encourage directement le croyant face à l’épreuve ou à l’inconnu en garantissant son soutien actif et sa présence constante.`,
    explanationEn: (ref) =>
      `Through ${ref}, God directly strengthens the believer facing trials or the unknown by promising His active help and constant presence.`,
    applicationFr:
      'Affronte aujourd’hui une tâche ou décision que tu repoussais par crainte, en te rappelant que Dieu t’accompagne.',
    applicationEn:
      'Face one task or decision today that you have been delaying out of fear, remembering God is with you.',
    prayerFr:
      'Seigneur, éloigne la crainte de mon cœur. Affermis mes pas et donne-moi le courage qui vient de ta présence. Amen.',
    prayerEn:
      'Lord, remove fear from my heart. Strengthen my steps and give me the courage that comes from Your presence. Amen.',
  },
  prayer: {
    themeFr: 'La prière et l’écoute de Dieu',
    themeEn: 'Prayer & Seeking God',
    meditationFr:
      'La prière est un dialogue vivant : Dieu invite chacun à lui parler avec sincérité, confiance et persévérance, assuré qu’il entend et répond selon sa sagesse.',
    meditationEn:
      'Prayer is a living conversation: God invites us to speak to Him with honesty, trust, and persistence, confident that He hears and answers in His wisdom.',
    explanationFr: (ref) =>
      `${ref} souligne l’appel à chercher la face de Dieu par la prière, avec foi et gratitude, en lui remettant nos demandes.`,
    explanationEn: (ref) =>
      `${ref} emphasizes the call to seek God in prayer with faith and thanksgiving, entrusting our requests to Him.`,
    applicationFr:
      'Consacre cinq minutes aujourd’hui à prier non seulement pour tes besoins, mais aussi avec reconnaissance pour une personne autour de toi.',
    applicationEn:
      'Set aside five minutes today to pray not only for your own needs, but also in thanksgiving and intercession for someone else.',
    prayerFr:
      'Père céleste, merci parce que ton oreille est toujours ouverte à mes prières. Apprends-moi à te chercher avec un cœur sincère. Amen.',
    prayerEn:
      'Heavenly Father, thank You that Your ear is always open to my prayers. Teach me to seek You with a sincere heart. Amen.',
  },
  love: {
    themeFr: 'L’amour de Dieu et du prochain',
    themeEn: 'God’s Love & Loving Others',
    meditationFr:
      'L’amour authentique prend sa source en Dieu lui-même. Parce qu’il nous a aimés le premier, il nous rend capables de patience, de bonté et de charité véritable envers les autres.',
    meditationEn:
      'Authentic love flows from God Himself. Because He loved us first, He empowers us to show patience, kindness, and genuine care toward others.',
    explanationFr: (ref) =>
      `${ref} révèle la nature et l’exigence de l’amour selon Dieu : un amour concret, patient et fidèle qui unit les cœurs et reflète le caractère divin.`,
    explanationEn: (ref) =>
      `${ref} reveals the nature of godly love: concrete, patient, and faithful love that reflects God’s own character.`,
    applicationFr:
      'Pose aujourd’hui un geste concret de bienveillance ou adresse une parole encourageante à quelqu’un qui en a besoin.',
    applicationEn:
      'Show one practical act of kindness or speak an encouraging word today to someone who needs it.',
    prayerFr:
      'Seigneur, répands ton amour dans mon cœur afin que j’aime les autres avec la patience et la bonté qui viennent de toi. Amen.',
    prayerEn:
      'Lord, pour Your love into my heart so I may love others with the patience and kindness that come from You. Amen.',
  },
  forgiveness: {
    themeFr: 'Le pardon et la miséricorde',
    themeEn: 'Forgiveness & Mercy',
    meditationFr:
      'Le pardon libère à la fois celui qui reçoit la grâce de Dieu et celui qui choisit de ne plus nourrir l’amertume. Dieu est prompt à pardonner à quiconque vient avec humilité.',
    meditationEn:
      'Forgiveness sets free both the one receiving God’s grace and the one choosing to release bitterness. God eagerly forgives all who come in humility.',
    explanationFr: (ref) =>
      `${ref} met en avant la miséricorde de Dieu et l’appel à refléter envers autrui le pardon même que le Père céleste nous accorde.`,
    explanationEn: (ref) =>
      `${ref} highlights God’s mercy and the call to extend to others the same forgiveness our Heavenly Father grants us.`,
    applicationFr:
      'S’il existe une tension ou une faute non réglée, confie-la à Dieu et choisis aujourd’hui la voie de la grâce et de l’humilité.',
    applicationEn:
      'If there is unresolved hurt or guilt, bring it to God and choose the path of grace and humility today.',
    prayerFr:
      'Dieu miséricordieux, merci pour ton pardon généreux. Guéris mon cœur et donne-moi la force de pardonner comme tu me pardonnes. Amen.',
    prayerEn:
      'Merciful God, thank You for Your generous forgiveness. Heal my heart and give me strength to forgive as You forgive me. Amen.',
  },
  faith_trust: {
    themeFr: 'La foi et la confiance en Dieu',
    themeEn: 'Faith & Trust in God',
    meditationFr:
      'Faire confiance à Dieu, c’est choisir de lui remettre notre avenir et nos projets plutôt que de nous appuyer uniquement sur notre compréhension limitée.',
    meditationEn:
      'Trusting God means placing our future and plans into His hands rather than leaning solely on our limited understanding.',
    explanationFr: (ref) =>
      `Ce texte (${ref}) appelle à une foi active et confiante en l’Éternel, rappelant qu’il dirige et soutient ceux qui s’appuient sur lui.`,
    explanationEn: (ref) =>
      `This verse (${ref}) calls us to active, confident faith in the Lord, reminding us that He directs and sustains all who lean on Him.`,
    applicationFr:
      'Remets explicitement aujourd’hui un projet ou une attente incertaine entre les mains de Dieu avant d’agir.',
    applicationEn:
      'Explicitly place one plan or uncertain outcome into God’s hands today before taking your next step.',
    prayerFr:
      'Seigneur, je mets ma confiance en toi de tout mon cœur. Dirige mes pas et fortifie ma foi en tes promesses. Amen.',
    prayerEn:
      'Lord, I trust in You with all my heart. Direct my steps and strengthen my faith in Your promises. Amen.',
  },
  hope_eternity: {
    themeFr: 'L’espérance et la vie éternelle',
    themeEn: 'Hope & Eternal Life',
    meditationFr:
      'L’espérance chrétienne regarde au-delà des épreuves présentes vers les promesses sûres de Dieu : le retour du Christ, la résurrection et un monde sans larmes ni douleur.',
    meditationEn:
      'Christian hope looks beyond present trials toward God’s sure promises: Christ’s return, resurrection, and a world with no more tears or pain.',
    explanationFr: (ref) =>
      `${ref} ancre notre cœur dans l’espérance vivante que Dieu prépare un avenir de paix et de vie éternelle avec lui.`,
    explanationEn: (ref) =>
      `${ref} anchors our heart in the living hope that God has prepared a future of peace and eternal life with Him.`,
    applicationFr:
      'Relis ce verset lorsque la fatigue ou le découragement surgit, et garde les yeux fixés sur l’espérance que Dieu t’offre.',
    applicationEn:
      'Reread this verse whenever weariness or discouragement arises, keeping your eyes fixed on the hope God offers you.',
    prayerFr:
      'Dieu de l’espérance, éclaire mon horizon par la certitude de tes promesses et garde mon cœur tourné vers l’éternité avec toi. Amen.',
    prayerEn:
      'God of hope, brighten my horizon with the certainty of Your promises and keep my heart anchored in eternity with You. Amen.',
  },
  word_wisdom: {
    themeFr: 'La Parole de Dieu et la sagesse',
    themeEn: 'God’s Word & Wisdom',
    meditationFr:
      'La Parole de Dieu agit comme une lampe dans l’obscurité : elle n’éclaire pas toujours tout le voyage d’un coup, mais elle éclaire toujours le prochain pas juste à poser.',
    meditationEn:
      'God’s Word acts like a lamp in the dark: it may not reveal the entire road at once, yet it always illuminates the very next faithful step.',
    explanationFr: (ref) =>
      `${ref} rappelle la valeur précieuse des Écritures et de la sagesse divine pour instruire, éclairer et garder notre cœur dans la vérité.`,
    explanationEn: (ref) =>
      `${ref} reminds us of the precious value of Scripture and divine wisdom to teach, guide, and guard our hearts in truth.`,
    applicationFr:
      'Médite un verset ou un court chapitre biblique aujourd’hui en demandant à Dieu comment le mettre en pratique concrètement.',
    applicationEn:
      'Meditate on one verse or short chapter today and ask God how to put it into practice right where you are.',
    prayerFr:
      'Seigneur, que ta Parole soit une lumière sur mon sentier aujourd’hui. Donne-moi la sagesse pour la comprendre et la vivre. Amen.',
    prayerEn:
      'Lord, let Your Word be a light on my path today. Give me wisdom to understand and live it out. Amen.',
  },
  faithfulness: {
    themeFr: 'La fidélité et la bonté de Dieu',
    themeEn: 'God’s Faithfulness & Goodness',
    meditationFr:
      'Même lorsque nos forces ou nos saisons changent, la bonté et la fidélité de l’Éternel demeurent fermes et se renouvellent chaque matin.',
    meditationEn:
      'Even when our strength or seasons shift, the Lord’s goodness and faithfulness remain steadfast and are renewed every morning.',
    explanationFr: (ref) =>
      `${ref} célèbre le caractère fidèle de Dieu : ses promesses tiennent bon et sa bonté soutient ceux qui espèrent en lui.`,
    explanationEn: (ref) =>
      `${ref} celebrates God’s faithful character: His promises hold firm and His goodness sustains everyone who hopes in Him.`,
    applicationFr:
      'Note une fidélité de Dieu vécue récemment et cultive à ton tour la fidélité dans un engagement quotidien.',
    applicationEn:
      'Write down one way God has been faithful to you recently and practice faithfulness in a daily commitment.',
    prayerFr:
      'Dieu fidèle, merci pour tes bontés qui se renouvellent chaque matin. Rends-moi fidèle dans mon amour et mon service pour toi. Amen.',
    prayerEn:
      'Faithful God, thank You for Your mercies that are new every morning. Help me stay faithful in loving and serving You. Amen.',
  },
  strength_renewal: {
    themeFr: 'La force renouvelée et la persévérance',
    themeEn: 'Renewed Strength & Perseverance',
    meditationFr:
      'Lorsque nos ressources humaines s’épuisent, Dieu offre sa propre vigueur à ceux qui attendent son secours et demeurent attachés à lui.',
    meditationEn:
      'When human strength runs dry, God supplies His own vigor to those who wait on Him and remain rooted in His grace.',
    explanationFr: (ref) =>
      `${ref} encourage à ne pas abandonner dans l’épreuve, car la force du Seigneur s’accomplit précisément là où nous reconnaissons notre faiblesse.`,
    explanationEn: (ref) =>
      `${ref} encourages us not to give up in trials, for the Lord’s strength is perfected right where we recognize our weakness.`,
    applicationFr:
      'Si tu te sens fatigué aujourd’hui, appuie-toi sur la force de Dieu plutôt que de vouloir tout porter par toi-même.',
    applicationEn:
      'If you feel weary today, lean on God’s strength rather than trying to carry everything on your own.',
    prayerFr:
      'Seigneur, renouvelle mes forces intérieures aujourd’hui. Par ta grâce, aide-moi à persévérer avec paix et assurance. Amen.',
    prayerEn:
      'Lord, renew my inner strength today. By Your grace, help me persevere with peace and assurance. Amen.',
  },
  heart_sanctification: {
    themeFr: 'La transformation du cœur et la sainteté',
    themeEn: 'Heart Renewal & Sanctification',
    meditationFr:
      'Dieu regarde au cœur avant les apparences. En Christ, nous sommes appelés à une vie renouvelée par l’Esprit Saint, marquée par l’humilité, la joie et le fruit de l’Esprit.',
    meditationEn:
      'God looks at the heart rather than outward appearance. In Christ we are called to a renewed life led by the Holy Spirit, marked by humility, joy, and spiritual fruit.',
    explanationFr: (ref) =>
      `${ref} rappelle l’œuvre intérieure de Dieu qui transforme les pensées, purifie le cœur et forme en nous le caractère du Christ.`,
    explanationEn: (ref) =>
      `${ref} points to God’s inner work transforming our minds, cleansing our hearts, and shaping Christ’s character within us.`,
    applicationFr:
      'Veille aujourd’hui sur tes pensées et demande à l’Esprit Saint de cultiver en toi douceur, humilité et paix.',
    applicationEn:
      'Guard your thoughts today and ask the Holy Spirit to cultivate gentleness, humility, and peace within you.',
    prayerFr:
      'Esprit Saint, crée en moi un cœur pur et transforme mes pensées afin que ma vie honore Jésus-Christ. Amen.',
    prayerEn:
      'Holy Spirit, create in me a clean heart and transform my thoughts so my life honors Jesus Christ. Amen.',
  },
  service_generosity: {
    themeFr: 'Le service, l’humilité et la générosité',
    themeEn: 'Service, Humility & Generosity',
    meditationFr:
      'Tout ce que nous possédons vient de Dieu. Servir les autres, donner avec joie et refléter sa lumière honorent le Seigneur au quotidien.',
    meditationEn:
      'Everything we have comes from God. Serving others, giving cheerfully, and reflecting His light honor the Lord in everyday life.',
    explanationFr: (ref) =>
      `${ref} nous appelle à vivre notre foi en actes concrets : bonté, justice, générosité et lumière devant notre prochain.`,
    explanationEn: (ref) =>
      `${ref} calls us to live out our faith through concrete actions of kindness, justice, generosity, and light toward others.`,
    applicationFr:
      'Accomplis aujourd’hui un geste discret d’aide, d’écoute ou de générosité envers une personne autour de toi.',
    applicationEn:
      'Do one quiet act of help, listening, or generosity today for someone around you.',
    prayerFr:
      'Seigneur, fais de moi un instrument de ta bonté et de ta lumière dans ma famille, mon travail et ma communauté. Amen.',
    prayerEn:
      'Lord, make me an instrument of Your kindness and light in my family, work, and community. Amen.',
  },
  family_fellowship: {
    themeFr: 'La communion fraternelle et la famille',
    themeEn: 'Christian Fellowship & Family',
    meditationFr:
      'Dieu nous place dans une famille spirituelle et terrestre pour marcher ensemble dans la prière, le soutien mutuel et la présence promise du Christ au milieu des siens.',
    meditationEn:
      'God places us in both spiritual and earthly families to walk together in prayer, mutual support, and Christ’s promised presence among believers.',
    explanationFr: (ref) =>
      `${ref} met en évidence la valeur de la maison, de l’assemblée des croyants et de l’unité vécue sous le regard de Dieu.`,
    explanationEn: (ref) =>
      `${ref} highlights the blessing of home, gathered believers, and unity lived under God’s watchful eye.`,
    applicationFr:
      'Prends des nouvelles d’un proche ou prie avec quelqu’un aujourd’hui afin de nourrir une communion fraternelle sincère.',
    applicationEn:
      'Reach out to a loved one or pray with someone today to nurture sincere Christian fellowship.',
    prayerFr:
      'Seigneur, bénis mon foyer et nos liens fraternels. Demeure au milieu de nous et unis nos cœurs dans ta paix. Amen.',
    prayerEn:
      'Lord, bless my home and our fellowship. Abide among us and unite our hearts in Your peace. Amen.',
  },
};

// Direct high-precision reference overrides for specific verses whose wording can span multiple themes
const REF_OVERRIDES: Record<string, keyof typeof PROFILES> = {
  'Genèse 1:1': 'creation',
  'Genèse 12:2': 'faithfulness',
  'Exode 14:14': 'courage_presence',
  'Exode 33:14': 'peace_rest',
  'Nombres 6:24-26': 'peace_rest',
  'Deutéronome 31:8': 'courage_presence',
  'Josué 1:9': 'courage_presence',
  'Josué 24:15': 'family_fellowship',
  '1 Samuel 16:7': 'heart_sanctification',
  '1 Rois 8:56': 'peace_rest',
  'Psaume 1:1-2': 'word_wisdom',
  'Psaume 4:8': 'peace_rest',
  'Psaume 23:1': 'shepherd_care',
  'Psaume 23:4': 'shepherd_care',
  'Psaume 23:6': 'shepherd_care',
  'Psaume 24:1': 'creation',
  'Psaume 27:1': 'courage_presence',
  'Psaume 51:10': 'heart_sanctification',
  'Psaume 90:12': 'word_wisdom',
  'Psaume 103:2-3': 'forgiveness',
  'Psaume 119:105': 'word_wisdom',
  'Psaume 139:14': 'creation',
  'Proverbes 3:5': 'faith_trust',
  'Proverbes 3:5-6': 'faith_trust',
  'Proverbes 4:23': 'heart_sanctification',
  'Proverbes 22:6': 'family_fellowship',
  'Ésaïe 7:14': 'salvation_jesus',
  'Ésaïe 9:6': 'salvation_jesus',
  'Ésaïe 26:3': 'peace_rest',
  'Ésaïe 40:29': 'strength_renewal',
  'Ésaïe 40:31': 'strength_renewal',
  'Ésaïe 41:10': 'courage_presence',
  'Ésaïe 53:5': 'salvation_jesus',
  'Jérémie 29:11': 'hope_eternity',
  'Jérémie 33:3': 'prayer',
  'Lamentations 3:22-23': 'faithfulness',
  'Ézéchiel 36:26': 'heart_sanctification',
  'Jonas 2:9': 'salvation_jesus',
  'Michée 6:8': 'service_generosity',
  'Malachie 3:10': 'service_generosity',
  'Matthieu 1:21': 'salvation_jesus',
  'Matthieu 5:4': 'peace_rest',
  'Matthieu 5:16': 'service_generosity',
  'Matthieu 6:14': 'forgiveness',
  'Matthieu 6:33': 'faith_trust',
  'Matthieu 7:7': 'prayer',
  'Matthieu 11:28': 'peace_rest',
  'Matthieu 18:20': 'family_fellowship',
  'Matthieu 19:26': 'faith_trust',
  'Matthieu 28:19-20': 'service_generosity',
  'Marc 9:23': 'faith_trust',
  'Marc 11:24': 'prayer',
  'Luc 6:38': 'service_generosity',
  'Luc 11:9': 'prayer',
  'Jean 1:1': 'word_wisdom',
  'Jean 1:12': 'salvation_jesus',
  'Jean 3:16': 'salvation_jesus',
  'Jean 3:17': 'salvation_jesus',
  'Jean 4:14': 'hope_eternity',
  'Jean 8:12': 'salvation_jesus',
  'Jean 8:36': 'salvation_jesus',
  'Jean 10:27-28': 'shepherd_care',
  'Jean 11:25': 'hope_eternity',
  'Jean 13:34': 'love',
  'Jean 14:1': 'faith_trust',
  'Jean 14:6': 'salvation_jesus',
  'Jean 14:27': 'peace_rest',
  'Jean 15:5': 'heart_sanctification',
  'Jean 15:7': 'prayer',
  'Jean 16:33': 'peace_rest',
  'Jean 17:3': 'hope_eternity',
  'Actes 4:12': 'salvation_jesus',
  'Actes 16:31': 'salvation_jesus',
  'Romains 1:16': 'salvation_jesus',
  'Romains 3:23': 'salvation_jesus',
  'Romains 5:1': 'peace_rest',
  'Romains 5:8': 'love',
  'Romains 6:23': 'salvation_jesus',
  'Romains 8:1': 'salvation_jesus',
  'Romains 8:28': 'faith_trust',
  'Romains 8:38-39': 'love',
  'Romains 10:9': 'salvation_jesus',
  'Romains 10:17': 'word_wisdom',
  'Romains 12:1-2': 'heart_sanctification',
  'Romains 12:12': 'prayer',
  'Romains 15:13': 'hope_eternity',
  '1 Corinthiens 1:9': 'faithfulness',
  '1 Corinthiens 2:9': 'hope_eternity',
  '1 Corinthiens 3:16': 'heart_sanctification',
  '1 Corinthiens 10:13': 'faithfulness',
  '1 Corinthiens 13:4-7': 'love',
  '1 Corinthiens 13:7': 'love',
  '1 Corinthiens 15:58': 'strength_renewal',
  '2 Corinthiens 1:3-4': 'peace_rest',
  '2 Corinthiens 4:16-17': 'hope_eternity',
  '2 Corinthiens 5:17': 'heart_sanctification',
  '2 Corinthiens 5:21': 'salvation_jesus',
  '2 Corinthiens 9:7': 'service_generosity',
  '2 Corinthiens 12:9': 'strength_renewal',
  'Galates 2:20': 'salvation_jesus',
  'Galates 5:22-23': 'heart_sanctification',
  'Galates 6:9': 'strength_renewal',
  'Éphésiens 2:8-9': 'salvation_jesus',
  'Éphésiens 2:10': 'service_generosity',
  'Éphésiens 4:32': 'forgiveness',
  'Éphésiens 6:10-11': 'strength_renewal',
  'Philippiens 1:6': 'faithfulness',
  'Philippiens 2:3': 'service_generosity',
  'Philippiens 4:4': 'peace_rest',
  'Philippiens 4:6-7': 'prayer',
  'Philippiens 4:13': 'strength_renewal',
  'Philippiens 4:19': 'faithfulness',
  'Colossiens 3:12': 'love',
  'Colossiens 3:14': 'love',
  'Colossiens 3:23': 'service_generosity',
  '1 Thessaloniciens 5:16-18': 'prayer',
  '2 Thessaloniciens 3:3': 'faithfulness',
  '1 Timothée 1:15': 'salvation_jesus',
  '2 Timothée 1:7': 'courage_presence',
  '2 Timothée 3:16-17': 'word_wisdom',
  'Hébreux 4:16': 'prayer',
  'Hébreux 10:23': 'faithfulness',
  'Hébreux 11:1': 'faith_trust',
  'Hébreux 11:6': 'faith_trust',
  'Hébreux 12:1-2': 'strength_renewal',
  'Hébreux 13:5': 'courage_presence',
  'Jacques 1:5': 'word_wisdom',
  'Jacques 1:17': 'faithfulness',
  'Jacques 4:8': 'prayer',
  'Jacques 5:16': 'prayer',
  '1 Pierre 3:15': 'hope_eternity',
  '1 Pierre 5:7': 'peace_rest',
  '2 Pierre 3:9': 'forgiveness',
  '1 Jean 1:7': 'forgiveness',
  '1 Jean 1:9': 'forgiveness',
  '1 Jean 3:1': 'love',
  '1 Jean 4:7': 'love',
  '1 Jean 4:18': 'love',
  '1 Jean 4:19': 'love',
  '1 Jean 5:4': 'faith_trust',
  '1 Jean 5:14': 'prayer',
  'Apocalypse 1:8': 'hope_eternity',
  'Apocalypse 3:20': 'salvation_jesus',
  'Apocalypse 21:4': 'hope_eternity',
  'Apocalypse 22:13': 'hope_eternity',
  'Apocalypse 22:17': 'hope_eternity',
};

function classifyByText(text: string): keyof typeof PROFILES {
  const lower = text.toLowerCase();

  if (/(sauvera|sauvé|salut|péchés|racheter|crucifié|sang de jésus|emmanuel|sauveur|grâce.*sauvé)/.test(lower)) {
    return 'salvation_jesus';
  }
  if (/(pardon|offenses|iniquité|confessons|miséricordieux|compatissant|repentance)/.test(lower)) {
    return 'forgiveness';
  }
  if (/(berger|brebis|houlette|bâton)/.test(lower)) {
    return 'shepherd_care';
  }
  if (/(prière|prier|invoque|supplications|demandez|cherchez.*trouverez|frappez)/.test(lower)) {
    return 'prayer';
  }
  if (/(paix|repos|consol|inquiétez|soucis|trouble|sommeil|dors en paix|refuge|abri)/.test(lower)) {
    return 'peace_rest';
  }
  if (/(ne crains|sans crainte|courage|fortifie-toi|effraie|frayeurs|n’abandonnera|délaissera)/.test(lower)) {
    return 'courage_presence';
  }
  if (/(amour|aime|aimé|charité|bonté)/.test(lower)) {
    return 'love';
  }
  if (/(espérance|vie éternelle|résurrection|larme|alpha et l’oméga|nouvelle|glorieux|royaume)/.test(lower)) {
    return 'hope_eternity';
  }
  if (/(parole|écriture|loi de l’éternel|sagesse|lampe|sentier|enseigne)/.test(lower)) {
    return 'word_wisdom';
  }
  if (/(cœur pur|esprit|nouvelle créature|fruit de l’esprit|renouvellement|humilité|temple de dieu)/.test(lower)) {
    return 'heart_sanctification';
  }
  if (/(créa|cieux et la terre|créature|œuvres)/.test(lower)) {
    return 'creation';
  }
  if (/(fidèle|fidélité|compassions|matin|promesse|bénisse)/.test(lower)) {
    return 'faithfulness';
  }
  if (/(force|vigueur|fatigué|faiblesse|combattu|persévérance|aigles)/.test(lower)) {
    return 'strength_renewal';
  }
  if (/(servir|donner|donne|lumière|témoins|justice|disciples|bonnes œuvres)/.test(lower)) {
    return 'service_generosity';
  }
  if (/(maison|famille|assemblés|enfant|frères)/.test(lower)) {
    return 'family_fellowship';
  }
  return 'faith_trust';
}

export function resolveVerseContext(
  reference: string,
  text: string,
  localizedReference: string,
  lang: string
): {
  theme: string;
  meditation: string;
  explanation: string;
  application: string;
  prayer: string;
} {
  const key = REF_OVERRIDES[reference] || classifyByText(text);
  const profile = PROFILES[key] || PROFILES.faith_trust;
  const isEn = lang === 'en';

  return {
    theme: isEn ? profile.themeEn : profile.themeFr,
    meditation: isEn ? profile.meditationEn : profile.meditationFr,
    explanation: isEn
      ? profile.explanationEn(localizedReference, text)
      : profile.explanationFr(reference, text),
    application: isEn ? profile.applicationEn : profile.applicationFr,
    prayer: isEn ? profile.prayerEn : profile.prayerFr,
  };
}

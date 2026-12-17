import type { AdventistStudy } from '../types/bible';

export const ADVENTIST_DOCTRINAL_DISCLAIMER_EN =
  'These 28 studies present the Seventh-day Adventist understanding of Scripture. They are offered humbly and with respect for the faith and conscience of every Christian across all traditions.';

export const STUDY_GROUPS_EN = [
  'God and His Revelation',
  'Humanity and the Cosmic Conflict',
  'Salvation in Jesus Christ',
  'The Church and Its Mission',
  'Christian Living',
  'Last Events and Hope',
] as const;

export const ADVENTIST_STUDIES_EN: AdventistStudy[] = [
  {
    id: 'study-1',
    number: 1,
    group: 'God and His Revelation',
    title: 'The Holy Scriptures',
    intro:
      'In the Adventist understanding, the Holy Scriptures — Old and New Testaments — are the written Word of God, inspired by the Holy Spirit and the infallible standard of faith and Christian life.',
    passages: ['2 Timothy 3:16-17', '2 Peter 1:20-21', 'Psalm 119:105'],
    sections: [
      {
        heading: 'Divine and human inspiration',
        content:
          'God communicated His thoughts to human authors who expressed His message in their own words under the guidance of the Holy Spirit. The Bible therefore bears both the imprint of God and the sensitivity of His messengers.',
      },
      {
        heading: 'Final authority in matters of faith',
        content:
          'The Bible interprets itself: prayerfully comparing Scripture with Scripture helps avoid isolated interpretations and discern God’s will for today.',
      },
    ],
    extraRefs: ['John 17:17', 'Isaiah 8:20', 'Hebrews 4:12', 'Acts 17:11'],
    questions: [
      'What place does daily Bible reading hold in your important decisions?',
      'How do you approach a difficult passage while asking for the light of the Holy Spirit?',
    ],
    application:
      'Choose a fixed 15-minute slot each day to read a Bible chapter in prayer and write down one truth to live out concretely.',
    conclusion:
      'God’s Word is a lamp to our path: it reveals the Father’s heart and leads us straight to Jesus Christ.',
  },
  {
    id: 'study-2',
    number: 2,
    group: 'God and His Revelation',
    title: 'The Trinity',
    intro:
      'Adventists confess one eternal God, a unity of three co-eternal Persons: Father, Son, and Holy Spirit, united in perfect love and in the work of redemption.',
    passages: ['Deuteronomy 6:4', 'Matthew 28:19', '2 Corinthians 13:13'],
    sections: [
      {
        heading: 'One God, three united Persons',
        content:
          'Scripture affirms both the oneness of God and the distinct presence of the Father who sends, the Son who saves, and the Holy Spirit who comforts and sanctifies.',
      },
      {
        heading: 'A model of love and fellowship',
        content:
          'Because God is eternally relational and loving, He invites us to reflect that gracious unity in our families, friendships, and church.',
      },
    ],
    extraRefs: ['Ephesians 4:4-6', 'Genesis 1:26', 'John 14:16-17', 'Revelation 1:4-5'],
    questions: [
      'How does the loving fellowship between Father, Son, and Spirit shape your view of Christian relationships?',
      'When have you sensed the distinct work of the Father, the Son, and the Spirit in your life?',
    ],
    application:
      'Today, address your prayer to the Father, in the name of Jesus, asking the Holy Spirit to transform your attitude toward someone close to you.',
    conclusion:
      'The mystery of God goes beyond human logic, yet His Trinitarian love welcomes us fully as His children.',
  },
  {
    id: 'study-3',
    number: 3,
    group: 'God and His Revelation',
    title: 'God the Father',
    intro:
      'God the eternal Father is the Creator, Source, Sustainer, and Sovereign of all creation. He is just, holy, merciful, and slow to anger.',
    passages: ['Genesis 1:1', 'Exodus 34:6-7', 'John 3:16'],
    sections: [
      {
        heading: 'A creative and caring Father',
        content:
          'The Bible does not portray God as an impersonal force, but as a loving Father who knows each person by name and watches over His creatures.',
      },
      {
        heading: 'Perfectly revealed through the Son',
        content:
          'In Jesus Christ we see the Father’s face: His compassion for the weak, patience toward sinners, and justice against evil.',
      },
    ],
    extraRefs: ['Psalm 103:13', '1 Corinthians 8:6', 'John 14:9', '1 John 3:1'],
    questions: [
      'What human images of fatherhood sometimes influence how you view God?',
      'Which aspect of God the Father’s character brings you the most peace today?',
    ],
    application:
      'Slowly reread the Lord’s Prayer (Matthew 6:9-13) while meditating on the closeness of your heavenly Father.',
    conclusion:
      'Being known and loved by God the Father frees us from fear and anchors our true inner security.',
  },
  {
    id: 'study-4',
    number: 4,
    group: 'God and His Revelation',
    title: 'God the Son (Jesus Christ)',
    intro:
      'God the eternal Son became incarnate in Jesus Christ. Through Him all things were created, the character of God is revealed, the salvation of humanity is accomplished, and the world is judged.',
    passages: ['John 1:1-14', 'Philippians 2:5-11', 'Colossians 1:15-20'],
    sections: [
      {
        heading: 'Fully God and fully human',
        content:
          'Conceived of the Holy Spirit and born of the virgin Mary, Jesus lived a genuine human life, suffered, and was tempted without ever sinning, becoming our Savior and example.',
      },
      {
        heading: 'Living Lord and Intercessor',
        content:
          'Risen and ascended to heaven, He intercedes for us before the Father and will soon return in glory to complete the work of redemption.',
      },
    ],
    extraRefs: ['Isaiah 53:4-6', '1 Corinthians 15:3-4', 'Hebrews 4:15', '1 John 5:20'],
    questions: [
      'What does it mean to you personally that Jesus chose to share our humanity?',
      'How can you imitate the humility of Christ described in Philippians 2 more closely?',
    ],
    application:
      'Spend this week meditating on one Gospel story and noticing how Jesus sees and listens to people.',
    conclusion:
      'Jesus Christ is the heart of the entire Bible: knowing Him personally is the source of eternal life.',
  },
  {
    id: 'study-5',
    number: 5,
    group: 'God and His Revelation',
    title: 'God the Holy Spirit',
    intro:
      'God the eternal Spirit was active with the Father and the Son in creation, incarnation, and redemption. He inspires Scripture, renews hearts, and distributes spiritual gifts.',
    passages: ['John 16:7-14', 'Acts 1:8', 'Galatians 5:22-23'],
    sections: [
      {
        heading: 'The Comforter who guides us',
        content:
          'The Holy Spirit convicts of sin, righteousness, and judgment. He gently draws us to Jesus and illuminates our conscience without ever forcing our freedom.',
      },
      {
        heading: 'Power for a transformed life',
        content:
          'The fruit of the Spirit — love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, and self-control — manifests God’s presence in daily life.',
      },
    ],
    extraRefs: ['Genesis 1:2', 'Romans 8:14-16', 'Ephesians 4:30', 'Luke 11:13'],
    questions: [
      'Which fruit of the Spirit do you especially want to see grow in your life this week?',
      'How can you stay attentive to the gentle voice of the Spirit amid a noisy daily routine?',
    ],
    application:
      'Each morning before checking your phone, pray simply: “Holy Spirit, guide my words and choices today.”',
    conclusion:
      'We are never left as orphans: God Himself dwells with us through His Spirit.',
  },
  {
    id: 'study-6',
    number: 6,
    group: 'Humanity and the Cosmic Conflict',
    title: 'Creation',
    intro:
      'In the Adventist understanding, God created the universe and all life on earth by His powerful Word in six literal days, and then rested on the seventh day, instituting the Sabbath.',
    passages: ['Genesis 1:1-31', 'Genesis 2:1-3', 'Exodus 20:8-11'],
    sections: [
      {
        heading: 'An intentional work declared very good',
        content:
          'The world is not the product of blind chance: it reflects the intelligence, beauty, and generosity of the Creator. Every human being carries priceless worth.',
      },
      {
        heading: 'Stewardship of nature',
        content:
          'Created as caretakers of the earth, we are called to respect life, creation, and our neighbors in a spirit of gratitude.',
      },
    ],
    extraRefs: ['Psalm 33:6-9', 'Hebrews 11:3', 'Revelation 14:7', 'Nehemiah 9:6'],
    questions: [
      'How does knowing you were created by God change the way you view yourself and others?',
      'What wonders in nature spontaneously invite you to praise the Creator?',
    ],
    application:
      'Take a moment this week to observe creation and thank God for one specific detail you had never noticed before.',
    conclusion:
      'Worshiping the Creator gives deep meaning to our existence and anchors our hope in His power.',
  },
  {
    id: 'study-7',
    number: 7,
    group: 'Humanity and the Cosmic Conflict',
    title: 'The Nature of Humanity',
    intro:
      'Man and woman were made in the image of God as indivisible unities of body, mind, and spirit, free to choose love and obedience. Through the fall, human nature became subject to sin and death.',
    passages: ['Genesis 1:26-27', 'Genesis 2:7', 'Romans 3:23'],
    sections: [
      {
        heading: 'Original dignity preserved by grace',
        content:
          'Even after the fall, every person keeps sacred value in God’s eyes and remains so deeply loved that Christ gave His life for them.',
      },
      {
        heading: 'The unity of the whole person',
        content:
          'The Bible describes the human person as a whole: physical health, emotional balance, and spiritual life are deeply connected.',
      },
    ],
    extraRefs: ['Psalm 8:4-6', '1 Thessalonians 5:23', 'Romans 6:23', '2 Corinthians 5:17'],
    questions: [
      'How do you care for the balance between your body, emotions, and spiritual life?',
      'Why is it important to recognize both our fragility and our immense worth in God’s eyes?',
    ],
    application:
      'Identify one simple habit of rest, hydration, or stillness that honors your body as a temple of the Spirit.',
    conclusion:
      'God knows us fully in our weakness and progressively restores us into His image through grace.',
  },
  {
    id: 'study-8',
    number: 8,
    group: 'Humanity and the Cosmic Conflict',
    title: 'The Great Controversy',
    intro:
      'Adventist theology highlights that all humanity is involved in a great controversy between Christ and Satan regarding God’s character, law, and sovereignty over the universe.',
    passages: ['Revelation 12:7-9', 'Ephesians 6:10-18', 'Job 1:6-12'],
    sections: [
      {
        heading: 'The origin and nature of evil',
        content:
          'Created perfect yet free, Lucifer rebelled against God’s love by questioning His justice. Evil is therefore not eternal: it will come to a final end.',
      },
      {
        heading: 'Victory already won at the cross',
        content:
          'Through the life, death, and resurrection of Jesus, the truth about God’s loving character was demonstrated before the entire universe.',
      },
    ],
    extraRefs: ['Isaiah 14:12-14', 'Ezekiel 28:12-15', 'John 12:31', 'Romans 8:37-39'],
    questions: [
      'How does the perspective of the great controversy help you endure injustice without losing faith in God’s goodness?',
      'Which piece of the spiritual armor in Ephesians 6 do you want to put on more intentionally this week?',
    ],
    application:
      'When facing temptation or discouragement, consciously answer with a Bible promise and a short prayer.',
    conclusion:
      'The outcome of the conflict is already secured in Christ: love, truth, and life will have the final word.',
  },
  {
    id: 'study-9',
    number: 9,
    group: 'Salvation in Jesus Christ',
    title: 'The Life, Death, and Resurrection of Christ',
    intro:
      'Through His life of perfect obedience, atoning sacrifice on the cross, and glorious resurrection, Jesus Christ provides the only means of redemption for sinful humanity.',
    passages: ['1 Corinthians 15:3-8', '2 Corinthians 5:18-21', 'Romans 5:6-10'],
    sections: [
      {
        heading: 'The cross, summit of divine love',
        content:
          'At Golgotha, God Himself in Christ bore the weight of sin so that justice and mercy might meet and offer us free forgiveness.',
      },
      {
        heading: 'The empty tomb, pledge of our future',
        content:
          'Christ’s resurrection proves life’s victory over death and guarantees the resurrection of all who place their faith in Him.',
      },
    ],
    extraRefs: ['John 19:30', 'Isaiah 53:5-6', '1 Peter 2:24', 'Romans 4:25'],
    questions: [
      'What do you feel when reading Jesus’ words from the cross: “It is finished”?',
      'How does the resurrection change the way we face suffering and grief?',
    ],
    application:
      'Write a brief note of gratitude to God for what Jesus’ sacrifice means in your personal story.',
    conclusion:
      'Grace is not an abstract idea: it bears a name — Jesus Christ, crucified and risen for you.',
  },
  {
    id: 'study-10',
    number: 10,
    group: 'Salvation in Jesus Christ',
    title: 'The Experience of Salvation',
    intro:
      'Salvation is a free gift of God’s grace, received by faith alone and not by human merit. In Christ we are forgiven, justified, adopted, and renewed by the Holy Spirit.',
    passages: ['Ephesians 2:4-10', 'John 3:3-7', 'Romans 8:1'],
    sections: [
      {
        heading: 'Justified by grace through faith',
        content:
          'We do not work to earn God’s love: we receive His forgiveness as a gift, and good works become the natural fruit of gratitude.',
      },
      {
        heading: 'A new birth',
        content:
          'The Spirit transforms our desires and thoughts from within, replacing guilt with peace and fear with childlike trust.',
      },
    ],
    extraRefs: ['Titus 3:4-7', '1 John 1:9', 'Galatians 2:20', '2 Corinthians 5:17'],
    questions: [
      'Do you still sometimes try to “earn” God’s approval rather than receive His grace?',
      'How do you distinguish sincere repentance (which frees) from crushing guilt?',
    ],
    application:
      'Lay down a past mistake or burden in prayer and fully embrace the promise of 1 John 1:9.',
    conclusion:
      'In Jesus Christ there is no condemnation: you are welcomed and loved today.',
  },
  {
    id: 'study-11',
    number: 11,
    group: 'Salvation in Jesus Christ',
    title: 'Growing in Christ',
    intro:
      'The Christian life is a journey of daily sanctification where, freed from fear, we grow into the likeness of Jesus through communion with Him.',
    passages: ['Colossians 2:6-7', 'John 15:4-8', 'Philippians 1:6'],
    sections: [
      {
        heading: 'Abiding in the Vine',
        content:
          'Spiritual growth is not born from frantic human effort, but from staying connected to Jesus through prayer, Scripture, and praise.',
      },
      {
        heading: 'Patient progress',
        content:
          'He who began a good work in us will faithfully carry it on to completion until the day of Christ, even through our ups and downs.',
      },
    ],
    extraRefs: ['2 Peter 3:18', 'Galatians 5:16', 'Psalm 1:1-3', '1 Thessalonians 5:16-18'],
    questions: [
      'Which habits most nourish your inner peace and spiritual growth?',
      'How do you receive God’s patience when you stumble along the way?',
    ],
    application:
      'Pick one simple spiritual practice (reading, gratitude journal, prayer walk) and keep it for seven days.',
    conclusion:
      'Growing in Christ is a living relational journey sustained by God’s faithfulness.',
  },
  {
    id: 'study-12',
    number: 12,
    group: 'The Church and Its Mission',
    title: 'The Church',
    intro:
      'The church is the community of believers who confess Jesus Christ as Lord and Savior. Called the body of Christ, it unites for worship, fellowship, instruction, and service.',
    passages: ['Ephesians 1:22-23', 'Acts 2:42-47', 'Matthew 16:18'],
    sections: [
      {
        heading: 'A spiritual family',
        content:
          'God never intended His children to walk alone: the church brings generations and cultures together around the same love.',
      },
      {
        heading: 'A community of service and truth',
        content:
          'By serving the vulnerable and proclaiming the gospel, the church bears tangible witness to God’s kingdom.',
      },
    ],
    extraRefs: ['1 Corinthians 12:12-27', 'Hebrews 10:24-25', '1 Peter 2:9', 'Ephesians 4:11-16'],
    questions: [
      'What does Christian fellowship mean to you in both joyful and difficult seasons?',
      'How can you encourage someone in your community this week?',
    ],
    application:
      'Take the initiative to send a heartfelt message of encouragement or pray for someone in your church family.',
    conclusion:
      'Even though imperfect, the church remains precious in the eyes of Christ, its loving Head.',
  },
  {
    id: 'study-13',
    number: 13,
    group: 'The Church and Its Mission',
    title: 'The Remnant and Its Mission',
    intro:
      'In the Adventist understanding of prophecy, the universal church comprises all who truly believe in Christ; in the last days, a remnant is called to keep God’s commandments and the faith of Jesus.',
    passages: ['Revelation 12:17', 'Revelation 14:6-12', 'Matthew 28:18-20'],
    sections: [
      {
        heading: 'The three angels’ messages',
        content:
          'This message invites every nation to worship the Creator, return to the purity of the everlasting gospel, and prepare in hope for Christ’s return.',
      },
      {
        heading: 'A calling of humility, not superiority',
        content:
          'Being called to a special mission implies no contempt toward other believers: God alone fully knows those who belong to Him.',
      },
    ],
    extraRefs: ['2 Peter 3:9', 'Mark 16:15', 'Jude 1:3', 'John 10:16'],
    questions: [
      'How can we share our faith with conviction while staying deeply gentle and respectful?',
      'What does keeping “the faith of Jesus” mean in our time?',
    ],
    application:
      'Pray today for someone around you searching for meaning, and ask God for opportunities to witness with kindness.',
    conclusion:
      'God’s mission is a joyful invitation extended to all: no one is excluded from His love.',
  },
  {
    id: 'study-14',
    number: 14,
    group: 'The Church and Its Mission',
    title: 'Unity in the Body of Christ',
    intro:
      'In Christ we are a new creation: distinctions of race, culture, nationality, social status, or gender must never divide God’s family.',
    passages: ['Galatians 3:26-29', 'John 17:20-23', 'Ephesians 4:1-6'],
    sections: [
      {
        heading: 'Unity in diversity',
        content:
          'Just as one body has many members with distinct functions, diverse cultures and gifts enrich the witness of the church.',
      },
      {
        heading: 'Reconciliation as testimony',
        content:
          'Jesus prayed that our unity would let the world recognize that the Father sent Him.',
      },
    ],
    extraRefs: ['Colossians 3:11-15', 'Psalm 133:1', 'Romans 12:4-5', 'Acts 17:26'],
    questions: [
      'Is there a prejudice or cultural barrier God is inviting you to overcome?',
      'How can you nurture peace when disagreements arise among believers?',
    ],
    application:
      'Make time this week to listen to and better understand someone whose background differs from yours.',
    conclusion:
      'Wherever Christ’s love unites different hearts, the gospel becomes visible.',
  },
  {
    id: 'study-15',
    number: 15,
    group: 'The Church and Its Mission',
    title: 'Baptism',
    intro:
      'In Adventist practice, baptism by immersion symbolizes union with Jesus Christ’s death and resurrection, public confession of faith, and reception of forgiveness of sins.',
    passages: ['Romans 6:1-6', 'Matthew 28:19-20', 'Acts 2:38'],
    sections: [
      {
        heading: 'A personal and conscious choice',
        content:
          'Baptism follows instruction, repentance, and willing acceptance of Christ: it is a heartfelt commitment to God.',
      },
      {
        heading: 'A fresh start in Christ',
        content:
          'Entering the water symbolizes burying the old life; rising out expresses walking in newness of life by the Spirit.',
      },
    ],
    extraRefs: ['Mark 1:9-11', 'Acts 8:36-38', 'Colossians 2:12', 'Galatians 3:27'],
    questions: [
      'What does the symbol of dying to self and rising with Christ represent to you?',
      'Where are you today in your journey of personal commitment to Jesus?',
    ],
    application:
      'If you are baptized, recall that day with gratitude. If not, prayerfully discuss this step with a pastor or mentor.',
    conclusion:
      'Baptism is not the end of the road, but the joyful beginning of a walk accompanied by God.',
  },
  {
    id: 'study-16',
    number: 16,
    group: 'The Church and Its Mission',
    title: 'The Lord’s Supper',
    intro:
      'The Lord’s Supper celebrates communion with the body and blood of Jesus. Preceded in Adventist tradition by foot washing, it invites humility, forgiveness, and anticipation of Christ’s return.',
    passages: ['1 Corinthians 11:23-26', 'John 13:1-17', 'Matthew 26:26-29'],
    sections: [
      {
        heading: 'Foot washing: love that serves',
        content:
          'Before sharing bread and cup, Jesus stooped to wash His disciples’ feet, teaching humility and mutual reconciliation.',
      },
      {
        heading: 'Remembrance and hope',
        content:
          'The unleavened bread and grape juice recall Christ’s sacrifice and turn our eyes toward the coming kingdom banquet.',
      },
    ],
    extraRefs: ['Luke 22:14-20', '1 Corinthians 10:16-17', 'Mark 14:22-25', 'Exodus 12:14'],
    questions: [
      'How does Jesus washing feet overturn ordinary ideas of greatness?',
      'Is there a relationship where God is calling you to take the first step toward forgiveness?',
    ],
    application:
      'Choose one quiet act of service to perform this week without expecting recognition.',
    conclusion:
      'At the Lord’s table we remember that we are all welcomed by the exact same grace.',
  },
  {
    id: 'study-17',
    number: 17,
    group: 'The Church and Its Mission',
    title: 'Spiritual Gifts and Ministries',
    intro:
      'God bestows varied spiritual gifts on all members of His church for mutual edification, service to others, and fulfillment of the gospel mission.',
    passages: ['1 Corinthians 12:4-11', 'Ephesians 4:11-13', 'Romans 12:4-8'],
    sections: [
      {
        heading: 'Every believer has a meaningful place',
        content:
          'No gift is insignificant: hospitality, listening, teaching, comforting, music, or administration all help display God’s love.',
      },
      {
        heading: 'Love as the guiding thread',
        content:
          'Spiritual gifts find their true value when exercised with the love described in 1 Corinthians 13.',
      },
    ],
    extraRefs: ['1 Peter 4:10-11', '1 Corinthians 13:1-8', '1 Corinthians 14:12', 'Acts 6:1-7'],
    questions: [
      'What abilities or passions has God placed in you to bless people around you?',
      'How can you avoid comparison when admiring the gifts of others?',
    ],
    application:
      'Ask a trusted friend what strength they notice in you and put it to use in one kind action this week.',
    conclusion:
      'God does not call the perfected: He equips those who simply offer Him an available heart.',
  },
  {
    id: 'study-18',
    number: 18,
    group: 'The Church and Its Mission',
    title: 'The Gift of Prophecy',
    intro:
      'In the Adventist understanding, the gift of prophecy is one of the gifts of the Holy Spirit promised to the church. Adventists recognize its expression in the ministry of Ellen G. White, while emphasizing that her writings remain strictly subordinate to the supreme authority of the Bible.',
    passages: ['Joel 2:28-29', 'Revelation 19:10', '1 Thessalonians 5:19-21'],
    sections: [
      {
        heading: 'A light that always points back to the Bible',
        content:
          'Every prophetic testimony must be tested by Scripture. The Bible remains the sole infallible rule of faith and doctrine.',
      },
      {
        heading: 'Encouragement and guidance',
        content:
          'The role of the prophetic gift is to strengthen the church, turn eyes back to Jesus, and encourage sincere, practical Christian living.',
      },
    ],
    extraRefs: ['Isaiah 8:20', 'Ephesians 4:11-14', '1 Corinthians 14:3', 'Matthew 7:15-20'],
    questions: [
      'Why is it healthy to test every spiritual message or teaching against Scripture?',
      'How does keeping a clear distinction between the Bible and devotional writings protect faith?',
    ],
    application:
      'Read 1 Thessalonians 5:16-24 and ask God for spiritual discernment in everything you listen to.',
    conclusion:
      'God continues to guide His people wisely without ever replacing the unique centrality of His written Word.',
  },
  {
    id: 'study-19',
    number: 19,
    group: 'Christian Living',
    title: 'The Law of God',
    intro:
      'The great principles of God’s law are embodied in the Ten Commandments and summed up in the life of Christ: loving God with all our heart and loving our neighbor as ourselves.',
    passages: ['Exodus 20:1-17', 'Matthew 22:36-40', 'Romans 7:12'],
    sections: [
      {
        heading: 'A reflection of God’s loving character',
        content:
          'The law is not a ladder to earn salvation: it reveals what protects life, truth, family, and human dignity, acting like a mirror that shows our need for grace.',
      },
      {
        heading: 'Written on the heart by the Spirit',
        content:
          'Under the new covenant, God promises to write His law not only on stone, but on our hearts, making obedience a fruit of love.',
      },
    ],
    extraRefs: ['Jeremiah 31:33', 'John 14:15', 'Psalm 119:97', 'Matthew 5:17-19'],
    questions: [
      'How do you see God’s law as a space of protection and freedom rather than a burden?',
      'Which commandment speaks most directly to your current situation?',
    ],
    application:
      'Reread Exodus 20:1-17, hearing each command as a promise of respect, protection, and love.',
    conclusion:
      'Love fulfills the law: the closer we know Jesus’ heart, the more we long to walk in His ways.',
  },
  {
    id: 'study-20',
    number: 20,
    group: 'Christian Living',
    title: 'The Sabbath',
    intro:
      'In the Adventist understanding, after the six days of creation the Creator rested on the seventh day (Friday evening to Saturday evening) and instituted the Sabbath for all humanity as a memorial of creation and a sign of rest in God.',
    passages: ['Genesis 2:1-3', 'Exodus 20:8-11', 'Mark 2:27-28'],
    sections: [
      {
        heading: 'An appointment of freedom and rest',
        content:
          'The Sabbath is not a legalistic burden: it is a sanctuary in time offered by God to pause, breathe, worship, and remember that our worth does not depend on productivity.',
      },
      {
        heading: 'Celebrated and illuminated by Jesus',
        content:
          'Jesus observed the Sabbath and did good on it, showing it is dedicated to healing, mercy, family, and communion with the Creator.',
      },
    ],
    extraRefs: ['Isaiah 58:13-14', 'Luke 4:16', 'Ezekiel 20:12', 'Hebrews 4:9-10'],
    questions: [
      'In a hyper-connected world, what does a full day set apart for rest and God mean to you?',
      'How can you prepare on Friday evening so the Sabbath becomes a true source of joy and peace?',
    ],
    application:
      'Plan a window without screens or work worries to rest intentionally with God and loved ones.',
    conclusion:
      'Every week the Sabbath reminds us that we are loved for who we are, not for what we produce.',
  },
  {
    id: 'study-21',
    number: 21,
    group: 'Christian Living',
    title: 'Stewardship',
    intro:
      'We are God’s stewards: He entrusts us with time, health, talents, creation, and material resources to manage with wisdom, gratitude, and generosity.',
    passages: ['Psalm 24:1', 'Malachi 3:10', '2 Corinthians 9:6-8'],
    sections: [
      {
        heading: 'Recognizing God as the Source',
        content:
          'Tithes and freewill offerings express, in Adventist tradition, trust in God’s faithfulness and support the work of the gospel.',
      },
      {
        heading: 'Stewarding time and energy too',
        content:
          'Good stewardship also means learning to say no to what drains us needlessly so we can say yes to what matters most.',
      },
    ],
    extraRefs: ['Matthew 6:19-21', 'Proverbs 3:9-10', '1 Corinthians 4:2', 'Luke 16:10'],
    questions: [
      'Which area (time, talents, finances, rest) asks for better balance right now?',
      'How can you nurture a joyful, generous heart instead of financial anxiety?',
    ],
    application:
      'Take 10 minutes to review your week and reserve clear space for God, family, and a generous gesture.',
    conclusion:
      'True wealth lives in a free, grateful heart that receives everything from God.',
  },
  {
    id: 'study-22',
    number: 22,
    group: 'Christian Living',
    title: 'Christian Behavior',
    intro:
      'Called to be joyful and authentic disciples, we seek to let our thoughts, words, leisure, nutrition, and lifestyle reflect the peace and wisdom of Christ.',
    passages: ['Romans 12:1-2', '1 Corinthians 10:31', 'Philippians 4:8'],
    sections: [
      {
        heading: 'Honoring the body as a temple of the Spirit',
        content:
          'Adventists place special emphasis on holistic health: rest, fresh air, exercise, balanced nutrition, and sobriety nurture clarity of mind.',
      },
      {
        heading: 'Kindness in speech and choices',
        content:
          'Spiritual maturity is not measured by outward appearances, but by harmony between faith and how we treat others.',
      },
    ],
    extraRefs: ['1 Corinthians 6:19-20', '3 John 1:2', 'Colossians 3:17', 'Micah 6:8'],
    questions: [
      'What media or environments bring you peace, and which pull you away from it?',
      'What small healthy habit could you adopt sustainably starting this week?',
    ],
    application:
      'Review what you watch and listen to today through the filter of Philippians 4:8.',
    conclusion:
      'Following Jesus does not shrink life: it makes it healthier, freer, and deeply radiant.',
  },
  {
    id: 'study-23',
    number: 23,
    group: 'Christian Living',
    title: 'Marriage and the Family',
    intro:
      'Instituted by God in Eden, marriage unites a man and a woman in a covenant of love, faithfulness, and mutual respect. The family is the first place where tenderness, forgiveness, and faith are passed on.',
    passages: ['Genesis 2:24', 'Ephesians 5:21-33', 'Proverbs 22:6'],
    sections: [
      {
        heading: 'A covenant built on listening and respect',
        content:
          'In a healthy Christian relationship, each seeks the good of the other, speaks gently, and practices daily patience and forgiveness.',
      },
      {
        heading: 'A home open to grace',
        content:
          'Whether single, married, or a parent, God’s family welcomes every story with compassion and supports homes through their challenges.',
      },
    ],
    extraRefs: ['1 Corinthians 13:4-7', 'Colossians 3:12-14', 'Deuteronomy 6:6-7', 'Hebrews 13:4'],
    questions: [
      'What essential qualities do you seek or cultivate in a lasting relationship?',
      'How can peace and trust be nurtured inside a home?',
    ],
    application:
      'Pray today for your family (or future family) and express clear gratitude to someone you love.',
    conclusion:
      'When Christ dwells at the center of our relationships, love becomes patient, faithful, and healing.',
  },
  {
    id: 'study-24',
    number: 24,
    group: 'Last Events and Hope',
    title: 'Christ’s Ministry in the Heavenly Sanctuary',
    intro:
      'In the Adventist understanding, there is a sanctuary in heaven where Jesus Christ ministers on our behalf as High Priest. His intercession reveals both forgiving grace and the justice of final judgment.',
    passages: ['Hebrews 8:1-2', 'Hebrews 4:14-16', 'Daniel 8:14'],
    sections: [
      {
        heading: 'A compassionate Advocate',
        content:
          'We can approach the throne of grace with confidence because Jesus understands our weaknesses and constantly intercedes for us.',
      },
      {
        heading: 'Good news before His return',
        content:
          'In Adventist theology, Christ’s heavenly ministry and investigative judgment prepare the final vindication of the redeemed and the permanent end of evil.',
      },
    ],
    extraRefs: ['Leviticus 16:30', 'Daniel 7:9-14', 'Hebrews 9:24', '1 John 2:1-2'],
    questions: [
      'What difference does it make knowing you have a compassionate Advocate before the Father?',
      'How can we live peacefully with the truth that God brings everything into the light with justice and love?',
    ],
    application:
      'Approach the throne of grace today in full honesty, without masks or fear.',
    conclusion:
      'Jesus in the heavenly sanctuary guarantees that our salvation is actively upheld by His faithful love.',
  },
  {
    id: 'study-25',
    number: 25,
    group: 'Last Events and Hope',
    title: 'The Second Coming of Christ',
    intro:
      'The second coming of Christ is the blessed hope of the church. According to Scripture, His return will be personal, visible, literal, and glorious, ending suffering and death.',
    passages: ['John 14:1-3', 'Acts 1:9-11', '1 Thessalonians 4:16-18'],
    sections: [
      {
        heading: 'A personal promise of reunion',
        content:
          'Jesus promised: “I will come again and take you to be with Me.” His return is not meant to frighten His children, but to comfort and deliver them.',
      },
      {
        heading: 'Watching in peace and service',
        content:
          'Waiting for Jesus is not about setting dates, but living each day in faithfulness, love, and hope.',
      },
    ],
    extraRefs: ['Titus 2:13', 'Revelation 1:7', 'Matthew 24:27', 'Matthew 24:36'],
    questions: [
      'How does the hope of Jesus’ return help put today’s anxieties in perspective?',
      'What would you want ready in your heart if Jesus returned soon?',
    ],
    application:
      'Encourage someone who is weary today by reminding them that the night will not last forever.',
    conclusion:
      'Come, Lord Jesus! That is the joyful, trusting prayer of those who love His light.',
  },
  {
    id: 'study-26',
    number: 26,
    group: 'Last Events and Hope',
    title: 'Death and Resurrection',
    intro:
      'In the Adventist understanding, death is an unconscious state — comparable to a peaceful sleep — until the glorious resurrection morning when Christ returns.',
    passages: ['Ecclesiastes 9:5-6', 'John 11:11-14', '1 Corinthians 15:51-55'],
    sections: [
      {
        heading: 'The sleep of death',
        content:
          'Jesus Himself spoke of Lazarus’s death as sleep. A believer who passes away rests in peace, awaiting the voice of the One who is the resurrection and the life.',
      },
      {
        heading: 'The final victory of life',
        content:
          'At the last trumpet, the dead in Christ will rise imperishable, and we will be reunited forever with the Lord.',
      },
    ],
    extraRefs: ['Psalm 146:4', '1 Thessalonians 4:13-16', 'John 5:28-29', '1 Timothy 6:15-16'],
    questions: [
      'How does the biblical picture of death as sleep bring comfort when grieving a loved one?',
      'How does the certainty of the resurrection shape your hope today?',
    ],
    application:
      'Pray tenderly for a grieving family and place your future in the hands of the One who conquered death.',
    conclusion:
      'In Christ, goodbye is never final: resurrection morning is coming.',
  },
  {
    id: 'study-27',
    number: 27,
    group: 'Last Events and Hope',
    title: 'The Millennium and the End of Sin',
    intro:
      'In the Adventist reading of Revelation 20, the millennium is the thousand-year period following Christ’s return during which the redeemed reign with Him in heaven and see God’s justice and love in every decision.',
    passages: ['Revelation 20:1-6', '1 Corinthians 6:2-3', 'Jeremiah 4:23-26'],
    sections: [
      {
        heading: 'The transparency of God’s judgment',
        content:
          'During those thousand years, every question the redeemed hold about life’s mysteries finds a clear answer: all will see that God always acted with justice and compassion.',
      },
      {
        heading: 'The final end of evil',
        content:
          'At the close of the millennium, God will purify the earth and remove evil and suffering forever, never to rise again.',
      },
    ],
    extraRefs: ['Revelation 20:7-15', 'Revelation 15:3-4', 'Nahum 1:9', 'Malachi 4:1'],
    questions: [
      'Why is it reassuring that God invites the redeemed to understand His justice?',
      'What does the promise that evil will never exist again mean to you?',
    ],
    application:
      'Let go of any desire for revenge today and entrust every injustice to the righteous Judge.',
    conclusion:
      'God’s justice is never cold: it guarantees eternal, unbreakable peace.',
  },
  {
    id: 'study-28',
    number: 28,
    group: 'Last Events and Hope',
    title: 'The New Earth',
    intro:
      'On the new earth where righteousness dwells, God will prepare an eternal home for the redeemed: no more mourning, crying, or pain, for the former things will have passed away.',
    passages: ['Revelation 21:1-5', 'Isaiah 65:17-25', '2 Peter 3:13'],
    sections: [
      {
        heading: 'God will dwell with His people',
        content:
          'The greatest joy of eternity is not only the beauty of the place, but direct communion, without veil or separation, with God Himself.',
      },
      {
        heading: 'A creative, peaceful, brotherly life',
        content:
          'Isaiah pictures a concrete, joyful world where people build, plant, sing, and love in perfect harmony with God and all creation.',
      },
    ],
    extraRefs: ['Revelation 22:1-5', '1 Corinthians 2:9', 'Isaiah 11:6-9', 'Matthew 5:5'],
    questions: [
      'What do you look forward to most in the promise of the new earth?',
      'How does that hope color the way you love and serve today?',
    ],
    application:
      'End this series by thanking God for the bright future He is preparing and sharing a word of hope with someone.',
    conclusion:
      '“Behold, I am making all things new”: our story with God is only just beginning.',
  },
];

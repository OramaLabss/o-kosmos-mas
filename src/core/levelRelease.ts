import type {
  AesopFable,
  ClassLevelRelease,
  CurriculumLevel,
  LevelAvailability,
} from './types';

export const CURRICULUM_LEVELS: CurriculumLevel[] = [
  {
    id: 'level-1',
    levelIndex: 1,
    termNumber: 1,
    title: 'Harbor Counting',
    titleEl: 'Μέτρημα στο Λιμάνι',
    skillTopic: 'Number Foundations',
    skillTopicEl: 'Αριθμοί 1–10',
    islandName: 'Aegean Harbor',
    islandNameEl: 'Λιμάνι του Αιγαίου',
  },
  {
    id: 'level-2',
    levelIndex: 2,
    termNumber: 1,
    title: 'Olive Grove Letters',
    titleEl: 'Γράμματα στην Ελιά',
    skillTopic: 'Greek Phonics & Sounds',
    skillTopicEl: 'Ελληνικά Γράμματα',
    islandName: 'Olive Grove',
    islandNameEl: 'Ελαιώνας',
  },
  {
    id: 'level-3',
    levelIndex: 3,
    termNumber: 1,
    title: 'Dolphin Sums',
    titleEl: 'Αθροίσματα Δελφινιών',
    skillTopic: 'Addition & Subtraction',
    skillTopicEl: 'Πρόσθεση & Αφαίρεση',
    islandName: 'Dolphin Cove',
    islandNameEl: 'Όρμος Δελφινιών',
  },
  {
    id: 'level-4',
    levelIndex: 4,
    termNumber: 2,
    title: 'Crete Maze',
    titleEl: 'Λαβύρινθος της Κρήτης',
    skillTopic: 'Shapes & Symmetry',
    skillTopicEl: 'Σχήματα & Συμμετρία',
    islandName: 'Isle of Crete',
    islandNameEl: 'Νησί της Κρήτης',
    rewardGiftLabel: 'Cycladic Amphora Chest',
    rewardGiftLabelEl: 'Αμφορέας Κρήτης',
  },
  {
    id: 'level-5',
    levelIndex: 5,
    termNumber: 2,
    title: 'Isle of Patterns',
    titleEl: 'Νησί των Μοτίβων',
    skillTopic: 'Sequences & Greek Words',
    skillTopicEl: 'Μοτίβα & Λέξεις',
    islandName: 'Pattern Island',
    islandNameEl: 'Νησί των Μοτίβων',
    rewardGiftLabel: 'Athena Owl Perch',
    rewardGiftLabelEl: 'Κουκουβάγια της Αθηνάς',
  },
  {
    id: 'level-6',
    levelIndex: 6,
    termNumber: 2,
    title: 'Isle of Fractions',
    titleEl: 'Νησί των Κλασμάτων',
    skillTopic: 'Halves & Quarters',
    skillTopicEl: 'Μισά & Τέταρτα',
    islandName: 'Delphi Bay',
    islandNameEl: 'Κόλπος των Δελφών',
    rewardGiftLabel: 'Baby Pegasus Plushie',
    rewardGiftLabelEl: 'Μικρός Πήγασος',
  },
  {
    id: 'level-7',
    levelIndex: 7,
    termNumber: 3,
    title: 'Mount Olympus Measures',
    titleEl: 'Μετρήσεις στον Όλυμπο',
    skillTopic: 'Length & Time',
    skillTopicEl: 'Μήκος & Ώρα',
    islandName: 'Olympus Foothills',
    islandNameEl: 'Πρόποδες Ολύμπου',
    rewardGiftLabel: 'Helios Sun Crown',
    rewardGiftLabelEl: 'Στέμμα του Ήλιου',
  },
  {
    id: 'level-8',
    levelIndex: 8,
    termNumber: 3,
    title: 'Ithaca Odyssey Quest',
    titleEl: 'Ταξίδι στην Ιθάκη',
    skillTopic: 'Story Problem Solving',
    skillTopicEl: 'Ιστορίες & Λογική',
    islandName: 'Ithaca Harbor',
    islandNameEl: 'Λιμάνι Ιθάκης',
    rewardGiftLabel: 'Golden Odyssey Ship',
    rewardGiftLabelEl: 'Χρυσό Καράβι Οδύσσειας',
  },
];

export const AESOP_FABLES: AesopFable[] = [
  {
    id: 'tortoise-and-hare',
    title: 'The Tortoise & the Hare',
    titleEl: 'Η Χελώνα και ο Λαγός',
    imageSrc: '/images/mythiko/fable_tortoise_hare.jpg',
    durationLabel: '5m',
    durationSeconds: 270,
    sceneCaption: 'Slow and steady, little Tortoise reached the quiet olive path under the moon...',
    sceneCaptionEl: 'Αργά και σταθερά, η μικρή χελώνα έφτασε στο ήσυχο μονοπάτι με τις ελιές...',
    moral: 'Steady patience and perseverance carry us farther than rushing.',
    moralEl: 'Η υπομονή και η επιμονή μάς πηγαίνουν πιο μακριά από τη βιασύνη.',
    paletteAccent: '#FBBF24',
    promptQuestion: 'What should Tortoise do at the olive fork?',
    promptQuestionEl: 'Τι να κάνει η χελώνα στο μονοπάτι;',
    introAudioId: 'story_tortoise_intro',
    moralAudioId: 'story_tortoise_moral',
    featuredWordIds: ['word_chelona', 'word_lagos', 'word_elia', 'word_feggari'],
    choices: [
      {
        id: 'walk-slowly',
        label: 'Keep Walking Slowly',
        labelEl: 'Συνέχισε αργά',
        tone: 'gold',
        outcomeText:
          'Step by calm step, Tortoise followed the golden lanterns past the sleeping Hare and reached the harbor smiling.',
        outcomeTextEl:
          'Βήμα το βήμα, η χελώνα ακολούθησε τα χρυσά φαναράκια, πέρασε τον λαγό που κοιμόταν, και έφτασε στο λιμάνι με ένα ζεστό χαμόγελο.',
        audioId: 'story_tortoise_choice_a',
      },
      {
        id: 'rest-olive',
        label: 'Rest by the Olive Tree',
        labelEl: 'Ξεκουράσου στην ελιά',
        tone: 'cobalt',
        outcomeText:
          'Tortoise took a deep breath beneath the silver olive tree, listened to night crickets, and walked calmly to the finish.',
        outcomeTextEl:
          'Η χελώνα πήρε μια βαθιά ανάσα κάτω από την ασημένια ελιά, άκουσε τα τριζόνια της νύχτας, και συνέχισε ήρεμα μέχρι τον τερματισμό.',
        audioId: 'story_tortoise_choice_b',
      },
    ],
  },
  {
    id: 'lion-and-mouse',
    title: 'The Lion & the Mouse',
    titleEl: 'Το Λιοντάρι και το Ποντίκι',
    imageSrc: '/images/mythiko/fable_lion_mouse.jpg',
    durationLabel: '5m',
    durationSeconds: 300,
    sceneCaption: 'Little Mouse heard a soft sigh echoing across the quiet Aegean meadow...',
    sceneCaptionEl: 'Ένα μικρό ποντίκι άκουσε έναν απαλό στεναγμό στο ήσυχο λιβάδι του Αιγαίου...',
    moral: 'No act of kindness, no matter how small, is ever wasted.',
    moralEl: 'Καμία καλή πράξη, όσο μικρή κι αν είναι, δεν πάει ποτέ χαμένη.',
    paletteAccent: '#60A5FA',
    promptQuestion: 'How should little Mouse help the Lion?',
    promptQuestionEl: 'Πώς να βοηθήσει το ποντίκι το λιοντάρι;',
    introAudioId: 'story_lion_intro',
    moralAudioId: 'story_lion_moral',
    featuredWordIds: ['word_liontari', 'word_pontiki', 'word_asteri'],
    choices: [
      {
        id: 'nibble-rope',
        label: 'Nibble the Tangled Net',
        labelEl: 'Κόψε τους κόμπους',
        tone: 'gold',
        outcomeText:
          'With patient tiny nibbles, Mouse freed one knot after another until Lion stood free beneath the stars.',
        outcomeTextEl:
          'Με υπομονή, το μικρό ποντίκι έκοψε έναν έναν τους κόμπους, μέχρι που το ευγνώμον λιοντάρι στάθηκε ελεύθερο κάτω από τα αστέρια.',
        audioId: 'story_lion_choice_a',
      },
      {
        id: 'sing-calm',
        label: 'Whisper a Calm Plan',
        labelEl: 'Ψιθύρισε γλυκά',
        tone: 'cobalt',
        outcomeText:
          'Mouse whispered calmly so Lion stayed still, and together they untied the rope with kindness.',
        outcomeTextEl:
          'Το ποντίκι ψιθύρισε γλυκά για να ηρεμήσει το λιοντάρι, κι έτσι μαζί κατάφεραν να λύσουν το σχοινί με αγάπη.',
        audioId: 'story_lion_choice_b',
      },
    ],
  },
  {
    id: 'fox-and-grapes',
    title: 'The Fox & the Grapes',
    titleEl: 'Η Αλεπού και τα Σταφύλια',
    imageSrc: '/images/mythiko/fable_fox_grapes.jpg',
    durationLabel: '4m',
    durationSeconds: 240,
    sceneCaption: 'Sweet purple grapes shimmered high on a Cycladic garden trellis...',
    sceneCaptionEl: 'Γλυκά μωβ σταφύλια έλαμπαν ψηλά σε μια κυκλαδίτικη κληματαριά...',
    moral: 'When something feels tricky, patience and curiosity always win.',
    moralEl: 'Όταν κάτι είναι δύσκολο, η υπομονή και η περιέργεια κερδίζουν πάντα.',
    paletteAccent: '#A78BFA',
    promptQuestion: 'What should curious Fox try next?',
    promptQuestionEl: 'Τι να δοκιμάσει η αλεπού;',
    introAudioId: 'story_fox_intro',
    moralAudioId: 'story_fox_moral',
    featuredWordIds: ['word_alepou', 'word_stafylia', 'word_koukouvagia'],
    choices: [
      {
        id: 'ask-friend',
        label: 'Ask Owl for Advice',
        labelEl: 'Ρώτα την κουκουβάγια',
        tone: 'gold',
        outcomeText:
          'Athena’s wise Owl reminded Fox the lower vine would ripen tomorrow, so Fox smiled and found sweet figs nearby.',
        outcomeTextEl:
          'Η σοφή κουκουβάγια τής θύμισε πως αύριο θα ωριμάσουν τα χαμηλά τσαμπιά, κι έτσι η αλεπού χαμογέλασε και βρήκε γλυκά σύκα.',
        audioId: 'story_fox_choice_a',
      },
      {
        id: 'look-closer',
        label: 'Explore the Garden',
        labelEl: 'Εξερεύνησε τον κήπο',
        tone: 'cobalt',
        outcomeText:
          'Instead of grumbling, Fox explored the garden wall and discovered sweet grapes resting in soft clover.',
        outcomeTextEl:
          'Αντί να γκρινιάξει, η αλεπού εξερεύνησε τον κήπο και ανακάλυψε ώριμα σταφύλια πάνω στο απαλό τριφύλλι.',
        audioId: 'story_fox_choice_b',
      },
    ],
  },
  {
    id: 'ant-and-grasshopper',
    title: 'The Ant & the Grasshopper',
    titleEl: 'Ο Τζίτζικας και το Μυρμήγκι',
    imageSrc: '/images/mythiko/fable_ant_grasshopper.jpg',
    durationLabel: '6m',
    durationSeconds: 360,
    sceneCaption: 'Under a crescent moon, Grasshopper tuned his little wooden lyre beside helpful Ant...',
    sceneCaptionEl: 'Κάτω από το μισοφέγγαρο, ο τζίτζικας κούρδισε τη μικρή του λύρα δίπλα στο μυρμήγκι...',
    moral: 'There is a good time for helpful work and a joyful time for song.',
    moralEl: 'Υπάρχει καλή ώρα για βοήθεια και όμορφη ώρα για τραγούδι.',
    paletteAccent: '#34D399',
    promptQuestion: 'How should Ant and Grasshopper spend the evening?',
    promptQuestionEl: 'Πώς να περάσουν το βράδυ τους;',
    introAudioId: 'story_ant_intro',
    moralAudioId: 'story_ant_moral',
    featuredWordIds: ['word_myrmigki', 'word_tzitzikas', 'word_elia', 'word_feggari'],
    choices: [
      {
        id: 'share-harvest',
        label: 'Gather Together, Then Sing',
        labelEl: 'Βοήθησε και τραγούδησε',
        tone: 'gold',
        outcomeText:
          'Grasshopper helped carry two olives to the cozy pantry, and Ant clapped along to his gentle lullaby.',
        outcomeTextEl:
          'Ο τζίτζικας βοήθησε να μεταφέρουν δύο καρπούς ελιάς, και μετά το μυρμήγκι χειροκρότησε το γλυκό του νανούρισμα.',
        audioId: 'story_ant_choice_a',
      },
      {
        id: 'play-lullaby',
        label: 'Play a Soft Lullaby',
        labelEl: 'Παίξε νανούρισμα',
        tone: 'cobalt',
        outcomeText:
          'Grasshopper promised to help at sunrise and played a soothing Aegean melody that helped the meadow rest.',
        outcomeTextEl:
          'Ο τζίτζικας υποσχέθηκε να βοηθήσει το πρωί και έπαιξε μια απαλή μελωδία που κοίμισε όλο το λιβάδι.',
        audioId: 'story_ant_choice_b',
      },
    ],
  },
];

export function resolveLevelState(params: {
  classroomId: string | null;
  level: CurriculumLevel;
  completedLevelIds: Set<string>;
  prevLevelId?: string;
  classRelease?: ClassLevelRelease;
  now?: Date;
}): LevelAvailability {
  const { classroomId, level, completedLevelIds, prevLevelId, classRelease, now = new Date() } =
    params;

  if (completedLevelIds.has(level.id)) {
    return 'completed';
  }

  if (classroomId) {
    const isReleased =
      classRelease?.status === 'unlocked' ||
      (classRelease?.status === 'scheduled' &&
        classRelease.releaseAt !== null &&
        new Date(classRelease.releaseAt) <= now);

    if (!isReleased) {
      return 'teacher_locked';
    }

    const prevDone =
      level.levelIndex === 1 || (prevLevelId ? completedLevelIds.has(prevLevelId) : true);
    return prevDone ? 'current' : 'unlocked';
  }

  if (level.levelIndex === 1 || (prevLevelId && completedLevelIds.has(prevLevelId))) {
    return 'current';
  }

  return 'sequence_locked';
}

export function getNextScheduledRelease(
  releases: Record<string, ClassLevelRelease>,
): { level: CurriculumLevel; release: ClassLevelRelease } | null {
  for (const level of CURRICULUM_LEVELS) {
    const rel = releases[level.id];
    if (rel && rel.status === 'scheduled') {
      return { level, release: rel };
    }
  }
  return null;
}

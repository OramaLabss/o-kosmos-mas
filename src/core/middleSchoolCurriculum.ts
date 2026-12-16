export type GreekArticle = 'ο' | 'η' | 'το';

export type MiddleSchoolGameKind = 'articles' | 'sentences' | 'dialogue';

export interface MsArticleItem {
  id: string;
  levelId: 'ms-articles-1' | 'ms-articles-2';
  article: GreekArticle;
  nounEl: string;
  wordEn: string;
  emoji: string;
  ruleHintEl: string;
  ruleHintEn: string;
}

export interface MsSentenceItem {
  id: string;
  levelId: 'ms-sentences-1' | 'ms-sentences-2';
  tokensEl: string[];
  english: string;
  grammarTipEn: string;
  emoji: string;
}

export interface MsDialogueOption {
  textEl: string;
  textEn: string;
  correct: boolean;
}

export interface MsDialogueItem {
  id: string;
  levelId: 'ms-dialogue-1' | 'ms-dialogue-2';
  scenarioEl: string;
  scenarioEn: string;
  speakerPromptEl: string;
  speakerPromptEn: string;
  options: MsDialogueOption[];
  explanationEn: string;
}

export const MS_ARTICLES_ITEMS: MsArticleItem[] = [
  // Part 1: ms-articles-1 (8 nouns covering -ος, -ας, -ης, -α, -η, -ο, -ι, -μα)
  {
    id: 'ms-art-1',
    levelId: 'ms-articles-1',
    article: 'ο',
    nounEl: 'ήλιος',
    wordEn: 'the sun',
    emoji: '☀️',
    ruleHintEl: 'Τα αρσενικά τελειώνουν συχνά σε -ος.',
    ruleHintEn: 'Masculine nouns often end in -ος → use ο.',
  },
  {
    id: 'ms-art-2',
    levelId: 'ms-articles-1',
    article: 'η',
    nounEl: 'θάλασσα',
    wordEn: 'the sea',
    emoji: '🌊',
    ruleHintEl: 'Τα θηλυκά τελειώνουν συχνά σε -α.',
    ruleHintEn: 'Feminine nouns often end in -α → use η.',
  },
  {
    id: 'ms-art-3',
    levelId: 'ms-articles-1',
    article: 'το',
    nounEl: 'βιβλίο',
    wordEn: 'the book',
    emoji: '📖',
    ruleHintEl: 'Τα ουδέτερα τελειώνουν συχνά σε -ο.',
    ruleHintEn: 'Neuter nouns often end in -ο → use το.',
  },
  {
    id: 'ms-art-4',
    levelId: 'ms-articles-1',
    article: 'ο',
    nounEl: 'μπαμπάς',
    wordEn: 'the dad',
    emoji: '👨',
    ruleHintEl: 'Τα αρσενικά τελειώνουν συχνά σε -ας.',
    ruleHintEn: 'Masculine nouns often end in -ας → use ο.',
  },
  {
    id: 'ms-art-5',
    levelId: 'ms-articles-1',
    article: 'η',
    nounEl: 'αυλή',
    wordEn: 'the schoolyard',
    emoji: '🏫',
    ruleHintEl: 'Τα θηλυκά τελειώνουν συχνά σε -η.',
    ruleHintEn: 'Feminine nouns often end in -η → use η.',
  },
  {
    id: 'ms-art-6',
    levelId: 'ms-articles-1',
    article: 'το',
    nounEl: 'παιδί',
    wordEn: 'the child',
    emoji: '🧒',
    ruleHintEl: 'Τα ουδέτερα τελειώνουν συχνά σε -ι.',
    ruleHintEn: 'Neuter nouns often end in -ι → use το.',
  },
  {
    id: 'ms-art-7',
    levelId: 'ms-articles-1',
    article: 'ο',
    nounEl: 'μαθητής',
    wordEn: 'the student',
    emoji: '🎒',
    ruleHintEl: 'Τα αρσενικά τελειώνουν συχνά σε -ης.',
    ruleHintEn: 'Masculine nouns often end in -ης → use ο.',
  },
  {
    id: 'ms-art-8',
    levelId: 'ms-articles-1',
    article: 'το',
    nounEl: 'όνομα',
    wordEn: 'the name',
    emoji: '🏷️',
    ruleHintEl: 'Τα ουδέτερα σε -μα παίρνουν το άρθρο το.',
    ruleHintEn: 'Nouns ending in -μα are neuter → use το.',
  },

  // Part 2: ms-articles-2 (8 nouns covering -ος, -ας, -ης, -α, -η, -ο, -ι, -μα)
  {
    id: 'ms-art-9',
    levelId: 'ms-articles-2',
    article: 'ο',
    nounEl: 'κήπος',
    wordEn: 'the garden',
    emoji: '🌻',
    ruleHintEl: 'Η κατάληξη -ος δείχνει συνήθως αρσενικό.',
    ruleHintEn: 'The ending -ος usually signals masculine → use ο.',
  },
  {
    id: 'ms-art-10',
    levelId: 'ms-articles-2',
    article: 'η',
    nounEl: 'καρέκλα',
    wordEn: 'the chair',
    emoji: '🪑',
    ruleHintEl: 'Η κατάληξη -α δείχνει συνήθως θηλυκό.',
    ruleHintEn: 'The ending -α usually signals feminine → use η.',
  },
  {
    id: 'ms-art-11',
    levelId: 'ms-articles-2',
    article: 'το',
    nounEl: 'σχολείο',
    wordEn: 'the school',
    emoji: '🏫',
    ruleHintEl: 'Η κατάληξη -ο δείχνει συνήθως ουδέτερο.',
    ruleHintEn: 'The ending -ο usually signals neuter → use το.',
  },
  {
    id: 'ms-art-12',
    levelId: 'ms-articles-2',
    article: 'ο',
    nounEl: 'πατέρας',
    wordEn: 'the father',
    emoji: '👨‍👧',
    ruleHintEl: 'Η κατάληξη -ας είναι αρσενική.',
    ruleHintEn: 'The ending -ας is masculine → use ο.',
  },
  {
    id: 'ms-art-13',
    levelId: 'ms-articles-2',
    article: 'η',
    nounEl: 'φωνή',
    wordEn: 'the voice',
    emoji: '🗣️',
    ruleHintEl: 'Η κατάληξη -η δείχνει θηλυκό ουσιαστικό.',
    ruleHintEn: 'The ending -η signals a feminine noun → use η.',
  },
  {
    id: 'ms-art-14',
    levelId: 'ms-articles-2',
    article: 'το',
    nounEl: 'σπίτι',
    wordEn: 'the house',
    emoji: '🏠',
    ruleHintEl: 'Η κατάληξη -ι δείχνει ουδέτερο ουσιαστικό.',
    ruleHintEn: 'The ending -ι signals a neuter noun → use το.',
  },
  {
    id: 'ms-art-15',
    levelId: 'ms-articles-2',
    article: 'ο',
    nounEl: 'ναύτης',
    wordEn: 'the sailor',
    emoji: '⛵',
    ruleHintEl: 'Η κατάληξη -ης δείχνει αρσενικό ουσιαστικό.',
    ruleHintEn: 'The ending -ης signals a masculine noun → use ο.',
  },
  {
    id: 'ms-art-16',
    levelId: 'ms-articles-2',
    article: 'το',
    nounEl: 'γράμμα',
    wordEn: 'the letter',
    emoji: '✉️',
    ruleHintEl: 'Τα ουσιαστικά σε -μα είναι ουδέτερα.',
    ruleHintEn: 'Nouns ending in -μα are neuter → use το.',
  },
];

export const MS_SENTENCE_ITEMS: MsSentenceItem[] = [
  // Part 1: ms-sentences-1 (6 everyday Year 3–6 Greek sentences)
  {
    id: 'ms-sent-1',
    levelId: 'ms-sentences-1',
    tokensEl: ['Εγώ', 'μένω', 'στο', 'Λονδίνο.'],
    english: 'I live in London.',
    grammarTipEn: 'στο = σε + το (in the / in). Cities like Λονδίνο are neuter.',
    emoji: '🏙️',
  },
  {
    id: 'ms-sent-2',
    levelId: 'ms-sentences-1',
    tokensEl: ['Πάω', 'στο', 'σχολείο', 'κάθε', 'μέρα.'],
    english: 'I go to school every day.',
    grammarTipEn: 'In Greek, Πάω already means "I go", so you do not need Εγώ.',
    emoji: '🎒',
  },
  {
    id: 'ms-sent-3',
    levelId: 'ms-sentences-1',
    tokensEl: ['Έχω', 'έναν', 'μικρό', 'αδερφό.'],
    english: 'I have a little brother.',
    grammarTipEn: 'Adjectives like μικρό come right before the noun in Greek.',
    emoji: '👦',
  },
  {
    id: 'ms-sent-4',
    levelId: 'ms-sentences-1',
    tokensEl: ['Η', 'μαμά', 'μαγειρεύει', 'σούπα.'],
    english: 'Mum is cooking soup.',
    grammarTipEn: 'Greek uses the same present tense for "cooks" and "is cooking".',
    emoji: '🍲',
  },
  {
    id: 'ms-sent-5',
    levelId: 'ms-sentences-1',
    tokensEl: ['Το', 'σπίτι', 'μας', 'έχει', 'κήπο.'],
    english: 'Our house has a garden.',
    grammarTipEn: 'Possessive words like μας (our) go AFTER the noun: Το σπίτι μας.',
    emoji: '🏡',
  },
  {
    id: 'ms-sent-6',
    levelId: 'ms-sentences-1',
    tokensEl: ['Μου', 'αρέσει', 'το', 'παγωτό.'],
    english: 'I like ice cream.',
    grammarTipEn: 'Μου αρέσει literally means "it is pleasing to me" + το παγωτό.',
    emoji: '🍦',
  },

  // Part 2: ms-sentences-2 (6 everyday describing & actions sentences)
  {
    id: 'ms-sent-7',
    levelId: 'ms-sentences-2',
    tokensEl: ['Ο', 'σκύλος', 'τρέχει', 'στο', 'πάρκο.'],
    english: 'The dog is running in the park.',
    grammarTipEn: 'Subject (Ο σκύλος) + verb (τρέχει) + place (στο πάρκο).',
    emoji: '🐕',
  },
  {
    id: 'ms-sent-8',
    levelId: 'ms-sentences-2',
    tokensEl: ['Διαβάζω', 'ένα', 'ωραίο', 'βιβλίο.'],
    english: 'I am reading a nice book.',
    grammarTipEn: 'Neuter nouns take ένα (a) and neuter adjective endings in -ο.',
    emoji: '📚',
  },
  {
    id: 'ms-sent-9',
    levelId: 'ms-sentences-2',
    tokensEl: ['Σήμερα', 'ο', 'καιρός', 'είναι', 'ηλιόλουστος.'],
    english: 'Today the weather is sunny.',
    grammarTipEn: 'ηλιόλουστος agrees with the masculine noun ο καιρός (-ος).',
    emoji: '☀️',
  },
  {
    id: 'ms-sent-10',
    levelId: 'ms-sentences-2',
    tokensEl: ['Παίζουμε', 'ποδόσφαιρο', 'με', 'τους', 'φίλους.'],
    english: 'We play football with our friends.',
    grammarTipEn: 'Verbs ending in -ουμε mean "we ..." (Παίζουμε = we play).',
    emoji: '⚽',
  },
  {
    id: 'ms-sent-11',
    levelId: 'ms-sentences-2',
    tokensEl: ['Η', 'γάτα', 'κοιμάται', 'στον', 'καναπέ.'],
    english: 'The cat is sleeping on the sofa.',
    grammarTipEn: 'στον = σε + τον (on the) for masculine nouns like ο καναπές.',
    emoji: '🐱',
  },
  {
    id: 'ms-sent-12',
    levelId: 'ms-sentences-2',
    tokensEl: ['Τρώμε', 'φρέσκα', 'φρούτα', 'το', 'πρωί.'],
    english: 'We eat fresh fruit in the morning.',
    grammarTipEn: 'το πρωί means "in the morning" — no preposition needed!',
    emoji: '🍓',
  },
];

export const MS_DIALOGUE_ITEMS: MsDialogueItem[] = [
  // Part 1: ms-dialogue-1 — Around Town (5 mini dialogues)
  {
    id: 'ms-dlg-1',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στον φούρνο',
    scenarioEn: 'At the bakery',
    speakerPromptEl: 'Καλημέρα! Τι θα θέλατε σήμερα;',
    speakerPromptEn: 'Good morning! What would you like today?',
    options: [
      {
        textEl: 'Ένα ψωμί, παρακαλώ.',
        textEn: 'A loaf of bread, please.',
        correct: true,
      },
      {
        textEl: 'Είμαι εννέα χρονών.',
        textEn: 'I am nine years old.',
        correct: false,
      },
      {
        textEl: 'Καληνύχτα, τα λέμε αύριο.',
        textEn: 'Goodnight, see you tomorrow.',
        correct: false,
      },
    ],
    explanationEn: 'When ordering in a shop, say what you would like followed by παρακαλώ (please).',
  },
  {
    id: 'ms-dlg-2',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στον δρόμο',
    scenarioEn: 'Asking for directions',
    speakerPromptEl: 'Συγγνώμη, πού είναι το πάρκο;',
    speakerPromptEn: 'Excuse me, where is the park?',
    options: [
      {
        textEl: 'Μου αρέσει το κόκκινο χρώμα.',
        textEn: 'I like the colour red.',
        correct: false,
      },
      {
        textEl: 'Είναι ευθεία και μετά αριστερά.',
        textEn: 'It is straight ahead and then left.',
        correct: true,
      },
      {
        textEl: 'Έχω δύο γάτες στο σπίτι.',
        textEn: 'I have two cats at home.',
        correct: false,
      },
    ],
    explanationEn: 'ευθεία (straight ahead) and αριστερά (left) are key direction words in town.',
  },
  {
    id: 'ms-dlg-3',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στο παγωτατζίδικο',
    scenarioEn: 'At the ice cream shop',
    speakerPromptEl: 'Τι γεύση παγωτό θέλεις;',
    speakerPromptEn: 'What flavour of ice cream do you want?',
    options: [
      {
        textEl: 'Θέλω σοκολάτα και φράουλα, παρακαλώ.',
        textEn: 'I want chocolate and strawberry, please.',
        correct: true,
      },
      {
        textEl: 'Πηγαίνω στο σχολείο με λεωφορείο.',
        textEn: 'I go to school by bus.',
        correct: false,
      },
      {
        textEl: 'Ο καιρός είναι βροχερός.',
        textEn: 'The weather is rainy.',
        correct: false,
      },
    ],
    explanationEn: 'Θέλω ... (I want ...) is the natural way to answer Τι θέλεις; (What do you want?).',
  },
  {
    id: 'ms-dlg-4',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στο μανάβικο',
    scenarioEn: 'At the greengrocer',
    speakerPromptEl: 'Πόσο κάνουν τα μήλα;',
    speakerPromptEn: 'How much do the apples cost?',
    options: [
      {
        textEl: 'Τα μήλα είναι στην κουζίνα.',
        textEn: 'The apples are in the kitchen.',
        correct: false,
      },
      {
        textEl: 'Κάνουν δύο ευρώ το κιλό.',
        textEn: 'They cost two euros a kilo.',
        correct: true,
      },
      {
        textEl: 'Διαβάζω ένα βιβλίο.',
        textEn: 'I am reading a book.',
        correct: false,
      },
    ],
    explanationEn: 'Πόσο κάνουν; asks for the price of plural items, answered with Κάνουν ... ευρώ.',
  },
  {
    id: 'ms-dlg-5',
    levelId: 'ms-dialogue-1',
    scenarioEl: 'Στη στάση του λεωφορείου',
    scenarioEn: 'At the bus stop',
    speakerPromptEl: 'Ευχαριστώ πολύ για τη βοήθεια!',
    speakerPromptEn: 'Thank you very much for the help!',
    options: [
      {
        textEl: 'Πόσο χρονών είσαι;',
        textEn: 'How old are you?',
        correct: false,
      },
      {
        textEl: 'Θέλω ένα ποτήρι νερό.',
        textEn: 'I want a glass of water.',
        correct: false,
      },
      {
        textEl: 'Παρακαλώ! Να έχετε μια όμορφη μέρα!',
        textEn: 'You are welcome! Have a lovely day!',
        correct: true,
      },
    ],
    explanationEn: 'Παρακαλώ means both "please" and "you are welcome" in Greek!',
  },

  // Part 2: ms-dialogue-2 — School & Hobbies (5 mini dialogues)
  {
    id: 'ms-dlg-6',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στην τάξη',
    scenarioEn: 'In the classroom',
    speakerPromptEl: 'Γεια σου! Πώς σε λένε;',
    speakerPromptEn: 'Hello! What is your name?',
    options: [
      {
        textEl: 'Με λένε Νίκο. Εσένα;',
        textEn: 'My name is Nikos. And you?',
        correct: true,
      },
      {
        textEl: 'Η τσάντα μου είναι μπλε.',
        textEn: 'My bag is blue.',
        correct: false,
      },
      {
        textEl: 'Τρώω ένα σάντουιτς.',
        textEn: 'I am eating a sandwich.',
        correct: false,
      },
    ],
    explanationEn: 'Answer Πώς σε λένε; with Με λένε ... (My name is ...), and ask Εσένα; (And you?).',
  },
  {
    id: 'ms-dlg-7',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στο διάλειμμα',
    scenarioEn: 'At breaktime',
    speakerPromptEl: 'Ποιο είναι το αγαπημένο σου μάθημα;',
    speakerPromptEn: 'What is your favourite subject?',
    options: [
      {
        textEl: 'Μένω κοντά στο πάρκο.',
        textEn: 'I live near the park.',
        correct: false,
      },
      {
        textEl: 'Μου αρέσουν τα μαθηματικά και τα ελληνικά.',
        textEn: 'I like maths and Greek.',
        correct: true,
      },
      {
        textEl: 'Η δασκάλα έχει ένα βιβλίο.',
        textEn: 'The teacher has a book.',
        correct: false,
      },
    ],
    explanationEn: 'Use Μου αρέσουν (plural) when talking about plural school subjects like τα μαθηματικά.',
  },
  {
    id: 'ms-dlg-8',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Μετά το σχολείο',
    scenarioEn: 'After school',
    speakerPromptEl: 'Τι κάνεις το Σάββατο το πρωί;',
    speakerPromptEn: 'What do you do on Saturday morning?',
    options: [
      {
        textEl: 'Πηγαίνω στο ελληνικό σχολείο και παίζω μπάσκετ.',
        textEn: 'I go to Greek school and play basketball.',
        correct: true,
      },
      {
        textEl: 'Το μολύβι είναι πάνω στο θρανίο.',
        textEn: 'The pencil is on the desk.',
        correct: false,
      },
      {
        textEl: 'Συγγνώμη, δεν έχω ρολόι.',
        textEn: 'Sorry, I do not have a watch.',
        correct: false,
      },
    ],
    explanationEn: 'Describe weekend routines with present-tense verbs like Πηγαίνω (I go) and παίζω (I play).',
  },
  {
    id: 'ms-dlg-9',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στο θρανίο',
    scenarioEn: 'At the desk',
    speakerPromptEl: 'Μπορώ να δανειστώ ένα μολύβι;',
    speakerPromptEn: 'Can I borrow a pencil?',
    options: [
      {
        textEl: 'Χρόνια πολλά!',
        textEn: 'Happy birthday!',
        correct: false,
      },
      {
        textEl: 'Φυσικά! Ορίστε το μολύβι μου.',
        textEn: 'Of course! Here is my pencil.',
        correct: true,
      },
      {
        textEl: 'Σήμερα είναι Δευτέρα.',
        textEn: 'Today is Monday.',
        correct: false,
      },
    ],
    explanationEn: 'Φυσικά! (Of course!) and Ορίστε (Here you are) are super polite classroom phrases.',
  },
  {
    id: 'ms-dlg-10',
    levelId: 'ms-dialogue-2',
    scenarioEl: 'Στη μουσική',
    scenarioEn: 'In music club',
    speakerPromptEl: 'Παίζεις κάποιο μουσικό όργανο;',
    speakerPromptEn: 'Do you play any musical instrument?',
    options: [
      {
        textEl: 'Έχω ένα μεγάλο παράθυρο.',
        textEn: 'I have a big window.',
        correct: false,
      },
      {
        textEl: 'Ο ήλιος λάμπει σήμερα.',
        textEn: 'The sun is shining today.',
        correct: false,
      },
      {
        textEl: 'Ναι, παίζω πιάνο και μου αρέσει πολύ.',
        textEn: 'Yes, I play piano and I like it a lot.',
        correct: true,
      },
    ],
    explanationEn: 'Παίζω πιάνο means "I play piano" — no article is needed before the instrument.',
  },
];

export function getMiddleSchoolGameKind(levelId: string): MiddleSchoolGameKind | null {
  if (levelId.startsWith('ms-articles-')) return 'articles';
  if (levelId.startsWith('ms-sentences-')) return 'sentences';
  if (levelId.startsWith('ms-dialogue-')) return 'dialogue';
  return null;
}

export function getArticleItemsForLevel(levelId: string): MsArticleItem[] {
  return MS_ARTICLES_ITEMS.filter((item) => item.levelId === levelId);
}

export function getSentenceItemsForLevel(levelId: string): MsSentenceItem[] {
  return MS_SENTENCE_ITEMS.filter((item) => item.levelId === levelId);
}

export function getDialogueItemsForLevel(levelId: string): MsDialogueItem[] {
  return MS_DIALOGUE_ITEMS.filter((item) => item.levelId === levelId);
}

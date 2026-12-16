import type {
  ClassLevelRelease,
  CurriculumLevel,
  HomeworkCategory,
  LevelAvailability,
} from './types';
export { AESOP_FABLES } from './aesopFablesData';

export const CURRICULUM_LEVELS: CurriculumLevel[] = [
  {
    id: 'level-1',
    levelIndex: 1,
    termNumber: 1,
    category: 'odyssey',
    title: 'Harbor Hello',
    titleEl: 'Χαιρετισμοί στο Λιμάνι',
    skillTopic: 'Greetings & First Words',
    skillTopicEl: 'Χαιρετισμοί & Πρώτες Λέξεις',
    islandName: 'Aegean Harbor',
    islandNameEl: 'Λιμάνι του Αιγαίου',
  },
  {
    id: 'level-2',
    levelIndex: 2,
    termNumber: 1,
    category: 'odyssey',
    title: 'Olive Grove Numbers',
    titleEl: 'Αριθμοί στον Ελαιώνα',
    skillTopic: 'Counting 1 to 10',
    skillTopicEl: 'Αριθμοί 1–10',
    islandName: 'Olive Grove',
    islandNameEl: 'Ελαιώνας',
  },
  {
    id: 'level-3',
    levelIndex: 3,
    termNumber: 1,
    category: 'odyssey',
    title: 'Family & Home',
    titleEl: 'Οικογένεια & Σπίτι',
    skillTopic: 'My Family & Home',
    skillTopicEl: 'Η Οικογένειά μου',
    islandName: 'Dolphin Cove',
    islandNameEl: 'Όρμος Δελφινιών',
  },
  {
    id: 'level-4',
    levelIndex: 4,
    termNumber: 2,
    category: 'odyssey',
    title: 'Aegean Animal Friends',
    titleEl: 'Φίλοι του Αιγαίου',
    skillTopic: 'Friendly Animals',
    skillTopicEl: 'Ζώα της Φύσης',
    islandName: 'Isle of Crete',
    islandNameEl: 'Νησί της Κρήτης',
    rewardGiftLabel: 'Cycladic Amphora Chest',
    rewardGiftLabelEl: 'Αμφορέας Κρήτης',
  },
  {
    id: 'level-5',
    levelIndex: 5,
    termNumber: 2,
    category: 'odyssey',
    title: 'Colours & Shapes',
    titleEl: 'Χρώματα & Σχήματα',
    skillTopic: 'Bright Colours & Shapes',
    skillTopicEl: 'Χρώματα & Σχήματα',
    islandName: 'Colour Island',
    islandNameEl: 'Νησί των Χρωμάτων',
    rewardGiftLabel: 'Athena Owl Perch',
    rewardGiftLabelEl: 'Κουκουβάγια της Αθηνάς',
  },
  {
    id: 'level-6',
    levelIndex: 6,
    termNumber: 2,
    category: 'odyssey',
    title: 'Agora Market Treats',
    titleEl: 'Γεύσεις της Αγοράς',
    skillTopic: 'Food & Fruit',
    skillTopicEl: 'Φαγητό & Φρούτα',
    islandName: 'Delphi Bay',
    islandNameEl: 'Κόλπος των Δελφών',
    rewardGiftLabel: 'Baby Pegasus Plushie',
    rewardGiftLabelEl: 'Μικρός Πήγασος',
  },
  {
    id: 'level-7',
    levelIndex: 7,
    termNumber: 3,
    category: 'odyssey',
    title: 'Sky, Sun & Nature',
    titleEl: 'Φύση & Καιρός',
    skillTopic: 'Weather & Nature',
    skillTopicEl: 'Καιρός & Φύση',
    islandName: 'Olympus Foothills',
    islandNameEl: 'Πρόποδες Ολύμπου',
    rewardGiftLabel: 'Helios Sun Crown',
    rewardGiftLabelEl: 'Στέμμα του Ήλιου',
  },
  {
    id: 'level-8',
    levelIndex: 8,
    termNumber: 3,
    category: 'odyssey',
    title: 'Ithaca Story Quest',
    titleEl: 'Μύθοι της Ιθάκης',
    skillTopic: 'Aesop’s Fables & Heroes',
    skillTopicEl: 'Μύθοι του Αισώπου',
    islandName: 'Ithaca Harbor',
    islandNameEl: 'Λιμάνι Ιθάκης',
    rewardGiftLabel: 'Golden Odyssey Ship',
    rewardGiftLabelEl: 'Χρυσό Καράβι Οδύσσειας',
  },
];

export const ALPHABET_LEVELS: CurriculumLevel[] = [
  {
    id: 'alpha-01',
    levelIndex: 101,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Α α • Alpha',
    titleEl: 'Γράμμα Α α • Άλφα',
    skillTopic: 'Alphabet • Α α',
    skillTopicEl: 'Αλφάβητο • Α α',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-02',
    levelIndex: 102,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Β β • Beta',
    titleEl: 'Γράμμα Β β • Βήτα',
    skillTopic: 'Alphabet • Β β',
    skillTopicEl: 'Αλφάβητο • Β β',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-03',
    levelIndex: 103,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Γ γ • Gamma',
    titleEl: 'Γράμμα Γ γ • Γάμμα',
    skillTopic: 'Alphabet • Γ γ',
    skillTopicEl: 'Αλφάβητο • Γ γ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-04',
    levelIndex: 104,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Δ δ • Delta',
    titleEl: 'Γράμμα Δ δ • Δέλτα',
    skillTopic: 'Alphabet • Δ δ',
    skillTopicEl: 'Αλφάβητο • Δ δ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-05',
    levelIndex: 105,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Ε ε • Epsilon',
    titleEl: 'Γράμμα Ε ε • Έψιλον',
    skillTopic: 'Alphabet • Ε ε',
    skillTopicEl: 'Αλφάβητο • Ε ε',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-06',
    levelIndex: 106,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Ζ ζ • Zeta',
    titleEl: 'Γράμμα Ζ ζ • Ζήτα',
    skillTopic: 'Alphabet • Ζ ζ',
    skillTopicEl: 'Αλφάβητο • Ζ ζ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-07',
    levelIndex: 107,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Η η • Eta',
    titleEl: 'Γράμμα Η η • Ήτα',
    skillTopic: 'Alphabet • Η η',
    skillTopicEl: 'Αλφάβητο • Η η',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-08',
    levelIndex: 108,
    termNumber: 1,
    category: 'alphabet',
    title: 'Letter Θ θ • Theta',
    titleEl: 'Γράμμα Θ θ • Θήτα',
    skillTopic: 'Alphabet • Θ θ',
    skillTopicEl: 'Αλφάβητο • Θ θ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-09',
    levelIndex: 109,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Ι ι • Iota',
    titleEl: 'Γράμμα Ι ι • Ιώτα',
    skillTopic: 'Alphabet • Ι ι',
    skillTopicEl: 'Αλφάβητο • Ι ι',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-10',
    levelIndex: 110,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Κ κ • Kappa',
    titleEl: 'Γράμμα Κ κ • Κάππα',
    skillTopic: 'Alphabet • Κ κ',
    skillTopicEl: 'Αλφάβητο • Κ κ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-11',
    levelIndex: 111,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Λ λ • Lambda',
    titleEl: 'Γράμμα Λ λ • Λάμδα',
    skillTopic: 'Alphabet • Λ λ',
    skillTopicEl: 'Αλφάβητο • Λ λ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-12',
    levelIndex: 112,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Μ μ • Mu',
    titleEl: 'Γράμμα Μ μ • Μυ',
    skillTopic: 'Alphabet • Μ μ',
    skillTopicEl: 'Αλφάβητο • Μ μ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-13',
    levelIndex: 113,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Ν ν • Nu',
    titleEl: 'Γράμμα Ν ν • Νυ',
    skillTopic: 'Alphabet • Ν ν',
    skillTopicEl: 'Αλφάβητο • Ν ν',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-14',
    levelIndex: 114,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Ξ ξ • Xi',
    titleEl: 'Γράμμα Ξ ξ • Ξι',
    skillTopic: 'Alphabet • Ξ ξ',
    skillTopicEl: 'Αλφάβητο • Ξ ξ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-15',
    levelIndex: 115,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Ο ο • Omicron',
    titleEl: 'Γράμμα Ο ο • Όμικρον',
    skillTopic: 'Alphabet • Ο ο',
    skillTopicEl: 'Αλφάβητο • Ο ο',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-16',
    levelIndex: 116,
    termNumber: 2,
    category: 'alphabet',
    title: 'Letter Π π • Pi',
    titleEl: 'Γράμμα Π π • Πι',
    skillTopic: 'Alphabet • Π π',
    skillTopicEl: 'Αλφάβητο • Π π',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-17',
    levelIndex: 117,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Ρ ρ • Rho',
    titleEl: 'Γράμμα Ρ ρ • Ρω',
    skillTopic: 'Alphabet • Ρ ρ',
    skillTopicEl: 'Αλφάβητο • Ρ ρ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-18',
    levelIndex: 118,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Σ σ • Sigma',
    titleEl: 'Γράμμα Σ σ • Σίγμα',
    skillTopic: 'Alphabet • Σ σ',
    skillTopicEl: 'Αλφάβητο • Σ σ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-19',
    levelIndex: 119,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Τ τ • Tau',
    titleEl: 'Γράμμα Τ τ • Ταυ',
    skillTopic: 'Alphabet • Τ τ',
    skillTopicEl: 'Αλφάβητο • Τ τ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-20',
    levelIndex: 120,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Υ υ • Upsilon',
    titleEl: 'Γράμμα Υ υ • Ύψιλον',
    skillTopic: 'Alphabet • Υ υ',
    skillTopicEl: 'Αλφάβητο • Υ υ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-21',
    levelIndex: 121,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Φ φ • Phi',
    titleEl: 'Γράμμα Φ φ • Φι',
    skillTopic: 'Alphabet • Φ φ',
    skillTopicEl: 'Αλφάβητο • Φ φ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-22',
    levelIndex: 122,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Χ χ • Chi',
    titleEl: 'Γράμμα Χ χ • Χι',
    skillTopic: 'Alphabet • Χ χ',
    skillTopicEl: 'Αλφάβητο • Χ χ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-23',
    levelIndex: 123,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Ψ ψ • Psi',
    titleEl: 'Γράμμα Ψ ψ • Ψι',
    skillTopic: 'Alphabet • Ψ ψ',
    skillTopicEl: 'Αλφάβητο • Ψ ψ',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
  {
    id: 'alpha-24',
    levelIndex: 124,
    termNumber: 3,
    category: 'alphabet',
    title: 'Letter Ω ω • Omega',
    titleEl: 'Γράμμα Ω ω • Ωμέγα',
    skillTopic: 'Alphabet • Ω ω',
    skillTopicEl: 'Αλφάβητο • Ω ω',
    islandName: 'Alphabet Island',
    islandNameEl: 'Νησί του Αλφαβήτου',
  },
];

export const WORDS_LEVELS: CurriculumLevel[] = [
  {
    id: 'words-01',
    levelIndex: 201,
    termNumber: 1,
    category: 'words',
    title: 'Words: Home & Family',
    titleEl: 'Λέξεις: Σπίτι & Οικογένεια',
    skillTopic: 'Home Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Σπιτιού',
    islandName: 'Words Island',
    islandNameEl: 'Νησί Λέξεων',
  },
  {
    id: 'words-02',
    levelIndex: 202,
    termNumber: 1,
    category: 'words',
    title: 'Words: Animals & Nature',
    titleEl: 'Λέξεις: Ζώα & Φύση',
    skillTopic: 'Animals & Nature',
    skillTopicEl: 'Ζώα & Φύση',
    islandName: 'Words Island',
    islandNameEl: 'Νησί Λέξεων',
  },
  {
    id: 'words-03',
    levelIndex: 203,
    termNumber: 2,
    category: 'words',
    title: 'Words: Food & Colours',
    titleEl: 'Λέξεις: Φαγητό & Χρώματα',
    skillTopic: 'Market & Colours',
    skillTopicEl: 'Αγορά & Χρώματα',
    islandName: 'Words Island',
    islandNameEl: 'Νησί Λέξεων',
  },
  {
    id: 'words-04',
    levelIndex: 204,
    termNumber: 3,
    category: 'words',
    title: 'Words: Beach & Garden',
    titleEl: 'Λέξεις: Παραλία & Κήπος',
    skillTopic: 'Summer & Garden',
    skillTopicEl: 'Καλοκαίρι & Κήπος',
    islandName: 'Words Island',
    islandNameEl: 'Νησί Λέξεων',
  },
];

export const SPELLING_LEVELS: CurriculumLevel[] = [
  {
    id: 'spelling-01',
    levelIndex: 301,
    termNumber: 1,
    category: 'spelling',
    title: 'Spelling: First Words',
    titleEl: 'Ορθογραφία: Πρώτες Λέξεις',
    skillTopic: 'Syllables & Letters',
    skillTopicEl: 'Συλλαβές & Γράμματα',
    islandName: 'Spelling Island',
    islandNameEl: 'Νησί Ορθογραφίας',
  },
  {
    id: 'spelling-02',
    levelIndex: 302,
    termNumber: 2,
    category: 'spelling',
    title: 'Spelling: Aegean Animals',
    titleEl: 'Ορθογραφία: Ζώα του Αιγαίου',
    skillTopic: 'Animal Names',
    skillTopicEl: 'Ονόματα Ζώων',
    islandName: 'Spelling Island',
    islandNameEl: 'Νησί Ορθογραφίας',
  },
  {
    id: 'spelling-03',
    levelIndex: 303,
    termNumber: 2,
    category: 'spelling',
    title: 'Spelling: Fruit & Colours',
    titleEl: 'Ορθογραφία: Φρούτα & Χρώματα',
    skillTopic: 'Market Words',
    skillTopicEl: 'Λέξεις της Αγοράς',
    islandName: 'Spelling Island',
    islandNameEl: 'Νησί Ορθογραφίας',
  },
  {
    id: 'spelling-04',
    levelIndex: 304,
    termNumber: 3,
    category: 'spelling',
    title: 'Spelling: Fables & Heroes',
    titleEl: 'Ορθογραφία: Μύθοι & Ήρωες',
    skillTopic: 'Story Words',
    skillTopicEl: 'Λέξεις Παραμυθιών',
    islandName: 'Spelling Island',
    islandNameEl: 'Νησί Ορθογραφίας',
  },
];

export const MIDDLE_SCHOOL_LEVELS: CurriculumLevel[] = [
  {
    id: 'ms-articles-1',
    levelIndex: 401,
    termNumber: 1,
    category: 'middle_school',
    title: 'Articles: ο, η, το (Part 1)',
    titleEl: 'Άρθρα: ο, η, το (Μέρος 1)',
    skillTopic: 'Nouns & Definite Articles',
    skillTopicEl: 'Γένος & Άρθρα',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
  {
    id: 'ms-articles-2',
    levelIndex: 402,
    termNumber: 2,
    category: 'middle_school',
    title: 'Articles: ο, η, το (Part 2)',
    titleEl: 'Άρθρα: ο, η, το (Μέρος 2)',
    skillTopic: 'Everyday Nouns & Gender',
    skillTopicEl: 'Καθημερινά Ουσιαστικά',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
  {
    id: 'ms-sentences-1',
    levelIndex: 403,
    termNumber: 1,
    category: 'middle_school',
    title: 'Sentence Builder (Part 1)',
    titleEl: 'Φτιάξε την Πρόταση (Μέρος 1)',
    skillTopic: 'Everyday Greek Sentences',
    skillTopicEl: 'Σύνταξη Προτάσεων',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
  {
    id: 'ms-sentences-2',
    levelIndex: 404,
    termNumber: 2,
    category: 'middle_school',
    title: 'Sentence Builder (Part 2)',
    titleEl: 'Φτιάξε την Πρόταση (Μέρος 2)',
    skillTopic: 'Describing & Actions',
    skillTopicEl: 'Περιγραφή & Δράσεις',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
  {
    id: 'ms-dialogue-1',
    levelIndex: 405,
    termNumber: 2,
    category: 'middle_school',
    title: 'Mini Dialogues: Around Town',
    titleEl: 'Μικροί Διάλογοι: Στην Πόλη',
    skillTopic: 'Reading & Conversation',
    skillTopicEl: 'Κατανόηση & Διάλογος',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
  {
    id: 'ms-dialogue-2',
    levelIndex: 406,
    termNumber: 3,
    category: 'middle_school',
    title: 'Mini Dialogues: School & Hobbies',
    titleEl: 'Μικροί Διάλογοι: Σχολείο & Χόμπι',
    skillTopic: 'Everyday Communication',
    skillTopicEl: 'Επικοινωνία',
    islandName: 'Middle School (Y3–6)',
    islandNameEl: 'Δ-ΣΤ Δημοτικού',
  },
];

export const GCSE_LEVELS: CurriculumLevel[] = [
  {
    id: 'gcse-theme-1',
    levelIndex: 501,
    termNumber: 1,
    category: 'gcse',
    title: 'GCSE Theme 1: Identity & Culture',
    titleEl: 'GCSE Θέμα 1: Ταυτότητα & Πολιτισμός',
    skillTopic: 'Edexcel Theme 1 Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Edexcel Θέμα 1',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-theme-2',
    levelIndex: 502,
    termNumber: 1,
    category: 'gcse',
    title: 'GCSE Theme 2: Local Area, Holiday & Travel',
    titleEl: 'GCSE Θέμα 2: Περιοχή, Διακοπές & Ταξίδια',
    skillTopic: 'Edexcel Theme 2 Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Edexcel Θέμα 2',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-theme-3',
    levelIndex: 503,
    termNumber: 2,
    category: 'gcse',
    title: 'GCSE Theme 3: School',
    titleEl: 'GCSE Θέμα 3: Σχολείο',
    skillTopic: 'Edexcel Theme 3 Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Edexcel Θέμα 3',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-theme-4',
    levelIndex: 504,
    termNumber: 2,
    category: 'gcse',
    title: 'GCSE Theme 4: Future Aspirations, Study & Work',
    titleEl: 'GCSE Θέμα 4: Σπουδές & Εργασία',
    skillTopic: 'Edexcel Theme 4 Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Edexcel Θέμα 4',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-theme-5',
    levelIndex: 505,
    termNumber: 3,
    category: 'gcse',
    title: 'GCSE Theme 5: International & Global Dimension',
    titleEl: 'GCSE Θέμα 5: Διεθνής & Παγκόσμια Διάσταση',
    skillTopic: 'Edexcel Theme 5 Vocabulary',
    skillTopicEl: 'Λεξιλόγιο Edexcel Θέμα 5',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-verbs-present',
    levelIndex: 506,
    termNumber: 1,
    category: 'gcse',
    title: 'GCSE Verbs: Present Tense',
    titleEl: 'GCSE Ρήματα: Ενεστώτας (εγώ, εσύ, αυτός...)',
    skillTopic: 'Present Tense Conjugation',
    skillTopicEl: 'Κλίση Ρημάτων • Ενεστώτας',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-verbs-past',
    levelIndex: 507,
    termNumber: 2,
    category: 'gcse',
    title: 'GCSE Verbs: Simple Past (Aorist)',
    titleEl: 'GCSE Ρήματα: Αόριστος (Past Tense)',
    skillTopic: 'Past Tense Conjugation',
    skillTopicEl: 'Κλίση Ρημάτων • Αόριστος',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-verbs-future',
    levelIndex: 508,
    termNumber: 3,
    category: 'gcse',
    title: 'GCSE Verbs: Future Tense',
    titleEl: 'GCSE Ρήματα: Μέλλοντας (Future Tense)',
    skillTopic: 'Future Tense Conjugation',
    skillTopicEl: 'Κλίση Ρημάτων • Μέλλοντας',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-exam-foundation',
    levelIndex: 509,
    termNumber: 2,
    category: 'gcse',
    title: 'GCSE Exam Practice: Reading & Translation (Foundation)',
    titleEl: 'GCSE Εξέταση: Κατανόηση & Μετάφραση (Foundation)',
    skillTopic: 'Foundation Grades 1–5',
    skillTopicEl: 'Βαθμοί 1–5 • Foundation',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
  {
    id: 'gcse-exam-higher',
    levelIndex: 510,
    termNumber: 3,
    category: 'gcse',
    title: 'GCSE Exam Practice: Reading & Translation (Higher)',
    titleEl: 'GCSE Εξέταση: Κατανόηση & Μετάφραση (Higher)',
    skillTopic: 'Higher Grades 6–9',
    skillTopicEl: 'Βαθμοί 6–9 • Higher',
    islandName: 'GCSE Greek',
    islandNameEl: 'Ενότητα GCSE',
  },
];

export const ALL_RELEASEABLE_LEVELS: CurriculumLevel[] = [
  ...ALPHABET_LEVELS,
  ...CURRICULUM_LEVELS,
  ...WORDS_LEVELS,
  ...SPELLING_LEVELS,
  ...MIDDLE_SCHOOL_LEVELS,
  ...GCSE_LEVELS,
];

export interface DueAssignment {
  level: CurriculumLevel;
  release: ClassLevelRelease;
  category: HomeworkCategory;
  isLatestRelease: boolean;
  isCompleted: boolean;
  isOverdue: boolean;
  releaseAt: string | null;
  dueAt: string | null;
}

export function isReleaseCurrentlyActive(
  release: ClassLevelRelease | undefined,
  now: Date = new Date(),
): boolean {
  if (!release || release.status === 'locked') {
    return false;
  }
  if (!release.releaseAt) {
    return true;
  }
  const releaseTime = new Date(release.releaseAt).getTime();
  if (Number.isNaN(releaseTime)) {
    return false;
  }
  return releaseTime <= now.getTime();
}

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

  if (classroomId) {
    if (!isReleaseCurrentlyActive(classRelease, now)) {
      return 'teacher_locked';
    }

    if (completedLevelIds.has(level.id)) {
      return 'completed';
    }

    const prevDone =
      level.levelIndex === 1 || (prevLevelId ? completedLevelIds.has(prevLevelId) : true);
    return prevDone ? 'current' : 'unlocked';
  }

  if (completedLevelIds.has(level.id)) {
    return 'completed';
  }

  if (level.levelIndex === 1 || (prevLevelId && completedLevelIds.has(prevLevelId))) {
    return 'current';
  }

  return 'sequence_locked';
}

function parseTimestamp(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function toUtcCalendarDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function getDueNextAssignments(params: {
  releases: Record<string, ClassLevelRelease>;
  completedLevelIds: Set<string>;
  now?: Date;
  category?: HomeworkCategory;
}): DueAssignment[] {
  const { releases, completedLevelIds, now = new Date(), category } = params;
  const nowMs = now.getTime();

  const activeEntries: { level: CurriculumLevel; release: ClassLevelRelease; releaseMs: number | null }[] = [];
  for (const level of ALL_RELEASEABLE_LEVELS) {
    const levelCategory: HomeworkCategory = level.category ?? 'odyssey';
    if (category && levelCategory !== category) {
      continue;
    }
    const release = releases[level.id];
    if (!isReleaseCurrentlyActive(release, now)) {
      continue;
    }
    activeEntries.push({
      level,
      release,
      releaseMs: parseTimestamp(release.releaseAt),
    });
  }

  let latestReleaseMs: number | null = null;
  for (const entry of activeEntries) {
    if (entry.releaseMs !== null && (latestReleaseMs === null || entry.releaseMs > latestReleaseMs)) {
      latestReleaseMs = entry.releaseMs;
    }
  }
  const latestCalendarDay = latestReleaseMs !== null ? toUtcCalendarDay(latestReleaseMs) : null;

  const assignments: DueAssignment[] = activeEntries.map(({ level, release, releaseMs }) => {
    const isCompleted = completedLevelIds.has(level.id);
    const dueAt = release.dueAt ?? null;
    const dueMs = parseTimestamp(dueAt);
    const isOverdue = dueMs !== null && dueMs < nowMs && !isCompleted;
    const isLatestRelease =
      latestCalendarDay !== null &&
      releaseMs !== null &&
      toUtcCalendarDay(releaseMs) === latestCalendarDay;

    return {
      level,
      release,
      category: level.category ?? 'odyssey',
      isLatestRelease,
      isCompleted,
      isOverdue,
      releaseAt: release.releaseAt ?? null,
      dueAt,
    };
  });

  const getTier = (item: DueAssignment): number => {
    if (!item.isCompleted && item.isLatestRelease) return 0;
    if (!item.isCompleted && !item.isLatestRelease) return 1;
    if (item.isCompleted && item.isLatestRelease) return 2;
    return 3;
  };

  assignments.sort((a, b) => {
    const tierDiff = getTier(a) - getTier(b);
    if (tierDiff !== 0) return tierDiff;

    const tier = getTier(a);
    if (tier === 0 || tier === 1) {
      const dueA = parseTimestamp(a.dueAt);
      const dueB = parseTimestamp(b.dueAt);
      if (dueA !== null && dueB !== null && dueA !== dueB) {
        return dueA - dueB;
      }
      if (dueA !== null && dueB === null) return -1;
      if (dueA === null && dueB !== null) return 1;

      if (tier === 1) {
        const relA = parseTimestamp(a.releaseAt) ?? -Infinity;
        const relB = parseTimestamp(b.releaseAt) ?? -Infinity;
        if (relA !== relB) return relB - relA;
      }
      return a.level.levelIndex - b.level.levelIndex;
    }

    if (tier === 3) {
      const relA = parseTimestamp(a.releaseAt);
      const relB = parseTimestamp(b.releaseAt);
      const dayA = relA !== null ? toUtcCalendarDay(relA) : '';
      const dayB = relB !== null ? toUtcCalendarDay(relB) : '';
      if (dayA !== dayB) return dayB.localeCompare(dayA);
    }

    return a.level.levelIndex - b.level.levelIndex;
  });

  return assignments;
}

export function getNextScheduledRelease(
  releases: Record<string, ClassLevelRelease>,
): { level: CurriculumLevel; release: ClassLevelRelease } | null {
  for (const level of ALL_RELEASEABLE_LEVELS) {
    const rel = releases[level.id];
    if (rel && rel.status === 'scheduled') {
      return { level, release: rel };
    }
  }
  return null;
}

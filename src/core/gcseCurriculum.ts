export type GcseDifficulty = 'basic' | 'intermediate' | 'advanced' | 'extra';

export type GcseThemeId = 'theme-1' | 'theme-2' | 'theme-3' | 'theme-4' | 'theme-5';

export type GcseThemeLevelId =
  | 'gcse-theme-1'
  | 'gcse-theme-2'
  | 'gcse-theme-3'
  | 'gcse-theme-4'
  | 'gcse-theme-5';

export type GcseVerbTense = 'present' | 'past' | 'future';

export type GcseVerbLevelId = 'gcse-verbs-present' | 'gcse-verbs-past' | 'gcse-verbs-future';

export type GcseExamLevelId = 'gcse-exam-foundation' | 'gcse-exam-higher';

export type GcseLevelId = GcseThemeLevelId | GcseVerbLevelId | GcseExamLevelId;

export type GcsePronounKey = 'ego' | 'esy' | 'aftos' | 'emeis' | 'eseis' | 'aftoi';

export interface GcseDifficultyMeta {
  id: GcseDifficulty;
  labelEl: string;
  labelEn: string;
  examTier: string;
  gradeBand: string;
  shortBand: string;
  colorClass: string;
  activeClass: string;
}

export const GCSE_DIFFICULTY_ORDER: GcseDifficulty[] = [
  'basic',
  'intermediate',
  'advanced',
  'extra',
];

export const GCSE_DIFFICULTY_META: Record<GcseDifficulty, GcseDifficultyMeta> = {
  basic: {
    id: 'basic',
    labelEl: 'Βασικό',
    labelEn: 'Basic',
    examTier: 'Foundation',
    gradeBand: 'Grades 1–3',
    shortBand: 'G1–3',
    colorClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    activeClass: 'border-emerald-300 bg-emerald-500 text-slate-950',
  },
  intermediate: {
    id: 'intermediate',
    labelEl: 'Μέτριο',
    labelEn: 'Intermediate',
    examTier: 'Foundation / Higher',
    gradeBand: 'Grades 4–5',
    shortBand: 'G4–5',
    colorClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    activeClass: 'border-sky-300 bg-sky-400 text-slate-950',
  },
  advanced: {
    id: 'advanced',
    labelEl: 'Προχωρημένο',
    labelEn: 'Advanced',
    examTier: 'Higher',
    gradeBand: 'Grades 6–7',
    shortBand: 'G6–7',
    colorClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    activeClass: 'border-amber-300 bg-amber-400 text-slate-950',
  },
  extra: {
    id: 'extra',
    labelEl: 'Άριστο',
    labelEn: 'Extra (Stretch)',
    examTier: 'Higher Stretch',
    gradeBand: 'Grades 8–9',
    shortBand: 'G8–9',
    colorClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
    activeClass: 'border-violet-300 bg-violet-400 text-slate-950',
  },
};

export interface GcseTheme {
  id: GcseThemeId;
  levelId: GcseThemeLevelId;
  themeNumber: 1 | 2 | 3 | 4 | 5;
  titleEn: string;
  titleEl: string;
  subtopicsEn: string;
  subtopicsEl: string;
}

export const GCSE_THEMES: GcseTheme[] = [
  {
    id: 'theme-1',
    levelId: 'gcse-theme-1',
    themeNumber: 1,
    titleEn: 'Identity & Culture',
    titleEl: 'Ταυτότητα & Πολιτισμός',
    subtopicsEn: 'Family, free time, traditions & cultural life',
    subtopicsEl: 'Οικογένεια, ελεύθερος χρόνος, ήθη & έθιμα',
  },
  {
    id: 'theme-2',
    levelId: 'gcse-theme-2',
    themeNumber: 2,
    titleEn: 'Local Area, Holiday & Travel',
    titleEl: 'Περιοχή, Διακοπές & Ταξίδια',
    subtopicsEn: 'Towns, transport, accommodation & holidays',
    subtopicsEl: 'Πόλη, συγκοινωνίες, διαμονή & διακοπές',
  },
  {
    id: 'theme-3',
    levelId: 'gcse-theme-3',
    themeNumber: 3,
    titleEn: 'School',
    titleEl: 'Σχολείο',
    subtopicsEn: 'Subjects, rules, exams & school life',
    subtopicsEl: 'Μαθήματα, κανονισμοί, εξετάσεις & σχολική ζωή',
  },
  {
    id: 'theme-4',
    levelId: 'gcse-theme-4',
    themeNumber: 4,
    titleEn: 'Future Aspirations, Study & Work',
    titleEl: 'Μελλοντικά Σχέδια, Σπουδές & Εργασία',
    subtopicsEn: 'Careers, university, ambitions & languages',
    subtopicsEl: 'Επαγγέλματα, πανεπιστήμιο, φιλοδοξίες & γλώσσες',
  },
  {
    id: 'theme-5',
    levelId: 'gcse-theme-5',
    themeNumber: 5,
    titleEn: 'International & Global Dimension',
    titleEl: 'Διεθνής & Παγκόσμια Διάσταση',
    subtopicsEn: 'Environment, volunteering & global events',
    subtopicsEl: 'Περιβάλλον, εθελοντισμός & παγκόσμια γεγονότα',
  },
];

export interface GcseVocabItem {
  id: string;
  themeId: GcseThemeId;
  levelId: GcseThemeLevelId;
  difficulty: GcseDifficulty;
  greek: string;
  english: string;
  exampleEl: string;
  exampleEn: string;
}

export const GCSE_VOCABULARY: GcseVocabItem[] = [
  // =========================================================================
  // THEME 1: Identity & Culture (Ταυτότητα & Πολιτισμός) — 16 items (4/tier)
  // =========================================================================
  {
    id: 't1-b1',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'basic',
    greek: 'η οικογένεια',
    english: 'the family',
    exampleEl: 'Η οικογένειά μου μένει στο Λονδίνο.',
    exampleEn: 'My family lives in London.',
  },
  {
    id: 't1-b2',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'basic',
    greek: 'ο ελεύθερος χρόνος',
    english: 'free time',
    exampleEl: 'Στον ελεύθερο χρόνο μου ακούω μουσική.',
    exampleEn: 'In my free time I listen to music.',
  },
  {
    id: 't1-b3',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'basic',
    greek: 'ο φίλος / η φίλη',
    english: 'friend',
    exampleEl: 'Η καλύτερή μου φίλη είναι πολύ ευγενική.',
    exampleEn: 'My best friend is very kind.',
  },
  {
    id: 't1-b4',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'basic',
    greek: 'η γιορτή',
    english: 'celebration / festival',
    exampleEl: 'Το Πάσχα είναι μεγάλη γιορτή στην Ελλάδα.',
    exampleEn: 'Easter is a major celebration in Greece.',
  },
  {
    id: 't1-i1',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'intermediate',
    greek: 'η παράδοση',
    english: 'tradition',
    exampleEl: 'Κρατάμε ζωντανή την ελληνική παράδοση.',
    exampleEn: 'We keep the Greek tradition alive.',
  },
  {
    id: 't1-i2',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'intermediate',
    greek: 'τα μέσα κοινωνικής δικτύωσης',
    english: 'social media',
    exampleEl: 'Πολλοί έφηβοι χρησιμοποιούν τα μέσα κοινωνικής δικτύωσης κάθε μέρα.',
    exampleEn: 'Many teenagers use social media every day.',
  },
  {
    id: 't1-i3',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'intermediate',
    greek: 'η συνήθεια',
    english: 'habit',
    exampleEl: 'Το διάβασμα πριν τον ύπνο είναι καλή συνήθεια.',
    exampleEn: 'Reading before sleep is a good habit.',
  },
  {
    id: 't1-i4',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'intermediate',
    greek: 'ο χαρακτήρας',
    english: 'personality / character',
    exampleEl: 'Ο αδερφός μου έχει ήρεμο χαρακτήρα.',
    exampleEn: 'My brother has a calm personality.',
  },
  {
    id: 't1-a1',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'advanced',
    greek: 'η πολιτιστική κληρονομιά',
    english: 'cultural heritage',
    exampleEl: 'Η μουσική και η γλώσσα αποτελούν μέρος της πολιτιστικής κληρονομιάς μας.',
    exampleEn: 'Music and language are part of our cultural heritage.',
  },
  {
    id: 't1-a2',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'advanced',
    greek: 'η εμπιστοσύνη',
    english: 'trust',
    exampleEl: 'Μια δυνατή φιλία βασίζεται στην εμπιστοσύνη.',
    exampleEn: 'A strong friendship is based on trust.',
  },
  {
    id: 't1-a3',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'advanced',
    greek: 'η επιρροή',
    english: 'influence',
    exampleEl: 'Η τεχνολογία έχει μεγάλη επιρροή στη ζωή των νέων.',
    exampleEn: 'Technology has a huge influence on young people’s lives.',
  },
  {
    id: 't1-a4',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'advanced',
    greek: 'η φιλοξενία',
    english: 'hospitality',
    exampleEl: 'Η ελληνική φιλοξενία είναι γνωστή σε όλο τον κόσμο.',
    exampleEn: 'Greek hospitality is known around the world.',
  },
  {
    id: 't1-e1',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'extra',
    greek: 'η πολιτισμική ταυτότητα',
    english: 'cultural identity',
    exampleEl: 'Η εκμάθηση της γλώσσας ενισχύει την πολιτισμική ταυτότητα της διασποράς.',
    exampleEn: 'Learning the language strengthens the cultural identity of the diaspora.',
  },
  {
    id: 't1-e2',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'extra',
    greek: 'το χάσμα των γενεών',
    english: 'the generation gap',
    exampleEl: 'Ο διάλογος βοηθά να μειωθεί το χάσμα των γενεών.',
    exampleEn: 'Dialogue helps reduce the generation gap.',
  },
  {
    id: 't1-e3',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'extra',
    greek: 'ο εθισμός στην οθόνη',
    english: 'screen addiction',
    exampleEl: 'Οι ειδικοί προειδοποιούν για τον εθισμό στην οθόνη.',
    exampleEn: 'Experts warn about screen addiction.',
  },
  {
    id: 't1-e4',
    themeId: 'theme-1',
    levelId: 'gcse-theme-1',
    difficulty: 'extra',
    greek: 'η αυτοπεποίθηση',
    english: 'self-confidence',
    exampleEl: 'Ο αθλητισμός καλλιεργεί την αυτοπεποίθηση και την πειθαρχία.',
    exampleEn: 'Sport cultivates self-confidence and discipline.',
  },

  // =========================================================================
  // THEME 2: Local Area, Holiday & Travel (Περιοχή, Διακοπές & Ταξίδια)
  // =========================================================================
  {
    id: 't2-b1',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'basic',
    greek: 'η παραλία',
    english: 'the beach',
    exampleEl: 'Το καλοκαίρι πηγαίνουμε στην παραλία κάθε πρωί.',
    exampleEn: 'In summer we go to the beach every morning.',
  },
  {
    id: 't2-b2',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'basic',
    greek: 'το ξενοδοχείο',
    english: 'the hotel',
    exampleEl: 'Το ξενοδοχείο βρίσκεται κοντά στο λιμάνι.',
    exampleEn: 'The hotel is located near the harbour.',
  },
  {
    id: 't2-b3',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'basic',
    greek: 'το εισιτήριο',
    english: 'the ticket',
    exampleEl: 'Αγόρασα το εισιτήριο του πλοίου από το διαδίκτυο.',
    exampleEn: 'I bought the ferry ticket online.',
  },
  {
    id: 't2-b4',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'basic',
    greek: 'η γειτονιά',
    english: 'the neighbourhood',
    exampleEl: 'Η γειτονιά μας είναι ήσυχη και ασφαλής.',
    exampleEn: 'Our neighbourhood is quiet and safe.',
  },
  {
    id: 't2-i1',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'intermediate',
    greek: 'τα μέσα μαζικής μεταφοράς',
    english: 'public transport',
    exampleEl: 'Στην Αθήνα χρησιμοποιώ συχνά τα μέσα μαζικής μεταφοράς.',
    exampleEn: 'In Athens I often use public transport.',
  },
  {
    id: 't2-i2',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'intermediate',
    greek: 'τα αξιοθέατα',
    english: 'sights / landmarks',
    exampleEl: 'Επισκεφτήκαμε όλα τα ιστορικά αξιοθέατα της πόλης.',
    exampleEn: 'We visited all the historic sights of the city.',
  },
  {
    id: 't2-i3',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'intermediate',
    greek: 'η κράτηση',
    english: 'reservation / booking',
    exampleEl: 'Κάναμε κράτηση σε ένα μικρό δωμάτιο με θέα τη θάλασσα.',
    exampleEn: 'We made a booking in a small room with a sea view.',
  },
  {
    id: 't2-i4',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'intermediate',
    greek: 'η καθυστέρηση',
    english: 'delay',
    exampleEl: 'Η πτήση μας είχε καθυστέρηση δύο ωρών.',
    exampleEn: 'Our flight had a two-hour delay.',
  },
  {
    id: 't2-a1',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'advanced',
    greek: 'ο υπερτουρισμός',
    english: 'overtourism',
    exampleEl: 'Ο υπερτουρισμός επηρεάζει την καθημερινότητα των κατοίκων στα νησιά.',
    exampleEn: 'Overtourism affects residents’ daily life on the islands.',
  },
  {
    id: 't2-a2',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'advanced',
    greek: 'η διαμονή',
    english: 'accommodation',
    exampleEl: 'Η διαμονή τον Αύγουστο είναι αρκετά ακριβή.',
    exampleEn: 'Accommodation in August is quite expensive.',
  },
  {
    id: 't2-a3',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'advanced',
    greek: 'οι υποδομές',
    english: 'infrastructure',
    exampleEl: 'Η περιοχή χρειάζεται καλύτερες υποδομές για ποδήλατα.',
    exampleEn: 'The area needs better infrastructure for bicycles.',
  },
  {
    id: 't2-a4',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'advanced',
    greek: 'η εξυπηρέτηση',
    english: 'service (customer)',
    exampleEl: 'Η εξυπηρέτηση στην ταβέρνα ήταν άψογη.',
    exampleEn: 'The service at the taverna was impeccable.',
  },
  {
    id: 't2-e1',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'extra',
    greek: 'ο βιώσιμος τουρισμός',
    english: 'sustainable tourism',
    exampleEl: 'Ο βιώσιμος τουρισμός προστατεύει το φυσικό τοπίο και την τοπική οικονομία.',
    exampleEn: 'Sustainable tourism protects the natural landscape and local economy.',
  },
  {
    id: 't2-e2',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'extra',
    greek: 'η κυκλοφοριακή συμφόρηση',
    english: 'traffic congestion',
    exampleEl: 'Η κυκλοφοριακή συμφόρηση στο κέντρο προκαλεί άγχος και ρύπανση.',
    exampleEn: 'Traffic congestion in the centre causes stress and pollution.',
  },
  {
    id: 't2-e3',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'extra',
    greek: 'η ποιότητα ζωής',
    english: 'quality of life',
    exampleEl: 'Τα πάρκα βελτιώνουν σημαντικά την ποιότητα ζωής στην πόλη.',
    exampleEn: 'Parks significantly improve quality of life in the city.',
  },
  {
    id: 't2-e4',
    themeId: 'theme-2',
    levelId: 'gcse-theme-2',
    difficulty: 'extra',
    greek: 'η αστικοποίηση',
    english: 'urbanisation',
    exampleEl: 'Η ταχεία αστικοποίηση μείωσε τον πληθυσμό πολλών χωριών.',
    exampleEn: 'Rapid urbanisation reduced the population of many villages.',
  },

  // =========================================================================
  // THEME 3: School (Σχολείο) — 16 items (4/tier)
  // =========================================================================
  {
    id: 't3-b1',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'basic',
    greek: 'το μάθημα',
    english: 'the lesson / subject',
    exampleEl: 'Το αγαπημένο μου μάθημα είναι η Ιστορία.',
    exampleEn: 'My favourite subject is History.',
  },
  {
    id: 't3-b2',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'basic',
    greek: 'ο καθηγητής / η καθηγήτρια',
    english: 'secondary school teacher',
    exampleEl: 'Η καθηγήτρια των Ελληνικών μάς βοηθά πολύ.',
    exampleEn: 'Our Greek teacher helps us a lot.',
  },
  {
    id: 't3-b3',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'basic',
    greek: 'η βιβλιοθήκη',
    english: 'the library',
    exampleEl: 'Διαβάζω στη βιβλιοθήκη του σχολείου μετά τα μαθήματα.',
    exampleEn: 'I study in the school library after lessons.',
  },
  {
    id: 't3-b4',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'basic',
    greek: 'η στολή',
    english: 'the uniform',
    exampleEl: 'Στο σχολείο μας φοράμε μπλε στολή.',
    exampleEn: 'At our school we wear a blue uniform.',
  },
  {
    id: 't3-i1',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'intermediate',
    greek: 'οι εξετάσεις',
    english: 'the exams',
    exampleEl: 'Ετοιμάζομαι για τις εξετάσεις GCSE τον Ιούνιο.',
    exampleEn: 'I am preparing for the GCSE exams in June.',
  },
  {
    id: 't3-i2',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'intermediate',
    greek: 'το ωρολόγιο πρόγραμμα',
    english: 'the timetable',
    exampleEl: 'Το ωρολόγιο πρόγραμμα της Τρίτης είναι πολύ γεμάτο.',
    exampleEn: 'Tuesday’s timetable is very full.',
  },
  {
    id: 't3-i3',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'intermediate',
    greek: 'ο κανονισμός',
    english: 'the rule / regulation',
    exampleEl: 'Ένας αυστηρός κανονισμός απαγορεύει τα κινητά στην τάξη.',
    exampleEn: 'A strict rule bans mobile phones in class.',
  },
  {
    id: 't3-i4',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'intermediate',
    greek: 'ο βαθμός',
    english: 'the grade / mark',
    exampleEl: 'Πήρα πολύ καλό βαθμό στην έκθεση.',
    exampleEn: 'I got a very good mark in the essay.',
  },
  {
    id: 't3-a1',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'advanced',
    greek: 'η πίεση των εξετάσεων',
    english: 'exam pressure',
    exampleEl: 'Πολλοί μαθητές νιώθουν έντονη την πίεση των εξετάσεων.',
    exampleEn: 'Many students strongly feel exam pressure.',
  },
  {
    id: 't3-a2',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'advanced',
    greek: 'η επανάληψη',
    english: 'revision',
    exampleEl: 'Η συστηματική επανάληψη μειώνει το άγχος.',
    exampleEn: 'Systematic revision reduces anxiety.',
  },
  {
    id: 't3-a3',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'advanced',
    greek: 'οι εξωσχολικές δραστηριότητες',
    english: 'extracurricular activities',
    exampleEl: 'Συμμετέχω σε εξωσχολικές δραστηριότητες όπως το θέατρο και το σκάκι.',
    exampleEn: 'I take part in extracurricular activities like drama and chess.',
  },
  {
    id: 't3-a4',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'advanced',
    greek: 'η συνεργασία',
    english: 'cooperation / teamwork',
    exampleEl: 'Οι ομαδικές εργασίες ενθαρρύνουν τη συνεργασία.',
    exampleEn: 'Group projects encourage cooperation.',
  },
  {
    id: 't3-e1',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'extra',
    greek: 'η κριτική σκέψη',
    english: 'critical thinking',
    exampleEl: 'Το σύγχρονο σχολείο οφείλει να καλλιεργεί την κριτική σκέψη.',
    exampleEn: 'Modern schools ought to cultivate critical thinking.',
  },
  {
    id: 't3-e2',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'extra',
    greek: 'ο σχολικός εκφοβισμός',
    english: 'school bullying',
    exampleEl: 'Το σχολείο οργανώνει δράσεις κατά του σχολικού εκφοβισμού.',
    exampleEn: 'The school organises initiatives against school bullying.',
  },
  {
    id: 't3-e3',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'extra',
    greek: 'η ακαδημαϊκή επίδοση',
    english: 'academic performance',
    exampleEl: 'Ο επαρκής ύπνος συνδέεται άμεσα με την ακαδημαϊκή επίδοση.',
    exampleEn: 'Adequate sleep is directly linked to academic performance.',
  },
  {
    id: 't3-e4',
    themeId: 'theme-3',
    levelId: 'gcse-theme-3',
    difficulty: 'extra',
    greek: 'η ισότητα ευκαιριών',
    english: 'equality of opportunity',
    exampleEl: 'Η δημόσια εκπαίδευση προάγει την ισότητα ευκαιριών για όλους.',
    exampleEn: 'State education promotes equality of opportunity for all.',
  },

  // =========================================================================
  // THEME 4: Future Aspirations, Study & Work (Μελλοντικά Σχέδια, Σπουδές & Εργασία)
  // =========================================================================
  {
    id: 't4-b1',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'basic',
    greek: 'η δουλειά',
    english: 'the job / work',
    exampleEl: 'Θέλω να βρω μια ενδιαφέρουσα δουλειά στο μέλλον.',
    exampleEn: 'I want to find an interesting job in the future.',
  },
  {
    id: 't4-b2',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'basic',
    greek: 'το πανεπιστήμιο',
    english: 'the university',
    exampleEl: 'Ονειρεύομαι να σπουδάσω στο πανεπιστήμιο.',
    exampleEn: 'I dream of studying at university.',
  },
  {
    id: 't4-b3',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'basic',
    greek: 'το επάγγελμα',
    english: 'the profession / career',
    exampleEl: 'Το επάγγελμα του γιατρού απαιτεί αφοσίωση.',
    exampleEn: 'The profession of a doctor requires dedication.',
  },
  {
    id: 't4-b4',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'basic',
    greek: 'οι ξένες γλώσσες',
    english: 'foreign languages',
    exampleEl: 'Οι ξένες γλώσσες ανοίγουν πολλές πόρτες.',
    exampleEn: 'Foreign languages open many doors.',
  },
  {
    id: 't4-i1',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'intermediate',
    greek: 'η συνέντευξη',
    english: 'the interview',
    exampleEl: 'Αύριο έχω συνέντευξη για εργασία μερικής απασχόλησης.',
    exampleEn: 'Tomorrow I have an interview for a part-time job.',
  },
  {
    id: 't4-i2',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'intermediate',
    greek: 'ο μισθός',
    english: 'the salary / wage',
    exampleEl: 'Ο καλός μισθός είναι σημαντικός, αλλά όχι το μοναδικό κριτήριο.',
    exampleEn: 'A good salary is important, but not the only criterion.',
  },
  {
    id: 't4-i3',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'intermediate',
    greek: 'η εμπειρία',
    english: 'experience',
    exampleEl: 'Η πρακτική άσκηση προσφέρει πολύτιμη εμπειρία.',
    exampleEn: 'Work experience offers valuable experience.',
  },
  {
    id: 't4-i4',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'intermediate',
    greek: 'το βιογραφικό',
    english: 'CV / résumé',
    exampleEl: 'Έγραψα το βιογραφικό μου στα Αγγλικά και στα Ελληνικά.',
    exampleEn: 'I wrote my CV in English and in Greek.',
  },
  {
    id: 't4-a1',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'advanced',
    greek: 'η επαγγελματική αποκατάσταση',
    english: 'career prospects / employment',
    exampleEl: 'Οι ψηφιακές δεξιότητες διευκολύνουν την επαγγελματική αποκατάσταση.',
    exampleEn: 'Digital skills make career prospects easier.',
  },
  {
    id: 't4-a2',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'advanced',
    greek: 'η φιλοδοξία',
    english: 'ambition',
    exampleEl: 'Έχω τη φιλοδοξία να ιδρύσω τη δική μου επιχείρηση.',
    exampleEn: 'I have the ambition to found my own business.',
  },
  {
    id: 't4-a3',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'advanced',
    greek: 'η υποτροφία',
    english: 'scholarship',
    exampleEl: 'Κέρδισε υποτροφία για μεταπτυχιακές σπουδές στην Ευρώπη.',
    exampleEn: 'She won a scholarship for postgraduate studies in Europe.',
  },
  {
    id: 't4-a4',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'advanced',
    greek: 'η τηλεργασία',
    english: 'remote working',
    exampleEl: 'Η τηλεργασία προσφέρει μεγαλύτερη ευελιξία στους εργαζόμενους.',
    exampleEn: 'Remote working offers greater flexibility to workers.',
  },
  {
    id: 't4-e1',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'extra',
    greek: 'η αγορά εργασίας',
    english: 'the labour market',
    exampleEl: 'Η σύγχρονη αγορά εργασίας είναι ιδιαίτερα ανταγωνιστική.',
    exampleEn: 'The modern labour market is particularly competitive.',
  },
  {
    id: 't4-e2',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'extra',
    greek: 'η δια βίου μάθηση',
    english: 'lifelong learning',
    exampleEl: 'Η δια βίου μάθηση είναι απαραίτητη σε έναν κόσμο που αλλάζει διαρκώς.',
    exampleEn: 'Lifelong learning is essential in a constantly changing world.',
  },
  {
    id: 't4-e3',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'extra',
    greek: 'η επιχειρηματικότητα',
    english: 'entrepreneurship',
    exampleEl: 'Η νεανική επιχειρηματικότητα φέρνει καινοτόμες λύσεις.',
    exampleEn: 'Youth entrepreneurship brings innovative solutions.',
  },
  {
    id: 't4-e4',
    themeId: 'theme-4',
    levelId: 'gcse-theme-4',
    difficulty: 'extra',
    greek: 'η επαγγελματική εξουθένωση',
    english: 'burnout',
    exampleEl: 'Η ισορροπία ανάμεσα στη δουλειά και την προσωπική ζωή προλαμβάνει την επαγγελματική εξουθένωση.',
    exampleEn: 'Work-life balance prevents burnout.',
  },

  // =========================================================================
  // THEME 5: International & Global Dimension (Διεθνής & Παγκόσμια Διάσταση)
  // =========================================================================
  {
    id: 't5-b1',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'basic',
    greek: 'το περιβάλλον',
    english: 'the environment',
    exampleEl: 'Πρέπει όλοι να προστατεύουμε το περιβάλλον.',
    exampleEn: 'We must all protect the environment.',
  },
  {
    id: 't5-b2',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'basic',
    greek: 'η ανακύκλωση',
    english: 'recycling',
    exampleEl: 'Στο σπίτι μας κάνουμε ανακύκλωση χαρτιού και γυαλιού.',
    exampleEn: 'At home we recycle paper and glass.',
  },
  {
    id: 't5-b3',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'basic',
    greek: 'η ενέργεια',
    english: 'energy',
    exampleEl: 'Σβήνουμε τα φώτα για να εξοικονομούμε ενέργεια.',
    exampleEn: 'We turn off the lights to save energy.',
  },
  {
    id: 't5-b4',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'basic',
    greek: 'ο εθελοντής / η εθελόντρια',
    english: 'volunteer',
    exampleEl: 'Το Σάββατο δούλεψα ως εθελοντής στον καθαρισμό της παραλίας.',
    exampleEn: 'On Saturday I worked as a volunteer on the beach clean-up.',
  },
  {
    id: 't5-i1',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'intermediate',
    greek: 'η κλιματική αλλαγή',
    english: 'climate change',
    exampleEl: 'Η κλιματική αλλαγή προκαλεί πιο ζεστά καλοκαίρια στη Μεσόγειο.',
    exampleEn: 'Climate change causes hotter summers in the Mediterranean.',
  },
  {
    id: 't5-i2',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'intermediate',
    greek: 'η ρύπανση',
    english: 'pollution',
    exampleEl: 'Η ρύπανση των θαλασσών απειλεί τα θαλάσσια ζώα.',
    exampleEn: 'Sea pollution threatens marine animals.',
  },
  {
    id: 't5-i3',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'intermediate',
    greek: 'οι Ολυμπιακοί Αγώνες',
    english: 'the Olympic Games',
    exampleEl: 'Οι Ολυμπιακοί Αγώνες ενώνουν αθλητές από κάθε ήπειρο.',
    exampleEn: 'The Olympic Games unite athletes from every continent.',
  },
  {
    id: 't5-i4',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'intermediate',
    greek: 'η φιλανθρωπία',
    english: 'charity',
    exampleEl: 'Οργανώσαμε συναυλία για φιλανθρωπία.',
    exampleEn: 'We organised a concert for charity.',
  },
  {
    id: 't5-a1',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'advanced',
    greek: 'οι ανανεώσιμες πηγές ενέργειας',
    english: 'renewable energy sources',
    exampleEl: 'Η Ελλάδα επενδύει στις ανανεώσιμες πηγές ενέργειας, όπως ο ήλιος και ο άνεμος.',
    exampleEn: 'Greece is investing in renewable energy sources, such as sun and wind.',
  },
  {
    id: 't5-a2',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'advanced',
    greek: 'η περιβαλλοντική συνείδηση',
    english: 'environmental awareness',
    exampleEl: 'Η περιβαλλοντική συνείδηση ξεκινά από την παιδική ηλικία.',
    exampleEn: 'Environmental awareness starts from childhood.',
  },
  {
    id: 't5-a3',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'advanced',
    greek: 'η ανθρωπιστική βοήθεια',
    english: 'humanitarian aid',
    exampleEl: 'Πολλές χώρες έστειλαν ανθρωπιστική βοήθεια μετά τον σεισμό.',
    exampleEn: 'Many countries sent humanitarian aid after the earthquake.',
  },
  {
    id: 't5-a4',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'advanced',
    greek: 'τα ανθρώπινα δικαιώματα',
    english: 'human rights',
    exampleEl: 'Ο σεβασμός στα ανθρώπινα δικαιώματα είναι θεμέλιο της δημοκρατίας.',
    exampleEn: 'Respect for human rights is a foundation of democracy.',
  },
  {
    id: 't5-e1',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'extra',
    greek: 'η βιώσιμη ανάπτυξη',
    english: 'sustainable development',
    exampleEl: 'Η βιώσιμη ανάπτυξη ισορροπεί την οικονομική πρόοδο με την προστασία της φύσης.',
    exampleEn: 'Sustainable development balances economic progress with protecting nature.',
  },
  {
    id: 't5-e2',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'extra',
    greek: 'η παγκοσμιοποίηση',
    english: 'globalisation',
    exampleEl: 'Η παγκοσμιοποίηση φέρνει πολιτιστική ανταλλαγή αλλά και οικονομικές προκλήσεις.',
    exampleEn: 'Globalisation brings cultural exchange as well as economic challenges.',
  },
  {
    id: 't5-e3',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'extra',
    greek: 'το ανθρακικό αποτύπωμα',
    english: 'carbon footprint',
    exampleEl: 'Μειώνουμε το ανθρακικό μας αποτύπωμα επιλέγοντας τρένο αντί για αυτοκίνητο.',
    exampleEn: 'We reduce our carbon footprint by choosing the train instead of the car.',
  },
  {
    id: 't5-e4',
    themeId: 'theme-5',
    levelId: 'gcse-theme-5',
    difficulty: 'extra',
    greek: 'η διεθνής αλληλεγγύη',
    english: 'international solidarity',
    exampleEl: 'Σε παγκόσμιες κρίσεις η διεθνής αλληλεγγύη είναι καθοριστική.',
    exampleEn: 'In global crises international solidarity is decisive.',
  },
];

// =========================================================================
// PRONOUNS & VERBS (6 Pronouns × 10 Essential Edexcel Verbs × 3 Tenses)
// =========================================================================

export interface GcsePronoun {
  key: GcsePronounKey;
  greek: string;
  english: string;
}

export const GCSE_PRONOUNS: GcsePronoun[] = [
  { key: 'ego', greek: 'εγώ', english: 'I' },
  { key: 'esy', greek: 'εσύ', english: 'you (sg)' },
  { key: 'aftos', greek: 'αυτός / αυτή / αυτό', english: 'he/she/it' },
  { key: 'emeis', greek: 'εμείς', english: 'we' },
  { key: 'eseis', greek: 'εσείς', english: 'you (pl)' },
  { key: 'aftoi', greek: 'αυτοί / αυτές / αυτά', english: 'they' },
];

export interface GcseVerbTenseMeta {
  tense: GcseVerbTense;
  levelId: GcseVerbLevelId;
  titleEl: string;
  titleEn: string;
  subtitleEl: string;
  subtitleEn: string;
}

export const GCSE_VERB_TENSES: GcseVerbTenseMeta[] = [
  {
    tense: 'present',
    levelId: 'gcse-verbs-present',
    titleEl: 'Ενεστώτας',
    titleEn: 'Present Tense',
    subtitleEl: 'Καθημερινές συνήθειες & παρόν',
    subtitleEn: 'Daily habits & current actions',
  },
  {
    tense: 'past',
    levelId: 'gcse-verbs-past',
    titleEl: 'Αόριστος',
    titleEn: 'Simple Past Tense',
    subtitleEl: 'Ολοκληρωμένες πράξεις στο παρελθόν',
    subtitleEn: 'Completed past events & narratives',
  },
  {
    tense: 'future',
    levelId: 'gcse-verbs-future',
    titleEl: 'Μέλλοντας',
    titleEn: 'Future Tense',
    subtitleEl: 'Σχέδια & στόχοι με το «θα»',
    subtitleEn: 'Future plans & ambitions with «θα»',
  },
];

export interface GcseVerbEntry {
  id: string;
  greek: string;
  english: string;
  grammarTipEl: string;
  grammarTipEn: string;
  conjugations: Record<GcseVerbTense, Record<GcsePronounKey, string>>;
}

export const GCSE_VERBS: GcseVerbEntry[] = [
  {
    id: 'eimai',
    greek: 'είμαι',
    english: 'to be',
    grammarTipEl: 'Ανώμαλο ρήμα· στον παρελθόντα χρόνο χρησιμοποιούμε τον παρατατικό (ήμουν).',
    grammarTipEn: 'Irregular verb; uses imperfect forms (ήμουν) for the past tense.',
    conjugations: {
      present: {
        ego: 'είμαι',
        esy: 'είσαι',
        aftos: 'είναι',
        emeis: 'είμαστε',
        eseis: 'είστε',
        aftoi: 'είναι',
      },
      past: {
        ego: 'ήμουν',
        esy: 'ήσουν',
        aftos: 'ήταν',
        emeis: 'ήμασταν',
        eseis: 'ήσασταν',
        aftoi: 'ήταν',
      },
      future: {
        ego: 'θα είμαι',
        esy: 'θα είσαι',
        aftos: 'θα είναι',
        emeis: 'θα είμαστε',
        eseis: 'θα είστε',
        aftoi: 'θα είναι',
      },
    },
  },
  {
    id: 'echo',
    greek: 'έχω',
    english: 'to have',
    grammarTipEl: 'Στον παρελθόντα χρόνο αλλάζει το θέμα σε «είχ-» (είχα).',
    grammarTipEn: 'Stem shifts to «είχ-» in the past (είχα); «θα έχω» in the future.',
    conjugations: {
      present: {
        ego: 'έχω',
        esy: 'έχεις',
        aftos: 'έχει',
        emeis: 'έχουμε',
        eseis: 'έχετε',
        aftoi: 'έχουν',
      },
      past: {
        ego: 'είχα',
        esy: 'είχες',
        aftos: 'είχε',
        emeis: 'είχαμε',
        eseis: 'είχατε',
        aftoi: 'είχαν',
      },
      future: {
        ego: 'θα έχω',
        esy: 'θα έχεις',
        aftos: 'θα έχει',
        emeis: 'θα έχουμε',
        eseis: 'θα έχετε',
        aftoi: 'θα έχουν',
      },
    },
  },
  {
    id: 'kano',
    greek: 'κάνω',
    english: 'to do / make',
    grammarTipEl: 'Ο Αόριστος διατηρεί το θέμα «έκαν-» (έκανα, κάναμε).',
    grammarTipEn: 'Past stem takes augment «έ-» in singular & 3rd plural (έκανα, κάναμε).',
    conjugations: {
      present: {
        ego: 'κάνω',
        esy: 'κάνεις',
        aftos: 'κάνει',
        emeis: 'κάνουμε',
        eseis: 'κάνετε',
        aftoi: 'κάνουν',
      },
      past: {
        ego: 'έκανα',
        esy: 'έκανες',
        aftos: 'έκανε',
        emeis: 'κάναμε',
        eseis: 'κάνατε',
        aftoi: 'έκαναν',
      },
      future: {
        ego: 'θα κάνω',
        esy: 'θα κάνεις',
        aftos: 'θα κάνει',
        emeis: 'θα κάνουμε',
        eseis: 'θα κάνετε',
        aftoi: 'θα κάνουν',
      },
    },
  },
  {
    id: 'pao',
    greek: 'πάω',
    english: 'to go',
    grammarTipEl: 'Ανώμαλος Αόριστος «πήγα» (πήγαμε) και σύντομος Μέλλοντας «θα πάω».',
    grammarTipEn: 'Irregular past «πήγα» (went) and concise future «θα πάω» (will go).',
    conjugations: {
      present: {
        ego: 'πάω',
        esy: 'πας',
        aftos: 'πάει',
        emeis: 'πάμε',
        eseis: 'πάτε',
        aftoi: 'πάνε',
      },
      past: {
        ego: 'πήγα',
        esy: 'πήγες',
        aftos: 'πήγε',
        emeis: 'πήγαμε',
        eseis: 'πήγατε',
        aftoi: 'πήγαν',
      },
      future: {
        ego: 'θα πάω',
        esy: 'θα πας',
        aftos: 'θα πάει',
        emeis: 'θα πάμε',
        eseis: 'θα πάτε',
        aftoi: 'θα πάνε',
      },
    },
  },
  {
    id: 'paizo',
    greek: 'παίζω',
    english: 'to play',
    grammarTipEl: 'Το -ζω γίνεται -ξ- στον Αόριστο (έπαιξα) και στον Μέλλοντα (θα παίξω).',
    grammarTipEn: 'Stem ending -ζω changes to -ξ- in past (έπαιξα) and future (θα παίξω).',
    conjugations: {
      present: {
        ego: 'παίζω',
        esy: 'παίζεις',
        aftos: 'παίζει',
        emeis: 'παίζουμε',
        eseis: 'παίζετε',
        aftoi: 'παίζουν',
      },
      past: {
        ego: 'έπαιξα',
        esy: 'έπαιξες',
        aftos: 'έπαιξε',
        emeis: 'παίξαμε',
        eseis: 'παίξατε',
        aftoi: 'έπαιξαν',
      },
      future: {
        ego: 'θα παίξω',
        esy: 'θα παίξεις',
        aftos: 'θα παίξει',
        emeis: 'θα παίξουμε',
        eseis: 'θα παίξετε',
        aftoi: 'θα παίξουν',
      },
    },
  },
  {
    id: 'grafo',
    greek: 'γράφω',
    english: 'to write',
    grammarTipEl: 'Το -φω γίνεται -ψ- στον Αόριστο (έγραψα) και στον Μέλλοντα (θα γράψω).',
    grammarTipEn: 'Stem ending -φω changes to -ψ- in past (έγραψα) and future (θα γράψω).',
    conjugations: {
      present: {
        ego: 'γράφω',
        esy: 'γράφεις',
        aftos: 'γράφει',
        emeis: 'γράφουμε',
        eseis: 'γράφετε',
        aftoi: 'γράφουν',
      },
      past: {
        ego: 'έγραψα',
        esy: 'έγραψες',
        aftos: 'έγραψε',
        emeis: 'γράψαμε',
        eseis: 'γράψατε',
        aftoi: 'έγραψαν',
      },
      future: {
        ego: 'θα γράψω',
        esy: 'θα γράψεις',
        aftos: 'θα γράψει',
        emeis: 'θα γράψουμε',
        eseis: 'θα γράψετε',
        aftoi: 'θα γράψουν',
      },
    },
  },
  {
    id: 'diavazo',
    greek: 'διαβάζω',
    english: 'to read / study',
    grammarTipEl: 'Το -άζω γίνεται -ασ- στον Αόριστο (διάβασα) και στον Μέλλοντα (θα διαβάσω).',
    grammarTipEn: 'Stem -άζω shifts to -ασ- in past (διάβασα) and future (θα διαβάσω).',
    conjugations: {
      present: {
        ego: 'διαβάζω',
        esy: 'διαβάζεις',
        aftos: 'διαβάζει',
        emeis: 'διαβάζουμε',
        eseis: 'διαβάζετε',
        aftoi: 'διαβάζουν',
      },
      past: {
        ego: 'διάβασα',
        esy: 'διάβασες',
        aftos: 'διάβασε',
        emeis: 'διαβάσαμε',
        eseis: 'διαβάσατε',
        aftoi: 'διάβασαν',
      },
      future: {
        ego: 'θα διαβάσω',
        esy: 'θα διαβάσεις',
        aftos: 'θα διαβάσει',
        emeis: 'θα διαβάσουμε',
        eseis: 'θα διαβάσετε',
        aftoi: 'θα διαβάσουν',
      },
    },
  },
  {
    id: 'meno',
    greek: 'μένω',
    english: 'to live / stay',
    grammarTipEl: 'Στον Αόριστο και Μέλλοντα το -εν- γίνεται -ειν- (έμεινα, θα μείνω).',
    grammarTipEn: 'Stem vowel shifts -εν- → -ειν- in past (έμεινα) and future (θα μείνω).',
    conjugations: {
      present: {
        ego: 'μένω',
        esy: 'μένεις',
        aftos: 'μένει',
        emeis: 'μένουμε',
        eseis: 'μένετε',
        aftoi: 'μένουν',
      },
      past: {
        ego: 'έμεινα',
        esy: 'έμεινες',
        aftos: 'έμεινε',
        emeis: 'μείναμε',
        eseis: 'μείνατε',
        aftoi: 'έμειναν',
      },
      future: {
        ego: 'θα μείνω',
        esy: 'θα μείνεις',
        aftos: 'θα μείνει',
        emeis: 'θα μείνουμε',
        eseis: 'θα μείνετε',
        aftoi: 'θα μείνουν',
      },
    },
  },
  {
    id: 'thelo',
    greek: 'θέλω',
    english: 'to want',
    grammarTipEl: 'Στον παρελθόντα χρόνο παίρνει αύξηση «ή-» (ήθελα, θέλαμε).',
    grammarTipEn: 'Takes past augment «ή-» when stressed (ήθελα), dropped in 1st/2nd pl (θέλαμε).',
    conjugations: {
      present: {
        ego: 'θέλω',
        esy: 'θέλεις',
        aftos: 'θέλει',
        emeis: 'θέλουμε',
        eseis: 'θέλετε',
        aftoi: 'θέλουν',
      },
      past: {
        ego: 'ήθελα',
        esy: 'ήθελες',
        aftos: 'ήθελε',
        emeis: 'θέλαμε',
        eseis: 'θέλατε',
        aftoi: 'ήθελαν',
      },
      future: {
        ego: 'θα θέλω',
        esy: 'θα θέλεις',
        aftos: 'θα θέλει',
        emeis: 'θα θέλουμε',
        eseis: 'θα θέλετε',
        aftoi: 'θα θέλουν',
      },
    },
  },
  {
    id: 'mporo',
    greek: 'μπορώ',
    english: 'to be able to / can',
    grammarTipEl: 'Συνηρημένο ρήμα (-ώ, -είς, -εί)· Αόριστος «μπόρεσα», Μέλλοντας «θα μπορέσω».',
    grammarTipEn: 'Contracted -ώ verb (-ώ, -είς, -εί); past «μπόρεσα», future «θα μπορέσω».',
    conjugations: {
      present: {
        ego: 'μπορώ',
        esy: 'μπορείς',
        aftos: 'μπορεί',
        emeis: 'μπορούμε',
        eseis: 'μπορείτε',
        aftoi: 'μπορούν',
      },
      past: {
        ego: 'μπόρεσα',
        esy: 'μπόρεσες',
        aftos: 'μπόρεσε',
        emeis: 'μπορέσαμε',
        eseis: 'μπορέσατε',
        aftoi: 'μπόρεσαν',
      },
      future: {
        ego: 'θα μπορέσω',
        esy: 'θα μπορέσεις',
        aftos: 'θα μπορέσει',
        emeis: 'θα μπορέσουμε',
        eseis: 'θα μπορέσετε',
        aftoi: 'θα μπορέσουν',
      },
    },
  },
];

// =========================================================================
// EXAM READING & TRANSLATION TASKS (Edexcel Paper 3/4 — Foundation & Higher)
// =========================================================================

export type ReadingVerdict = 'true' | 'false' | 'not_mentioned';

export interface GcseReadingStatement {
  id: string;
  statementEn: string;
  statementEl: string;
  answer: ReadingVerdict;
  explanationEn: string;
  explanationEl: string;
}

export interface GcseReadingPassage {
  id: string;
  themeId: GcseThemeId;
  titleEn: string;
  titleEl: string;
  passageEl: string;
  statements: GcseReadingStatement[];
}

export interface GcseTranslationTask {
  id: string;
  themeId: GcseThemeId;
  englishPrompt: string;
  expectedGreek: string;
  correctTokens: string[];
  distractorTokens: string[];
  grammarHintEn: string;
  grammarHintEl: string;
}

export interface GcseExamLevelPack {
  levelId: GcseExamLevelId;
  tierLabelEn: string;
  tierLabelEl: string;
  gradeBand: string;
  paperRef: string;
  readingPassages: GcseReadingPassage[];
  translationTasks: GcseTranslationTask[];
}

export const GCSE_EXAM_TASKS: Record<GcseExamLevelId, GcseExamLevelPack> = {
  'gcse-exam-foundation': {
    levelId: 'gcse-exam-foundation',
    tierLabelEn: 'Foundation Tier Exam Practice',
    tierLabelEl: 'Εξάσκηση Εξετάσεων (Foundation)',
    gradeBand: 'Grades 1–5',
    paperRef: 'Edexcel 1GK0 • Paper 3F & 4F',
    readingPassages: [
      {
        id: 'f-read-1',
        themeId: 'theme-1',
        titleEn: 'Nikos’s Weekend',
        titleEl: 'Το Σαββατοκύριακο του Νίκου',
        passageEl:
          'Το Σάββατο το πρωί πηγαίνω πάντα στο ελληνικό σχολείο με την αδερφή μου, την Ελένη. Μετά το μάθημα παίζω ποδόσφαιρο με τους φίλους μου στο πάρκο. Την Κυριακή τρώμε όλη η οικογένεια στο σπίτι της γιαγιάς.',
        statements: [
          {
            id: 'f-read-1-s1',
            statementEn: 'Nikos goes to Greek school with his sister on Saturday mornings.',
            statementEl: 'Ο Νίκος πηγαίνει στο ελληνικό σχολείο με την αδερφή του το Σάββατο το πρωί.',
            answer: 'true',
            explanationEn: 'The text states: «Το Σάββατο το πρωί πηγαίνω πάντα στο ελληνικό σχολείο με την αδερφή μου».',
            explanationEl: 'Το κείμενο αναφέρει ξεκάθαρα ότι πηγαίνει με την αδερφή του το Σάββατο το πρωί.',
          },
          {
            id: 'f-read-1-s2',
            statementEn: 'Nikos’s grandmother cooks moussaka every Sunday.',
            statementEl: 'Η γιαγιά του Νίκου μαγειρεύει μουσακά κάθε Κυριακή.',
            answer: 'not_mentioned',
            explanationEn: 'We know the family eats at his grandmother’s house, but the specific dish is not mentioned.',
            explanationEl: 'Αναφέρεται ότι τρώνε στης γιαγιάς, αλλά δεν αναφέρεται τι φαγητό μαγειρεύει.',
          },
        ],
      },
      {
        id: 'f-read-2',
        themeId: 'theme-2',
        titleEn: 'Summer Holiday in Crete',
        titleEl: 'Καλοκαιρινές διακοπές στην Κρήτη',
        passageEl:
          'Πέρυσι τον Αύγουστο πήγαμε διακοπές στα Χανιά για μία εβδομάδα. Μείναμε σε ένα μικρό ξενοδοχείο κοντά στην παραλία. Ο καιρός ήταν ηλιόλουστος κάθε μέρα, αλλά το ταξίδι με το αεροπλάνο είχε καθυστέρηση.',
        statements: [
          {
            id: 'f-read-2-s1',
            statementEn: 'They stayed in Chania for two weeks.',
            statementEl: 'Έμειναν στα Χανιά για δύο εβδομάδες.',
            answer: 'false',
            explanationEn: 'The text says «για μία εβδομάδα» (for one week), not two.',
            explanationEl: 'Το κείμενο λέει «για μία εβδομάδα», όχι δύο.',
          },
          {
            id: 'f-read-2-s2',
            statementEn: 'Their flight was delayed.',
            statementEl: 'Η πτήση τους είχε καθυστέρηση.',
            answer: 'true',
            explanationEn: 'The final clause says «το ταξίδι με το αεροπλάνο είχε καθυστέρηση».',
            explanationEl: 'Η τελευταία πρόταση αναφέρει ότι το ταξίδι με το αεροπλάνο είχε καθυστέρηση.',
          },
        ],
      },
      {
        id: 'f-read-3',
        themeId: 'theme-3',
        titleEn: 'At School',
        titleEl: 'Στο σχολείο',
        passageEl:
          'Το σχολείο μου είναι μεγάλο και έχει σύγχρονη βιβλιοθήκη. Μου αρέσουν τα Μαθηματικά και η Γεωγραφία, αλλά βρίσκω τη Χημεία δύσκολη. Πρέπει να φοράμε στολή κάθε μέρα εκτός από την Παρασκευή.',
        statements: [
          {
            id: 'f-read-3-s1',
            statementEn: 'Students must wear uniform on Fridays as well.',
            statementEl: 'Οι μαθητές πρέπει να φορούν στολή και την Παρασκευή.',
            answer: 'false',
            explanationEn: '«εκτός από την Παρασκευή» means “except on Friday”.',
            explanationEl: 'Το «εκτός από την Παρασκευή» σημαίνει ότι την Παρασκευή δεν φορούν στολή.',
          },
          {
            id: 'f-read-3-s2',
            statementEn: 'The writer wants to study Geography at university.',
            statementEl: 'Ο συγγραφέας θέλει να σπουδάσει Γεωγραφία στο πανεπιστήμιο.',
            answer: 'not_mentioned',
            explanationEn: 'The writer likes Geography, but university plans are not mentioned.',
            explanationEl: 'Αναφέρει ότι του αρέσει η Γεωγραφία, αλλά δεν αναφέρονται σχέδια για πανεπιστήμιο.',
          },
        ],
      },
    ],
    translationTasks: [
      {
        id: 'f-trans-1',
        themeId: 'theme-1',
        englishPrompt: 'I live in a quiet neighbourhood.',
        expectedGreek: 'Μένω σε μια ήσυχη γειτονιά.',
        correctTokens: ['Μένω', 'σε', 'μια', 'ήσυχη', 'γειτονιά.'],
        distractorTokens: ['Έμεινα', 'ένα', 'ήσυχος'],
        grammarHintEn: 'Use Present tense «Μένω» and feminine agreement «μια ήσυχη γειτονιά».',
        grammarHintEl: 'Χρησιμοποιούμε Ενεστώτα «Μένω» και θηλυκό γένος «μια ήσυχη γειτονιά».',
      },
      {
        id: 'f-trans-2',
        themeId: 'theme-2',
        englishPrompt: 'Yesterday we went to the beach.',
        expectedGreek: 'Χθες πήγαμε στην παραλία.',
        correctTokens: ['Χθες', 'πήγαμε', 'στην', 'παραλία.'],
        distractorTokens: ['πάμε', 'θα πάμε', 'στον'],
        grammarHintEn: '«Χθες» triggers Aorist past «πήγαμε»; «η παραλία» takes feminine «στην».',
        grammarHintEl: 'Το «Χθες» ζητά Αόριστο «πήγαμε» και η «παραλία» παίρνει «στην».',
      },
      {
        id: 'f-trans-3',
        themeId: 'theme-5',
        englishPrompt: 'We will protect the environment.',
        expectedGreek: 'Θα προστατεύσουμε το περιβάλλον.',
        correctTokens: ['Θα', 'προστατεύσουμε', 'το', 'περιβάλλον.'],
        distractorTokens: ['προστατεύουμε', 'την', 'οι'],
        grammarHintEn: 'Future tense uses «Θα» + simple future stem; «το περιβάλλον» is neuter.',
        grammarHintEl: 'Ο Μέλλοντας σχηματίζεται με «Θα» και το «περιβάλλον» είναι ουδέτερο («το»).',
      },
    ],
  },

  'gcse-exam-higher': {
    levelId: 'gcse-exam-higher',
    tierLabelEn: 'Higher Tier Exam Practice',
    tierLabelEl: 'Εξάσκηση Εξετάσεων (Higher)',
    gradeBand: 'Grades 6–9',
    paperRef: 'Edexcel 1GK0 • Paper 3H & 4H',
    readingPassages: [
      {
        id: 'h-read-1',
        themeId: 'theme-4',
        titleEn: 'Youth Ambitions & Remote Work',
        titleEl: 'Φιλοδοξίες των νέων και τηλεργασία',
        passageEl:
          'Όλο και περισσότεροι απόφοιτοι πανεπιστημίου αναζητούν θέσεις που προσφέρουν τηλεργασία, ώστε να διατηρούν ισορροπία ανάμεσα στην καριέρα και την προσωπική τους ζωή. Ωστόσο, ορισμένοι εργοδότες υποστηρίζουν ότι η καθημερινή παρουσία στο γραφείο ενισχύει τη συνεργασία και τη δημιουργικότητα.',
        statements: [
          {
            id: 'h-read-1-s1',
            statementEn: 'Some employers believe working in the office improves teamwork.',
            statementEl: 'Ορισμένοι εργοδότες πιστεύουν ότι η παρουσία στο γραφείο ενισχύει τη συνεργασία.',
            answer: 'true',
            explanationEn: '«ορισμένοι εργοδότες υποστηρίζουν ότι η καθημερινή παρουσία στο γραφείο ενισχύει τη συνεργασία».',
            explanationEl: 'Το κείμενο επιβεβαιώνει ότι ορισμένοι εργοδότες θεωρούν πως το γραφείο ενισχύει τη συνεργασία.',
          },
          {
            id: 'h-read-1-s2',
            statementEn: 'Remote workers always earn higher salaries than office workers.',
            statementEl: 'Όσοι κάνουν τηλεργασία κερδίζουν πάντα υψηλότερους μισθούς.',
            answer: 'not_mentioned',
            explanationEn: 'Salaries are never mentioned in the passage—only work-life balance and teamwork.',
            explanationEl: 'Δεν γίνεται καμία αναφορά σε μισθούς στο κείμενο.',
          },
        ],
      },
      {
        id: 'h-read-2',
        themeId: 'theme-5',
        titleEn: 'Sustainable Tourism in the Aegean',
        titleEl: 'Βιώσιμος τουρισμός στο Αιγαίο',
        passageEl:
          'Ενώ ο τουρισμός αποτελεί βασικό πυλώνα της ελληνικής οικονομίας, ο υπερτουρισμός σε δημοφιλή νησιά επιβαρύνει τους υδάτινους πόρους και αυξάνει τα απορρίμματα. Πολλές τοπικές κοινότητες προωθούν πλέον τον βιώσιμο τουρισμό εκτός υψηλής περιόδου.',
        statements: [
          {
            id: 'h-read-2-s1',
            statementEn: 'Overtourism has no impact on water supplies on popular islands.',
            statementEl: 'Ο υπερτουρισμός δεν επηρεάζει τους υδάτινους πόρους των νησιών.',
            answer: 'false',
            explanationEn: 'The text states «επιβαρύνει τους υδάτινους πόρους» (puts strain on water resources).',
            explanationEl: 'Το κείμενο αναφέρει το αντίθετο: «επιβαρύνει τους υδάτινους πόρους».',
          },
          {
            id: 'h-read-2-s2',
            statementEn: 'Local communities are encouraging off-peak sustainable tourism.',
            statementEl: 'Τοπικές κοινότητες προωθούν τον βιώσιμο τουρισμό εκτός υψηλής περιόδου.',
            answer: 'true',
            explanationEn: '«προωθούν πλέον τον βιώσιμο τουρισμό εκτός υψηλής περιόδου» matches directly.',
            explanationEl: 'Αναφέρεται ακριβώς στην τελευταία πρόταση του κειμένου.',
          },
        ],
      },
      {
        id: 'h-read-3',
        themeId: 'theme-3',
        titleEn: 'Exam Stress & Digital Balance',
        titleEl: 'Άγχος εξετάσεων και ψηφιακή ισορροπία',
        passageEl:
          'Σύμφωνα με πρόσφατη έρευνα, οι μαθητές που οργανώνουν έγκαιρα την επανάληψή τους και περιορίζουν τη χρήση κινητού το βράδυ πετυχαίνουν καλύτερη ακαδημαϊκή επίδοση και αναφέρουν χαμηλότερο άγχος πριν τις εξετάσεις.',
        statements: [
          {
            id: 'h-read-3-s1',
            statementEn: 'Limiting phone use at night is linked to better academic performance.',
            statementEl: 'Ο περιορισμός του κινητού το βράδυ συνδέεται με καλύτερη ακαδημαϊκή επίδοση.',
            answer: 'true',
            explanationEn: 'The survey links early revision and lower evening phone use with higher performance.',
            explanationEl: 'Η έρευνα συνδέει τον περιορισμό του κινητού το βράδυ με καλύτερη επίδοση.',
          },
          {
            id: 'h-read-3-s2',
            statementEn: 'The survey was conducted exclusively in Athens.',
            statementEl: 'Η έρευνα διεξήχθη αποκλειστικά στην Αθήνα.',
            answer: 'not_mentioned',
            explanationEn: 'The passage only mentions «πρόσφατη έρευνα» (a recent survey) with no location given.',
            explanationEl: 'Το κείμενο δεν αναφέρει πού διεξήχθη η έρευνα.',
          },
        ],
      },
    ],
    translationTasks: [
      {
        id: 'h-trans-1',
        themeId: 'theme-4',
        englishPrompt: 'Although the exams were demanding, we managed to succeed.',
        expectedGreek: 'Αν και οι εξετάσεις ήταν απαιτητικές, μπορέσαμε να πετύχουμε.',
        correctTokens: ['Αν και', 'οι εξετάσεις', 'ήταν', 'απαιτητικές,', 'μπορέσαμε', 'να πετύχουμε.'],
        distractorTokens: ['είναι', 'μπορούμε', 'απαιτητικά,'],
        grammarHintEn: 'Use concession «Αν και», plural feminine «απαιτητικές», and Aorist «μπορέσαμε».',
        grammarHintEl: 'Χρησιμοποιούμε «Αν και», θηλυκό πληθυντικό «απαιτητικές» και Αόριστο «μπορέσαμε».',
      },
      {
        id: 'h-trans-2',
        themeId: 'theme-5',
        englishPrompt: 'If we recycle more, we will reduce pollution.',
        expectedGreek: 'Αν ανακυκλώνουμε περισσότερο, θα μειώσουμε τη ρύπανση.',
        correctTokens: ['Αν', 'ανακυκλώνουμε', 'περισσότερο,', 'θα μειώσουμε', 'τη', 'ρύπανση.'],
        distractorTokens: ['μειώσαμε', 'το', 'λιγότερο,'],
        grammarHintEn: 'Type-1 conditional: «Αν» + Present («ανακυκλώνουμε»), main clause Future («θα μειώσουμε»).',
        grammarHintEl: 'Υποθετικός λόγος: «Αν» + Ενεστώτας («ανακυκλώνουμε»), απόδοση με Μέλλοντα («θα μειώσουμε»).',
      },
      {
        id: 'h-trans-3',
        themeId: 'theme-1',
        englishPrompt: 'Learning Greek strengthens our cultural identity.',
        expectedGreek: 'Η εκμάθηση των Ελληνικών ενισχύει την πολιτισμική μας ταυτότητα.',
        correctTokens: ['Η εκμάθηση', 'των Ελληνικών', 'ενισχύει', 'την', 'πολιτισμική μας', 'ταυτότητα.'],
        distractorTokens: ['ενίσχυσε', 'το', 'πολιτισμικό μας'],
        grammarHintEn: 'Present tense «ενισχύει» + feminine accusative «την πολιτισμική μας ταυτότητα».',
        grammarHintEl: 'Ενεστώτας «ενισχύει» με αιτιατική θηλυκού «την πολιτισμική μας ταυτότητα».',
      },
    ],
  },
};

export const GCSE_ALL_LEVEL_IDS: GcseLevelId[] = [
  'gcse-theme-1',
  'gcse-theme-2',
  'gcse-theme-3',
  'gcse-theme-4',
  'gcse-theme-5',
  'gcse-verbs-present',
  'gcse-verbs-past',
  'gcse-verbs-future',
  'gcse-exam-foundation',
  'gcse-exam-higher',
];

export function getGcseThemeByLevelId(levelId: string): GcseTheme | undefined {
  return GCSE_THEMES.find((t) => t.levelId === levelId);
}

export function getGcseVocabForTheme(
  levelId: GcseThemeLevelId,
  difficulty?: GcseDifficulty | 'all',
): GcseVocabItem[] {
  return GCSE_VOCABULARY.filter(
    (item) =>
      item.levelId === levelId &&
      (!difficulty || difficulty === 'all' || item.difficulty === difficulty),
  );
}

export function getGcseVerbTenseByLevelId(levelId: string): GcseVerbTenseMeta | undefined {
  return GCSE_VERB_TENSES.find((t) => t.levelId === levelId);
}

export function getGcseExamPackByLevelId(levelId: string): GcseExamLevelPack | undefined {
  if (levelId === 'gcse-exam-foundation' || levelId === 'gcse-exam-higher') {
    return GCSE_EXAM_TASKS[levelId];
  }
  return undefined;
}

export function estimateGcseBand(accuracyPct: number, isHigher = false): {
  gradeLabel: string;
  feedbackEl: string;
  feedbackEn: string;
} {
  if (accuracyPct >= 90) {
    return {
      gradeLabel: isHigher ? 'Grade 8–9' : 'Grade 5 / 8–9',
      feedbackEl: 'Εξαιρετική επίδοση! Επίπεδο Άριστα.',
      feedbackEn: 'Outstanding accuracy — top-band GCSE command.',
    };
  }
  if (accuracyPct >= 75) {
    return {
      gradeLabel: isHigher ? 'Grade 6–7' : 'Grade 4–5',
      feedbackEl: 'Πολύ καλή δουλειά! Σταθερή γνώση της ύλης.',
      feedbackEn: 'Strong command — solid Upper Foundation / Higher level.',
    };
  }
  if (accuracyPct >= 55) {
    return {
      gradeLabel: 'Grade 4–5',
      feedbackEl: 'Καλή προσπάθεια! Λίγη επανάληψη θα ανεβάσει τον βαθμό σου.',
      feedbackEn: 'Solid progress — a quick review will push you into the top bands.',
    };
  }
  return {
    gradeLabel: 'Grade 2–3',
    feedbackEl: 'Συνέχισε την εξάσκηση με τις κάρτες μελέτης!',
    feedbackEn: 'Keep practising with the study flashcards and reference table!',
  };
}

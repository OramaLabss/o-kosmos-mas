import type { GcseDifficulty, GcseDifficultyMeta, GcseTheme } from './types';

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

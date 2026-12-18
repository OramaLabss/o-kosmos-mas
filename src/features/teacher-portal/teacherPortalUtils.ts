import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
} from '../../core/levelRelease';
import type { CurriculumLevel, HomeworkCategory, LaurelSkill } from '../../core/types';

export type TeacherTab =
  | 'releases'
  | 'class'
  | 'quests'
  | 'story'
  | 'codes'
  | 'staff'
  | 'curriculum';

export type TermFilter = 1 | 2 | 3 | 'all';

export interface QrFlyerTarget {
  inviteCode: string;
  inviteUrl: string;
  childHintName?: string | null;
}

export const VALID_TABS: TeacherTab[] = [
  'releases',
  'class',
  'quests',
  'story',
  'codes',
  'staff',
  'curriculum',
];

export const MINI_GAME_QUEST_OPTIONS: {
  id: string;
  titleEl: string;
  titleEn: string;
}[] = [
  { id: 'listen_match', titleEl: 'Ακούω & Βρίσκω', titleEn: 'Listen & Match' },
  { id: 'letter_builder', titleEl: 'Φτιάξε τη Λέξη', titleEn: 'Letter Builder' },
  { id: 'agora_memory', titleEl: 'Μνήμη της Αγοράς', titleEn: 'Agora Memory' },
];

export const RELEASE_CATEGORIES: {
  id: HomeworkCategory;
  labelEl: string;
  labelEn: string;
  count: number;
}[] = [
  { id: 'alphabet', labelEl: 'Αλφάβητο', labelEn: 'Alphabet', count: ALPHABET_LEVELS.length },
  { id: 'odyssey', labelEl: 'Οδύσσεια', labelEn: 'Odyssey', count: CURRICULUM_LEVELS.length },
  { id: 'words', labelEl: 'Λέξεις', labelEn: 'Words', count: WORDS_LEVELS.length },
  { id: 'spelling', labelEl: 'Ορθογραφία', labelEn: 'Spelling', count: SPELLING_LEVELS.length },
  {
    id: 'middle_school',
    labelEl: 'Δ–ΣΤ Δημοτικού',
    labelEn: 'Middle School Y3–6',
    count: MIDDLE_SCHOOL_LEVELS.length,
  },
  { id: 'gcse', labelEl: 'GCSE', labelEn: 'Edexcel Greek', count: GCSE_LEVELS.length },
];

export const COUNTRY_OPTIONS: { code: string; label: string }[] = [
  { code: 'GB', label: 'GB — United Kingdom' },
  { code: 'GR', label: 'GR — Greece (Ελλάδα)' },
  { code: 'CY', label: 'CY — Cyprus (Κύπρος)' },
  { code: 'DE', label: 'DE — Germany' },
  { code: 'US', label: 'US — United States' },
  { code: 'AU', label: 'AU — Australia' },
  { code: 'FR', label: 'FR — France' },
  { code: 'Other', label: 'Other' },
];

export const LAUREL_SKILLS: { id: LaurelSkill; description: string }[] = [
  { id: 'Perseverance', description: 'Kept trying on tricky puzzles' },
  { id: 'Curiosity', description: 'Asked thoughtful questions' },
  { id: 'Kindness', description: 'Helped a classmate kindly' },
  { id: 'Teamwork', description: 'Collaborated warmly in group play' },
];

export const TERM_VOCABULARY: {
  term: 1 | 2 | 3;
  title: string;
  titleEl: string;
  wordIds: GreekAudioId[];
}[] = [
  {
    term: 1,
    title: 'Term 1: Foundations & Aegean Harbor',
    titleEl: 'Α΄ Τρίμηνο • Βασικές Λέξεις',
    wordIds: ['word_elia', 'word_delfini', 'word_thalassa', 'word_karavi'],
  },
  {
    term: 2,
    title: 'Term 2: Patterns, Shapes & Mythic Friends',
    titleEl: 'Β΄ Τρίμηνο • Μοτίβα & Μύθοι',
    wordIds: ['word_amforeas', 'word_koukouvagia', 'word_pigasos', 'word_stefani'],
  },
  {
    term: 3,
    title: 'Term 3: Olympus Measures & Odyssey Stories',
    titleEl: 'Γ΄ Τρίμηνο • Ολυμπιακές Ιστορίες',
    wordIds: ['word_ilios', 'word_feggari', 'word_asteri', 'word_spiti'],
  },
];

const ALLOWED_SCHOOL_LOGO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SCHOOL_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateSchoolLogoFile(file: File): string | null {
  if (!ALLOWED_SCHOOL_LOGO_TYPES.has(file.type)) {
    return 'Please choose a PNG, JPG, or WebP image.';
  }
  if (file.size > MAX_SCHOOL_LOGO_BYTES) {
    return 'School logo must be 2 MB or smaller.';
  }
  return null;
}

export function getIsoDateOffset(daysFromToday = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function toDateInputValue(
  iso: string | null | undefined,
  fallbackOffsetDays?: number,
): string {
  if (iso) {
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${d.getFullYear()}-${mm}-${dd}`;
    }
  }
  return fallbackOffsetDays !== undefined ? getIsoDateOffset(fallbackOffsetDays) : '';
}

export function dateInputToReleaseIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date().toISOString();
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

export function dateInputToDueIso(dateStr: string): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 0).toISOString();
}

export function getLevelShortBadge(level: CurriculumLevel): string {
  if (level.category === 'alphabet') {
    return level.skillTopicEl.split('•')[1]?.trim() ?? String(level.levelIndex - 100);
  }
  if (level.category === 'words') {
    return `W${level.levelIndex - 200}`;
  }
  if (level.category === 'spelling') {
    return `S${level.levelIndex - 300}`;
  }
  if (level.category === 'middle_school') {
    return `M${level.levelIndex - 400}`;
  }
  if (level.category === 'gcse') {
    return `G${level.levelIndex - 500}`;
  }
  return String(level.levelIndex);
}

export function formatScheduledBadgeDate(iso: string | null | undefined): string {
  if (!iso) return 'Upcoming';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Upcoming';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function formatExpiryLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function buildInviteUrl(code: string): string {
  return typeof window !== 'undefined'
    ? `${window.location.origin}/invite/${code}`
    : `/invite/${code}`;
}

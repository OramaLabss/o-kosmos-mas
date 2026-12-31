import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type { CurriculumLevel, GreekWearable, MythicCompanion } from '../../core/types';

export type ParentTab = 'overview' | 'story' | 'children' | 'school' | 'bedtime';

export const VALID_TABS: ParentTab[] = ['overview', 'story', 'children', 'school', 'bedtime'];

export const WEARABLE_OPTIONS: {
  id: GreekWearable;
  label: string;
  labelEl: string;
  emoji: string;
}[] = [
  { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
  { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  { id: 'sun_crown', label: 'Helios Crown', labelEl: 'Στέμμα Ήλιου', emoji: '☀️' },
  { id: 'aegean_cap', label: 'Aegean Sailor', labelEl: 'Ναύτης Αιγαίου', emoji: '⛵' },
];

export const WEARABLE_EL: Record<GreekWearable, string> = {
  laurel_wreath: 'Δάφνινο Στεφάνι',
  hermes_cap: 'Καπέλο Ερμή',
  sun_crown: 'Στέμμα Ήλιου',
  aegean_cap: 'Ναύτης Αιγαίου',
};

export const COMPANION_OPTIONS: {
  id: MythicCompanion;
  label: string;
  labelEl: string;
  emoji: string;
}[] = [
  { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
  { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  { id: 'aegean_dolphin', label: 'Aegean Dolphin', labelEl: 'Δελφίνι', emoji: '🐬' },
  { id: 'golden_griffin', label: 'Golden Owl', labelEl: 'Κουκουβάγια', emoji: '🦅' },
];

export const DAILY_LIMIT_PRESETS = [15, 30, 45, 60, 90];
export const BEDTIME_PRESETS = ['19:00', '19:30', '20:00', '20:30'];

export function getChildCurrentLevel(completedLevelIds: string[]): CurriculumLevel {
  const safeCompleted = Array.isArray(completedLevelIds) ? completedLevelIds : [];
  return (
    CURRICULUM_LEVELS.find((lvl) => !safeCompleted.includes(lvl.id)) ??
    CURRICULUM_LEVELS[CURRICULUM_LEVELS.length - 1]
  );
}

export function formatTime12h(time24: string): string {
  if (typeof time24 !== 'string') return '';
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

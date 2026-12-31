// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CurriculumLevel } from '../../core/types';

vi.mock('../../../core/levelRelease', () => ({
  ALPHABET_LEVELS: [{ id: 'a1' }, { id: 'a2' }],
  CURRICULUM_LEVELS: [{ id: 'o1' }],
  GCSE_LEVELS: [{ id: 'g1' }],
  MIDDLE_SCHOOL_LEVELS: [{ id: 'm1' }],
  SPELLING_LEVELS: [{ id: 's1' }],
  WORDS_LEVELS: [{ id: 'w1' }],
}));

import {
  COUNTRY_OPTIONS,
  LAUREL_SKILLS,
  MINI_GAME_QUEST_OPTIONS,
  RELEASE_CATEGORIES,
  TERM_VOCABULARY,
  VALID_TABS,
  buildInviteUrl,
  copyTextToClipboard,
  dateInputToDueIso,
  dateInputToReleaseIso,
  formatExpiryLabel,
  formatScheduledBadgeDate,
  getIsoDateOffset,
  getLevelShortBadge,
  toDateInputValue,
  validateSchoolLogoFile,
} from '../teacherPortalUtils';

function makeLevel(overrides: Partial<CurriculumLevel> = {}): CurriculumLevel {
  return {
    id: 'lvl-1',
    levelIndex: 3,
    termNumber: 1,
    title: 'Harbor',
    titleEl: 'Λιμάνι',
    skillTopic: 'Shapes',
    skillTopicEl: 'Σχήματα',
    islandName: 'Aegean',
    category: 'odyssey',
    ...overrides,
  };
}

describe('teacherPortalUtils', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('exports stable portal configuration constants', () => {
    expect(VALID_TABS).toEqual([
      'releases',
      'class',
      'quests',
      'story',
      'codes',
      'staff',
      'curriculum',
    ]);
    expect(MINI_GAME_QUEST_OPTIONS.map((o) => o.id)).toEqual([
      'listen_match',
      'letter_builder',
      'agora_memory',
    ]);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'alphabet')?.count).toBe(2);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'odyssey')?.count).toBe(1);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'words')?.count).toBe(1);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'spelling')?.count).toBe(1);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'middle_school')?.count).toBe(1);
    expect(RELEASE_CATEGORIES.find((c) => c.id === 'gcse')?.count).toBe(1);
    expect(COUNTRY_OPTIONS.some((c) => c.code === 'GB')).toBe(true);
    expect(LAUREL_SKILLS.map((s) => s.id)).toEqual([
      'Perseverance',
      'Curiosity',
      'Kindness',
      'Teamwork',
    ]);
    expect(TERM_VOCABULARY).toHaveLength(3);
  });

  describe('validateSchoolLogoFile', () => {
    it('accepts PNG, JPEG, and WebP files up to 2 MB', () => {
      const png = new File(['ok'], 'logo.png', { type: 'image/png' });
      const jpg = new File(['ok'], 'logo.jpg', { type: 'image/jpeg' });
      const webp = new File([new Uint8Array(2 * 1024 * 1024)], 'logo.webp', {
        type: 'image/webp',
      });
      expect(validateSchoolLogoFile(png)).toBeNull();
      expect(validateSchoolLogoFile(jpg)).toBeNull();
      expect(validateSchoolLogoFile(webp)).toBeNull();
    });

    it('rejects unsupported mime types and oversized files', () => {
      const svg = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });
      const huge = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'huge.png', {
        type: 'image/png',
      });
      expect(validateSchoolLogoFile(svg)).toBe('Please choose a PNG, JPG, or WebP image.');
      expect(validateSchoolLogoFile(huge)).toBe('School logo must be 2 MB or smaller.');
    });
  });

  describe('date helpers', () => {
    it('computes ISO date offsets from today', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 4, 10, 12, 0, 0));
      expect(getIsoDateOffset()).toBe('2026-05-10');
      expect(getIsoDateOffset(7)).toBe('2026-05-17');
      expect(getIsoDateOffset(-1)).toBe('2026-05-09');
    });

    it('converts ISO strings and fallbacks in toDateInputValue', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 5, 12, 0, 0));
      expect(toDateInputValue(new Date(2026, 8, 9, 10, 0, 0).toISOString())).toBe('2026-09-09');
      expect(toDateInputValue('not-a-date', 2)).toBe('2026-01-07');
      expect(toDateInputValue(null, 0)).toBe('2026-01-05');
      expect(toDateInputValue(undefined)).toBe('');
      expect(toDateInputValue('')).toBe('');
    });

    it('converts date inputs to release ISO and due ISO boundaries', () => {
      vi.useFakeTimers();
      const now = new Date(2026, 4, 10, 12, 0, 0);
      vi.setSystemTime(now);

      const rel = new Date(dateInputToReleaseIso('2026-06-15'));
      expect(rel.getFullYear()).toBe(2026);
      expect(rel.getMonth()).toBe(5);
      expect(rel.getDate()).toBe(15);
      expect(rel.getHours()).toBe(0);
      expect(rel.getMinutes()).toBe(0);

      expect(dateInputToReleaseIso('bad-date')).toBe(now.toISOString());
      expect(dateInputToReleaseIso('')).toBe(now.toISOString());

      const due = new Date(dateInputToDueIso('2026-06-20') ?? '');
      expect(due.getFullYear()).toBe(2026);
      expect(due.getMonth()).toBe(5);
      expect(due.getDate()).toBe(20);
      expect(due.getHours()).toBe(23);
      expect(due.getMinutes()).toBe(59);
      expect(due.getSeconds()).toBe(59);

      expect(dateInputToDueIso('')).toBeNull();
      expect(dateInputToDueIso('invalid')).toBeNull();
    });

    it('formats scheduled badge dates and expiry labels safely', () => {
      expect(formatScheduledBadgeDate(null)).toBe('Upcoming');
      expect(formatScheduledBadgeDate(undefined)).toBe('Upcoming');
      expect(formatScheduledBadgeDate('not-a-date')).toBe('Upcoming');
      expect(formatScheduledBadgeDate(new Date(2026, 4, 12, 12, 0, 0).toISOString())).toMatch(
        /12/,
      );

      expect(formatExpiryLabel('invalid')).toBe('');
      expect(formatExpiryLabel(new Date(2026, 11, 25, 12, 0, 0).toISOString())).toMatch(/2026/);
    });
  });

  describe('getLevelShortBadge', () => {
    it('returns category-specific short badges', () => {
      expect(
        getLevelShortBadge(makeLevel({ category: 'alphabet', skillTopicEl: 'Γράμμα • Αα' })),
      ).toBe('Αα');
      expect(
        getLevelShortBadge(
          makeLevel({ category: 'alphabet', levelIndex: 105, skillTopicEl: 'Άλφα' }),
        ),
      ).toBe('5');
      expect(getLevelShortBadge(makeLevel({ category: 'words', levelIndex: 204 }))).toBe('W4');
      expect(getLevelShortBadge(makeLevel({ category: 'spelling', levelIndex: 302 }))).toBe('S2');
      expect(getLevelShortBadge(makeLevel({ category: 'middle_school', levelIndex: 407 }))).toBe(
        'M7',
      );
      expect(getLevelShortBadge(makeLevel({ category: 'gcse', levelIndex: 503 }))).toBe('G3');
      expect(getLevelShortBadge(makeLevel({ category: 'odyssey', levelIndex: 9 }))).toBe('9');
    });
  });

  describe('clipboard and invite URL helpers', () => {
    it('copies text and returns false when clipboard rejects', async () => {
      const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });

      await expect(copyTextToClipboard('MYT-1234')).resolves.toBe(true);
      expect(writeText).toHaveBeenCalledWith('MYT-1234');

      writeText.mockRejectedValueOnce(new Error('denied'));
      await expect(copyTextToClipboard('MYT-1234')).resolves.toBe(false);
    });

    it('builds invite URL using window.location.origin and falls back without window', () => {
      expect(buildInviteUrl('MYT-1234')).toBe(`${window.location.origin}/invite/MYT-1234`);

      const originalWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      expect(buildInviteUrl('INV-9')).toBe('/invite/INV-9');
      vi.stubGlobal('window', originalWindow);
    });
  });
});

// @vitest-environment jsdom
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CurriculumLevel } from '../../../core/types';

const mockLevels: CurriculumLevel[] = [
  {
    id: 'lvl-1',
    levelIndex: 1,
    termNumber: 1,
    title: 'Harbor Welcome',
    titleEl: 'Λιμάνι',
    islandName: 'Harbor',
    skillTopic: 'Greetings',
    skillTopicEl: 'Χαιρετισμοί',
    rewardGiftLabel: 'Shell',
    rewardGiftLabelEl: 'Κοχύλι',
  },
  {
    id: 'lvl-2',
    levelIndex: 2,
    termNumber: 1,
    title: 'Agora Market',
    titleEl: 'Αγορά',
    islandName: 'Agora',
    skillTopic: 'Food',
    skillTopicEl: 'Φαγητό',
    rewardGiftLabel: 'Amphora',
    rewardGiftLabelEl: 'Αμφορέας',
  },
  {
    id: 'lvl-3',
    levelIndex: 3,
    termNumber: 2,
    title: 'Olive Grove',
    titleEl: 'Ελαιώνας',
    islandName: 'Grove',
    skillTopic: 'Animals',
    skillTopicEl: 'Ζώα',
    rewardGiftLabel: 'Branch',
    rewardGiftLabelEl: 'Κλαδί',
  },
];

vi.mock('../../../core/levelRelease', () => ({
  get CURRICULUM_LEVELS() {
    return mockLevels;
  },
}));

import {
  BEDTIME_PRESETS,
  COMPANION_OPTIONS,
  DAILY_LIMIT_PRESETS,
  VALID_TABS,
  WEARABLE_EL,
  WEARABLE_OPTIONS,
  formatTime12h,
  getChildCurrentLevel,
} from '../parentPortalConstants';

describe('parentPortalConstants', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('exports valid parent tabs, wearable/companion options, and limit/bedtime presets', () => {
    expect(VALID_TABS).toEqual(['overview', 'story', 'children', 'school', 'bedtime']);
    expect(WEARABLE_OPTIONS.map((w) => w.id)).toEqual([
      'laurel_wreath',
      'hermes_cap',
      'sun_crown',
      'aegean_cap',
    ]);
    for (const opt of WEARABLE_OPTIONS) {
      expect(WEARABLE_EL[opt.id]).toBe(opt.labelEl);
    }
    expect(COMPANION_OPTIONS.map((c) => c.id)).toEqual([
      'athena_owl',
      'baby_pegasus',
      'aegean_dolphin',
      'golden_griffin',
    ]);
    expect(DAILY_LIMIT_PRESETS).toEqual([15, 30, 45, 60, 90]);
    expect(BEDTIME_PRESETS).toEqual(['19:00', '19:30', '20:00', '20:30']);
  });

  it('resolves the first incomplete level or falls back to the final level and guards malformed input', () => {
    expect(getChildCurrentLevel([]).id).toBe('lvl-1');
    expect(getChildCurrentLevel(['lvl-1']).id).toBe('lvl-2');
    expect(getChildCurrentLevel(['lvl-1', 'lvl-3']).id).toBe('lvl-2');
    expect(getChildCurrentLevel(['lvl-1', 'lvl-2', 'lvl-3']).id).toBe('lvl-3');
    expect(getChildCurrentLevel(null as unknown as string[]).id).toBe('lvl-1');
    expect(getChildCurrentLevel(undefined as unknown as string[]).id).toBe('lvl-1');
  });

  it('formats valid 24-hour times into 12-hour AM/PM strings', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('0:05')).toBe('12:05 AM');
    expect(formatTime12h('08:30')).toBe('8:30 AM');
    expect(formatTime12h('11:59')).toBe('11:59 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('19:30')).toBe('7:30 PM');
    expect(formatTime12h(' 20:05 ')).toBe('8:05 PM');
    expect(formatTime12h('23:59')).toBe('11:59 PM');
  });

  it('handles malformed, out-of-range, and non-string time inputs defensively', () => {
    expect(formatTime12h('')).toBe('');
    expect(formatTime12h(':')).toBe(':');
    expect(formatTime12h('19:')).toBe('19:');
    expect(formatTime12h(':30')).toBe(':30');
    expect(formatTime12h('abc:def')).toBe('abc:def');
    expect(formatTime12h('Infinity:00')).toBe('Infinity:00');
    expect(formatTime12h('-5:30')).toBe('-5:30');
    expect(formatTime12h('24:00')).toBe('24:00');
    expect(formatTime12h('19:60')).toBe('19:60');
    expect(formatTime12h('12:30:45')).toBe('12:30:45');
    expect(formatTime12h(null as unknown as string)).toBe('');
    expect(formatTime12h(undefined as unknown as string)).toBe('');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom, CurriculumLevel, LevelAvailability } from '../../../core/types';

const mockResolveLevelState = vi.fn<
  (params: {
    classroomId: string | null;
    level: CurriculumLevel;
    completedLevelIds: Set<string>;
    prevLevelId?: string;
    classRelease?: { status: string; releaseAt: string | null };
  }) => LevelAvailability
>();
const mockFormatScheduledDate = vi.fn<(iso: string) => string>();

const MOCK_LEVELS: CurriculumLevel[] = vi.hoisted(() => [
  {
    id: 'level-1',
    levelIndex: 1,
    termNumber: 1,
    islandName: 'Harbor',
    islandNameEl: 'Λιμάνι',
    title: 'Greetings',
    titleEl: 'Χαιρετισμοί',
    skillTopic: 'Hello',
    rewardGiftLabel: 'Olive Crown',
    rewardGiftLabelEl: 'Στέφανος',
  },
  {
    id: 'level-2',
    levelIndex: 2,
    termNumber: 2,
    islandName: 'Crete',
    islandNameEl: 'Κρήτη',
    title: 'Numbers',
    titleEl: 'Αριθμοί',
    skillTopic: '1-10',
  },
  {
    id: 'level-3',
    levelIndex: 3,
    termNumber: 3,
    islandName: 'Olympus',
    islandNameEl: 'Όλυμπος',
    title: 'Myths',
    titleEl: 'Μύθοι',
    skillTopic: 'Gods',
  },
]);

vi.mock('../../../core/islandQuests', () => ({
  ISLAND_QUESTS: {
    'level-1': {
      levelId: 'level-1',
      themeKey: 'greetings',
      emoji: '👋',
      wordIds: ['word_kalimera'],
      recommendedMiniGame: 'listen_match',
      steps: [],
    },
  },
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: MOCK_LEVELS,
  resolveLevelState: (params: Parameters<typeof mockResolveLevelState>[0]) =>
    mockResolveLevelState(params),
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatScheduledDate: (iso: string) => mockFormatScheduledDate(iso),
}));

import {
  AEGEAN_SCENERY_WORDS,
  ARCHIPELAGO_NODE_LAYOUT,
  STEPPING_STONES,
  TOTAL_POSSIBLE_STARS,
  getCalloutLeftPct,
  getDefaultSelectedLevelId,
  getEarnedStarsTotal,
  getIslandQuest,
  resolveOdysseyLevels,
} from '../archipelagoLayout';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Elena',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 0,
    laurelPoints: 0,
    dailyMinutesToday: 0,
    completedLevelIds: ['level-1'],
    levelStars: { 'level-1': 3, 'level-2': 2 },
    unlockedGifts: [],
    ...overrides,
  };
}

describe('archipelagoLayout', () => {
  beforeEach(() => {
    mockResolveLevelState.mockReset();
    mockFormatScheduledDate.mockReset();
    mockFormatScheduledDate.mockReturnValue('May 10');
  });

  it('exports static layout metadata and total possible stars', () => {
    expect(AEGEAN_SCENERY_WORDS).toHaveLength(5);
    expect(TOTAL_POSSIBLE_STARS).toBe(9);
    expect(ARCHIPELAGO_NODE_LAYOUT['level-1']).toEqual({ leftPct: 9, topPx: 168 });
    expect(STEPPING_STONES).toHaveLength(21);
  });

  it('returns empty array when activeChild is undefined', () => {
    expect(resolveOdysseyLevels(undefined, null)).toEqual([]);
  });

  it('resolves completed, current, scheduled teacher_locked, unscheduled teacher_locked, and sequence_locked levels', () => {
    mockResolveLevelState
      .mockReturnValueOnce('completed')
      .mockReturnValueOnce('teacher_locked')
      .mockReturnValueOnce('sequence_locked');

    const classroom: Classroom = {
      id: 'cls-1',
      schoolName: 'School',
      className: 'Class A',
      teacherDisplayName: 'Ms Eleni',
      classCode: 'MYT-1',
      activeTerm: 1,
      releases: {
        'level-2': {
          levelId: 'level-2',
          status: 'scheduled',
          releaseAt: '2026-05-10T09:00:00Z',
          completedCount: 0,
          playingCount: 0,
        },
      },
    };

    const resolved = resolveOdysseyLevels(makeChild({ classroomId: 'cls-1' }), classroom);
    expect(resolved).toHaveLength(3);
    expect(resolved[0]).toMatchObject({ state: 'completed', starsEarned: 3, lockedReason: null });
    expect(resolved[1]).toMatchObject({
      state: 'teacher_locked',
      starsEarned: 2,
      lockedReason: {
        el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
        en: 'Unlocks with Ms Eleni • May 10',
      },
    });
    expect(resolved[2]).toMatchObject({
      state: 'sequence_locked',
      starsEarned: 0,
      lockedReason: {
        el: 'Ολοκλήρωσε πρώτα το Επίπεδο 2!',
        en: 'Complete Level 2 first to unlock Olympus!',
      },
    });
    expect(mockFormatScheduledDate).toHaveBeenCalledWith('2026-05-10T09:00:00Z');
  });

  it('uses default teacher label when teacherDisplayName is empty and unscheduled teacher_locked', () => {
    mockResolveLevelState.mockReturnValue('teacher_locked');
    const resolved = resolveOdysseyLevels(makeChild({ classroomId: 'cls-1' }), null);

    expect(resolved[0].lockedReason).toEqual({
      el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
      en: 'Unlocks with your teacher • Term 1',
    });
  });

  it('selects default level by priority: current -> unlocked -> last completed -> first curriculum level', () => {
    const mk = (id: string, state: LevelAvailability) => ({
      level: MOCK_LEVELS.find((l) => l.id === id) ?? MOCK_LEVELS[0],
      state,
      starsEarned: 0,
      lockedReason: null,
    });

    expect(
      getDefaultSelectedLevelId([mk('level-1', 'completed'), mk('level-2', 'current')]),
    ).toBe('level-2');
    expect(
      getDefaultSelectedLevelId([mk('level-1', 'completed'), mk('level-3', 'unlocked')]),
    ).toBe('level-3');
    expect(
      getDefaultSelectedLevelId([mk('level-1', 'completed'), mk('level-2', 'completed')]),
    ).toBe('level-2');
    expect(getDefaultSelectedLevelId([])).toBe('level-1');
  });

  it('sums earned stars, looks up island quests, and computes callout horizontal position', () => {
    expect(getEarnedStarsTotal(makeChild({ levelStars: { 'level-1': 3, 'level-3': 1 } }))).toBe(4);
    expect(getEarnedStarsTotal(makeChild({ levelStars: {} }))).toBe(0);

    expect(getIslandQuest('level-1')?.themeKey).toBe('greetings');
    expect(getIslandQuest('missing')).toBeNull();
    expect(getIslandQuest(undefined)).toBeNull();

    expect(getCalloutLeftPct(1)).toBe(48);
    expect(getCalloutLeftPct(2)).toBe(51);
    expect(getCalloutLeftPct(3)).toBe(53);
    expect(getCalloutLeftPct(undefined)).toBe(51);
  });
});

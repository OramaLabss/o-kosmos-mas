import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { MsSentenceItem } from '../../../core/middleSchoolCurriculum';
import type { Classroom, CurriculumLevel } from '../../../core/types';

const isReleaseCurrentlyActiveMock = vi.fn<(release: unknown) => boolean>();
const deterministicShuffleMock = vi.fn<<T>(items: readonly T[], seed: number) => T[]>();
const hashStringMock = vi.fn<(input: string) => number>();

const mockLevels: CurriculumLevel[] = [
  {
    id: 'ms-1',
    number: 1,
    termNumber: 1,
    title: 'Articles 1',
    titleEl: 'Άρθρα 1',
    skillTopic: 'Articles',
    category: 'middle_school',
  } as unknown as CurriculumLevel,
  {
    id: 'ms-2',
    number: 2,
    termNumber: 1,
    title: 'Sentences 1',
    titleEl: 'Προτάσεις 1',
    skillTopic: 'Sentences',
    category: 'middle_school',
  } as unknown as CurriculumLevel,
  {
    id: 'ms-3',
    number: 3,
    termNumber: 2,
    title: 'Dialogue 1',
    titleEl: 'Διάλογοι 1',
    skillTopic: 'Dialogues',
    category: 'middle_school',
  } as unknown as CurriculumLevel,
];

vi.mock('../../../core/levelRelease', () => ({
  get MIDDLE_SCHOOL_LEVELS() {
    return mockLevels;
  },
  isReleaseCurrentlyActive: (release: unknown) => isReleaseCurrentlyActiveMock(release),
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  deterministicShuffle: <T>(items: readonly T[], seed: number) =>
    deterministicShuffleMock(items, seed),
  hashString: (input: string) => hashStringMock(input),
}));

import {
  ARTICLE_OPTIONS,
  GAME_GROUPS,
  buildShuffledSentenceTiles,
  calculateStars,
  getModuleAvailability,
  getNextDueLevelAfterCurrent,
  getPinnedDueModules,
  normalizeGreekText,
} from '../middleSchoolHelpers';

describe('middleSchoolHelpers', () => {
  beforeEach(() => {
    isReleaseCurrentlyActiveMock.mockReset();
    deterministicShuffleMock.mockReset();
    hashStringMock.mockReset();
    hashStringMock.mockReturnValue(42);
    deterministicShuffleMock.mockImplementation((items) => [...items].reverse());
  });

  it('exports the 3 game groups and 3 Greek article metadata entries', () => {
    expect(GAME_GROUPS.map((g) => g.kind)).toEqual(['articles', 'sentences', 'dialogue']);
    expect(ARTICLE_OPTIONS.map((o) => o.article)).toEqual(['ο', 'η', 'το']);
  });

  it('normalizes Greek text by stripping combining diacritics and extra whitespace', () => {
    expect(normalizeGreekText('  Η   γάτα   κοιμάται. ')).toBe('Η γατα κοιμαται.');
    expect(normalizeGreekText('Μένω σε μία ήσυχη γειτονιά.')).toBe(
      normalizeGreekText('Με\u0301νω σε μια η\u0301συχη γειτονια\u0301.'),
    );
  });

  it('calculates stars across accuracy thresholds and guards invalid/boundary totals', () => {
    expect(calculateStars(0, 0)).toBe(3);
    expect(calculateStars(2, -5)).toBe(3);
    expect(calculateStars(2, Number.NaN)).toBe(3);
    expect(calculateStars(9, 10)).toBe(3);
    expect(calculateStars(85, 100)).toBe(3);
    expect(calculateStars(60, 100)).toBe(2);
    expect(calculateStars(84, 100)).toBe(2);
    expect(calculateStars(59, 100)).toBe(1);
    expect(calculateStars(-10, 10)).toBe(1);
    expect(calculateStars(Number.NaN, 10)).toBe(1);
    expect(calculateStars(999, 10)).toBe(3);
  });

  it('builds shuffled sentence tiles and guarantees non-solution order when distinct tokens exist', () => {
    const item: MsSentenceItem = {
      id: 'sent-1',
      levelId: 'ms-2',
      tokensEl: ['Η', 'γάτα', 'κοιμάται'],
      english: 'The cat sleeps',
      emoji: '🐱',
      grammarTipEn: 'Subject before verb',
    };

    const reversed = buildShuffledSentenceTiles(item);
    expect(hashStringMock).toHaveBeenCalledWith('sent-1');
    expect(reversed.map((t) => t.token)).toEqual(['κοιμάται', 'γάτα', 'Η']);
    expect(reversed.map((t) => t.tileId)).toEqual(['sent-1-t-2', 'sent-1-t-1', 'sent-1-t-0']);

    // When shuffle accidentally matches solution order, swaps with first distinct token
    deterministicShuffleMock.mockImplementationOnce((items) => [...items]);
    const duplicateEnds: MsSentenceItem = {
      ...item,
      id: 'sent-dup',
      tokensEl: ['ο', 'σκύλος', 'ο'],
    };
    const swapped = buildShuffledSentenceTiles(duplicateEnds);
    expect(swapped.map((t) => t.token)).toEqual(['σκύλος', 'ο', 'ο']);

    // All identical tokens fallback to last index swap cleanly
    deterministicShuffleMock.mockImplementationOnce((items) => [...items]);
    const allSame: MsSentenceItem = {
      ...item,
      id: 'sent-same',
      tokensEl: ['ναι', 'ναι'],
    };
    expect(buildShuffledSentenceTiles(allSame).map((t) => t.token)).toEqual(['ναι', 'ναι']);

    // Single token & malformed missing tokensEl
    expect(
      buildShuffledSentenceTiles({ ...item, id: 'single', tokensEl: ['Γεια'] }).map((t) => t.token),
    ).toEqual(['Γεια']);
    expect(
      buildShuffledSentenceTiles({ id: '', tokensEl: null } as unknown as MsSentenceItem),
    ).toEqual([]);
  });

  it('computes module availability for family mode and school-linked mode including negative/out-of-range indices', () => {
    const classroom = {
      id: 'cls-1',
      releases: {
        'ms-1': { status: 'released' },
        'ms-2': { status: 'released' },
        'ms-3': { status: 'locked' },
      },
    } as unknown as Classroom;

    // Family mode
    expect(getModuleAvailability(mockLevels[0], 0, false, null, new Set())).toBe('current');
    expect(getModuleAvailability(mockLevels[0], 0, false, null, new Set(['ms-1']))).toBe(
      'completed',
    );
    expect(getModuleAvailability(mockLevels[1], 1, false, null, new Set())).toBe(
      'sequence_locked',
    );
    expect(getModuleAvailability(mockLevels[1], 1, false, null, new Set(['ms-1']))).toBe(
      'current',
    );
    // Out-of-bounds / negative idx does not throw
    expect(getModuleAvailability(mockLevels[1], -1, false, null, new Set())).toBe(
      'sequence_locked',
    );
    expect(getModuleAvailability(mockLevels[1], 99, false, null, new Set())).toBe(
      'sequence_locked',
    );

    // School-linked mode
    isReleaseCurrentlyActiveMock.mockReturnValueOnce(false);
    expect(getModuleAvailability(mockLevels[2], 2, true, classroom, new Set())).toBe(
      'teacher_locked',
    );

    isReleaseCurrentlyActiveMock.mockReturnValueOnce(true);
    expect(getModuleAvailability(mockLevels[0], 0, true, classroom, new Set(['ms-1']))).toBe(
      'completed',
    );

    isReleaseCurrentlyActiveMock.mockReturnValueOnce(true);
    expect(getModuleAvailability(mockLevels[0], 0, true, classroom, new Set())).toBe('current');

    isReleaseCurrentlyActiveMock.mockReturnValueOnce(true);
    expect(getModuleAvailability(mockLevels[1], 1, true, classroom, new Set(['ms-1']))).toBe(
      'current',
    );

    isReleaseCurrentlyActiveMock.mockReturnValueOnce(true);
    expect(getModuleAvailability(mockLevels[2], 2, true, classroom, new Set())).toBe('unlocked');

    // Malformed classroom without releases property
    isReleaseCurrentlyActiveMock.mockReturnValueOnce(false);
    expect(
      getModuleAvailability(mockLevels[0], 0, true, {} as unknown as Classroom, new Set()),
    ).toBe('teacher_locked');
  });

  it('selects pinned due modules prioritizing uncompleted latest, then uncompleted, then latest completed', () => {
    const mkDue = (id: string, isCompleted: boolean, isLatestRelease: boolean): DueAssignment =>
      ({
        level: { id } as CurriculumLevel,
        isCompleted,
        isLatestRelease,
      }) as DueAssignment;

    expect(getPinnedDueModules(false, [mkDue('ms-1', false, true)])).toEqual([]);

    const uncompletedLatest = [
      mkDue('ms-1', false, false),
      mkDue('ms-2', false, true),
      mkDue('ms-3', true, true),
    ];
    expect(getPinnedDueModules(true, uncompletedLatest).map((d) => d.level.id)).toEqual(['ms-2']);

    const uncompletedOlder = [
      mkDue('ms-1', false, false),
      mkDue('ms-2', false, false),
      mkDue('ms-3', false, false),
    ];
    expect(getPinnedDueModules(true, uncompletedOlder).map((d) => d.level.id)).toEqual([
      'ms-1',
      'ms-2',
    ]);

    const allCompleted = [
      mkDue('ms-1', true, true),
      mkDue('ms-2', true, true),
      mkDue('ms-3', true, true),
    ];
    expect(getPinnedDueModules(true, allCompleted).map((d) => d.level.id)).toEqual([
      'ms-1',
      'ms-2',
    ]);
  });

  it('resolves next due level after current in both school-linked and family modes', () => {
    const dueList: DueAssignment[] = [
      { level: mockLevels[0], isCompleted: false, isLatestRelease: true } as DueAssignment,
      { level: mockLevels[2], isCompleted: false, isLatestRelease: false } as DueAssignment,
    ];

    expect(getNextDueLevelAfterCurrent(null, false, dueList)).toBeNull();
    expect(getNextDueLevelAfterCurrent(mockLevels[0], true, dueList)).toBe(mockLevels[2]);
    expect(
      getNextDueLevelAfterCurrent(mockLevels[0], true, [
        { level: mockLevels[0], isCompleted: false } as DueAssignment,
        { level: mockLevels[1], isCompleted: true } as DueAssignment,
      ]),
    ).toBeNull();

    // Family mode sequential lookup
    expect(getNextDueLevelAfterCurrent(mockLevels[0], false, [])).toBe(mockLevels[1]);
    expect(getNextDueLevelAfterCurrent(mockLevels[2], false, [])).toBeNull();
    expect(
      getNextDueLevelAfterCurrent({ id: 'unknown' } as CurriculumLevel, false, []),
    ).toBeNull();
  });
});

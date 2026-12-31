import { describe, expect, it } from 'vitest';
import {
  ALL_RELEASEABLE_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  getDueNextAssignments,
} from '../levelRelease';
import {
  MS_ARTICLES_ITEMS,
  MS_DIALOGUE_ITEMS,
  MS_SENTENCE_ITEMS,
  getArticleItemsForLevel,
  getDialogueItemsForLevel,
  getMiddleSchoolGameKind,
  getSentenceItemsForLevel,
} from '../middleSchoolCurriculum';
import { inferSchoolTierFromAge, type ClassLevelRelease } from '../types';

describe('Unified School Tiers & Release Engine Extensions', () => {
  it('infers school tier accurately from child age', () => {
    expect(inferSchoolTierFromAge(undefined)).toBe('lower_school');
    expect(inferSchoolTierFromAge(4)).toBe('lower_school');
    expect(inferSchoolTierFromAge(7)).toBe('lower_school');
    expect(inferSchoolTierFromAge(8)).toBe('middle_school');
    expect(inferSchoolTierFromAge(10)).toBe('middle_school');
    expect(inferSchoolTierFromAge(11)).toBe('middle_school');
    expect(inferSchoolTierFromAge(12)).toBe('gcse');
    expect(inferSchoolTierFromAge(15)).toBe('gcse');
  });

  it('includes all 6 MIDDLE_SCHOOL_LEVELS and 10 GCSE_LEVELS in ALL_RELEASEABLE_LEVELS (56 total)', () => {
    expect(MIDDLE_SCHOOL_LEVELS).toHaveLength(6);
    expect(GCSE_LEVELS).toHaveLength(10);
    expect(ALL_RELEASEABLE_LEVELS).toHaveLength(56);

    const allIds = new Set(ALL_RELEASEABLE_LEVELS.map((l) => l.id));

    const expectedMiddleIds = [
      'ms-articles-1',
      'ms-articles-2',
      'ms-sentences-1',
      'ms-sentences-2',
      'ms-dialogue-1',
      'ms-dialogue-2',
    ];
    expect(MIDDLE_SCHOOL_LEVELS.map((l) => l.id)).toEqual(expectedMiddleIds);
    expect(MIDDLE_SCHOOL_LEVELS.map((l) => l.levelIndex)).toEqual([401, 402, 403, 404, 405, 406]);
    for (const lvl of MIDDLE_SCHOOL_LEVELS) {
      expect(lvl.category).toBe('middle_school');
      expect(allIds.has(lvl.id)).toBe(true);
      expect(lvl.title.length).toBeGreaterThan(0);
      expect(lvl.titleEl.length).toBeGreaterThan(0);
    }

    const expectedGcseIds = [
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
    expect(GCSE_LEVELS.map((l) => l.id)).toEqual(expectedGcseIds);
    expect(GCSE_LEVELS.map((l) => l.levelIndex)).toEqual([
      501, 502, 503, 504, 505, 506, 507, 508, 509, 510,
    ]);
    for (const lvl of GCSE_LEVELS) {
      expect(lvl.category).toBe('gcse');
      expect(allIds.has(lvl.id)).toBe(true);
      expect(lvl.title.length).toBeGreaterThan(0);
      expect(lvl.titleEl.length).toBeGreaterThan(0);
    }
  });

  it('filters teacher due-next assignments cleanly for middle_school and gcse categories', () => {
    const releases: Record<string, ClassLevelRelease> = {
      'ms-articles-1': {
        levelId: 'ms-articles-1',
        status: 'unlocked',
        releaseAt: '2026-09-14T09:00:00Z',
        dueAt: '2026-09-18T17:00:00Z',
        completedCount: 4,
        playingCount: 6,
      },
      'gcse-theme-1': {
        levelId: 'gcse-theme-1',
        status: 'unlocked',
        releaseAt: '2026-09-14T09:00:00Z',
        dueAt: '2026-09-18T17:00:00Z',
        completedCount: 2,
        playingCount: 8,
      },
    };

    const msDue = getDueNextAssignments({
      releases,
      completedLevelIds: new Set<string>(),
      now: new Date('2026-09-15T10:00:00Z'),
      category: 'middle_school',
    });
    expect(msDue.map((d) => d.level.id)).toEqual(['ms-articles-1']);

    const gcseDue = getDueNextAssignments({
      releases,
      completedLevelIds: new Set<string>(),
      now: new Date('2026-09-15T10:00:00Z'),
      category: 'gcse',
    });
    expect(gcseDue.map((d) => d.level.id)).toEqual(['gcse-theme-1']);
  });
});

describe('Middle School (Years 3–6) Curriculum Data Integrity', () => {
  const validMiddleSchoolIds = new Set(MIDDLE_SCHOOL_LEVELS.map((l) => l.id));

  it('provides 16 valid article items split 8 + 8 across ms-articles-1 and ms-articles-2', () => {
    expect(MS_ARTICLES_ITEMS).toHaveLength(16);
    expect(getArticleItemsForLevel('ms-articles-1')).toHaveLength(8);
    expect(getArticleItemsForLevel('ms-articles-2')).toHaveLength(8);

    const seenArticles = new Set<string>();
    for (const item of MS_ARTICLES_ITEMS) {
      expect(validMiddleSchoolIds.has(item.levelId)).toBe(true);
      expect(['ο', 'η', 'το']).toContain(item.article);
      expect(item.nounEl.trim().length).toBeGreaterThan(0);
      expect(item.wordEn.trim().length).toBeGreaterThan(0);
      expect(item.ruleHintEl.trim().length).toBeGreaterThan(0);
      expect(item.ruleHintEn.trim().length).toBeGreaterThan(0);
      seenArticles.add(item.article);
    }
    expect(seenArticles).toEqual(new Set(['ο', 'η', 'το']));
  });

  it('provides 12 valid sentence items split 6 + 6 across ms-sentences-1 and ms-sentences-2', () => {
    expect(MS_SENTENCE_ITEMS).toHaveLength(12);
    expect(getSentenceItemsForLevel('ms-sentences-1')).toHaveLength(6);
    expect(getSentenceItemsForLevel('ms-sentences-2')).toHaveLength(6);

    for (const item of MS_SENTENCE_ITEMS) {
      expect(validMiddleSchoolIds.has(item.levelId)).toBe(true);
      expect(item.tokensEl.length).toBeGreaterThanOrEqual(4);
      expect(item.english.trim().length).toBeGreaterThan(0);
      expect(item.grammarTipEn.trim().length).toBeGreaterThan(0);
    }
  });

  it('provides 10 valid dialogue items split 5 + 5 with exactly 1 correct option each', () => {
    expect(MS_DIALOGUE_ITEMS).toHaveLength(10);
    expect(getDialogueItemsForLevel('ms-dialogue-1')).toHaveLength(5);
    expect(getDialogueItemsForLevel('ms-dialogue-2')).toHaveLength(5);

    for (const item of MS_DIALOGUE_ITEMS) {
      expect(validMiddleSchoolIds.has(item.levelId)).toBe(true);
      expect(item.scenarioEl.trim().length).toBeGreaterThan(0);
      expect(item.scenarioEn.trim().length).toBeGreaterThan(0);
      expect(item.speakerPromptEl.trim().length).toBeGreaterThan(0);
      expect(item.speakerPromptEn.trim().length).toBeGreaterThan(0);
      expect(item.options).toHaveLength(3);

      const correctOptions = item.options.filter((opt) => opt.correct);
      expect(correctOptions).toHaveLength(1);
      for (const opt of item.options) {
        expect(opt.textEl.trim().length).toBeGreaterThan(0);
        expect(opt.textEn.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('maps every Middle School level ID to its game kind', () => {
    expect(getMiddleSchoolGameKind('ms-articles-1')).toBe('articles');
    expect(getMiddleSchoolGameKind('ms-articles-2')).toBe('articles');
    expect(getMiddleSchoolGameKind('ms-sentences-1')).toBe('sentences');
    expect(getMiddleSchoolGameKind('ms-sentences-2')).toBe('sentences');
    expect(getMiddleSchoolGameKind('ms-dialogue-1')).toBe('dialogue');
    expect(getMiddleSchoolGameKind('ms-dialogue-2')).toBe('dialogue');
    expect(getMiddleSchoolGameKind('level-1')).toBeNull();
    expect(getMiddleSchoolGameKind('')).toBeNull();

    expect(getArticleItemsForLevel('ms-articles-99')).toEqual([]);
    expect(getSentenceItemsForLevel('ms-sentences-99')).toEqual([]);
    expect(getDialogueItemsForLevel('')).toEqual([]);
  });
});

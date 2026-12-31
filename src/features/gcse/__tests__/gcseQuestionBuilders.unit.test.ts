import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GcseVerbEntry, GcseVerbTenseMeta, GcseVocabItem } from '../../../core/gcseCurriculum';

const shuffleMock = vi.fn<<T>(items: T[], seed: number) => T[]>((items) => [...items]);

const { mockVocab, mockPronouns, mockVerbs } = vi.hoisted(() => ({
  mockVocab: [
    { id: 'v1', themeId: 'gcse-theme-1', difficulty: 'basic' as const, greek: 'σπίτι', english: 'house', exampleEl: 'e', exampleEn: 'e' },
    { id: 'v2', themeId: 'gcse-theme-1', difficulty: 'basic' as const, greek: 'σχολείο', english: 'school', exampleEl: 'e', exampleEn: 'e' },
    { id: 'v3', themeId: 'gcse-theme-1', difficulty: 'medium' as const, greek: 'φίλος', english: 'friend', exampleEl: 'e', exampleEn: 'e' },
    { id: 'v4', themeId: 'gcse-theme-1', difficulty: 'advanced' as const, greek: 'βιβλίο', english: 'book', exampleEl: 'e', exampleEn: 'e' },
    { id: 'v5', themeId: 'gcse-theme-2', difficulty: 'basic' as const, greek: 'ήλιος', english: 'sun', exampleEl: 'e', exampleEn: 'e' },
  ] satisfies GcseVocabItem[],
  mockPronouns: [
    { key: 'ego', greek: 'εγώ', english: 'I' },
    { key: 'esy', greek: 'εσύ', english: 'you' },
    { key: 'autos', greek: 'αυτός', english: 'he' },
    { key: 'emeis', greek: 'εμείς', english: 'we' },
  ],
  mockVerbs: [
    {
      id: 'verb-1',
      greek: 'γράφω',
      english: 'to write',
      grammarTipEl: 'tip-el',
      grammarTipEn: 'tip-en',
      conjugations: {
        present: { ego: 'γράφω', esy: 'γράφεις', autos: 'γράφει', emeis: 'γράφουμε' },
        past: { ego: 'έγραψα', esy: 'έγραψες', autos: 'έγραψε', emeis: 'γράψαμε' },
        future: { ego: 'θα γράψω', esy: 'θα γράψεις', autos: 'θα γράψει', emeis: 'θα γράψουμε' },
      },
    },
  ] satisfies GcseVerbEntry[],
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_VOCABULARY: mockVocab,
  GCSE_PRONOUNS: mockPronouns,
  GCSE_VERBS: mockVerbs,
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  deterministicShuffle: <T,>(items: T[], seed: number) => shuffleMock(items, seed),
}));

import { buildVerbDrillQuestions, buildVocabQuestions } from '../gcseQuestionBuilders';

describe('gcseQuestionBuilders', () => {
  beforeEach(() => {
    shuffleMock.mockReset().mockImplementation((items) => [...items]);
  });

  it('buildVocabQuestions handles empty/malformed inputs and alternates el-to-en / en-to-el directions', () => {
    expect(buildVocabQuestions([], 1)).toEqual([]);
    expect(buildVocabQuestions(null as unknown as GcseVocabItem[], 1)).toEqual([]);

    const qs = buildVocabQuestions([mockVocab[0], mockVocab[1]], Number.NaN);
    expect(qs).toHaveLength(2);
    expect(qs[0]).toMatchObject({
      direction: 'el-to-en',
      prompt: 'σπίτι',
      correctAnswer: 'house',
    });
    expect(qs[0].options).toContain('house');
    expect(qs[0].options).toHaveLength(4);
    expect(qs[0].options).not.toContain('sun'); // other theme excluded

    expect(qs[1]).toMatchObject({
      direction: 'en-to-el',
      prompt: 'school',
      correctAnswer: 'σχολείο',
    });
    expect(qs[1].options).toContain('σχολείο');
    expect(qs[1].options).toHaveLength(4);
    expect(shuffleMock).toHaveBeenCalledWith(expect.anything(), 0 + 2 * 13);
  });

  it('buildVerbDrillQuestions builds 4 unique options and handles negative or non-finite seeds', () => {
    const tenseMeta: GcseVerbTenseMeta = {
      levelId: 'gcse-verbs-present',
      tense: 'present',
      titleEl: 'Ενεστώτας',
      titleEn: 'Present',
      subtitleEn: 'Now',
    };

    const q1 = buildVerbDrillQuestions(tenseMeta, -3);
    expect(q1).toHaveLength(1);
    expect(q1[0].pronoun.key).toBe('esy');
    expect(q1[0].correctForm).toBe('γράφεις');
    expect(q1[0].options).toContain('γράφεις');
    expect(q1[0].options).toHaveLength(4);
    expect(new Set(q1[0].options).size).toBe(4);

    const q2 = buildVerbDrillQuestions({ ...tenseMeta, tense: 'past' }, Number.POSITIVE_INFINITY);
    expect(q2[0].pronoun.key).toBe('ego');
    expect(q2[0].correctForm).toBe('έγραψα');
    expect(q2[0].options).toHaveLength(4);

    // Finite seed path for vocab & verb builders
    const finiteVocab = buildVocabQuestions([mockVocab[0]], 5);
    expect(finiteVocab).toHaveLength(1);
    expect(shuffleMock).toHaveBeenCalledWith(expect.anything(), 5 + 1 * 13);

    const q3 = buildVerbDrillQuestions({ ...tenseMeta, tense: 'future' }, 2);
    expect(q3[0].pronoun.key).toBe('autos');
    expect(q3[0].correctForm).toBe('θα γράψει');
  });
});

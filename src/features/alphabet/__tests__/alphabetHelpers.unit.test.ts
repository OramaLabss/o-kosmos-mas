import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

const mockDeterministicShuffle = vi.hoisted(() =>
  vi.fn<<T>(items: T[], seed: number) => T[]>((items) => [...items]),
);

vi.mock('../../../core/greekAlphabetCurriculum', () => ({
  GREEK_ALPHABET_CURRICULUM: [
    { id: 'alpha-01', index: 1, upper: 'Α', lower: 'α' },
    { id: 'alpha-02', index: 2, upper: 'Β', lower: 'β' },
    { id: 'alpha-03', index: 3, upper: 'Γ', lower: 'γ' },
    { id: 'alpha-04', index: 4, upper: 'Δ', lower: 'δ' },
  ],
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  deterministicShuffle: mockDeterministicShuffle,
}));

import {
  buildHuntCards,
  buildLowercaseChoices,
  stripGreekAccents,
} from '../alphabetHelpers';

function makeLetter(overrides: Partial<GreekLetterCurriculum> = {}): GreekLetterCurriculum {
  return {
    id: 'alpha-01',
    index: 1,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: '"ah"',
    audioPath: '/audio/el/letters/alpha-01.mp3',
    guideStrokes: [],
    targetWords: [
      { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
      { wordEl: 'Άλογο', wordEn: 'Horse', emoji: '🐴', audioId: 'word_alogo' },
    ],
    distractorWords: [
      { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata' },
    ],
    spotInWords: [],
    ...overrides,
  };
}

describe('alphabetHelpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDeterministicShuffle.mockImplementation((items) => [...items]);
  });

  describe('stripGreekAccents', () => {
    it('strips tonos and dialytika combining marks from Greek text', () => {
      expect(stripGreekAccents('Άλφα ά έ ή ί ό ύ ώ ϊ ϋ ΐ ΰ')).toBe(
        'Αλφα α ε η ι ο υ ω ι υ ι υ',
      );
    });

    it('returns empty string for empty input and leaves unaccented text intact', () => {
      expect(stripGreekAccents('')).toBe('');
      expect(stripGreekAccents('ΓΑΤΑ')).toBe('ΓΑΤΑ');
      expect(stripGreekAccents('Alpha 123')).toBe('Alpha 123');
    });
  });

  describe('buildLowercaseChoices', () => {
    it('returns the target lowercase letter plus two distinct distractors shuffled deterministically', () => {
      const letter = makeLetter({ id: 'alpha-01', index: 1, lower: 'α' });
      const choices = buildLowercaseChoices(letter);

      expect(choices).toHaveLength(3);
      expect(choices).toContain('α');
      expect(new Set(choices).size).toBe(3);
      expect(mockDeterministicShuffle).toHaveBeenCalledWith(expect.any(Array), 1 * 17 + 9);
    });

    it('avoids duplicate distractor indices when (index * 5 + 3) % len equals (index * 11 + 7) % len', () => {
      // With pool.length === 3, idx1 = (2*5+3)%3 = 1, idx2 = (2*11+7)%3 = 2 -> distinct
      // With pool.length === 3, index=1: idx1 = 8%3 = 2, idx2 = 18%3 = 0 -> distinct
      // With pool.length === 3, index=0: idx1 = 3%3 = 0, idx2 = 7%3 = 1 -> distinct
      // With pool.length === 4 (unknown id), index=2: idx1 = 13%4 = 1, idx2 = 29%4 = 1 -> collision!
      const collisionLetter = makeLetter({ id: 'unknown-id', index: 2, lower: 'ω' });
      const choices = buildLowercaseChoices(collisionLetter);

      expect(choices).toHaveLength(3);
      expect(choices[0]).toBe('ω');
      expect(new Set(choices).size).toBe(3);
      expect(mockDeterministicShuffle).toHaveBeenCalledWith(['ω', 'β', 'γ'], 2 * 17 + 9);
    });
  });

  describe('buildHuntCards', () => {
    it('tags target words with isTarget=true and distractors with isTarget=false then shuffles', () => {
      const letter = makeLetter({ index: 3 });
      const cards = buildHuntCards(letter);

      expect(cards).toEqual([
        { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou', isTarget: true },
        { wordEl: 'Άλογο', wordEn: 'Horse', emoji: '🐴', audioId: 'word_alogo', isTarget: true },
        { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata', isTarget: false },
      ]);
      expect(mockDeterministicShuffle).toHaveBeenCalledWith(expect.any(Array), 3 * 31 + 13);
    });

    it('returns empty array when letter has no target or distractor words', () => {
      const emptyLetter = makeLetter({ targetWords: [], distractorWords: [] });
      expect(buildHuntCards(emptyLetter)).toEqual([]);
    });
  });
});

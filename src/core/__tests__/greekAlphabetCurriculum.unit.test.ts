import { describe, expect, it, vi } from 'vitest';

const mockAlphaTheta = vi.hoisted(() => [
  { id: 'alpha', index: 0, upper: 'Α', lower: 'α', nameEl: 'Άλφα', nameEn: 'Alpha' },
]);
const mockIotaPi = vi.hoisted(() => [
  { id: 'iota', index: 8, upper: 'Ι', lower: 'ι', nameEl: 'Ιώτα', nameEn: 'Iota' },
]);
const mockRhoOmega = vi.hoisted(() => [
  { id: 'omega', index: 23, upper: 'Ω', lower: 'ω', nameEl: 'Ωμέγα', nameEn: 'Omega' },
]);

vi.mock('../data/alphabet/lettersAlphaTheta', () => ({
  LETTERS_ALPHA_THETA: mockAlphaTheta,
}));
vi.mock('../data/alphabet/lettersIotaPi', () => ({
  LETTERS_IOTA_PI: mockIotaPi,
}));
vi.mock('../data/alphabet/lettersRhoOmega', () => ({
  LETTERS_RHO_OMEGA: mockRhoOmega,
}));

import { GREEK_ALPHABET_CURRICULUM, getGreekLetterById } from '../greekAlphabetCurriculum';

describe('greekAlphabetCurriculum', () => {
  it('combines all three letter groups in order', () => {
    expect(GREEK_ALPHABET_CURRICULUM).toEqual([
      ...mockAlphaTheta,
      ...mockIotaPi,
      ...mockRhoOmega,
    ]);
    expect(GREEK_ALPHABET_CURRICULUM).toHaveLength(3);
  });

  it('looks up letters by exact ID and returns undefined for missing or empty IDs', () => {
    expect(getGreekLetterById('alpha')).toEqual(mockAlphaTheta[0]);
    expect(getGreekLetterById('iota')).toEqual(mockIotaPi[0]);
    expect(getGreekLetterById('omega')).toEqual(mockRhoOmega[0]);
    expect(getGreekLetterById('missing-letter')).toBeUndefined();
    expect(getGreekLetterById('')).toBeUndefined();
    expect(getGreekLetterById('ALPHA')).toBeUndefined();
  });
});

import { describe, expect, it, vi } from 'vitest';

const mockAlphaTheta = vi.hoisted(() => [
  { id: 'alpha-01', index: 1, upper: 'Α', lower: 'α', nameEl: 'Άλφα', nameEn: 'Alpha' },
  { id: 'alpha-02', index: 2, upper: 'Β', lower: 'β', nameEl: 'Βήτα', nameEn: 'Beta' },
]);
const mockIotaPi = vi.hoisted(() => [
  { id: 'alpha-16', index: 16, upper: 'Π', lower: 'π', nameEl: 'Πι', nameEn: 'Pi' },
]);
const mockRhoOmega = vi.hoisted(() => [
  { id: 'alpha-24', index: 24, upper: 'Ω', lower: 'ω', nameEl: 'Ωμέγα', nameEn: 'Omega' },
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

import {
  GREEK_ALPHABET_CURRICULUM,
  GREEK_PHONETIC_TEACHING_ORDER,
  getGreekLetterById,
  getOrderedAlphabetCurriculum,
} from '../greekAlphabetCurriculum';

describe('greekAlphabetCurriculum', () => {
  it('combines all three letter groups in order and defines 24 phonetic teaching order entries', () => {
    expect(GREEK_ALPHABET_CURRICULUM).toEqual([
      ...mockAlphaTheta,
      ...mockIotaPi,
      ...mockRhoOmega,
    ]);
    expect(GREEK_ALPHABET_CURRICULUM).toHaveLength(4);
    expect(GREEK_PHONETIC_TEACHING_ORDER).toHaveLength(24);
  });

  it('looks up letters by exact ID and returns undefined for missing or empty IDs', () => {
    expect(getGreekLetterById('alpha-01')).toEqual(mockAlphaTheta[0]);
    expect(getGreekLetterById('alpha-16')).toEqual(mockIotaPi[0]);
    expect(getGreekLetterById('alpha-24')).toEqual(mockRhoOmega[0]);
    expect(getGreekLetterById('missing-letter')).toBeUndefined();
    expect(getGreekLetterById('')).toBeUndefined();
    expect(getGreekLetterById('ALPHA')).toBeUndefined();
  });

  it('orders family accounts phonetically and school accounts by teacher release order', () => {
    const familyOrder = getOrderedAlphabetCurriculum({ isSchoolLinked: false });
    // Phonetic order puts Π (alpha-16) ahead of Β (alpha-02)
    expect(familyOrder.map((l) => l.id)).toEqual(['alpha-01', 'alpha-16', 'alpha-02', 'alpha-24']);

    const now = new Date('2026-10-15T12:00:00Z');
    const schoolOrder = getOrderedAlphabetCurriculum({
      isSchoolLinked: true,
      now,
      releases: {
        'alpha-24': { levelId: 'alpha-24', status: 'unlocked', releaseAt: '2026-10-01T08:00:00Z', dueAt: null },
        'alpha-02': { levelId: 'alpha-02', status: 'unlocked', releaseAt: '2026-10-08T08:00:00Z', dueAt: null },
        'alpha-16': { levelId: 'alpha-16', status: 'scheduled', releaseAt: '2026-10-22T08:00:00Z', dueAt: null },
        'alpha-01': { levelId: 'alpha-01', status: 'locked', releaseAt: null, dueAt: null },
      },
    });
    expect(schoolOrder.map((l) => l.id)).toEqual(['alpha-24', 'alpha-02', 'alpha-16', 'alpha-01']);
  });
});

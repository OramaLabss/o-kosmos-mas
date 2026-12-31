import { describe, expect, it } from 'vitest';
import { applyGreekTonos, getTonosTargetIndex, isGreekVowel } from '../greekTonosHelper';

describe('greekTonosHelper', () => {
  it('identifies lowercase Greek vowels and applies tonos', () => {
    expect(isGreekVowel('α')).toBe(true);
    expect(isGreekVowel('ω')).toBe(true);
    expect(isGreekVowel('σ')).toBe(false);
    expect(isGreekVowel('ς')).toBe(false);

    expect(applyGreekTonos('α')).toBe('ά');
    expect(applyGreekTonos('ε')).toBe('έ');
    expect(applyGreekTonos('η')).toBe('ή');
    expect(applyGreekTonos('ι')).toBe('ί');
    expect(applyGreekTonos('ο')).toBe('ό');
    expect(applyGreekTonos('υ')).toBe('ύ');
    expect(applyGreekTonos('ω')).toBe('ώ');
    expect(applyGreekTonos('γ')).toBe('γ');
  });

  it('finds the 0-based index of the accented vowel and returns null for unaccented/monosyllabic words', () => {
    expect(getTonosTargetIndex('Ήλιος')).toBe(0);
    expect(getTonosTargetIndex('Γάτα')).toBe(1);
    expect(getTonosTargetIndex('Λαγός')).toBe(3);
    expect(getTonosTargetIndex('Πήγασος')).toBe(1);
    expect(getTonosTargetIndex('Μπλε')).toBeNull();
    expect(getTonosTargetIndex('Ροζ')).toBeNull();
    expect(getTonosTargetIndex('')).toBeNull();
  });
});

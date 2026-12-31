import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ADULT_CHECK_QUESTIONS,
  isValidAdultBirthYear,
  isValidAdultMathAnswer,
  pickAdultQuestionIndex,
} from '../adultGateQuestions';

describe('adultGateQuestions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('ADULT_CHECK_QUESTIONS', () => {
    it('contains non-empty pairs of positive integers', () => {
      expect(ADULT_CHECK_QUESTIONS.length).toBeGreaterThan(1);
      for (const q of ADULT_CHECK_QUESTIONS) {
        expect(Number.isInteger(q.a) && q.a > 0).toBe(true);
        expect(Number.isInteger(q.b) && q.b > 0).toBe(true);
      }
    });
  });

  describe('pickAdultQuestionIndex', () => {
    const mockCryptoValue = (val: number) =>
      vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation((arr) => {
        (arr as Uint32Array)[0] = val;
        return arr;
      });

    it('returns an index within bounds derived from crypto.getRandomValues', () => {
      mockCryptoValue(0);
      expect(pickAdultQuestionIndex()).toBe(0);

      mockCryptoValue(ADULT_CHECK_QUESTIONS.length - 1);
      expect(pickAdultQuestionIndex()).toBe(ADULT_CHECK_QUESTIONS.length - 1);
    });

    it('advances cyclically when random matches excludeIndex', () => {
      mockCryptoValue(0);
      expect(pickAdultQuestionIndex(0)).toBe(1);

      const lastIdx = ADULT_CHECK_QUESTIONS.length - 1;
      mockCryptoValue(lastIdx);
      expect(pickAdultQuestionIndex(lastIdx)).toBe(0);
    });

    it('keeps random index when it differs from excludeIndex', () => {
      mockCryptoValue(0);
      expect(pickAdultQuestionIndex(2)).toBe(0);
    });
  });

  describe('isValidAdultBirthYear', () => {
    it('accepts adults aged 18+ including boundary year and trimmed input', () => {
      expect(isValidAdultBirthYear('1990', 2026)).toBe(true);
      expect(isValidAdultBirthYear('2008', 2026)).toBe(true);
      expect(isValidAdultBirthYear(' 1988 ', 2026)).toBe(true);
      expect(isValidAdultBirthYear('1900', 2026)).toBe(true);
    });

    it('rejects minors, future years, pre-1900 years, and malformed strings', () => {
      expect(isValidAdultBirthYear('2009', 2026)).toBe(false);
      expect(isValidAdultBirthYear('2026', 2026)).toBe(false);
      expect(isValidAdultBirthYear('2030', 2026)).toBe(false);
      expect(isValidAdultBirthYear('1899', 2026)).toBe(false);
      expect(isValidAdultBirthYear('', 2026)).toBe(false);
      expect(isValidAdultBirthYear('   ', 2026)).toBe(false);
      expect(isValidAdultBirthYear('88', 2026)).toBe(false);
      expect(isValidAdultBirthYear('199a', 2026)).toBe(false);
      expect(isValidAdultBirthYear('19900', 2026)).toBe(false);
      expect(isValidAdultBirthYear('-199', 2026)).toBe(false);
      expect(isValidAdultBirthYear('+199', 2026)).toBe(false);
    });

    it('uses current calendar year by default', () => {
      const currentYear = new Date().getFullYear();
      expect(isValidAdultBirthYear(String(currentYear - 18))).toBe(true);
      expect(isValidAdultBirthYear(String(currentYear - 17))).toBe(false);
    });
  });

  describe('isValidAdultMathAnswer', () => {
    it('accepts exact integer product including surrounding whitespace', () => {
      ADULT_CHECK_QUESTIONS.forEach((q, idx) => {
        expect(isValidAdultMathAnswer(String(q.a * q.b), idx)).toBe(true);
      });
      const first = ADULT_CHECK_QUESTIONS[0];
      expect(isValidAdultMathAnswer(`  ${first.a * first.b}  `, 0)).toBe(true);
    });

    it('rejects wrong answers, trailing garbage, empty, negative, and decimal strings', () => {
      const first = ADULT_CHECK_QUESTIONS[0];
      const expected = first.a * first.b;
      expect(isValidAdultMathAnswer(String(expected + 1), 0)).toBe(false);
      expect(isValidAdultMathAnswer(String(expected - 1), 0)).toBe(false);
      expect(isValidAdultMathAnswer(`${expected}abc`, 0)).toBe(false);
      expect(isValidAdultMathAnswer(`${expected}.0`, 0)).toBe(false);
      expect(isValidAdultMathAnswer(`-${expected}`, 0)).toBe(false);
      expect(isValidAdultMathAnswer('', 0)).toBe(false);
      expect(isValidAdultMathAnswer('   ', 0)).toBe(false);
      expect(isValidAdultMathAnswer('abc', 0)).toBe(false);
    });

    it('returns false safely for out-of-range or non-integer questionIndex', () => {
      expect(isValidAdultMathAnswer('42', -1)).toBe(false);
      expect(isValidAdultMathAnswer('42', ADULT_CHECK_QUESTIONS.length)).toBe(false);
      expect(isValidAdultMathAnswer('42', Number.NaN)).toBe(false);
      expect(isValidAdultMathAnswer('42', 0.5)).toBe(false);
    });
  });
});

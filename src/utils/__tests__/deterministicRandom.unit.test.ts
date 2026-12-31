import { describe, expect, it } from 'vitest';
import { deterministicShuffle, hashString } from '../deterministicRandom';

describe('deterministicRandom', () => {
  describe('hashString', () => {
    it('produces consistent unsigned 32-bit FNV-1a hashes', () => {
      const a = hashString('gcse-theme-1');
      const b = hashString('gcse-theme-1');
      const c = hashString('gcse-theme-2');

      expect(a).toBe(b);
      expect(a).not.toBe(c);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(0xffffffff);
      expect(Number.isInteger(a)).toBe(true);
    });

    it('returns the FNV offset basis for an empty string', () => {
      expect(hashString('')).toBe(2166136261);
    });

    it('handles Greek Unicode strings and punctuation deterministically', () => {
      const greek = 'Αλφαβητάριο • Μυθικό Χωριό!';
      expect(hashString(greek)).toBe(hashString(greek));
      expect(hashString(greek)).not.toBe(hashString('Αλφαβητάριο'));
    });
  });

  describe('deterministicShuffle', () => {
    it('shuffles deterministically without mutating the input array', () => {
      const input = ['α', 'β', 'γ', 'δ', 'ε', 'ζ'];
      const first = deterministicShuffle(input, 42);
      const second = deterministicShuffle(input, 42);
      const differentSeed = deterministicShuffle(input, 999);

      expect(input).toEqual(['α', 'β', 'γ', 'δ', 'ε', 'ζ']);
      expect(first).toEqual(second);
      expect([...first].sort()).toEqual([...input].sort());
      expect(first).not.toEqual(differentSeed);
      expect(first).not.toBe(input);
    });

    it('falls back to seed 1 when seed is 0 or NaN', () => {
      const items = [1, 2, 3, 4, 5, 6];
      const withZero = deterministicShuffle(items, 0);
      const withOne = deterministicShuffle(items, 1);
      const withNaN = deterministicShuffle(items, Number.NaN);

      expect(withZero).toEqual(withOne);
      expect(withNaN).toEqual(withOne);
    });

    it('handles empty and single-element arrays cleanly', () => {
      expect(deterministicShuffle([], 42)).toEqual([]);
      const single = ['only'];
      const shuffled = deterministicShuffle(single, 42);
      expect(shuffled).toEqual(['only']);
      expect(shuffled).not.toBe(single);
    });

    it('handles negative and large seeds without producing undefined elements', () => {
      const items = ['a', 'b', 'c', 'd', 'e'];
      const neg = deterministicShuffle(items, -123);
      const huge = deterministicShuffle(items, 0xffffffff);

      expect(neg).toHaveLength(items.length);
      expect(huge).toHaveLength(items.length);
      expect([...neg].sort()).toEqual([...items].sort());
      expect([...huge].sort()).toEqual([...items].sort());
    });
  });
});

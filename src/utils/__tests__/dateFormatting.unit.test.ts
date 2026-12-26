import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatScheduledDate,
  formatShortDateEl,
  formatShortDateEn,
} from '../dateFormatting';

describe('dateFormatting', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('formatShortDateEl', () => {
    it('formats every Greek month name in UTC', () => {
      const expected = [
        '1 Ιαν',
        '1 Φεβ',
        '1 Μαρ',
        '1 Απρ',
        '1 Μαΐ',
        '1 Ιουν',
        '1 Ιουλ',
        '1 Αυγ',
        '1 Σεπ',
        '1 Οκτ',
        '1 Νοε',
        '1 Δεκ',
      ];
      expected.forEach((label, idx) => {
        const month = String(idx + 1).padStart(2, '0');
        expect(formatShortDateEl(`2026-${month}-01T00:00:00Z`)).toBe(label);
      });
    });

    it('uses UTC day regardless of late-night timestamp offset', () => {
      expect(formatShortDateEl('2026-03-15T23:59:59Z')).toBe('15 Μαρ');
      expect(formatShortDateEl('2026-03-15T23:30:00-05:00')).toBe('16 Μαρ');
    });

    it('returns empty string for null, empty, or malformed dates', () => {
      expect(formatShortDateEl(null)).toBe('');
      expect(formatShortDateEl('')).toBe('');
      expect(formatShortDateEl('invalid-date')).toBe('');
    });
  });

  describe('formatShortDateEn', () => {
    it('formats every English month name in UTC', () => {
      const expected = [
        'Jan 15',
        'Feb 15',
        'Mar 15',
        'Apr 15',
        'May 15',
        'Jun 15',
        'Jul 15',
        'Aug 15',
        'Sep 15',
        'Oct 15',
        'Nov 15',
        'Dec 15',
      ];
      expected.forEach((label, idx) => {
        const month = String(idx + 1).padStart(2, '0');
        expect(formatShortDateEn(`2026-${month}-15T10:00:00Z`)).toBe(label);
      });
    });

    it('returns empty string for null, empty, or malformed dates', () => {
      expect(formatShortDateEn(null)).toBe('');
      expect(formatShortDateEn('')).toBe('');
      expect(formatShortDateEn('not-a-date')).toBe('');
    });
  });

  describe('formatScheduledDate', () => {
    it('formats valid ISO strings into short en-GB date labels', () => {
      const formatted = formatScheduledDate('2026-10-14T08:00:00Z');
      expect(formatted).toContain('14');
      expect(formatted).toContain('Oct');
    });

    it('falls back to Scheduled for null, undefined, empty, or invalid dates', () => {
      expect(formatScheduledDate(null)).toBe('Scheduled');
      expect(formatScheduledDate(undefined)).toBe('Scheduled');
      expect(formatScheduledDate('')).toBe('Scheduled');
      expect(formatScheduledDate('not-a-valid-iso-date')).toBe('Scheduled');
    });

    it('falls back to Scheduled when Intl.DateTimeFormat throws unexpectedly', () => {
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementationOnce(function () {
        throw new Error('formatter failure');
      } as unknown as typeof Intl.DateTimeFormat);
      expect(formatScheduledDate('2026-10-14T08:00:00Z')).toBe('Scheduled');
    });
  });
});

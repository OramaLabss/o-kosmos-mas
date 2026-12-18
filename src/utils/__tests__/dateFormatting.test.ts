import { describe, expect, it } from 'vitest';
import {
  formatScheduledDate,
  formatShortDateEl,
  formatShortDateEn,
} from '../dateFormatting';

describe('dateFormatting', () => {
  it('formats Greek short dates in UTC', () => {
    expect(formatShortDateEl('2026-03-15T10:00:00Z')).toBe('15 Μαρ');
    expect(formatShortDateEl('2026-12-01T00:00:00Z')).toBe('1 Δεκ');
    expect(formatShortDateEl(null)).toBe('');
    expect(formatShortDateEl('invalid-date')).toBe('');
  });

  it('formats English short dates in UTC', () => {
    expect(formatShortDateEn('2026-03-15T10:00:00Z')).toBe('Mar 15');
    expect(formatShortDateEn('2026-12-01T00:00:00Z')).toBe('Dec 1');
    expect(formatShortDateEn(null)).toBe('');
    expect(formatShortDateEn('not-a-date')).toBe('');
  });

  it('formats scheduled dates with safe fallback', () => {
    expect(formatScheduledDate(null)).toBe('Scheduled');
    expect(formatScheduledDate(undefined)).toBe('Scheduled');
    expect(formatScheduledDate('2026-10-14T08:00:00Z')).toContain('14');
  });
});

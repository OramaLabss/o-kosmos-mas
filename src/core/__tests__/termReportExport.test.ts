import { describe, expect, it } from 'vitest';
import { buildTermProgressCsv } from '../termReportExport';

describe('buildTermProgressCsv', () => {
  it('prepends UTF-8 BOM, preserves Greek text, and escapes commas/quotes safely', () => {
    const csv = buildTermProgressCsv({
      schoolName: 'Σχολείο Αιγαίου, "Αθήνα"',
      className: 'Year 2',
      teacherDisplayName: 'Ms. Kosta',
      activeTerm: 2,
      students: [
        {
          studentId: 'stu-1',
          displayName: 'Ελένη',
          levelsCompleted: 5,
          totalStars: 18,
          gamesPlayed: 9,
          avgAccuracyPct: 92,
          bestScore: 100,
          favoriteGame: 'Ακούω & Βρίσκω • Listen & Match',
          storiesCompleted: 3,
          souvenirLabels: ['Golden Lyre', 'Scroll of Wisdom'],
          lastActiveLabel: 'Dec 15',
        },
      ],
    });

    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('School,Class,Teacher,Term,Student');
    expect(lines[1]).toContain('"Σχολείο Αιγαίου, ""Αθήνα"""');
    expect(lines[1]).toContain('Ελένη');
    expect(lines[1]).toContain('Golden Lyre; Scroll of Wisdom');
  });

  it('outputs header row cleanly when a class has zero students yet', () => {
    const csv = buildTermProgressCsv({
      schoolName: 'Aegean Academy',
      className: 'Year 1',
      teacherDisplayName: 'Mr. Nikos',
      activeTerm: 1,
      students: [],
    });
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('Levels Completed');
  });
});

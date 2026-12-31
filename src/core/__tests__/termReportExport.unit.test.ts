// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClassroomAnalyticsBundle, StudentAnalyticsSummary } from '../../services/platformSupabase';

const mockSanitizeSafeImageUrl = vi.fn<(raw: string | null | undefined) => string>();

vi.mock('../urlSafety', () => ({
  sanitizeSafeImageUrl: (raw: string | null | undefined) => mockSanitizeSafeImageUrl(raw),
}));

import {
  buildTermProgressCsv,
  downloadTermProgressCsv,
  openPrintableTermReport,
} from '../termReportExport';

const SAMPLE_STUDENT: StudentAnalyticsSummary = {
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
};

describe('termReportExport', () => {
  beforeEach(() => {
    mockSanitizeSafeImageUrl.mockReset();
    mockSanitizeSafeImageUrl.mockImplementation((raw) =>
      raw && raw.startsWith('https://') ? raw : '',
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('buildTermProgressCsv', () => {
    it('prepends UTF-8 BOM, preserves Greek text, and escapes commas/quotes/newlines', () => {
      const csv = buildTermProgressCsv({
        schoolName: 'Σχολείο Αιγαίου, "Αθήνα"',
        className: 'Year 2\nAlpha',
        teacherDisplayName: 'Ms. Kosta',
        activeTerm: 2,
        students: [SAMPLE_STUDENT],
      });

      expect(csv.startsWith('\uFEFF')).toBe(true);
      const lines = csv.slice(1).split('\r\n');
      expect(lines[0]).toContain('School,Class,Teacher,Term,Student');
      expect(csv).toContain('"Σχολείο Αιγαίου, ""Αθήνα"""');
      expect(csv).toContain('"Year 2\nAlpha"');
      expect(csv).toContain('Ελένη');
      expect(csv).toContain('Golden Lyre; Scroll of Wisdom');
    });

    it('neutralizes CSV formula injection payloads while keeping numeric values unquoted', () => {
      const csv = buildTermProgressCsv({
        schoolName: '=SUM(1+1)',
        className: '+CMD|calc',
        teacherDisplayName: '-1+2',
        activeTerm: 1,
        students: [
          {
            ...SAMPLE_STUDENT,
            displayName: '@evil("x")',
            favoriteGame: '\tmalicious',
            lastActiveLabel: '\rmalicious',
            levelsCompleted: -1,
          },
        ],
      });

      expect(csv).toContain("'=SUM(1+1)");
      expect(csv).toContain("'+CMD|calc");
      expect(csv).toContain("'-1+2");
      expect(csv).toContain('"\'@evil(""x"")"');
      expect(csv).toContain("'\tmalicious");
      expect(csv).toContain('"\'\rmalicious"');
      // Numeric values should remain bare numbers (not formula-prefixed strings)
      expect(csv).toContain(',-1,18,');
    });

    it('outputs only the header row when students is empty', () => {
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

    it('coerces null/undefined fields safely to empty CSV/HTML cells', () => {
      const csv = buildTermProgressCsv({
        schoolName: null as unknown as string,
        className: 'Year 1',
        teacherDisplayName: 'Ms. K',
        activeTerm: 1,
        students: [SAMPLE_STUDENT],
      });
      expect(csv).toContain('\r\n,Year 1,Ms. K,Term 1,');

      let html = '';
      const mockWin = {
        document: {
          open: vi.fn<() => void>(),
          write: vi.fn<(content: string) => void>((content) => {
            html = content;
          }),
          close: vi.fn<() => void>(),
        },
        focus: vi.fn<() => void>(),
      };
      vi.spyOn(window, 'open').mockReturnValue(mockWin as unknown as Window);
      openPrintableTermReport({
        schoolName: null as unknown as string,
        className: 'Year 1',
        teacherDisplayName: 'Ms. K',
        activeTerm: 1,
        analytics: {
          avgAccuracyPct: 0,
          totalLevelsCompleted: 0,
          totalGamesPlayed: 0,
          totalStoriesCompleted: 0,
          source: 'local',
          students: [],
        },
      });
      expect(html).toContain('Mythiko Chorio ×  •');
    });
  });

  describe('downloadTermProgressCsv', () => {
    it('creates a blob URL, clicks a hidden anchor, removes it, and revokes the URL after delay', () => {
      vi.useFakeTimers();
      const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:mock-csv');
      const revokeObjectURL = vi.fn<(url: string) => void>();
      Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
      Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      downloadTermProgressCsv('report.csv', 'a,b');

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(document.body.querySelectorAll('a')).toHaveLength(0);
      expect(revokeObjectURL).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1000);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-csv');
    });

    it('returns safely when document is unavailable', () => {
      vi.stubGlobal('document', undefined);
      expect(() => downloadTermProgressCsv('report.csv', 'a,b')).not.toThrow();
    });
  });

  describe('openPrintableTermReport', () => {
    const baseAnalytics: ClassroomAnalyticsBundle = {
      avgAccuracyPct: 92,
      totalLevelsCompleted: 5,
      totalGamesPlayed: 9,
      totalStoriesCompleted: 3,
      source: 'cloud',
      students: [SAMPLE_STUDENT],
    };

    it('returns false when window is undefined or popup is blocked', () => {
      vi.stubGlobal('window', undefined);
      expect(
        openPrintableTermReport({
          schoolName: 'A',
          className: 'B',
          teacherDisplayName: 'C',
          activeTerm: 1,
          analytics: baseAnalytics,
        }),
      ).toBe(false);

      vi.unstubAllGlobals();
      vi.spyOn(window, 'open').mockReturnValue(null);
      expect(
        openPrintableTermReport({
          schoolName: 'A',
          className: 'B',
          teacherDisplayName: 'C',
          activeTerm: 1,
          analytics: baseAnalytics,
        }),
      ).toBe(false);
    });

    it('writes escaped HTML report with validated logo, Greek names, and cloud source', () => {
      let writtenHtml = '';
      const mockWin = {
        document: {
          open: vi.fn<() => void>(),
          write: vi.fn<(html: string) => void>((html) => {
            writtenHtml = html;
          }),
          close: vi.fn<() => void>(),
        },
        focus: vi.fn<() => void>(),
      };
      vi.spyOn(window, 'open').mockReturnValue(mockWin as unknown as Window);

      const ok = openPrintableTermReport({
        schoolName: 'School <script>&"1"\'',
        schoolLogoUrl: 'https://cdn.example.com/logo.png',
        className: 'Year 2',
        teacherDisplayName: 'Ms. Kosta',
        activeTerm: 2,
        analytics: baseAnalytics,
      });

      expect(ok).toBe(true);
      expect(mockWin.document.open).toHaveBeenCalledTimes(1);
      expect(mockWin.document.close).toHaveBeenCalledTimes(1);
      expect(mockWin.focus).toHaveBeenCalledTimes(1);
      expect(writtenHtml).toContain('&lt;script&gt;&amp;&quot;1&quot;&#39;');
      expect(writtenHtml).toContain('src="https://cdn.example.com/logo.png"');
      expect(writtenHtml).toContain('Ελένη');
      expect(writtenHtml).toContain('Golden Lyre, Scroll of Wisdom');
      expect(writtenHtml).toContain('Synced Classroom Progress');
    });

    it('omits unsafe logo, renders empty-student message, and handles missing souvenirs & local source', () => {
      let writtenHtml = '';
      const mockWin = {
        document: {
          open: vi.fn<() => void>(),
          write: vi.fn<(html: string) => void>((html) => {
            writtenHtml = html;
          }),
          close: vi.fn<() => void>(),
        },
        focus: vi.fn<() => void>(),
      };
      vi.spyOn(window, 'open').mockReturnValue(mockWin as unknown as Window);

      openPrintableTermReport({
        schoolName: 'School',
        schoolLogoUrl: 'javascript:alert(1)',
        className: 'Year 1',
        teacherDisplayName: 'Teacher',
        activeTerm: 1,
        analytics: { ...baseAnalytics, source: 'local', students: [] },
      });
      expect(writtenHtml).not.toContain('<img');
      expect(writtenHtml).toContain('No students linked to this class yet.');
      expect(writtenHtml).toContain('Local Classroom Progress');

      openPrintableTermReport({
        schoolName: 'School',
        className: 'Year 1',
        teacherDisplayName: 'Teacher',
        activeTerm: 1,
        analytics: {
          ...baseAnalytics,
          students: [{ ...SAMPLE_STUDENT, souvenirLabels: [] }],
        },
      });
      expect(writtenHtml).toContain('<td>—</td>');
    });
  });
});

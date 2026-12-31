import { describe, expect, it } from 'vitest';
import type { AdminDashboardData, AdminParentAccountRecord } from '../../../core/types';
import {
  COUNTRY_OPTIONS,
  PLAN_LABELS,
  STATUS_TONE,
  TIER_LABELS,
  computeParentStats,
  formatShortDate,
  getParentLinkStatus,
  parseCsvOrLines,
  parseOptionalInt,
} from '../adminUtils';

function makeParent(overrides: Partial<AdminParentAccountRecord> = {}): AdminParentAccountRecord {
  return {
    userId: 'p-1',
    email: 'maria@example.com',
    parentName: 'Maria Papadopoulou',
    createdAt: '2026-01-10T12:00:00.000Z',
    lastSignInAt: '2026-02-01T12:00:00.000Z',
    hasParentPin: true,
    dailyLimitEnabled: true,
    dailyLimitMinutes: 30,
    childCount: 0,
    linkedChildCount: 0,
    selfPacedChildCount: 0,
    children: [],
    ...overrides,
  };
}

function makeDashboard(overrides: Partial<AdminDashboardData> = {}): AdminDashboardData {
  return {
    schools: [],
    requests: [],
    parents: [],
    summary: {
      totalSchools: 0,
      activeSchools: 0,
      trialSchools: 0,
      pausedSchools: 0,
      totalTeachers: 0,
      totalClassrooms: 0,
      totalStudents: 0,
      totalFamilies: 0,
      pendingRequests: 0,
      totalParentAccounts: 0,
      totalChildProfiles: 0,
      schoolLinkedStudents: 0,
      selfPacedStudents: 0,
      parentsWithSchoolLink: 0,
      activeChildrenLast7Days: 0,
    },
    ...overrides,
  };
}

describe('adminUtils', () => {
  describe('static label maps and options', () => {
    it('exposes expected tier, plan, status tone, and country mappings', () => {
      expect(TIER_LABELS).toEqual({
        lower_school: 'Lower School',
        middle_school: 'Middle School',
        gcse: 'GCSE',
      });
      expect(PLAN_LABELS).toEqual({
        pilot: 'Pilot',
        starter: 'Starter',
        school: 'School',
        enterprise: 'Enterprise',
      });
      expect(STATUS_TONE).toEqual({
        active: 'olive',
        trial: 'gold',
        paused: 'locked',
      });
      expect(COUNTRY_OPTIONS.map((c) => c.code)).toContain('GB');
      expect(COUNTRY_OPTIONS.map((c) => c.code)).toContain('GR');
      expect(COUNTRY_OPTIONS.at(-1)?.code).toBe('Other');
    });
  });

  describe('getParentLinkStatus', () => {
    it('returns gold status when parent has no students', () => {
      expect(getParentLinkStatus(makeParent({ childCount: 0, linkedChildCount: 0 }))).toEqual({
        label: 'No Students Yet',
        tone: 'gold',
      });
    });

    it('returns olive School Linked when all students are linked', () => {
      expect(getParentLinkStatus(makeParent({ childCount: 2, linkedChildCount: 2 }))).toEqual({
        label: 'School Linked',
        tone: 'olive',
      });
    });

    it('returns fractional olive status when some students are linked', () => {
      expect(getParentLinkStatus(makeParent({ childCount: 3, linkedChildCount: 1 }))).toEqual({
        label: '1/3 School Linked',
        tone: 'olive',
      });
    });

    it('returns cobalt Family Self-Paced when no students are linked', () => {
      expect(getParentLinkStatus(makeParent({ childCount: 2, linkedChildCount: 0 }))).toEqual({
        label: 'Family Self-Paced',
        tone: 'cobalt',
      });
    });
  });

  describe('formatShortDate', () => {
    it('returns em dash for undefined, null, empty, or malformed dates', () => {
      expect(formatShortDate(undefined)).toBe('—');
      expect(formatShortDate(null)).toBe('—');
      expect(formatShortDate('')).toBe('—');
      expect(formatShortDate('not-a-date')).toBe('—');
    });

    it('formats valid ISO dates in en-GB short format', () => {
      const formatted = formatShortDate('2026-03-15T10:30:00.000Z');
      expect(formatted).toContain('2026');
      expect(formatted).toContain('Mar');
      expect(formatted).toContain('15');
    });
  });

  describe('parseCsvOrLines', () => {
    it('splits by commas, semicolons, and newlines while trimming and dropping empties', () => {
      expect(parseCsvOrLines(' a@b.com, c@d.com ; \n e@f.com \n\n , ')).toEqual([
        'a@b.com',
        'c@d.com',
        'e@f.com',
      ]);
    });

    it('returns empty array for empty or whitespace-only input', () => {
      expect(parseCsvOrLines('')).toEqual([]);
      expect(parseCsvOrLines('   , ;\n  ')).toEqual([]);
    });
  });

  describe('parseOptionalInt', () => {
    it('parses valid positive integer strings', () => {
      expect(parseOptionalInt('1')).toBe(1);
      expect(parseOptionalInt('  42  ')).toBe(42);
    });

    it('returns null for empty, zero, negative, decimal, or malformed strings', () => {
      expect(parseOptionalInt('')).toBeNull();
      expect(parseOptionalInt('   ')).toBeNull();
      expect(parseOptionalInt('0')).toBeNull();
      expect(parseOptionalInt('-5')).toBeNull();
      expect(parseOptionalInt('3.5')).toBeNull();
      expect(parseOptionalInt('12abc')).toBeNull();
      expect(parseOptionalInt('abc')).toBeNull();
    });
  });

  describe('computeParentStats', () => {
    it('returns all zeros when dashboard is null', () => {
      expect(computeParentStats(null)).toEqual({
        totalParents: 0,
        totalStudents: 0,
        schoolLinkedStudents: 0,
        selfPacedStudents: 0,
        parentsWithSchoolLink: 0,
        selfPacedOnlyParents: 0,
        activeLast7Days: 0,
      });
    });

    it('prefers summary counters when present and clamps selfPacedOnlyParents at zero', () => {
      const dashboard = makeDashboard({
        parents: [makeParent({ childCount: 1, linkedChildCount: 0 })],
        summary: {
          ...makeDashboard().summary,
          totalParentAccounts: 5,
          totalChildProfiles: 9,
          schoolLinkedStudents: 4,
          selfPacedStudents: 5,
          parentsWithSchoolLink: 7,
          activeChildrenLast7Days: 6,
        },
      });
      expect(computeParentStats(dashboard)).toEqual({
        totalParents: 5,
        totalStudents: 9,
        schoolLinkedStudents: 4,
        selfPacedStudents: 5,
        parentsWithSchoolLink: 7,
        selfPacedOnlyParents: 0,
        activeLast7Days: 6,
      });
    });

    it('falls back to aggregating parents array when summary optional fields are undefined', () => {
      const partialSummary = {
        totalSchools: 1,
        activeSchools: 1,
        trialSchools: 0,
        pausedSchools: 0,
        totalTeachers: 1,
        totalClassrooms: 1,
        totalStudents: 3,
        totalFamilies: 2,
        pendingRequests: 0,
      } as AdminDashboardData['summary'];

      const dashboard = makeDashboard({
        summary: partialSummary,
        parents: [
          makeParent({ userId: 'p1', childCount: 2, linkedChildCount: 1 }),
          makeParent({ userId: 'p2', childCount: 1, linkedChildCount: 0 }),
        ],
      });

      expect(computeParentStats(dashboard)).toEqual({
        totalParents: 2,
        totalStudents: 3,
        schoolLinkedStudents: 1,
        selfPacedStudents: 2,
        parentsWithSchoolLink: 1,
        selfPacedOnlyParents: 1,
        activeLast7Days: 0,
      });
    });
  });
});

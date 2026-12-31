import type {
  AdminDashboardData,
  AdminParentAccountRecord,
  SchoolAccessStatus,
  SchoolPlanTier,
  SchoolTier,
} from '../../core/types';

export type AdminSection = 'schools' | 'parents' | 'activity' | 'errors' | 'content_audit';
export type SchoolSubTab = 'schools' | 'requests';
export type ParentLinkFilter = 'all' | 'linked' | 'self_paced' | 'no_children';

export interface ParentStats {
  totalParents: number;
  totalStudents: number;
  schoolLinkedStudents: number;
  selfPacedStudents: number;
  parentsWithSchoolLink: number;
  selfPacedOnlyParents: number;
  activeLast7Days: number;
}

export const TIER_LABELS: Record<SchoolTier, string> = {
  lower_school: 'Lower School',
  middle_school: 'Middle School',
  gcse: 'GCSE',
};

export const COUNTRY_OPTIONS = [
  { code: 'GB', label: 'GB — United Kingdom' },
  { code: 'GR', label: 'GR — Greece' },
  { code: 'CY', label: 'CY — Cyprus' },
  { code: 'DE', label: 'DE — Germany' },
  { code: 'US', label: 'US — United States' },
  { code: 'AU', label: 'AU — Australia' },
  { code: 'FR', label: 'FR — France' },
  { code: 'Other', label: 'Other' },
];

export const PLAN_LABELS: Record<SchoolPlanTier, string> = {
  pilot: 'Pilot',
  starter: 'Starter',
  school: 'School',
  enterprise: 'Enterprise',
};

export const STATUS_TONE: Record<SchoolAccessStatus, 'olive' | 'gold' | 'locked'> = {
  active: 'olive',
  trial: 'gold',
  paused: 'locked',
};

export function getParentLinkStatus(parent: AdminParentAccountRecord): {
  label: string;
  tone: 'olive' | 'cobalt' | 'gold';
} {
  if (parent.childCount === 0) {
    return { label: 'No Students Yet', tone: 'gold' };
  }
  if (parent.linkedChildCount === parent.childCount) {
    return { label: 'School Linked', tone: 'olive' };
  }
  if (parent.linkedChildCount > 0) {
    return {
      label: `${parent.linkedChildCount}/${parent.childCount} School Linked`,
      tone: 'olive',
    };
  }
  return { label: 'Family Self-Paced', tone: 'cobalt' };
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function parseCsvOrLines(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isNaN(n) || n < 1 ? null : n;
}

export function computeParentStats(dashboard: AdminDashboardData | null): ParentStats {
  const parents = dashboard?.parents ?? [];
  const totalParents = dashboard?.summary.totalParentAccounts ?? parents.length;
  const totalStudents =
    dashboard?.summary.totalChildProfiles ??
    parents.reduce((acc, p) => acc + p.childCount, 0);
  const schoolLinkedStudents =
    dashboard?.summary.schoolLinkedStudents ??
    parents.reduce((acc, p) => acc + p.linkedChildCount, 0);
  const selfPacedStudents =
    dashboard?.summary.selfPacedStudents ??
    Math.max(0, totalStudents - schoolLinkedStudents);
  const parentsWithSchoolLink =
    dashboard?.summary.parentsWithSchoolLink ??
    parents.filter((p) => p.linkedChildCount > 0).length;
  const activeLast7Days = dashboard?.summary.activeChildrenLast7Days ?? 0;

  return {
    totalParents,
    totalStudents,
    schoolLinkedStudents,
    selfPacedStudents,
    parentsWithSchoolLink,
    selfPacedOnlyParents: Math.max(0, totalParents - parentsWithSchoolLink),
    activeLast7Days,
  };
}

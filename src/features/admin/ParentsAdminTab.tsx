import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Lock,
  Mail,
  Star,
  Users,
} from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import { inferSchoolTierFromAge, type AdminDashboardData } from '../../core/types';
import { showToast } from '../../store/useToastStore';
import {
  computeParentStats,
  formatShortDate,
  getParentLinkStatus,
  TIER_LABELS,
  type ParentLinkFilter,
} from './adminUtils';

interface ParentsAdminTabProps {
  dashboard: AdminDashboardData | null;
  loading: boolean;
}

export function ParentsAdminTab({ dashboard, loading }: ParentsAdminTabProps) {
  const [parentSearchQuery, setParentSearchQuery] = useState('');
  const [parentFilter, setParentFilter] = useState<ParentLinkFilter>('all');
  const [collapsedParentIds, setCollapsedParentIds] = useState<Record<string, boolean>>({});
  const [copiedEmailUserId, setCopiedEmailUserId] = useState<string | null>(null);

  const parentStats = useMemo(() => computeParentStats(dashboard), [dashboard]);

  const filteredParents = useMemo(() => {
    const list = dashboard?.parents ?? [];
    const q = parentSearchQuery.trim().toLowerCase();
    return list.filter((p) => {
      if (parentFilter === 'linked' && p.linkedChildCount === 0) return false;
      if (parentFilter === 'self_paced' && (p.childCount === 0 || p.linkedChildCount > 0)) return false;
      if (parentFilter === 'no_children' && p.childCount > 0) return false;
      if (!q) return true;
      return (
        p.parentName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.children.some(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            (c.schoolName ?? '').toLowerCase().includes(q) ||
            (c.className ?? '').toLowerCase().includes(q),
        )
      );
    });
  }, [dashboard?.parents, parentSearchQuery, parentFilter]);

  const handleCopyParentEmail = async (userId: string, email: string) => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmailUserId(userId);
      window.setTimeout(() => setCopiedEmailUserId(null), 2000);
    } catch {
      showToast({ message: `Parent email: ${email}`, tone: 'cobalt' });
    }
  };

  const toggleParentCollapsed = (userId: string) => {
    setCollapsedParentIds((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  return (
    <>
      {/* Parent & Student KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Parent Accounts
          </p>
          <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {parentStats.totalParents}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            {parentStats.parentsWithSchoolLink} school-linked • {parentStats.selfPacedOnlyParents} self-paced
          </p>
        </MythCard>
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Student Profiles
          </p>
          <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {parentStats.totalStudents}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            Created by parents
          </p>
        </MythCard>
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Family Self-Paced
          </p>
          <p className="mt-1 text-2xl font-black text-aegean-cobalt tabular-nums">
            {parentStats.selfPacedStudents}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            Unlinked home learners
          </p>
        </MythCard>
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            School-Linked
          </p>
          <p className="mt-1 text-2xl font-black text-olive-green tabular-nums">
            {parentStats.schoolLinkedStudents}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            In a school classroom
          </p>
        </MythCard>
        <MythCard interactive={false} className="p-4">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
            Active (7 Days)
          </p>
          <p className="mt-1 text-2xl font-black text-olympus-gold-dark tabular-nums">
            {parentStats.activeLast7Days}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
            Students played recently
          </p>
        </MythCard>
      </section>

      {/* Parent Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-black text-aegean-navy">
          Showing {filteredParents.length} of {dashboard?.parents.length ?? 0} parent{' '}
          {(dashboard?.parents.length ?? 0) === 1 ? 'account' : 'accounts'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={parentSearchQuery}
            onChange={(e) => setParentSearchQuery(e.target.value)}
            placeholder="Search parent, email, student, school..."
            className="min-h-[40px] w-72 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
          <select
            aria-label="Filter parent accounts"
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value as ParentLinkFilter)}
            className="min-h-[40px] rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            <option value="all">All Parent Accounts</option>
            <option value="linked">Has School-Linked Student</option>
            <option value="self_paced">Family Self-Paced Only</option>
            <option value="no_children">No Student Profiles Yet</option>
          </select>
        </div>
      </div>

      {/* Parent Accounts & Created Student Profiles List */}
      <section className="flex flex-col gap-4">
        {loading && !dashboard ? (
          <MythCard interactive={false} className="p-8 text-center text-sm font-bold text-aegean-navy-muted">
            Loading parent accounts...
          </MythCard>
        ) : filteredParents.length === 0 ? (
          <MythCard interactive={false} className="p-8 text-center">
            <Users className="mx-auto h-9 w-9 text-aegean-cobalt" />
            <p className="mt-2 text-base font-black text-aegean-navy">No matching parent accounts</p>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Parent accounts and the student profiles they create will appear here automatically.
            </p>
          </MythCard>
        ) : (
          filteredParents.map((parent) => {
            const isCollapsed = Boolean(collapsedParentIds[parent.userId]);
            const linkBadge = getParentLinkStatus(parent);
            const initials =
              parent.parentName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() ?? '')
                .join('') || 'P';

            return (
              <MythCard key={parent.userId} interactive={false} className="flex flex-col gap-4 p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-border bg-aegean-mist text-sm font-black text-aegean-cobalt">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-black text-aegean-navy">{parent.parentName}</h2>
                        <MythBadge tone={linkBadge.tone}>{linkBadge.label}</MythBadge>
                        {parent.hasParentPin ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-aegean-border bg-aegean-mist px-2 py-0.5 text-[11px] font-black text-aegean-navy-muted">
                            <Lock className="h-3 w-3 text-aegean-cobalt" />
                            PIN Set
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-aegean-navy-muted">
                        <span className="inline-flex items-center gap-1 font-extrabold text-aegean-navy">
                          <Mail className="h-3.5 w-3.5 text-aegean-cobalt" />
                          {parent.email || 'No email on file'}
                        </span>
                        {parent.email ? (
                          <button
                            type="button"
                            onClick={() => void handleCopyParentEmail(parent.userId, parent.email)}
                            className="inline-flex items-center gap-1 font-extrabold text-aegean-cobalt hover:underline"
                          >
                            {copiedEmailUserId === parent.userId ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedEmailUserId === parent.userId ? 'Copied' : 'Copy'}
                          </button>
                        ) : null}
                        <span>•</span>
                        <span>Joined {formatShortDate(parent.createdAt)}</span>
                        <span>•</span>
                        <span>Last sign-in: {formatShortDate(parent.lastSignInAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Parent Quick Summary + Toggle */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-3.5 py-2 text-xs font-extrabold tabular-nums text-aegean-navy">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-aegean-cobalt" />
                        {parent.childCount} {parent.childCount === 1 ? 'student' : 'students'}
                      </span>
                      <span className="text-aegean-border">|</span>
                      <span className="inline-flex items-center gap-1 text-aegean-navy-muted">
                        <Clock className="h-3.5 w-3.5" />
                        {parent.dailyLimitEnabled ? `${parent.dailyLimitMinutes}m/day` : 'No daily cap'}
                      </span>
                    </div>

                    {parent.children.length > 0 ? (
                      <MythButton
                        variant="white"
                        size="sm"
                        icon={isCollapsed ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
                        onClick={() => toggleParentCollapsed(parent.userId)}
                      >
                        {isCollapsed ? `Show Students (${parent.children.length})` : 'Hide Students'}
                      </MythButton>
                    ) : null}
                  </div>
                </div>

                {/* Nested Student Accounts Created by This Parent */}
                {parent.children.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-aegean-border bg-aegean-mist/40 px-3.5 py-2.5 text-xs font-bold text-aegean-navy-muted">
                    This parent has not created any student profiles yet.
                  </p>
                ) : !isCollapsed ? (
                  <div className="flex flex-col gap-2 border-t-2 border-aegean-border pt-3.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Student Accounts ({parent.children.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {parent.children.map((child) => {
                        const tierLabel = TIER_LABELS[inferSchoolTierFromAge(child.age)];
                        return (
                          <div
                            key={child.id}
                            className="flex flex-col justify-between gap-2 rounded-xl border-2 border-aegean-border bg-aegean-mist/45 p-3.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="truncate text-sm font-black text-aegean-navy">
                                    {child.displayName}
                                  </p>
                                  <span className="rounded-full bg-cycladic-white px-2 py-0.5 text-[11px] font-black text-aegean-navy-muted">
                                    Age {child.age} • {tierLabel}
                                  </span>
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  {child.classroomId ? (
                                    <MythBadge tone="olive">
                                      {child.schoolName ? `${child.schoolName} — ` : ''}
                                      {child.className ?? 'Linked Classroom'}
                                    </MythBadge>
                                  ) : (
                                    <MythBadge tone="cobalt">Family Self-Paced</MythBadge>
                                  )}
                                </div>
                              </div>
                              <div className="shrink-0 text-right text-[11px] font-bold text-aegean-navy-muted">
                                <div>Created {formatShortDate(child.createdAt)}</div>
                                <div>Active {formatShortDate(child.lastActive)}</div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 border-t border-aegean-border/70 pt-2 text-xs font-extrabold tabular-nums text-aegean-navy">
                              <span className="inline-flex items-center gap-1 text-olympus-gold-dark">
                                <Star className="h-3.5 w-3.5" />
                                {child.starBalance} stars
                              </span>
                              <span className="inline-flex items-center gap-1 text-olive-green">
                                <Award className="h-3.5 w-3.5" />
                                {child.laurelPoints} laurels
                              </span>
                              <span className="text-aegean-navy-muted">
                                {child.completedLevelsCount}{' '}
                                {child.completedLevelsCount === 1 ? 'level' : 'levels'} done
                              </span>
                              {child.streakDays > 0 ? (
                                <span className="text-aegean-cobalt">
                                  {child.streakDays}d streak
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </MythCard>
            );
          })
        )}
      </section>
    </>
  );
}

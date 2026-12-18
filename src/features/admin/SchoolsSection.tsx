import { useMemo, useState } from 'react';
import { MythCard } from '../../components/ui/MythPrimitives';
import type {
  AdminDashboardData,
  AdminSchoolRecord,
  SchoolAccessStatus,
  SchoolOnboardingRequest,
} from '../../core/types';
import type { SchoolSubTab } from './adminUtils';
import { ApproveRequestModal } from './ApproveRequestModal';
import { CreateSchoolModal } from './CreateSchoolModal';
import { EditSchoolModal } from './EditSchoolModal';
import { OnboardingRequestsTab } from './OnboardingRequestsTab';
import { SchoolsAdminTab } from './SchoolsAdminTab';

interface SchoolsSectionProps {
  dashboard: AdminDashboardData | null;
  loading: boolean;
  showCreateModal: boolean;
  onCloseCreateModal: () => void;
  onRefresh: () => Promise<void>;
}

export function SchoolsSection({
  dashboard,
  loading,
  showCreateModal,
  onCloseCreateModal,
  onRefresh,
}: SchoolsSectionProps) {
  const [schoolSubTab, setSchoolSubTab] = useState<SchoolSubTab>('schools');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SchoolAccessStatus>('all');
  const [editingSchool, setEditingSchool] = useState<AdminSchoolRecord | null>(null);
  const [approvingReq, setApprovingReq] = useState<SchoolOnboardingRequest | null>(null);

  const filteredSchools = useMemo(() => {
    const list = dashboard?.schools ?? [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter !== 'all' && s.accessStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.teacherJoinCode.toLowerCase().includes(q) ||
        s.allowedDomains.some((d) => d.toLowerCase().includes(q)) ||
        s.teachers.some(
          (t) => t.email.toLowerCase().includes(q) || t.displayName.toLowerCase().includes(q),
        ) ||
        s.allowedEmails.some((e) => e.email.toLowerCase().includes(q))
      );
    });
  }, [dashboard?.schools, searchQuery, statusFilter]);

  const summary = dashboard?.summary;
  const requests = dashboard?.requests ?? [];

  return (
    <>
      {/* School Summary KPI Strip */}
      {summary ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <MythCard interactive={false} className="p-4">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Schools</p>
            <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">{summary.totalSchools}</p>
            <p className="mt-0.5 text-[11px] font-bold text-olive-green">
              {summary.activeSchools} active • {summary.trialSchools} trial • {summary.pausedSchools} paused
            </p>
          </MythCard>
          <MythCard interactive={false} className="p-4">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Linked Teachers</p>
            <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">{summary.totalTeachers}</p>
            <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">Active school staff</p>
          </MythCard>
          <MythCard interactive={false} className="p-4">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Classrooms</p>
            <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">{summary.totalClassrooms}</p>
            <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">Grouped by school</p>
          </MythCard>
          <MythCard interactive={false} className="p-4">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Linked Students</p>
            <p className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">{summary.totalStudents}</p>
            <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">{summary.totalFamilies} school families</p>
          </MythCard>
          <MythCard interactive={false} className="p-4">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Pending Requests</p>
            <p className="mt-1 text-2xl font-black text-olympus-gold-dark tabular-nums">{summary.pendingRequests}</p>
            <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">Awaiting approval</p>
          </MythCard>
        </section>
      ) : null}

      {/* School Sub-Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border-2 border-aegean-border bg-cycladic-white p-1">
          <button
            type="button"
            onClick={() => setSchoolSubTab('schools')}
            className={`myth-tactile rounded-xl px-4 py-2 text-sm font-black ${
              schoolSubTab === 'schools' ? 'bg-aegean-cobalt text-cycladic-white' : 'text-aegean-navy-muted'
            }`}
          >
            Schools ({dashboard?.schools.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSchoolSubTab('requests')}
            className={`myth-tactile rounded-xl px-4 py-2 text-sm font-black ${
              schoolSubTab === 'requests' ? 'bg-aegean-cobalt text-cycladic-white' : 'text-aegean-navy-muted'
            }`}
          >
            Onboarding Requests ({summary?.pendingRequests ?? 0} pending)
          </button>
        </div>

        {schoolSubTab === 'schools' ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search school, domain, code, email..."
              className="min-h-[40px] w-64 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
            <select
              aria-label="Filter schools by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | SchoolAccessStatus)}
              className="min-h-[40px] rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        ) : null}
      </div>

      {schoolSubTab === 'schools' ? (
        <SchoolsAdminTab
          schools={filteredSchools}
          loading={loading}
          hasDashboard={Boolean(dashboard)}
          onEditSchool={setEditingSchool}
          onRefresh={onRefresh}
        />
      ) : (
        <OnboardingRequestsTab
          requests={requests}
          onApproveRequest={setApprovingReq}
          onRefresh={onRefresh}
        />
      )}

      <CreateSchoolModal
        open={showCreateModal}
        onClose={onCloseCreateModal}
        onCreated={onRefresh}
      />

      <EditSchoolModal
        school={editingSchool}
        onClose={() => setEditingSchool(null)}
        onSaved={onRefresh}
      />

      <ApproveRequestModal
        request={approvingReq}
        onClose={() => setApprovingReq(null)}
        onApproved={onRefresh}
      />
    </>
  );
}

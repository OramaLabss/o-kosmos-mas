import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  GraduationCap,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
  MythModal,
} from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type {
  AdminDashboardData,
  AdminSchoolRecord,
  SchoolAccessStatus,
  SchoolOnboardingRequest,
  SchoolPlanTier,
} from '../../core/types';
import {
  adminAddSchoolEmail,
  adminCreateSchool,
  adminRemoveSchoolEmail,
  adminReviewSchoolRequest,
  adminUpdateSchool,
  fetchAdminDashboard,
} from '../../services/platformAdmin';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type AdminTab = 'schools' | 'requests';

const COUNTRY_OPTIONS = [
  { code: 'GB', label: 'GB — United Kingdom' },
  { code: 'GR', label: 'GR — Greece' },
  { code: 'CY', label: 'CY — Cyprus' },
  { code: 'DE', label: 'DE — Germany' },
  { code: 'US', label: 'US — United States' },
  { code: 'AU', label: 'AU — Australia' },
  { code: 'FR', label: 'FR — France' },
  { code: 'Other', label: 'Other' },
];

const PLAN_LABELS: Record<SchoolPlanTier, string> = {
  pilot: 'Pilot',
  starter: 'Starter',
  school: 'School',
  enterprise: 'Enterprise',
};

const STATUS_TONE: Record<SchoolAccessStatus, 'olive' | 'gold' | 'locked'> = {
  active: 'olive',
  trial: 'gold',
  paused: 'locked',
};

function parseCsvOrLines(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number.parseInt(trimmed, 10);
  return Number.isNaN(n) || n < 1 ? null : n;
}

export function PlatformAdminScreen() {
  const navigate = useNavigate();
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);

  const [tab, setTab] = useState<AdminTab>('schools');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SchoolAccessStatus>('all');
  const [expandedSchoolId, setExpandedSchoolId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Per-school inline add-email state
  const [newEmailBySchool, setNewEmailBySchool] = useState<Record<string, string>>({});
  const [newRoleBySchool, setNewRoleBySchool] = useState<Record<string, 'teacher' | 'school_admin'>>({});
  const [addingEmailSchoolId, setAddingEmailSchoolId] = useState<string | null>(null);

  // Create School Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createCountry, setCreateCountry] = useState('GB');
  const [createStatus, setCreateStatus] = useState<SchoolAccessStatus>('active');
  const [createPlan, setCreatePlan] = useState<SchoolPlanTier>('pilot');
  const [createDomains, setCreateDomains] = useState('');
  const [createEmails, setCreateEmails] = useState('');
  const [createMaxTeachers, setCreateMaxTeachers] = useState('');
  const [createMaxStudents, setCreateMaxStudents] = useState('');
  const [createNotes, setCreateNotes] = useState('');
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit School Modal state
  const [editingSchool, setEditingSchool] = useState<AdminSchoolRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editCountry, setEditCountry] = useState('GB');
  const [editStatus, setEditStatus] = useState<SchoolAccessStatus>('active');
  const [editPlan, setEditPlan] = useState<SchoolPlanTier>('pilot');
  const [editDomains, setEditDomains] = useState('');
  const [editMaxTeachers, setEditMaxTeachers] = useState('');
  const [editMaxStudents, setEditMaxStudents] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Approve Request Modal state
  const [approvingReq, setApprovingReq] = useState<SchoolOnboardingRequest | null>(null);
  const [approveStatus, setApproveStatus] = useState<SchoolAccessStatus>('active');
  const [approvePlan, setApprovePlan] = useState<SchoolPlanTier>('pilot');
  const [approveDomains, setApproveDomains] = useState('');
  const [approveMaxTeachers, setApproveMaxTeachers] = useState('');
  const [approveMaxStudents, setApproveMaxStudents] = useState('');
  const [approveNotes, setApproveNotes] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadDashboard = useCallback(async (showFeedback = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminDashboard();
      if (!res.ok || !res.data) {
        setError(res.error ?? 'Could not load Platform Admin dashboard.');
        return;
      }
      setDashboard(res.data);
      if (showFeedback) {
        showToast({ message: 'Admin dashboard refreshed', tone: 'olive' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isPlatformAdmin) {
      void loadDashboard(false);
    } else {
      setLoading(false);
    }
  }, [isPlatformAdmin, loadDashboard]);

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
        s.teachers.some((t) => t.email.toLowerCase().includes(q) || t.displayName.toLowerCase().includes(q)) ||
        s.allowedEmails.some((e) => e.email.toLowerCase().includes(q))
      );
    });
  }, [dashboard?.schools, searchQuery, statusFilter]);

  const openEditSchoolModal = (school: AdminSchoolRecord) => {
    setEditingSchool(school);
    setEditName(school.name);
    setEditCountry(school.countryCode);
    setEditStatus(school.accessStatus);
    setEditPlan(school.planTier);
    setEditDomains(school.allowedDomains.join(', '));
    setEditMaxTeachers(school.maxTeachers != null ? String(school.maxTeachers) : '');
    setEditMaxStudents(school.maxStudents != null ? String(school.maxStudents) : '');
    setEditNotes(school.adminNotes ?? '');
  };

  const openApproveModal = (req: SchoolOnboardingRequest) => {
    setApprovingReq(req);
    setApproveStatus('active');
    setApprovePlan('pilot');
    setApproveDomains(req.requestedDomain ?? '');
    setApproveMaxTeachers(req.estimatedTeachers ? String(Math.max(req.estimatedTeachers, 1)) : '');
    setApproveMaxStudents(req.estimatedStudents ? String(Math.max(req.estimatedStudents, 10)) : '');
    setApproveNotes(req.notes ?? '');
  };

  const handleCopyCode = async (schoolId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(schoolId);
      window.setTimeout(() => setCopiedCodeId(null), 2000);
    } catch {
      showToast({ message: `Teacher Join Code: ${code}`, tone: 'cobalt' });
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setSubmittingCreate(true);
    try {
      const res = await adminCreateSchool({
        name: createName,
        countryCode: createCountry,
        accessStatus: createStatus,
        planTier: createPlan,
        allowedDomains: parseCsvOrLines(createDomains),
        allowedEmails: parseCsvOrLines(createEmails),
        maxTeachers: parseOptionalInt(createMaxTeachers),
        maxStudents: parseOptionalInt(createMaxStudents),
        adminNotes: createNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not create school', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({
        message: `${createName.trim()} created!`,
        subMessage: res.teacherJoinCode ? `Teacher Join Code: ${res.teacherJoinCode}` : undefined,
        tone: 'olive',
      });
      setShowCreateModal(false);
      setCreateName('');
      setCreateDomains('');
      setCreateEmails('');
      setCreateMaxTeachers('');
      setCreateMaxStudents('');
      setCreateNotes('');
      await loadDashboard(false);
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSchool) return;
    setSubmittingEdit(true);
    try {
      const parsedMaxT = parseOptionalInt(editMaxTeachers);
      const parsedMaxS = parseOptionalInt(editMaxStudents);
      const res = await adminUpdateSchool({
        schoolId: editingSchool.id,
        name: editName.trim(),
        countryCode: editCountry,
        accessStatus: editStatus,
        planTier: editPlan,
        allowedDomains: parseCsvOrLines(editDomains),
        maxTeachers: parsedMaxT,
        maxStudents: parsedMaxS,
        clearMaxTeachers: parsedMaxT === null,
        clearMaxStudents: parsedMaxS === null,
        adminNotes: editNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not update school', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({ message: `${editName.trim()} updated`, tone: 'olive' });
      setEditingSchool(null);
      await loadDashboard(false);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleAddAllowedEmail = async (schoolId: string, e: FormEvent) => {
    e.preventDefault();
    const rawEmail = (newEmailBySchool[schoolId] ?? '').trim();
    if (!rawEmail) return;
    setAddingEmailSchoolId(schoolId);
    try {
      const role = newRoleBySchool[schoolId] ?? 'teacher';
      const res = await adminAddSchoolEmail({ schoolId, email: rawEmail, role });
      if (!res.ok) {
        showToast({ message: 'Could not add teacher email', subMessage: res.error, tone: 'danger' });
        return;
      }
      setNewEmailBySchool((prev) => ({ ...prev, [schoolId]: '' }));
      showToast({
        message: 'Teacher email approved',
        subMessage: res.linkedExistingUser
          ? `${rawEmail} already had an account and was linked immediately.`
          : `${rawEmail} will auto-link when they sign up.`,
        tone: 'olive',
      });
      await loadDashboard(false);
    } finally {
      setAddingEmailSchoolId(null);
    }
  };

  const handleRemoveAllowedEmail = async (schoolId: string, emailId: string) => {
    const res = await adminRemoveSchoolEmail({ schoolId, emailId });
    if (!res.ok) {
      showToast({ message: 'Could not remove email', subMessage: res.error, tone: 'danger' });
      return;
    }
    await loadDashboard(false);
  };

  const handleApproveRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!approvingReq) return;
    setSubmittingReview(true);
    try {
      const res = await adminReviewSchoolRequest({
        requestId: approvingReq.id,
        decision: 'approved',
        accessStatus: approveStatus,
        planTier: approvePlan,
        allowedDomains: parseCsvOrLines(approveDomains),
        maxTeachers: parseOptionalInt(approveMaxTeachers),
        maxStudents: parseOptionalInt(approveMaxStudents),
        adminNotes: approveNotes,
      });
      if (!res.ok) {
        showToast({ message: 'Could not approve request', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({
        message: `${approvingReq.schoolName} approved & activated!`,
        subMessage: res.teacherJoinCode ? `Teacher Join Code: ${res.teacherJoinCode}` : undefined,
        tone: 'olive',
      });
      setApprovingReq(null);
      await loadDashboard(false);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeclineRequest = async (req: SchoolOnboardingRequest) => {
    setSubmittingReview(true);
    try {
      const res = await adminReviewSchoolRequest({
        requestId: req.id,
        decision: 'declined',
      });
      if (!res.ok) {
        showToast({ message: 'Could not decline request', subMessage: res.error, tone: 'danger' });
        return;
      }
      showToast({ message: `Request for ${req.schoolName} declined`, tone: 'cobalt' });
      await loadDashboard(false);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!isPlatformAdmin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-aegean-mist px-4 text-center">
        <MythCard interactive={false} className="max-w-md p-6">
          <ShieldCheck className="mx-auto h-10 w-10 text-danger" />
          <h1 className="mt-3 text-xl font-black text-aegean-navy">Platform Admin Only</h1>
          <p className="mt-2 text-sm font-bold text-aegean-navy-muted">
            Signed in as <span className="text-aegean-navy">{authUser?.email ?? 'Guest'}</span>. This control panel is restricted to Mythiko Chorio platform owners.
          </p>
          <MythButton
            variant="cobalt"
            size="portal"
            className="mt-5 w-full"
            onClick={() => navigate(accountRole === 'teacher' ? '/teacher' : '/profiles', { replace: true })}
          >
            Return to App
          </MythButton>
        </MythCard>
      </div>
    );
  }

  const summary = dashboard?.summary;
  const requests = dashboard?.requests ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-aegean-mist text-aegean-navy">
      {/* Header */}
      <header className="border-b-[2.5px] border-aegean-border bg-aegean-navy text-cycladic-white">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <MythCrest dark primary="en" clickable />
            <span className="hidden h-6 w-px bg-white/20 sm:inline-block" aria-hidden="true" />
            <MythBadge tone="gold">PLATFORM ADMIN</MythBadge>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {authUser?.email ? (
              <span className="hidden text-xs font-extrabold text-moonlight-muted sm:inline">
                {authUser.email}
              </span>
            ) : null}
            <MythButton
              variant="white"
              size="sm"
              disabled={loading}
              icon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
              onClick={() => void loadDashboard(true)}
            >
              Refresh
            </MythButton>
            <MythButton
              variant="white"
              size="sm"
              icon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={() => navigate(accountRole === 'teacher' ? '/teacher' : '/profiles')}
            >
              Back to App
            </MythButton>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Title & Primary Action */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-aegean-cobalt">
              School Access &amp; Monetisation Control
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-aegean-navy sm:text-3xl">
              Platform Owner Console
            </h1>
          </div>
          <MythButton
            variant="cobalt"
            size="portal"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setShowCreateModal(true)}
          >
            + Onboard New School
          </MythButton>
        </div>

        {/* Summary KPI Strip */}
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
              <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">{summary.totalFamilies} families</p>
            </MythCard>
            <MythCard interactive={false} className="p-4">
              <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">Pending Requests</p>
              <p className="mt-1 text-2xl font-black text-olympus-gold-dark tabular-nums">{summary.pendingRequests}</p>
              <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">Awaiting approval</p>
            </MythCard>
          </section>
        ) : null}

        {error ? (
          <div className="rounded-2xl border-2 border-danger/40 bg-[#FEF2F2] p-4 text-sm font-extrabold text-danger">
            {error}
          </div>
        ) : null}

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl border-2 border-aegean-border bg-cycladic-white p-1">
            <button
              type="button"
              onClick={() => setTab('schools')}
              className={`myth-tactile rounded-xl px-4 py-2 text-sm font-black ${
                tab === 'schools' ? 'bg-aegean-cobalt text-cycladic-white' : 'text-aegean-navy-muted'
              }`}
            >
              Schools ({dashboard?.schools.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`myth-tactile rounded-xl px-4 py-2 text-sm font-black ${
                tab === 'requests' ? 'bg-aegean-cobalt text-cycladic-white' : 'text-aegean-navy-muted'
              }`}
            >
              Onboarding Requests ({summary?.pendingRequests ?? 0} pending)
            </button>
          </div>

          {tab === 'schools' ? (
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

        {/* SCHOOLS TAB */}
        {tab === 'schools' ? (
          <section className="flex flex-col gap-4">
            {loading && !dashboard ? (
              <MythCard interactive={false} className="p-8 text-center text-sm font-bold text-aegean-navy-muted">
                Loading schools...
              </MythCard>
            ) : filteredSchools.length === 0 ? (
              <MythCard interactive={false} className="p-8 text-center">
                <Building2 className="mx-auto h-9 w-9 text-aegean-cobalt" />
                <p className="mt-2 text-base font-black text-aegean-navy">No matching schools yet</p>
                <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                  Click &ldquo;+ Onboard New School&rdquo; to set up a school by custom domain or approved teacher emails.
                </p>
              </MythCard>
            ) : (
              filteredSchools.map((school) => {
                const isExpanded = expandedSchoolId === school.id;
                return (
                  <MythCard key={school.id} interactive={false} className="flex flex-col gap-4 p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex items-start gap-3.5">
                        <SchoolLogoAvatar schoolName={school.name} logoUrl={school.logoUrl} size="md" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-black text-aegean-navy">{school.name}</h2>
                            <MythBadge tone={STATUS_TONE[school.accessStatus]}>
                              {school.accessStatus.toUpperCase()}
                            </MythBadge>
                            <MythBadge tone="cobalt">{PLAN_LABELS[school.planTier]}</MythBadge>
                            <span className="text-xs font-extrabold text-aegean-navy-muted">
                              {school.countryCode}
                            </span>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold text-aegean-navy-muted">
                            <span className="inline-flex items-center gap-1 rounded-lg border border-olympus-gold-border bg-olympus-cream px-2 py-0.5 font-mono font-black text-aegean-navy">
                              <KeyRound className="h-3 w-3 text-olympus-gold-dark" />
                              {school.teacherJoinCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleCopyCode(school.id, school.teacherJoinCode)}
                              className="inline-flex items-center gap-1 font-extrabold text-aegean-cobalt hover:underline"
                            >
                              {copiedCodeId === school.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              {copiedCodeId === school.id ? 'Copied' : 'Copy Code'}
                            </button>
                            <span>•</span>
                            {school.allowedDomains.length > 0 ? (
                              <span className="inline-flex items-center gap-1 text-olive-green">
                                <Globe className="h-3.5 w-3.5" />
                                {school.allowedDomains.map((d) => `@${d}`).join(', ')}
                              </span>
                            ) : (
                              <span>No custom domain (email allowlist / join code)</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Usage Counters + Actions */}
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-3.5 py-2 text-xs font-extrabold tabular-nums">
                          <span className="inline-flex items-center gap-1 text-aegean-navy">
                            <GraduationCap className="h-3.5 w-3.5 text-aegean-cobalt" />
                            {school.teacherCount}
                            {school.maxTeachers != null ? `/${school.maxTeachers}` : ''} teachers
                          </span>
                          <span className="text-aegean-border">|</span>
                          <span className="inline-flex items-center gap-1 text-aegean-navy">
                            <Users className="h-3.5 w-3.5 text-olive-green" />
                            {school.studentCount}
                            {school.maxStudents != null ? `/${school.maxStudents}` : ''} students
                          </span>
                          <span className="text-aegean-border">|</span>
                          <span className="text-aegean-navy-muted">{school.classroomCount} classes</span>
                        </div>

                        <MythButton
                          variant="white"
                          size="sm"
                          icon={<Pencil className="h-3.5 w-3.5" />}
                          onClick={() => openEditSchoolModal(school)}
                        >
                          Edit
                        </MythButton>
                        <MythButton
                          variant="cobalt"
                          size="sm"
                          icon={isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          onClick={() => setExpandedSchoolId(isExpanded ? null : school.id)}
                        >
                          {isExpanded ? 'Hide Roster' : 'Teachers & Emails'}
                        </MythButton>
                      </div>
                    </div>

                    {school.adminNotes ? (
                      <p className="rounded-xl border border-aegean-border bg-aegean-mist/50 px-3 py-2 text-xs font-bold text-aegean-navy-muted">
                        <strong className="text-aegean-navy">Notes:</strong> {school.adminNotes}
                      </p>
                    ) : null}

                    {/* Expanded Roster & Pre-Approved Emails */}
                    {isExpanded ? (
                      <div className="grid grid-cols-1 gap-4 border-t-2 border-aegean-border pt-4 lg:grid-cols-2">
                        {/* Linked Teachers */}
                        <div className="flex flex-col gap-2.5">
                          <h3 className="text-sm font-black text-aegean-navy">
                            Linked Teachers ({school.teachers.length})
                          </h3>
                          {school.teachers.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-aegean-border bg-aegean-mist/40 p-3 text-xs font-bold text-aegean-navy-muted">
                              No teachers linked yet. Teachers with matching domain/email or the join code will appear here.
                            </p>
                          ) : (
                            school.teachers.map((t) => (
                              <div
                                key={t.userId}
                                className="flex items-center justify-between gap-2 rounded-xl border border-aegean-border bg-aegean-mist/45 px-3 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-black text-aegean-navy">
                                    {t.displayName}{' '}
                                    <span className="text-xs font-bold text-aegean-cobalt">
                                      ({t.role === 'school_admin' ? 'School Admin' : 'Teacher'})
                                    </span>
                                  </p>
                                  <p className="truncate text-xs font-bold text-aegean-navy-muted">{t.email}</p>
                                </div>
                                <div className="shrink-0 text-right text-xs font-extrabold tabular-nums text-aegean-navy">
                                  <div>{t.classCount} classes</div>
                                  <div className="text-aegean-navy-muted">{t.studentCount} students</div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Pre-Approved Teacher Emails (No Custom Domain) */}
                        <div className="flex flex-col gap-2.5">
                          <h3 className="text-sm font-black text-aegean-navy">
                            Pre-Approved Teacher Emails ({school.allowedEmails.length})
                          </h3>
                          <form
                            onSubmit={(e) => void handleAddAllowedEmail(school.id, e)}
                            className="flex flex-wrap gap-2"
                          >
                            <input
                              type="email"
                              required
                              value={newEmailBySchool[school.id] ?? ''}
                              onChange={(e) =>
                                setNewEmailBySchool((prev) => ({ ...prev, [school.id]: e.target.value }))
                              }
                              placeholder="teacher@gmail.com"
                              className="min-h-[38px] flex-1 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-xs font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                            />
                            <select
                              aria-label="Teacher role"
                              value={newRoleBySchool[school.id] ?? 'teacher'}
                              onChange={(e) =>
                                setNewRoleBySchool((prev) => ({
                                  ...prev,
                                  [school.id]: e.target.value as 'teacher' | 'school_admin',
                                }))
                              }
                              className="min-h-[38px] rounded-xl border-2 border-aegean-border bg-cycladic-white px-2.5 text-xs font-extrabold text-aegean-navy"
                            >
                              <option value="teacher">Teacher</option>
                              <option value="school_admin">School Admin</option>
                            </select>
                            <MythButton
                              type="submit"
                              variant="olive"
                              size="sm"
                              disabled={addingEmailSchoolId === school.id}
                              icon={<UserPlus className="h-3.5 w-3.5" />}
                            >
                              Approve Email
                            </MythButton>
                          </form>

                          {school.allowedEmails.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-aegean-border bg-aegean-mist/40 p-3 text-xs font-bold text-aegean-navy-muted">
                              Add individual teacher emails here if this school doesn&apos;t have a custom email domain.
                            </p>
                          ) : (
                            <div className="flex flex-col gap-1.5">
                              {school.allowedEmails.map((ae) => (
                                <div
                                  key={ae.id}
                                  className="flex items-center justify-between gap-2 rounded-xl border border-aegean-border bg-cycladic-white px-3 py-2 text-xs"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    <Mail className="h-3.5 w-3.5 shrink-0 text-aegean-cobalt" />
                                    <span className="truncate font-extrabold text-aegean-navy">{ae.email}</span>
                                    <span className="rounded-full bg-aegean-mist px-2 py-0.5 text-[10px] font-black text-aegean-navy-muted">
                                      {ae.role}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={`Remove ${ae.email}`}
                                    onClick={() => void handleRemoveAllowedEmail(school.id, ae.id)}
                                    className="rounded-lg p-1 text-danger hover:bg-[#FEF2F2]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </MythCard>
                );
              })
            )}
          </section>
        ) : (
          /* ONBOARDING REQUESTS TAB */
          <section className="flex flex-col gap-4">
            {requests.length === 0 ? (
              <MythCard interactive={false} className="p-8 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-olive-green" />
                <p className="mt-2 text-base font-black text-aegean-navy">No school onboarding requests yet</p>
                <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                  When teachers submit a School Onboarding Request, it will appear here for your approval.
                </p>
              </MythCard>
            ) : (
              requests.map((req) => (
                <MythCard key={req.id} interactive={false} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-black text-aegean-navy">{req.schoolName}</h2>
                      <MythBadge
                        tone={
                          req.status === 'approved'
                            ? 'olive'
                            : req.status === 'declined'
                              ? 'locked'
                              : 'gold'
                        }
                      >
                        {req.status.toUpperCase()}
                      </MythBadge>
                      <span className="text-xs font-extrabold text-aegean-navy-muted">{req.countryCode}</span>
                    </div>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      Requested by <strong className="text-aegean-navy">{req.requesterName}</strong> ({req.requesterEmail})
                    </p>
                    <div className="flex flex-wrap gap-3 text-xs font-extrabold text-aegean-cobalt">
                      {req.requestedDomain ? <span>Domain: @{req.requestedDomain}</span> : <span>No custom domain</span>}
                      {req.estimatedTeachers ? <span>Est. {req.estimatedTeachers} teachers</span> : null}
                      {req.estimatedStudents ? <span>Est. {req.estimatedStudents} students</span> : null}
                    </div>
                    {req.notes ? (
                      <p className="mt-1 rounded-xl border border-aegean-border bg-aegean-mist/50 px-3 py-1.5 text-xs font-bold text-aegean-navy-muted">
                        {req.notes}
                      </p>
                    ) : null}
                  </div>

                  {req.status === 'pending' ? (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <MythButton
                        variant="olive"
                        size="portal"
                        disabled={submittingReview}
                        icon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => openApproveModal(req)}
                      >
                        Approve &amp; Create
                      </MythButton>
                      <MythButton
                        variant="white"
                        size="portal"
                        disabled={submittingReview}
                        icon={<XCircle className="h-4 w-4 text-danger" />}
                        onClick={() => void handleDeclineRequest(req)}
                      >
                        Decline
                      </MythButton>
                    </div>
                  ) : null}
                </MythCard>
              ))
            )}
          </section>
        )}

        <LegalFooter className="mt-4" />
      </main>

      {/* CREATE SCHOOL MODAL */}
      <MythModal
        open={showCreateModal}
        onClose={() => !submittingCreate && setShowCreateModal(false)}
        ariaLabelledBy="create-school-modal-title"
        maxWidthClass="max-w-lg"
      >
        <h2 id="create-school-modal-title" className="text-xl font-black text-aegean-navy">
          Onboard New School
        </h2>
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="mt-4 flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                School Name
              </label>
              <input
                type="text"
                required
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. St. Sophia Greek School"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Country
              </label>
              <select
                value={createCountry}
                onChange={(e) => setCreateCountry(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-2.5 text-sm font-extrabold text-aegean-navy"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Access Status
              </label>
              <select
                value={createStatus}
                onChange={(e) => setCreateStatus(e.target.value as SchoolAccessStatus)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Plan Tier
              </label>
              <select
                value={createPlan}
                onChange={(e) => setCreatePlan(e.target.value as SchoolPlanTier)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="pilot">Pilot</option>
                <option value="starter">Starter</option>
                <option value="school">School</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Allowed Email Domain(s) — Optional (comma-separated)
            </label>
            <input
              type="text"
              value={createDomains}
              onChange={(e) => setCreateDomains(e.target.value)}
              placeholder="e.g. stsophia.org.uk"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Pre-Approved Teacher Emails — Optional (for schools without custom domain)
            </label>
            <textarea
              rows={2}
              value={createEmails}
              onChange={(e) => setCreateEmails(e.target.value)}
              placeholder="eleni@gmail.com, nikos@outlook.com"
              className="w-full rounded-xl border-2 border-aegean-border px-3 py-2 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Teachers (blank = unlimited)
              </label>
              <input
                type="number"
                min={1}
                value={createMaxTeachers}
                onChange={(e) => setCreateMaxTeachers(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Students (blank = unlimited)
              </label>
              <input
                type="number"
                min={1}
                value={createMaxStudents}
                onChange={(e) => setCreateMaxStudents(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Billing / Admin Notes (Optional)
            </label>
            <input
              type="text"
              value={createNotes}
              onChange={(e) => setCreateNotes(e.target.value)}
              placeholder="e.g. Annual invoice £350, renews Sept 2027"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <MythButton variant="white" size="portal" onClick={() => setShowCreateModal(false)}>
              Cancel
            </MythButton>
            <MythButton type="submit" variant="cobalt" size="portal" disabled={submittingCreate}>
              {submittingCreate ? 'Creating...' : 'Create School'}
            </MythButton>
          </div>
        </form>
      </MythModal>

      {/* EDIT SCHOOL MODAL */}
      <MythModal
        open={Boolean(editingSchool)}
        onClose={() => !submittingEdit && setEditingSchool(null)}
        ariaLabelledBy="edit-school-modal-title"
        maxWidthClass="max-w-lg"
      >
        <h2 id="edit-school-modal-title" className="text-xl font-black text-aegean-navy">
          Edit School Access &amp; Caps
        </h2>
        <form onSubmit={(e) => void handleEditSubmit(e)} className="mt-4 flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                School Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Country
              </label>
              <select
                value={editCountry}
                onChange={(e) => setEditCountry(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-2.5 text-sm font-extrabold text-aegean-navy"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Access Status
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as SchoolAccessStatus)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Plan Tier
              </label>
              <select
                value={editPlan}
                onChange={(e) => setEditPlan(e.target.value as SchoolPlanTier)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="pilot">Pilot</option>
                <option value="starter">Starter</option>
                <option value="school">School</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Allowed Email Domain(s) (comma-separated)
            </label>
            <input
              type="text"
              value={editDomains}
              onChange={(e) => setEditDomains(e.target.value)}
              placeholder="e.g. stsophia.org.uk"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Teachers
              </label>
              <input
                type="number"
                min={1}
                value={editMaxTeachers}
                onChange={(e) => setEditMaxTeachers(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Students
              </label>
              <input
                type="number"
                min={1}
                value={editMaxStudents}
                onChange={(e) => setEditMaxStudents(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Admin / Billing Notes
            </label>
            <input
              type="text"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <MythButton variant="white" size="portal" onClick={() => setEditingSchool(null)}>
              Cancel
            </MythButton>
            <MythButton type="submit" variant="cobalt" size="portal" disabled={submittingEdit}>
              {submittingEdit ? 'Saving...' : 'Save Changes'}
            </MythButton>
          </div>
        </form>
      </MythModal>

      {/* APPROVE REQUEST MODAL */}
      <MythModal
        open={Boolean(approvingReq)}
        onClose={() => !submittingReview && setApprovingReq(null)}
        ariaLabelledBy="approve-request-modal-title"
        maxWidthClass="max-w-lg"
      >
        <h2 id="approve-request-modal-title" className="text-xl font-black text-aegean-navy">
          Approve {approvingReq?.schoolName}
        </h2>
        <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
          Approving creates the school workspace, generates its Teacher Join Code, and links{' '}
          <strong className="text-aegean-navy">{approvingReq?.requesterEmail}</strong> as School Admin.
        </p>
        <form onSubmit={(e) => void handleApproveRequestSubmit(e)} className="mt-4 flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Status
              </label>
              <select
                value={approveStatus}
                onChange={(e) => setApproveStatus(e.target.value as SchoolAccessStatus)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Plan Tier
              </label>
              <select
                value={approvePlan}
                onChange={(e) => setApprovePlan(e.target.value as SchoolPlanTier)}
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-extrabold text-aegean-navy"
              >
                <option value="pilot">Pilot</option>
                <option value="starter">Starter</option>
                <option value="school">School</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Allowed Email Domain(s) (leave blank if no custom domain)
            </label>
            <input
              type="text"
              value={approveDomains}
              onChange={(e) => setApproveDomains(e.target.value)}
              placeholder="e.g. stsophia.org.uk"
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Teachers
              </label>
              <input
                type="number"
                min={1}
                value={approveMaxTeachers}
                onChange={(e) => setApproveMaxTeachers(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                Max Students
              </label>
              <input
                type="number"
                min={1}
                value={approveMaxStudents}
                onChange={(e) => setApproveMaxStudents(e.target.value)}
                placeholder="Unlimited"
                className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Admin Notes
            </label>
            <input
              type="text"
              value={approveNotes}
              onChange={(e) => setApproveNotes(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border-2 border-aegean-border px-3 text-sm font-bold text-aegean-navy"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <MythButton variant="white" size="portal" onClick={() => setApprovingReq(null)}>
              Cancel
            </MythButton>
            <MythButton type="submit" variant="olive" size="portal" disabled={submittingReview}>
              {submittingReview ? 'Approving...' : 'Approve & Activate School'}
            </MythButton>
          </div>
        </form>
      </MythModal>
    </div>
  );
}

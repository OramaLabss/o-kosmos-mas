import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Building2,
  ClipboardCheck,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
} from '../../components/ui/MythPrimitives';
import type { AdminDashboardData } from '../../core/types';
import {
  fetchAdminActivityRetention,
  type AdminActivityRetentionData,
} from '../../services/adminActivityRetention';
import {
  fetchAdminDashboard,
  fetchAdminErrors,
  type AdminAppErrorLog,
} from '../../services/platformAdmin';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { ActivityRetentionTab } from './ActivityRetentionTab';
import type { AdminSection } from './adminUtils';
import { ContentAuditPanel } from './ContentAuditPanel';
import { ErrorMonitorTab } from './ErrorMonitorTab';
import { ParentsAdminTab } from './ParentsAdminTab';
import { SchoolsSection } from './SchoolsSection';

export function PlatformAdminScreen() {
  const navigate = useNavigate();
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const cloudVocabularyWords = usePlatformStore((s) => s.cloudVocabularyWords);
  const cloudFables = usePlatformStore((s) => s.cloudFables);

  const [section, setSection] = useState<AdminSection>('schools');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(() => isPlatformAdmin);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [appErrors, setAppErrors] = useState<AdminAppErrorLog[]>([]);
  const [openErrorCount, setOpenErrorCount] = useState(0);
  const [activityData, setActivityData] = useState<AdminActivityRetentionData | null>(null);
  const [activityError, setActivityError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showFeedback = false) => {
    setLoading(true);
    setError(null);
    try {
      const [res, errRes, actRes] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminErrors('all', 100),
        fetchAdminActivityRetention(30),
      ]);
      if (!res.ok || !res.data) {
        setError(res.error ?? 'Could not load Platform Admin dashboard.');
        return;
      }
      setDashboard(res.data);
      if (errRes.ok) {
        setAppErrors(errRes.errors);
        setOpenErrorCount(errRes.openCount);
      }
      if (actRes.ok && actRes.data) {
        setActivityData(actRes.data);
        setActivityError(null);
      } else if (!actRes.ok) {
        setActivityData(null);
        setActivityError(actRes.error ?? 'Could not load activity and retention analytics.');
      }
      if (showFeedback) {
        showToast({ message: 'Admin dashboard refreshed', tone: 'olive' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPlatformAdmin) return;
    let cancelled = false;

    const run = async () => {
      try {
        const [res, errRes, actRes] = await Promise.all([
          fetchAdminDashboard(),
          fetchAdminErrors('all', 100),
          fetchAdminActivityRetention(30),
        ]);
        if (cancelled) return;
        if (!res.ok || !res.data) {
          setError(res.error ?? 'Could not load Platform Admin dashboard.');
          return;
        }
        setError(null);
        setDashboard(res.data);
        if (errRes.ok) {
          setAppErrors(errRes.errors);
          setOpenErrorCount(errRes.openCount);
        }
        if (actRes.ok && actRes.data) {
          setActivityData(actRes.data);
          setActivityError(null);
        } else if (!actRes.ok) {
          setActivityData(null);
          setActivityError(actRes.error ?? 'Could not load activity and retention analytics.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  const handleSilentRefresh = useCallback(() => loadDashboard(false), [loadDashboard]);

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

  const totalParents =
    dashboard?.summary.totalParentAccounts ?? dashboard?.parents.length ?? 0;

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
              {section === 'schools'
                ? 'School Access & Monetisation Control'
                : section === 'parents'
                  ? 'Family Accounts & Student Profiles'
                  : section === 'activity'
                    ? 'Player Activity, Frequency & Drop-Off Retention'
                    : section === 'errors'
                      ? 'Application Errors & Diagnostics'
                      : 'Game Images, Translations & Scoring Audit'}
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-aegean-navy sm:text-3xl">
              Platform Owner Console
            </h1>
          </div>
          {section === 'schools' ? (
            <MythButton
              variant="cobalt"
              size="portal"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setShowCreateModal(true)}
            >
              + Onboard New School
            </MythButton>
          ) : null}
        </div>

        {/* Top-Level Admin Section Tabs: School Account Admin vs Parent Account Admin */}
        <div
          role="tablist"
          aria-label="Platform Admin Sections"
          className="inline-flex w-fit flex-wrap gap-1.5 rounded-2xl border-2 border-aegean-border bg-cycladic-white p-1.5 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'schools'}
            onClick={() => setSection('schools')}
            className={`myth-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition-colors ${
              section === 'schools'
                ? 'bg-aegean-navy text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>School Account Admin</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                section === 'schools'
                  ? 'bg-cycladic-white/20 text-cycladic-white'
                  : 'bg-aegean-mist text-aegean-navy'
              }`}
            >
              {dashboard?.schools.length ?? 0}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'parents'}
            onClick={() => setSection('parents')}
            className={`myth-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition-colors ${
              section === 'parents'
                ? 'bg-aegean-navy text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Parent Account Admin</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                section === 'parents'
                  ? 'bg-cycladic-white/20 text-cycladic-white'
                  : 'bg-aegean-mist text-aegean-navy'
              }`}
            >
              {totalParents}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'activity'}
            onClick={() => setSection('activity')}
            className={`myth-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition-colors ${
              section === 'activity'
                ? 'bg-aegean-navy text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>Activity &amp; Retention</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'errors'}
            onClick={() => setSection('errors')}
            className={`myth-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition-colors ${
              section === 'errors'
                ? 'bg-aegean-navy text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            <AlertTriangle className={`h-4 w-4 ${openErrorCount > 0 ? 'text-danger' : ''}`} />
            <span>Errors &amp; Alerts</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${
                openErrorCount > 0
                  ? 'bg-danger text-cycladic-white'
                  : section === 'errors'
                    ? 'bg-cycladic-white/20 text-cycladic-white'
                    : 'bg-aegean-mist text-aegean-navy'
              }`}
            >
              {openErrorCount}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'content_audit'}
            onClick={() => setSection('content_audit')}
            className={`myth-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black transition-colors ${
              section === 'content_audit'
                ? 'bg-aegean-navy text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Game Content Audit</span>
          </button>
        </div>

        {error ? (
          <div className="rounded-2xl border-2 border-danger/40 bg-[#FEF2F2] p-4 text-sm font-extrabold text-danger">
            {error}
          </div>
        ) : null}

        {section === 'schools' ? (
          <SchoolsSection
            dashboard={dashboard}
            loading={loading}
            showCreateModal={showCreateModal}
            onCloseCreateModal={() => setShowCreateModal(false)}
            onRefresh={handleSilentRefresh}
          />
        ) : section === 'parents' ? (
          <ParentsAdminTab dashboard={dashboard} loading={loading} />
        ) : section === 'activity' ? (
          <ActivityRetentionTab
            data={activityData}
            loading={loading}
            error={activityError}
            onRetry={handleSilentRefresh}
          />
        ) : section === 'errors' ? (
          <ErrorMonitorTab
            appErrors={appErrors}
            openErrorCount={openErrorCount}
            onRefresh={handleSilentRefresh}
          />
        ) : section === 'content_audit' ? (
          <ContentAuditPanel
            cloudVocabularyWords={cloudVocabularyWords}
            cloudFables={cloudFables}
          />
        ) : null}

        <LegalFooter className="mt-4" />
      </main>
    </div>
  );
}

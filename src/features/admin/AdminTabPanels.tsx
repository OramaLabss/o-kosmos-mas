import type { AdminDashboardData, AesopFable, VocabularyWord } from '../../core/types';
import type { AdminActivityRetentionData } from '../../services/adminActivityRetention';
import type { AdminAppErrorLog } from '../../services/platformAdmin';
import { ActivityRetentionTab } from './ActivityRetentionTab';
import type { AdminSection } from './adminUtils';
import { ContentAuditPanel } from './ContentAuditPanel';
import { ErrorMonitorTab } from './ErrorMonitorTab';
import { ParentsAdminTab } from './ParentsAdminTab';
import { SchoolsSection } from './SchoolsSection';

export interface AdminTabPanelsProps {
  section: AdminSection;
  dashboard: AdminDashboardData | null;
  loading: boolean;
  showCreateModal: boolean;
  onCloseCreateModal: () => void;
  onRefresh: () => Promise<void>;
  activityData: AdminActivityRetentionData | null;
  activityError: string | null;
  appErrors: AdminAppErrorLog[];
  openErrorCount: number;
  cloudVocabularyWords: readonly VocabularyWord[];
  cloudFables: readonly AesopFable[];
}

export function AdminTabPanels({
  section,
  dashboard,
  loading,
  showCreateModal,
  onCloseCreateModal,
  onRefresh,
  activityData,
  activityError,
  appErrors,
  openErrorCount,
  cloudVocabularyWords,
  cloudFables,
}: AdminTabPanelsProps) {
  if (section === 'schools') {
    return (
      <SchoolsSection
        dashboard={dashboard}
        loading={loading}
        showCreateModal={showCreateModal}
        onCloseCreateModal={onCloseCreateModal}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'parents') {
    return <ParentsAdminTab dashboard={dashboard} loading={loading} />;
  }

  if (section === 'activity') {
    return (
      <ActivityRetentionTab
        data={activityData}
        loading={loading}
        error={activityError}
        onRetry={onRefresh}
      />
    );
  }

  if (section === 'errors') {
    return (
      <ErrorMonitorTab
        appErrors={appErrors}
        openErrorCount={openErrorCount}
        onRefresh={onRefresh}
      />
    );
  }

  if (section === 'content_audit') {
    return (
      <ContentAuditPanel
        cloudVocabularyWords={cloudVocabularyWords}
        cloudFables={cloudFables}
      />
    );
  }

  return null;
}

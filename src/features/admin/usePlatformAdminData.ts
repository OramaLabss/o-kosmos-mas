import { useCallback, useEffect, useState } from 'react';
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
import { showToast } from '../../store/useToastStore';

export function usePlatformAdminData(isPlatformAdmin: boolean) {
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(() => isPlatformAdmin);
  const [error, setError] = useState<string | null>(null);
  const [appErrors, setAppErrors] = useState<AdminAppErrorLog[]>([]);
  const [openErrorCount, setOpenErrorCount] = useState(0);
  const [activityData, setActivityData] = useState<AdminActivityRetentionData | null>(null);
  const [activityError, setActivityError] = useState<string | null>(null);

  const applyFetchedPayload = useCallback(
    (
      res: Awaited<ReturnType<typeof fetchAdminDashboard>>,
      errRes: Awaited<ReturnType<typeof fetchAdminErrors>>,
      actRes: Awaited<ReturnType<typeof fetchAdminActivityRetention>>,
    ): boolean => {
      if (!res.ok || !res.data) {
        setError(res.error ?? 'Could not load Platform Admin dashboard.');
        return false;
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
      return true;
    },
    [],
  );

  const loadDashboard = useCallback(
    async (showFeedback = false) => {
      setLoading(true);
      setError(null);
      try {
        const [res, errRes, actRes] = await Promise.all([
          fetchAdminDashboard(),
          fetchAdminErrors('all', 100),
          fetchAdminActivityRetention(30),
        ]);
        const ok = applyFetchedPayload(res, errRes, actRes);
        if (ok && showFeedback) {
          showToast({ message: 'Admin dashboard refreshed', tone: 'olive' });
        }
      } catch (err) {
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Could not load Platform Admin dashboard.',
        );
      } finally {
        setLoading(false);
      }
    },
    [applyFetchedPayload],
  );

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
        applyFetchedPayload(res, errRes, actRes);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : 'Could not load Platform Admin dashboard.',
          );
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
  }, [applyFetchedPayload, isPlatformAdmin]);

  const handleSilentRefresh = useCallback(() => loadDashboard(false), [loadDashboard]);

  const totalParents =
    dashboard?.summary.totalParentAccounts ?? dashboard?.parents.length ?? 0;

  return {
    dashboard,
    loading,
    error,
    appErrors,
    openErrorCount,
    activityData,
    activityError,
    totalParents,
    loadDashboard,
    handleSilentRefresh,
  };
}

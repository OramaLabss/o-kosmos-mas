// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDashboardData } from '../../../core/types';
import type { AdminActivityRetentionData } from '../../../services/adminActivityRetention';
import type { AdminAppErrorLog } from '../../../services/platformAdmin';

const mockFetchAdminActivityRetention = vi.fn<
  (windowDays?: number) => Promise<{
    ok: boolean;
    data?: AdminActivityRetentionData;
    error?: string;
  }>
>();
const mockFetchAdminDashboard = vi.fn<
  () => Promise<{ ok: boolean; data?: AdminDashboardData; error?: string }>
>();
const mockFetchAdminErrors = vi.fn<
  (status?: string, limit?: number) => Promise<{
    ok: boolean;
    errors: AdminAppErrorLog[];
    openCount: number;
    error?: string;
  }>
>();
const mockShowToast = vi.fn<(toast: { message: string; tone?: string }) => void>();

vi.mock('../../../services/adminActivityRetention', () => ({
  fetchAdminActivityRetention: (...args: [number?]) => mockFetchAdminActivityRetention(...args),
}));

vi.mock('../../../services/platformAdmin', () => ({
  fetchAdminDashboard: () => mockFetchAdminDashboard(),
  fetchAdminErrors: (...args: [string?, number?]) => mockFetchAdminErrors(...args),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; tone?: string }) => mockShowToast(toast),
}));

import { usePlatformAdminData } from '../usePlatformAdminData';

const sampleDashboard: AdminDashboardData = {
  schools: [],
  requests: [],
  parents: [],
  summary: {
    totalSchools: 1,
    activeSchools: 1,
    trialSchools: 0,
    pausedSchools: 0,
    totalTeachers: 2,
    totalClassrooms: 1,
    totalStudents: 5,
    totalFamilies: 4,
    pendingRequests: 1,
    totalParentAccounts: 4,
  },
};

const sampleError: AdminAppErrorLog = {
  id: 'err-1',
  action: 'save_progress',
  errorMessage: 'Network failed',
  errorCode: '500',
  route: '/play',
  userEmail: 'u@example.com',
  userRole: 'parent',
  status: 'open',
  createdAt: '2026-02-01T10:00:00.000Z',
  context: null,
  appVersion: '1.2.3',
};

const sampleActivity = {
  summary: {
    totalPlayers: 10,
    activeToday: 2,
    active7d: 5,
    active30d: 8,
    returningPlayers: 4,
    triedOncePlayers: 3,
    neverPlayedPlayers: 2,
    nonReturning7d: 5,
    totalGamesPlayed: 20,
    totalEvents: 100,
    windowDays: 30,
  },
  frequencyBuckets: [],
  gameBreakdown: [],
  nonReturningUsers: [],
} as unknown as AdminActivityRetentionData;

describe('usePlatformAdminData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchAdminDashboard.mockResolvedValue({ ok: true, data: sampleDashboard });
    mockFetchAdminErrors.mockResolvedValue({ ok: true, errors: [sampleError], openCount: 1 });
    mockFetchAdminActivityRetention.mockResolvedValue({ ok: true, data: sampleActivity });
  });

  afterEach(() => {
    cleanup();
  });

  it('does not fetch when isPlatformAdmin is false', () => {
    const { result } = renderHook(() => usePlatformAdminData(false));
    expect(result.current.loading).toBe(false);
    expect(result.current.dashboard).toBeNull();
    expect(result.current.totalParents).toBe(0);
    expect(mockFetchAdminDashboard).not.toHaveBeenCalled();
  });

  it('loads dashboard, errors, and activity analytics on mount when platform admin', async () => {
    const { result } = renderHook(() => usePlatformAdminData(true));
    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockFetchAdminDashboard).toHaveBeenCalledTimes(1);
    expect(mockFetchAdminErrors).toHaveBeenCalledWith('all', 100);
    expect(mockFetchAdminActivityRetention).toHaveBeenCalledWith(30);
    expect(result.current.dashboard).toEqual(sampleDashboard);
    expect(result.current.appErrors).toEqual([sampleError]);
    expect(result.current.openErrorCount).toBe(1);
    expect(result.current.activityData).toEqual(sampleActivity);
    expect(result.current.activityError).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.totalParents).toBe(4);
  });

  it('sets dashboard error with fallback message when dashboard fetch fails', async () => {
    mockFetchAdminDashboard.mockResolvedValueOnce({ ok: false });
    const { result } = renderHook(() => usePlatformAdminData(true));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Could not load Platform Admin dashboard.');
    expect(result.current.dashboard).toBeNull();
  });

  it('handles explicit dashboard error message, failed errors payload, and failed activity payload', async () => {
    mockFetchAdminDashboard.mockResolvedValueOnce({
      ok: true,
      data: {
        ...sampleDashboard,
        summary: { ...sampleDashboard.summary, totalParentAccounts: undefined },
        parents: [],
      },
    });
    mockFetchAdminErrors.mockResolvedValueOnce({ ok: false, errors: [], openCount: 0 });
    mockFetchAdminActivityRetention.mockResolvedValueOnce({
      ok: false,
      error: 'Analytics RPC timeout',
    });

    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.dashboard).not.toBeNull();
    expect(result.current.totalParents).toBe(0);
    expect(result.current.appErrors).toEqual([]);
    expect(result.current.activityData).toBeNull();
    expect(result.current.activityError).toBe('Analytics RPC timeout');
  });

  it('uses fallback activity error message when activity fetch fails without error string', async () => {
    mockFetchAdminActivityRetention.mockResolvedValueOnce({ ok: false });
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activityError).toBe('Could not load activity and retention analytics.');
  });

  it('keeps existing activity state when activity response is ok without data', async () => {
    mockFetchAdminActivityRetention.mockResolvedValueOnce({ ok: true, data: undefined });
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.activityData).toBeNull();
    expect(result.current.activityError).toBeNull();
  });

  it('supports manual refresh with toast feedback and silent refresh without toast', async () => {
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.loadDashboard(true);
    });
    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Admin dashboard refreshed',
      tone: 'olive',
    });

    mockShowToast.mockClear();
    await act(async () => {
      await result.current.handleSilentRefresh();
    });
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('does not show refresh toast when loadDashboard fails', async () => {
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    mockFetchAdminDashboard.mockResolvedValueOnce({ ok: false, error: 'Forbidden' });
    await act(async () => {
      await result.current.loadDashboard(true);
    });

    expect(result.current.error).toBe('Forbidden');
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('handles unexpected rejected promises in initial load and manual refresh', async () => {
    mockFetchAdminDashboard.mockRejectedValueOnce(new Error('Offline'));
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.error).toBe('Offline');

    mockFetchAdminDashboard.mockRejectedValueOnce(new Error('Gateway timeout'));
    await act(async () => {
      await result.current.loadDashboard(true);
    });
    expect(result.current.error).toBe('Gateway timeout');

    mockFetchAdminDashboard.mockRejectedValueOnce('unknown failure');
    await act(async () => {
      await result.current.loadDashboard(true);
    });
    expect(result.current.error).toBe('Could not load Platform Admin dashboard.');
  });

  it('handles non-Error rejection during initial mount load', async () => {
    mockFetchAdminDashboard.mockRejectedValueOnce('non-error');
    const { result } = renderHook(() => usePlatformAdminData(true));
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.error).toBe('Could not load Platform Admin dashboard.');
  });

  it('ignores in-flight initial fetch result after unmount', async () => {
    let resolveDashboard!: (value: { ok: boolean; data: AdminDashboardData }) => void;
    mockFetchAdminDashboard.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDashboard = resolve;
      }),
    );

    const { unmount } = renderHook(() => usePlatformAdminData(true));
    unmount();

    await act(async () => {
      resolveDashboard({ ok: true, data: sampleDashboard });
      await Promise.resolve();
    });

    expect(mockFetchAdminDashboard).toHaveBeenCalledTimes(1);
  });

  it('ignores rejected initial fetch after unmount', async () => {
    let rejectDashboard!: (reason?: unknown) => void;
    mockFetchAdminDashboard.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rejectDashboard = reject;
      }),
    );

    const { unmount } = renderHook(() => usePlatformAdminData(true));
    unmount();

    await act(async () => {
      rejectDashboard(new Error('Late failure'));
      await Promise.resolve();
    });

    expect(mockFetchAdminDashboard).toHaveBeenCalledTimes(1);
  });
});

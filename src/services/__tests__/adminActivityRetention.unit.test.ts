import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRpc = vi.fn<
  (fn: string, params?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>
>();

const supabaseState = vi.hoisted(() => ({
  current: null as { rpc: typeof mockRpc } | null,
}));

vi.mock('../../lib/supabase', () => ({
  get supabase() {
    return supabaseState.current;
  },
}));

import { fetchAdminActivityRetention } from '../adminActivityRetention';

const SAMPLE_SUMMARY = {
  windowDays: 30,
  totalPlayers: 12,
  activeToday: 3,
  active7d: 7,
  active30d: 10,
  returningPlayers: 6,
  triedOncePlayers: 4,
  neverPlayedPlayers: 2,
  nonReturning7d: 5,
  totalGamesPlayed: 45,
  totalEvents: 180,
};

describe('adminActivityRetention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseState.current = { rpc: mockRpc };
  });

  it('returns error when supabase is not configured', async () => {
    supabaseState.current = null;
    expect(await fetchAdminActivityRetention()).toEqual({
      ok: false,
      error: 'Supabase not configured.',
    });
  });

  it('handles RPC error and null data safely', async () => {
    mockRpc.mockResolvedValueOnce({ data: null, error: { message: 'Permission denied' } });
    expect(await fetchAdminActivityRetention(14)).toEqual({
      ok: false,
      error: 'Permission denied',
    });
    expect(mockRpc).toHaveBeenCalledWith('admin_get_activity_retention', { p_window_days: 14 });

    mockRpc.mockResolvedValueOnce({ data: null, error: null });
    expect(await fetchAdminActivityRetention()).toEqual({
      ok: false,
      error: 'Could not load activity and retention analytics.',
    });
    expect(mockRpc).toHaveBeenLastCalledWith('admin_get_activity_retention', { p_window_days: 30 });
  });

  it('handles payload ok=false and missing summary', async () => {
    mockRpc.mockResolvedValueOnce({ data: { ok: false, error: 'Not admin' }, error: null });
    expect(await fetchAdminActivityRetention()).toEqual({ ok: false, error: 'Not admin' });

    mockRpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(await fetchAdminActivityRetention()).toEqual({
      ok: false,
      error: 'Could not load activity and retention analytics.',
    });
  });

  it('returns full retention payload and defaults optional lists to empty arrays', async () => {
    mockRpc.mockResolvedValueOnce({
      data: {
        ok: true,
        summary: SAMPLE_SUMMARY,
      },
      error: null,
    });
    expect(await fetchAdminActivityRetention()).toEqual({
      ok: true,
      data: {
        summary: SAMPLE_SUMMARY,
        frequencyBuckets: [],
        gameBreakdown: [],
        nonReturningUsers: [],
      },
    });

    const buckets = [{ key: 'regular', label: 'Regular', count: 6 }];
    const games = [{ gameType: 'agora_memory', plays: 20, uniquePlayers: 8, avgScore: 85, avgAccuracyPct: 90 }];
    const users = [
      {
        childId: 'c1',
        childName: 'Maya',
        parentName: 'Elena',
        parentEmail: 'e@example.com',
        schoolName: null,
        signedUpAt: '2026-11-01T00:00:00Z',
        lastActiveAt: null,
        daysSinceLastActive: 30,
        activeDays: 0,
        gamesPlayed: 0,
        lastActivityType: null,
        lastActivityTarget: null,
        dropOffReason: 'never_played',
      },
    ];
    mockRpc.mockResolvedValueOnce({
      data: {
        ok: true,
        summary: SAMPLE_SUMMARY,
        frequencyBuckets: buckets,
        gameBreakdown: games,
        nonReturningUsers: users,
      },
      error: null,
    });
    expect(await fetchAdminActivityRetention(7)).toEqual({
      ok: true,
      data: {
        summary: SAMPLE_SUMMARY,
        frequencyBuckets: buckets,
        gameBreakdown: games,
        nonReturningUsers: users,
      },
    });
  });
});

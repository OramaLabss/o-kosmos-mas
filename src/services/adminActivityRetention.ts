import { supabase } from '../lib/supabase';

export interface AdminActivitySummary {
  windowDays: number;
  totalPlayers: number;
  activeToday: number;
  active7d: number;
  active30d: number;
  returningPlayers: number;
  triedOncePlayers: number;
  neverPlayedPlayers: number;
  nonReturning7d: number;
  totalGamesPlayed: number;
  totalEvents: number;
}

export interface AdminFrequencyBucket {
  key: 'never' | 'once' | 'occasional' | 'regular';
  label: string;
  count: number;
}

export interface AdminGameBreakdownItem {
  gameType: string;
  plays: number;
  uniquePlayers: number;
  avgScore: number | null;
  avgAccuracyPct: number | null;
}

export type DropOffReason = 'never_played' | 'tried_once' | 'lapsed';

export interface AdminNonReturningUser {
  childId: string;
  childName: string;
  parentName: string | null;
  parentEmail: string | null;
  schoolName: string | null;
  signedUpAt: string;
  lastActiveAt: string | null;
  daysSinceLastActive: number;
  activeDays: number;
  gamesPlayed: number;
  lastActivityType: string | null;
  lastActivityTarget: string | null;
  dropOffReason: DropOffReason;
}

export interface AdminActivityRetentionData {
  summary: AdminActivitySummary;
  frequencyBuckets: AdminFrequencyBucket[];
  gameBreakdown: AdminGameBreakdownItem[];
  nonReturningUsers: AdminNonReturningUser[];
}

export async function fetchAdminActivityRetention(
  windowDays = 30,
): Promise<{ ok: boolean; data?: AdminActivityRetentionData; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('admin_get_activity_retention', {
    p_window_days: windowDays,
  });
  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Could not load activity and retention analytics.',
    };
  }
  const payload = data as {
    ok?: boolean;
    summary?: AdminActivitySummary;
    frequencyBuckets?: AdminFrequencyBucket[];
    gameBreakdown?: AdminGameBreakdownItem[];
    nonReturningUsers?: AdminNonReturningUser[];
    error?: string;
  };
  if (!payload.ok || !payload.summary) {
    return {
      ok: false,
      error: payload.error ?? 'Could not load activity and retention analytics.',
    };
  }
  return {
    ok: true,
    data: {
      summary: payload.summary,
      frequencyBuckets: payload.frequencyBuckets ?? [],
      gameBreakdown: payload.gameBreakdown ?? [],
      nonReturningUsers: payload.nonReturningUsers ?? [],
    },
  };
}

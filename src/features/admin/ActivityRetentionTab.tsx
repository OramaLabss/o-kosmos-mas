import { useMemo, useState } from 'react';
import { Activity, Gamepad2, RefreshCw, TrendingUp, UserMinus, Users } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type {
  AdminActivityRetentionData,
  DropOffReason,
} from '../../services/adminActivityRetention';
import { formatShortDate } from './adminUtils';

interface ActivityRetentionTabProps {
  data: AdminActivityRetentionData | null;
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

type DropOffFilter = 'all' | DropOffReason;

const GAME_TYPE_LABELS: Record<string, string> = {
  listen_match: 'Listen & Match (Ακούω & Βρίσκω)',
  letter_builder: 'Greek Letter Builder (Φτιάξε τη Λέξη)',
  agora_memory: 'Agora Memory Pairs (Μνήμη της Αγοράς)',
};

const DROP_OFF_BADGE: Record<
  DropOffReason,
  { label: string; tone: 'gold' | 'cobalt' | 'locked' }
> = {
  never_played: { label: 'Never Played', tone: 'locked' },
  tried_once: { label: 'Tried Once', tone: 'gold' },
  lapsed: { label: 'Lapsed 7d+', tone: 'cobalt' },
};

export function ActivityRetentionTab({
  data,
  loading,
  error,
  onRetry,
}: ActivityRetentionTabProps) {
  const [dropOffFilter, setDropOffFilter] = useState<DropOffFilter>('all');

  const filteredDropOffs = useMemo(() => {
    const list = data?.nonReturningUsers ?? [];
    if (dropOffFilter === 'all') return list;
    return list.filter((u) => u.dropOffReason === dropOffFilter);
  }, [data, dropOffFilter]);

  if (loading && !data) {
    return (
      <MythCard interactive={false} className="p-8 text-center">
        <p className="text-sm font-extrabold text-aegean-navy-muted">
          Loading player activity &amp; retention analytics...
        </p>
      </MythCard>
    );
  }

  if (!data) {
    return (
      <MythCard interactive={false} className="p-8 text-center">
        <p className="text-sm font-extrabold text-danger">
          {error ?? 'Activity & retention data is unavailable.'}
        </p>
        {onRetry ? (
          <div className="mt-4 flex justify-center">
            <MythButton
              variant="white"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={onRetry}
            >
              Retry
            </MythButton>
          </div>
        ) : null}
      </MythCard>
    );
  }

  const { summary, frequencyBuckets, gameBreakdown } = data;
  const retentionRate =
    summary.totalPlayers > 0
      ? Math.round((summary.returningPlayers / summary.totalPlayers) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MythCard interactive={false} className="p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            <Activity className="h-4 w-4 text-aegean-cobalt" />
            <span>Active Today</span>
          </div>
          <div className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {summary.activeToday}
          </div>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            7d: {summary.active7d} • 30d: {summary.active30d}
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            <Users className="h-4 w-4 text-aegean-cobalt" />
            <span>Total Players</span>
          </div>
          <div className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {summary.totalPlayers}
          </div>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Non-guest explorer profiles
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            <TrendingUp className="h-4 w-4 text-olive-green" />
            <span>Returning (2+ Days)</span>
          </div>
          <div className="mt-1 text-2xl font-black text-olive-green tabular-nums">
            {summary.returningPlayers} ({retentionRate}%)
          </div>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Played on 2+ separate days
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            <Gamepad2 className="h-4 w-4 text-olympus-gold-dark" />
            <span>Games ({summary.windowDays}d)</span>
          </div>
          <div className="mt-1 text-2xl font-black text-aegean-navy tabular-nums">
            {summary.totalGamesPlayed}
          </div>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            {summary.totalEvents} total interactions
          </p>
        </MythCard>

        <MythCard interactive={false} className="p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            <UserMinus className="h-4 w-4 text-terracotta" />
            <span>Non-Returning (7d+)</span>
          </div>
          <div className="mt-1 text-2xl font-black text-terracotta tabular-nums">
            {summary.nonReturning7d}
          </div>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Tried once: {summary.triedOncePlayers} • Never: {summary.neverPlayedPlayers}
          </p>
        </MythCard>
      </div>

      {/* Play Frequency + Game Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MythCard interactive={false} className="p-5">
          <h2 className="text-base font-black text-aegean-navy">Play Frequency Distribution</h2>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Distinct active days per explorer profile
          </p>
          <div className="mt-4 flex flex-col gap-3">
            {frequencyBuckets.map((bucket) => {
              const pct =
                summary.totalPlayers > 0
                  ? Math.round((bucket.count / summary.totalPlayers) * 100)
                  : 0;
              return (
                <div key={bucket.key}>
                  <div className="flex items-center justify-between text-xs font-extrabold text-aegean-navy">
                    <span>{bucket.label}</span>
                    <span className="tabular-nums">
                      {bucket.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-aegean-mist">
                    <div
                      className={`h-full rounded-full ${
                        bucket.key === 'regular'
                          ? 'bg-olive-green'
                          : bucket.key === 'occasional'
                            ? 'bg-aegean-cobalt'
                            : bucket.key === 'once'
                              ? 'bg-olympus-gold-border'
                              : 'bg-locked-text/50'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </MythCard>

        <MythCard interactive={false} className="p-5">
          <h2 className="text-base font-black text-aegean-navy">
            Mini-Game Activity (Last {summary.windowDays} Days)
          </h2>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Completions, unique players, and average score by game
          </p>
          {gameBreakdown.length === 0 ? (
            <p className="mt-4 text-sm font-bold text-aegean-navy-muted">
              No completed mini-games recorded in the last {summary.windowDays} days.
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-2.5">
              {gameBreakdown.map((game) => (
                <div
                  key={game.gameType}
                  className="flex items-center justify-between gap-3 rounded-xl border border-aegean-border bg-aegean-mist/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black text-aegean-navy">
                      {GAME_TYPE_LABELS[game.gameType] ?? game.gameType}
                    </div>
                    <div className="text-xs font-bold text-aegean-navy-muted">
                      {game.uniquePlayers} unique players
                      {game.avgScore !== null ? ` • Avg score ${game.avgScore}%` : ''}
                      {game.avgAccuracyPct !== null ? ` • ${game.avgAccuracyPct}% accuracy` : ''}
                    </div>
                  </div>
                  <MythBadge tone="cobalt" className="shrink-0 tabular-nums">
                    {game.plays} plays
                  </MythBadge>
                </div>
              ))}
            </div>
          )}
        </MythCard>
      </div>

      {/* Non-Returning / Drop-Off Users Table */}
      <MythCard interactive={false} className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-aegean-navy">
              Non-Returning &amp; Drop-Off Explorers
            </h2>
            <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
              Players who signed up or tried the app and have not returned in 7+ days (or never played after 3+ days)
              {summary.nonReturning7d > data.nonReturningUsers.length
                ? ` • Showing ${data.nonReturningUsers.length} most recent of ${summary.nonReturning7d}`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Drop-off filter">
            {(
              [
                ['all', 'All'],
                ['tried_once', 'Tried Once'],
                ['never_played', 'Never Played'],
                ['lapsed', 'Lapsed 7d+'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={dropOffFilter === key}
                onClick={() => setDropOffFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-black transition-colors ${
                  dropOffFilter === key
                    ? 'bg-aegean-navy text-cycladic-white'
                    : 'bg-aegean-mist text-aegean-navy-muted hover:text-aegean-navy'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filteredDropOffs.length === 0 ? (
          <p className="mt-4 text-sm font-bold text-aegean-navy-muted">
            No explorers match this drop-off filter right now.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-aegean-border text-[11px] font-black uppercase tracking-wide text-aegean-navy-muted">
                  <th className="py-2 pr-3">Explorer / Account</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Signed Up</th>
                  <th className="py-2 pr-3">Last Active</th>
                  <th className="py-2 pr-3">Activity</th>
                  <th className="py-2">Last Seen In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aegean-border/60 font-bold text-aegean-navy">
                {filteredDropOffs.map((row) => {
                  const badge = DROP_OFF_BADGE[row.dropOffReason];
                  return (
                    <tr key={row.childId}>
                      <td className="py-2.5 pr-3">
                        <div className="font-black text-aegean-navy">{row.childName}</div>
                        <div className="text-[11px] text-aegean-navy-muted">
                          {row.parentEmail ?? row.parentName ?? 'Family account'}
                          {row.schoolName ? ` • ${row.schoolName}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <MythBadge tone={badge.tone}>{badge.label}</MythBadge>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {formatShortDate(row.signedUpAt)}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {row.lastActiveAt
                          ? `${formatShortDate(row.lastActiveAt)} (${row.daysSinceLastActive}d ago)`
                          : `Never (${row.daysSinceLastActive}d)`}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {row.activeDays}d • {row.gamesPlayed} games
                      </td>
                      <td className="py-2.5 text-aegean-navy-muted">
                        {row.lastActivityType
                          ? `${row.lastActivityType}${row.lastActivityTarget ? `: ${row.lastActivityTarget}` : ''}`
                          : 'No gameplay recorded'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </MythCard>
    </div>
  );
}

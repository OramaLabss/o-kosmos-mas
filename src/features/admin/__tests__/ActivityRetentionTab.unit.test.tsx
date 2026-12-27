// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminActivityRetentionData } from '../../../services/adminActivityRetention';

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return {
    Activity: Icon,
    Gamepad2: Icon,
    RefreshCw: Icon,
    TrendingUp: Icon,
    UserMinus: Icon,
    Users: Icon,
  };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../adminUtils', () => ({
  formatShortDate: (iso?: string | null) => (iso ? `FMT(${iso.slice(0, 10)})` : '—'),
}));

import { ActivityRetentionTab } from '../ActivityRetentionTab';

function makeData(
  overrides: Partial<AdminActivityRetentionData> = {},
): AdminActivityRetentionData {
  return {
    summary: {
      totalPlayers: 10,
      activeToday: 2,
      active7d: 5,
      active30d: 8,
      returningPlayers: 4,
      triedOncePlayers: 3,
      neverPlayedPlayers: 2,
      nonReturning7d: 5,
      totalGamesPlayed: 22,
      totalEvents: 140,
      windowDays: 30,
    },
    frequencyBuckets: [
      { key: 'regular', label: 'Regular (5+ days)', count: 2 },
      { key: 'occasional', label: 'Occasional (2–4 days)', count: 2 },
      { key: 'once', label: 'Tried Once (1 day)', count: 3 },
      { key: 'never', label: 'Never Active', count: 3 },
    ],
    gameBreakdown: [
      {
        gameType: 'listen_match',
        plays: 12,
        uniquePlayers: 6,
        avgScore: 85,
        avgAccuracyPct: 90,
      },
      {
        gameType: 'custom_game',
        plays: 4,
        uniquePlayers: 2,
        avgScore: null,
        avgAccuracyPct: null,
      },
    ],
    nonReturningUsers: [
      {
        childId: 'c1',
        childName: 'Sofia',
        parentEmail: 'parent1@example.com',
        parentName: 'Parent One',
        schoolName: 'St. Sophia',
        dropOffReason: 'tried_once',
        signedUpAt: '2026-01-01T00:00:00.000Z',
        lastActiveAt: '2026-01-02T00:00:00.000Z',
        daysSinceLastActive: 10,
        activeDays: 1,
        gamesPlayed: 1,
        lastActivityType: 'mini_game',
        lastActivityTarget: 'listen_match',
      },
      {
        childId: 'c2',
        childName: 'Andreas',
        parentEmail: null,
        parentName: 'Parent Two',
        schoolName: null,
        dropOffReason: 'never_played',
        signedUpAt: '2026-01-05T00:00:00.000Z',
        lastActiveAt: null,
        daysSinceLastActive: 8,
        activeDays: 0,
        gamesPlayed: 0,
        lastActivityType: null,
        lastActivityTarget: null,
      },
      {
        childId: 'c3',
        childName: 'Eleni',
        parentEmail: null,
        parentName: null,
        schoolName: null,
        dropOffReason: 'lapsed',
        signedUpAt: '2026-01-03T00:00:00.000Z',
        lastActiveAt: '2026-01-10T00:00:00.000Z',
        daysSinceLastActive: 14,
        activeDays: 3,
        gamesPlayed: 5,
        lastActivityType: 'story',
        lastActivityTarget: null,
      },
    ],
    ...overrides,
  } as AdminActivityRetentionData;
}

describe('ActivityRetentionTab', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders loading state when loading without cached data', () => {
    render(<ActivityRetentionTab data={null} loading />);
    expect(screen.getByText('Loading player activity & retention analytics...')).toBeTruthy();
  });

  it('renders error/unavailable state with and without retry button', () => {
    const onRetry = vi.fn<() => void>();
    const { rerender } = render(
      <ActivityRetentionTab data={null} loading={false} error="RPC failed" onRetry={onRetry} />,
    );
    expect(screen.getByText('RPC failed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(<ActivityRetentionTab data={null} loading={false} />);
    expect(screen.getByText('Activity & retention data is unavailable.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('renders KPIs, frequency buckets, game breakdown, and filters drop-off explorers', () => {
    render(<ActivityRetentionTab data={makeData()} loading={false} />);

    expect(screen.getByText('4 (40%)')).toBeTruthy();
    expect(screen.getByText('Listen & Match (Ακούω & Βρίσκω)')).toBeTruthy();
    expect(screen.getByText('custom_game')).toBeTruthy();
    expect(screen.getByText(/Avg score 85%/)).toBeTruthy();
    expect(screen.getByText(/Showing 3 most recent of 5/)).toBeTruthy();
    expect(screen.getByText('parent1@example.com • St. Sophia')).toBeTruthy();
    expect(screen.getByText('Parent Two')).toBeTruthy();
    expect(screen.getByText('Family account')).toBeTruthy();
    expect(screen.getByText('mini_game: listen_match')).toBeTruthy();
    expect(screen.getByText('No gameplay recorded')).toBeTruthy();
    expect(screen.getByText('story')).toBeTruthy();
    expect(screen.getByText('Never (8d)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tried Once' }));
    expect(screen.getByText('Sofia')).toBeTruthy();
    expect(screen.queryByText('Andreas')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Never Played' }));
    expect(screen.getByText('Andreas')).toBeTruthy();
    expect(screen.queryByText('Sofia')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Lapsed 7d+' }));
    expect(screen.getByText('Eleni')).toBeTruthy();
  });

  it('handles zero totalPlayers, empty gameBreakdown, and empty filtered drop-off list', () => {
    const emptyData = makeData({
      summary: {
        ...makeData().summary,
        totalPlayers: 0,
        returningPlayers: 0,
        nonReturning7d: 0,
      },
      frequencyBuckets: [{ key: 'regular', label: 'Regular', count: 0 }],
      gameBreakdown: [],
      nonReturningUsers: [],
    });

    render(<ActivityRetentionTab data={emptyData} loading={false} />);
    expect(screen.getAllByText('0 (0%)').length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText('No completed mini-games recorded in the last 30 days.'),
    ).toBeTruthy();
    expect(screen.getByText('No explorers match this drop-off filter right now.')).toBeTruthy();
  });
});

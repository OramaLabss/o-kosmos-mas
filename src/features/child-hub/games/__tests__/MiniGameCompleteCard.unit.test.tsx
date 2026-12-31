// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameResult } from '../../../../core/types';

interface MockChild {
  id: string;
  displayName?: string;
}

let mockStoreState: { children: MockChild[]; activeChildId: string | null } = {
  children: [{ id: 'c1', displayName: ' Nikos ' }],
  activeChildId: 'c1',
};

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-testid="badge" data-tone={tone}>
      {children}
    </span>
  ),
  MythButton: ({
    children,
    onClick,
    audioId,
    variant,
  }: {
    children: ReactNode;
    onClick?: () => void;
    audioId?: string;
    variant?: string;
  }) => (
    <button type="button" data-audio-id={audioId} data-variant={variant} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div data-testid="card">{children}</div>,
}));

vi.mock('../../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (state: typeof mockStoreState) => T) =>
    selector(mockStoreState),
}));

import { MiniGameCompleteCard } from '../MiniGameCompleteCard';

const baseResult: MiniGameResult = {
  gameType: 'listen_match',
  starsEarned: 3,
  score: 100,
  accuracy: 1,
  timeSpentSecs: 18,
  hintsUsed: 0,
  attempts: 5,
  souvenir: { type: 'agora_lyre', labelEl: 'Χρυσή Λύρα', labelEn: 'Golden Lyre' },
};

describe('MiniGameCompleteCard', () => {
  beforeEach(() => {
    mockStoreState = {
      children: [
        { id: 'c1', displayName: '  Eleni  ' },
        { id: 'c2', displayName: 'Nikos' },
      ],
      activeChildId: 'c2',
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('renders personalized 3-star completion card with souvenir, level badge, and all action buttons', () => {
    const onNextLevel = vi.fn<() => void>();
    const onPlayAgain = vi.fn<() => void>();
    const onExit = vi.fn<() => void>();

    render(
      <MiniGameCompleteCard
        titleEl="Ακούω & Βρίσκω"
        titleEn="Listen & Match"
        result={baseResult}
        statLabel="5/5 First Try"
        levelBadge="Εύκολο • Easy"
        onNextLevel={onNextLevel}
        onPlayAgain={onPlayAgain}
        onExit={onExit}
        exitLabel="Back Home"
      />,
    );

    expect(screen.getByLabelText('Earned 3 of 3 stars')).toBeTruthy();
    expect(screen.getByText('Εύκολο • Easy')).toBeTruthy();
    expect(screen.getByText('Μπράβο, Nikos! • Ακούω & Βρίσκω')).toBeTruthy();
    expect(screen.getByText('Wonderful work, Nikos! — Listen & Match (+3 ★)')).toBeTruthy();
    expect(screen.getAllByText('100%')).toHaveLength(2);
    expect(screen.getByText('5/5 First Try')).toBeTruthy();
    expect(screen.getByText('Χρυσή Λύρα • Golden Lyre')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Επόμενο Επίπεδο • Next Level' }));
    expect(onNextLevel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Παίξε Ξανά • Play Again' }));
    expect(onPlayAgain).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Back Home' }));
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('falls back to first child name when activeChildId does not match and supports custom nextLevelLabel', () => {
    mockStoreState = {
      children: [{ id: 'c1', displayName: '  Eleni  ' }],
      activeChildId: 'missing',
    };

    render(
      <MiniGameCompleteCard
        titleEl="Φτιάξε τη Λέξη"
        titleEn="Letter Builder"
        result={{ ...baseResult, starsEarned: 2, score: 75, accuracy: 0.72, souvenir: undefined }}
        statLabel="3/5 Words"
        onNextLevel={vi.fn<() => void>()}
        nextLevelLabel="Next: Shapes"
        onPlayAgain={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('Μπράβο, Eleni! • Φτιάξε τη Λέξη')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText('72%')).toBeTruthy();
    expect(
      screen.getByText(/Score 3★ to unlock the Village Souvenir!/),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next: Shapes' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Back to Games/ })).toBeNull();
  });

  it('renders generic congratulations when no child profile exists or displayName is blank', () => {
    mockStoreState = { children: [{ id: 'c1', displayName: '   ' }], activeChildId: 'c1' };

    render(
      <MiniGameCompleteCard
        titleEl="Μνήμη της Αγοράς"
        titleEn="Agora Memory"
        result={{ ...baseResult, starsEarned: 1, score: 40, accuracy: 0.4, souvenir: undefined }}
        statLabel="10 Moves"
        onPlayAgain={vi.fn<() => void>()}
        onExit={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByLabelText('Earned 1 of 3 stars')).toBeTruthy();
    expect(screen.getByText('Φανταστικά! • Μνήμη της Αγοράς')).toBeTruthy();
    expect(screen.getByText('Quest Complete! — Agora Memory (+1 ★)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Επιλογή Παιχνιδιού • Back to Games' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Next Level/ })).toBeNull();
  });
});

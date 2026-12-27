// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({
    children,
    tone,
    className,
  }: {
    children: ReactNode;
    tone?: string;
    className?: string;
  }) => (
    <span data-testid="myth-badge" data-tone={tone} className={className}>
      {children}
    </span>
  ),
}));

import { FocusedGameShell } from '../FocusedGameShell';

describe('FocusedGameShell', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders title, subtitle with theme badge emoji, earned stars, star balance, and children', () => {
    const onExit = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <FocusedGameShell
        titleEl="Μνήμη της Αγοράς"
        titleEn="Agora Memory"
        themeBadge={{ emoji: '🎨', label: 'Colours' }}
        starBalance={42}
        sessionEarnedStars={3}
        soundMuted={false}
        onToggleSoundMuted={onToggleSoundMuted}
        exitLabel="Leave memory game"
        onExit={onExit}
        maxWidthClass="max-w-[900px]"
      >
        <div>Game stage content</div>
      </FocusedGameShell>,
    );

    expect(screen.getByText('Μνήμη της Αγοράς')).toBeTruthy();
    expect(screen.getByText('Agora Memory • 🎨 Colours')).toBeTruthy();
    expect(screen.getByTestId('myth-badge').textContent).toContain('+3 ★');
    expect(screen.getByText('42 ★')).toBeTruthy();
    expect(screen.getByText('Game stage content')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mute audio' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Leave memory game' }));
    expect(onExit).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Mute audio' }));
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);
  });

  it('renders theme badge without emoji and handles muted state with omitted optional props', () => {
    const onExit = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <FocusedGameShell
        titleEl="Ακούω & Βρίσκω"
        themeBadge={{ label: 'Animals' }}
        soundMuted
        onToggleSoundMuted={onToggleSoundMuted}
        exitLabel="Exit game"
        onExit={onExit}
      >
        <div>Stage</div>
      </FocusedGameShell>,
    );

    expect(screen.getByText('Animals')).toBeTruthy();
    expect(screen.queryByTestId('myth-badge')).toBeNull();
    expect(screen.queryByText(/★/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Unmute audio' })).toBeTruthy();
  });

  it('omits subtitle paragraph when neither titleEn nor themeBadge label is present', () => {
    render(
      <FocusedGameShell
        titleEl="Παιχνίδι"
        themeBadge={null}
        starBalance={0}
        soundMuted={false}
        onToggleSoundMuted={vi.fn<() => void>()}
        exitLabel="Back"
        onExit={vi.fn<() => void>()}
      >
        <div>Child</div>
      </FocusedGameShell>,
    );

    expect(screen.getByText('0 ★')).toBeTruthy();
    expect(screen.getByText('Παιχνίδι').nextElementSibling).toBeNull();
  });
});

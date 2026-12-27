// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  Clock: () => <span data-testid="icon-clock" />,
  Library: () => <span data-testid="icon-library" />,
  Maximize2: () => <span data-testid="icon-maximize" />,
  Pause: () => <span data-testid="icon-pause" />,
  Play: () => <span data-testid="icon-play" />,
  SlidersHorizontal: () => <span data-testid="icon-sliders" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <div data-testid="bilingual-label">
      <span>{el}</span>
      <span>{en}</span>
    </div>
  ),
  MythButton: ({
    onClick,
    'aria-label': ariaLabel,
    'aria-pressed': ariaPressed,
    children,
  }: {
    onClick?: () => void;
    'aria-label'?: string;
    'aria-pressed'?: boolean;
    children: ReactNode;
  }) => (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      onClick={onClick}
    >
      {children}
    </button>
  ),
}));

vi.mock('../storyTimeHelpers', () => ({
  formatClock: (sec: number) => `9:${String(sec).padStart(2, '0')}`,
}));

import { StoryHeader } from '../StoryHeader';

describe('StoryHeader', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders full navigation header in family and guest modes with drawer, auto-play, sleep timer, and hide-nav controls', () => {
    const onBackHome = vi.fn<() => void>();
    const onGoToWelcome = vi.fn<() => void>();
    const onTogglePlay = vi.fn<() => void>();
    const onToggleAutoPlay = vi.fn<() => void>();
    const onCycleSleepTimer = vi.fn<() => void>();
    const onOpenFableDrawer = vi.fn<() => void>();
    const onSetNavHidden = vi.fn<(hidden: boolean) => void>();

    const { rerender } = render(
      <StoryHeader
        navHidden={false}
        guestPreview={false}
        isPlaying={false}
        duration={30}
        progressPercent={25}
        fablesCount={6}
        autoPlay={false}
        sleepTimerOption="Off"
        sleepRemainingSeconds={null}
        onBackHome={onBackHome}
        onGoToWelcome={onGoToWelcome}
        onTogglePlay={onTogglePlay}
        onToggleAutoPlay={onToggleAutoPlay}
        onCycleSleepTimer={onCycleSleepTimer}
        onOpenFableDrawer={onOpenFableDrawer}
        onSetNavHidden={onSetNavHidden}
      />,
    );

    expect(screen.getByText('Ώρα Παραμυθιού')).toBeInTheDocument();
    expect(screen.getByText('Μύθοι (6)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Αρχική • Home' }));
    expect(onBackHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Μύθοι \(6\)/ }));
    expect(onOpenFableDrawer).toHaveBeenCalledTimes(1);

    const autoBtn = screen.getByRole('button', { name: 'Bedtime Auto-Play: OFF' });
    expect(autoBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(autoBtn);
    expect(onToggleAutoPlay).toHaveBeenCalledTimes(1);

    const sleepBtn = screen.getByRole('button', { name: 'Sleep Timer: Off' });
    expect(sleepBtn).toHaveTextContent('Off');
    fireEvent.click(sleepBtn);
    expect(onCycleSleepTimer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Εστίαση • Hide Nav' }));
    expect(onSetNavHidden).toHaveBeenCalledWith(true);

    // Rerender in guestPreview with active auto-play and active sleep countdown
    rerender(
      <StoryHeader
        navHidden={false}
        guestPreview
        isPlaying
        duration={30}
        progressPercent={50}
        fablesCount={1}
        autoPlay
        sleepTimerOption="10m"
        sleepRemainingSeconds={45}
        onBackHome={onBackHome}
        onGoToWelcome={onGoToWelcome}
        onTogglePlay={onTogglePlay}
        onToggleAutoPlay={onToggleAutoPlay}
        onCycleSleepTimer={onCycleSleepTimer}
        onOpenFableDrawer={onOpenFableDrawer}
        onSetNavHidden={onSetNavHidden}
      />,
    );

    expect(screen.getByRole('button', { name: 'Επιστροφή • Back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bedtime Auto-Play: ON' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Sleep Timer: 10m' })).toHaveTextContent('9:45');

    fireEvent.click(screen.getByRole('button', { name: /Εγγραφή • Sign Up Free/ }));
    expect(onGoToWelcome).toHaveBeenCalledTimes(1);
  });

  it('renders floating compact controls when navHidden is true across playing/paused and guest/family states', () => {
    const onBackHome = vi.fn<() => void>();
    const onGoToWelcome = vi.fn<() => void>();
    const onTogglePlay = vi.fn<() => void>();
    const onSetNavHidden = vi.fn<(hidden: boolean) => void>();

    const { container, rerender } = render(
      <StoryHeader
        navHidden
        guestPreview
        isPlaying
        duration={40}
        progressPercent={50}
        fablesCount={1}
        autoPlay={false}
        sleepTimerOption="Off"
        sleepRemainingSeconds={null}
        onBackHome={onBackHome}
        onGoToWelcome={onGoToWelcome}
        onTogglePlay={onTogglePlay}
        onToggleAutoPlay={vi.fn<() => void>()}
        onCycleSleepTimer={vi.fn<() => void>()}
        onOpenFableDrawer={vi.fn<() => void>()}
        onSetNavHidden={onSetNavHidden}
      />,
    );

    // Progress SVG ring rendered when playing & duration > 0
    expect(container.querySelector('svg')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Επιστροφή • Back' }));
    expect(onBackHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Εγγραφή • Sign Up/ }));
    expect(onGoToWelcome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Pause Greek narration' }));
    expect(onTogglePlay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Show navigation and story controls' }));
    expect(onSetNavHidden).toHaveBeenCalledWith(false);

    // Family mode, paused, duration 0 -> no SVG ring and no sign-up pill
    rerender(
      <StoryHeader
        navHidden
        guestPreview={false}
        isPlaying={false}
        duration={0}
        progressPercent={0}
        fablesCount={6}
        autoPlay={false}
        sleepTimerOption="Off"
        sleepRemainingSeconds={null}
        onBackHome={onBackHome}
        onGoToWelcome={onGoToWelcome}
        onTogglePlay={onTogglePlay}
        onToggleAutoPlay={vi.fn<() => void>()}
        onCycleSleepTimer={vi.fn<() => void>()}
        onOpenFableDrawer={vi.fn<() => void>()}
        onSetNavHidden={onSetNavHidden}
      />,
    );

    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('button', { name: 'Αρχική • Home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play Greek narration' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign Up/ })).not.toBeInTheDocument();
  });
});

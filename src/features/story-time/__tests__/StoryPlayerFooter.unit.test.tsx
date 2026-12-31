// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AesopFable } from '../../../core/types';

vi.mock('lucide-react', () => ({
  EyeOff: () => <span data-testid="icon-eye-off" />,
  Moon: () => <span data-testid="icon-moon" />,
  Pause: () => <span data-testid="icon-pause" />,
  Play: () => <span data-testid="icon-play" />,
  Volume2: () => <span data-testid="icon-vol-on" />,
  VolumeX: () => <span data-testid="icon-vol-off" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    onClick,
    'aria-label': ariaLabel,
    children,
  }: {
    onClick?: () => void;
    'aria-label'?: string;
    children: ReactNode;
  }) => (
    <button type="button" aria-label={ariaLabel} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../storyTimeHelpers', () => ({
  formatClock: (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`,
}));

import { StoryDimOverlay, StoryPlayerFooter } from '../StoryPlayerFooter';

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'The Lion & the Mouse',
  titleEl: 'Το Λιοντάρι και το Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Moral',
  moralEl: 'Δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  choices: [],
  startNodeKey: 'intro',
  nodes: {},
};

describe('StoryPlayerFooter & StoryDimOverlay', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders play/pause, range seek, mute/unmute, and screen dim controls across active and zero-duration states', () => {
    const onTogglePlay = vi.fn<() => void>();
    const onSeek = vi.fn<(sec: number) => void>();
    const onToggleMute = vi.fn<() => void>();
    const onDimScreen = vi.fn<() => void>();

    const { rerender } = render(
      <StoryPlayerFooter
        isPlaying
        chapterBadgeText="Κεφ. 1/7"
        displayTime={8}
        duration={25}
        progressPercent={32}
        soundMuted={false}
        onTogglePlay={onTogglePlay}
        onSeek={onSeek}
        onToggleMute={onToggleMute}
        onDimScreen={onDimScreen}
      />,
    );

    expect(screen.getByText('Αφήγηση • Κεφ. 1/7')).toBeInTheDocument();
    expect(screen.getByText('0:08 / 0:25')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pause Greek narration' }));
    expect(onTogglePlay).toHaveBeenCalledTimes(1);

    const slider = screen.getByRole('slider', { name: 'Story playback progress' });
    expect(slider).not.toBeDisabled();
    fireEvent.change(slider, { target: { value: '12.5' } });
    expect(onSeek).toHaveBeenCalledWith(12.5);

    fireEvent.click(screen.getByRole('button', { name: 'Mute Greek narration' }));
    expect(onToggleMute).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Screen Dim' }));
    expect(onDimScreen).toHaveBeenCalledTimes(1);

    // Paused + muted + duration=0 disables range slider
    rerender(
      <StoryPlayerFooter
        isPlaying={false}
        chapterBadgeText="Κεφ. 1/7"
        displayTime={5}
        duration={0}
        progressPercent={0}
        soundMuted
        onTogglePlay={onTogglePlay}
        onSeek={onSeek}
        onToggleMute={onToggleMute}
        onDimScreen={onDimScreen}
      />,
    );

    expect(screen.getByRole('button', { name: 'Play Greek narration' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unmute Greek narration' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Story playback progress' })).toBeDisabled();
  });

  it('renders StoryDimOverlay in playing and paused states and triggers onBrighten on tap', () => {
    const onBrighten = vi.fn<() => void>();
    const { rerender } = render(
      <StoryDimOverlay activeFable={FABLE} isPlaying onBrighten={onBrighten} />,
    );

    expect(screen.getByText('• Παίζει ήρεμα')).toBeInTheDocument();
    expect(screen.getByText(/• Playing Calmly/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tap anywhere to brighten screen' }));
    expect(onBrighten).toHaveBeenCalledTimes(1);

    rerender(<StoryDimOverlay activeFable={FABLE} isPlaying={false} onBrighten={onBrighten} />);
    expect(screen.getByText('• Σε παύση')).toBeInTheDocument();
    expect(screen.getByText(/• Paused/)).toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CurriculumLevel } from '../../../core/types';

const playTactileSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  Star: () => <span data-testid="icon-star" />,
  Volume2: () => <span data-testid="icon-volume-on" />,
  VolumeX: () => <span data-testid="icon-volume-off" />,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playTactileSfxMock(sfx),
}));

import { MiddleSchoolHeader } from '../MiddleSchoolHeader';

describe('MiddleSchoolHeader', () => {
  beforeEach(() => {
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders hub title when activeLevel is null and navigates back to /profiles', () => {
    const onToggleSoundMuted = vi.fn<() => void>();
    const onNavigate = vi.fn<(path: string) => void>();

    render(
      <MiddleSchoolHeader
        activeLevel={null}
        starBalance={42}
        soundMuted={false}
        onToggleSoundMuted={onToggleSoundMuted}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText('Δ-ΣΤ Δημοτικού')).toBeInTheDocument();
    expect(screen.getByText('Middle School (Y3–6)')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByTestId('icon-volume-on')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Switch Explorer Profile' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigate).toHaveBeenCalledWith('/profiles');

    fireEvent.click(screen.getByRole('button', { name: 'Mute sounds' }));
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);
  });

  it('renders active level titles, muted icon, and navigates back to /kid/middle-school', () => {
    const onNavigate = vi.fn<(path: string) => void>();
    const level = {
      id: 'ms-2',
      title: 'Sentence Builder 1',
      titleEl: 'Φτιάξε την Πρόταση 1',
    } as CurriculumLevel;

    render(
      <MiddleSchoolHeader
        activeLevel={level}
        starBalance={0}
        soundMuted={true}
        onToggleSoundMuted={vi.fn<() => void>()}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText('Φτιάξε την Πρόταση 1')).toBeInTheDocument();
    expect(screen.getByText('Sentence Builder 1')).toBeInTheDocument();
    expect(screen.getByTestId('icon-volume-off')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unmute sounds' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to Middle School Hub' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school');
  });
});

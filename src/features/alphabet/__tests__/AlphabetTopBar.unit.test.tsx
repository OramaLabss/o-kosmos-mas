// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span data-testid="icon-arrow-left" />,
  Star: () => <span data-testid="icon-star" />,
  Volume2: () => <span data-testid="icon-volume-on" />,
  VolumeX: () => <span data-testid="icon-volume-off" />,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

import { AlphabetTopBar } from '../AlphabetTopBar';

const sampleLetter: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah"',
  audioPath: '/audio/el/letters/alpha-01.mp3',
  guideStrokes: [],
  targetWords: [],
  distractorWords: [],
  spotInWords: [],
};

describe('AlphabetTopBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders hub header without progress dots when activeLetter is null', () => {
    const onBack = vi.fn<() => void>();
    const onToggleSound = vi.fn<() => void>();

    render(
      <AlphabetTopBar
        activeLetter={null}
        soundMuted={false}
        starBalance={12}
        onBack={onBack}
        onToggleSound={onToggleSound}
      />,
    );

    expect(screen.getByText('Αλφάβητο')).toBeTruthy();
    expect(screen.getByText('Greek Alphabet')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByLabelText('Back to Village')).toBeTruthy();
    expect(screen.queryByLabelText(/Stage \d of 5/)).toBeNull();
    expect(screen.getByTestId('icon-volume-on')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Back to Village'));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Mute audio'));
    expect(onToggleSound).toHaveBeenCalledTimes(1);
  });

  it('renders active letter badge, stage progress dots, and muted sound toggle', () => {
    render(
      <AlphabetTopBar
        activeLetter={sampleLetter}
        stage={3}
        soundMuted={true}
        starBalance={0}
        onBack={vi.fn<() => void>()}
        onToggleSound={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByLabelText('Back to Alphabet Hub')).toBeTruthy();
    expect(screen.getByText('Α α')).toBeTruthy();
    expect(screen.getByText(/Άλφα/)).toBeTruthy();
    expect(screen.getByLabelText('Stage 3 of 5')).toBeTruthy();
    expect(screen.getByLabelText('Unmute audio')).toBeTruthy();
    expect(screen.getByTestId('icon-volume-off')).toBeTruthy();
  });

  it('defaults stage to 1 and maps complete stage to Stage 5 of 5 with all dots completed', () => {
    const { rerender } = render(
      <AlphabetTopBar
        activeLetter={sampleLetter}
        soundMuted={false}
        starBalance={5}
        onBack={vi.fn<() => void>()}
        onToggleSound={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByLabelText('Stage 1 of 5')).toBeTruthy();

    rerender(
      <AlphabetTopBar
        activeLetter={sampleLetter}
        stage="complete"
        soundMuted={false}
        starBalance={8}
        onBack={vi.fn<() => void>()}
        onToggleSound={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByLabelText('Stage 5 of 5')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
  });
});

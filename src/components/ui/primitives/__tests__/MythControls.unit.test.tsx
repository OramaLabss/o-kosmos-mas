// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: string) => void>();

vi.mock('lucide-react', () => ({
  Volume2: ({ className }: { className?: string }) => <svg data-testid="volume-icon" className={className} />,
}));

vi.mock('../../../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_ilios: { el: 'Ήλιος', en: 'Sun', phonetic: 'EE-lyos' },
    word_nero: { el: 'Νερό', en: 'Water' },
  },
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: string) => playTactileSfxMock(kind),
}));

import {
  BilingualLabel,
  GreekWordChip,
  MythBadge,
  MythButton,
  MythCard,
  MythToggle,
} from '../MythControls';

describe('MythButton', () => {
  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it.each(['cobalt', 'gold', 'olive', 'white', 'navy', 'night', 'danger'] as const)(
    'applies variant class for %s',
    (variant) => {
      render(<MythButton variant={variant}>{variant}</MythButton>);
      expect(screen.getByRole('button', { name: variant })).toHaveClass(`myth-btn-${variant}`);
    },
  );

  it.each([
    ['kid', 'min-h-[56px]'],
    ['portal', 'min-h-[46px]'],
    ['sm', 'min-h-[38px]'],
  ] as const)('applies size class for %s', (size, expected) => {
    render(<MythButton size={size}>{size}</MythButton>);
    expect(screen.getByRole('button', { name: size })).toHaveClass(expected);
  });

  it('plays pop sfx by default, Greek audio when audioId is set, and renders icon', () => {
    const onClick = vi.fn<() => void>();
    const { rerender } = render(
      <MythButton icon={<span data-testid="btn-icon">★</span>} onClick={onClick}>
        Tap
      </MythButton>,
    );

    expect(screen.getByTestId('btn-icon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tap/ }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MythButton audioId="word_ilios" type="submit" className="extra-btn" onClick={onClick}>
        Speak
      </MythButton>,
    );
    const btn = screen.getByRole('button', { name: 'Speak' });
    expect(btn).toHaveAttribute('type', 'submit');
    expect(btn).toHaveClass('extra-btn');
    fireEvent.click(btn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('word_ilios');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('suppresses audio and sets aria-disabled when disabled', () => {
    const onClick = vi.fn<() => void>();
    render(
      <MythButton disabled={true} audioId="word_ilios" onClick={onClick}>
        Locked
      </MythButton>,
    );
    const btn = screen.getByRole('button', { name: 'Locked' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    expect(btn).toHaveClass('myth-locked-flat');
    fireEvent.click(btn);
    expect(playGreekAudioMock).not.toHaveBeenCalled();
    expect(playTactileSfxMock).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('MythCard', () => {
  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders a static div when interactive is false', () => {
    render(<MythCard className="static-cls">Static Content</MythCard>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Static Content')).toHaveClass('myth-panel-static', 'static-cls');
  });

  it('renders an interactive button playing sfx or Greek audio on click', () => {
    const onClick = vi.fn<() => void>();
    const { rerender } = render(
      <MythCard interactive={true} ariaLabel="Open story" onClick={onClick}>
        Story
      </MythCard>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open story' }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MythCard interactive={true} ariaLabel="Hear sun" audioId="word_ilios">
        Sun
      </MythCard>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hear sun' }));
    expect(playGreekAudioMock).toHaveBeenCalledWith('word_ilios');
  });
});

describe('MythBadge, MythToggle, BilingualLabel, GreekWordChip', () => {
  beforeEach(() => {
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it.each([
    ['cobalt', 'bg-aegean-cobalt'],
    ['olive', 'bg-olive-green'],
    ['gold', 'bg-olympus-gold'],
    ['locked', 'bg-locked-bg'],
    ['night', 'bg-[#1E356B]'],
  ] as const)('renders MythBadge tone %s', (tone, expectedClass) => {
    render(<MythBadge tone={tone} className="badge-x">Label-{tone}</MythBadge>);
    expect(screen.getByText(`Label-${tone}`)).toHaveClass(expectedClass, 'badge-x');
  });

  it('renders default MythBadge tone cobalt', () => {
    render(<MythBadge>Default</MythBadge>);
    expect(screen.getByText('Default')).toHaveClass('bg-aegean-cobalt');
  });

  it('toggles MythToggle across cobalt/olive tones and checked states', () => {
    const onChange = vi.fn<(next: boolean) => void>();
    const { rerender } = render(<MythToggle checked={false} onChange={onChange} label="Sound" />);
    const sw = screen.getByRole('switch', { name: 'Sound' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(sw);
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onChange).toHaveBeenCalledWith(true);

    rerender(<MythToggle checked={true} onChange={onChange} label="Sound" tone="cobalt" />);
    expect(screen.getByRole('switch', { name: 'Sound' })).toHaveClass('bg-aegean-cobalt');

    rerender(<MythToggle checked={true} onChange={onChange} label="Sound" tone="olive" />);
    expect(screen.getByRole('switch', { name: 'Sound' })).toHaveClass('bg-olive-green');
    fireEvent.click(screen.getByRole('switch', { name: 'Sound' }));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('renders BilingualLabel in el/en primary and light/dark modes', () => {
    const { rerender } = render(<BilingualLabel el="Γεια" en="Hello" />);
    expect(screen.getByText('Γεια')).toHaveClass('text-aegean-navy');
    expect(screen.getByText('Hello')).toHaveClass('text-aegean-navy-muted');

    rerender(<BilingualLabel el="Γεια" en="Hello" primary="en" dark={true} />);
    expect(screen.getByText('Hello')).toHaveClass('text-moonlight-text');
    expect(screen.getByText('Γεια')).toHaveClass('text-moonlight-muted');
  });

  it('renders GreekWordChip in light/dark modes, optional phonetic, and pulse timeout', () => {
    vi.useFakeTimers();
    const { rerender } = render(<GreekWordChip audioId="word_ilios" showPhonetic={true} />);
    const btn = screen.getByRole('button', { name: 'Listen to Ήλιος (Sun) in Greek' });
    expect(btn).toHaveClass('myth-btn-white');
    expect(screen.getByText('(EE-lyos)')).toBeInTheDocument();

    fireEvent.click(btn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('word_ilios');
    expect(btn).toHaveClass('scale-105', 'ring-4', 'ring-olympus-gold');

    act(() => {
      vi.advanceTimersByTime(650);
    });
    expect(btn).not.toHaveClass('scale-105');

    rerender(<GreekWordChip audioId="word_ilios" dark={true} showPhonetic={true} className="chip-cls" />);
    expect(screen.getByText('(EE-lyos)')).toHaveClass('text-[#FDE68A]');

    rerender(<GreekWordChip audioId="word_nero" dark={true} showPhonetic={true} className="chip-cls" />);
    const darkBtn = screen.getByRole('button', { name: 'Listen to Νερό (Water) in Greek' });
    expect(darkBtn).toHaveClass('myth-btn-night', 'chip-cls');
    expect(screen.getByTestId('volume-icon')).toHaveClass('text-olympus-gold');
    expect(screen.queryByText(/^\(/)).not.toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayGreekAudio = vi.fn<(audioId: string) => void>();

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
}));

import { AudioPlayCircleButton } from '../AudioPlayCircleButton';

describe('AudioPlayCircleButton', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders default label and aria-label and plays audio when clicked', () => {
    render(<AudioPlayCircleButton audioId="word_delfini" />);

    const btn = screen.getByRole('button', { name: 'Play Greek audio' });
    expect((btn as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText('Άκουσε • Listen')).toBeTruthy();

    fireEvent.click(btn);
    expect(mockPlayGreekAudio).toHaveBeenCalledTimes(1);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_delfini');
  });

  it('supports custom label, ariaLabel, md size, and className', () => {
    const { container } = render(
      <AudioPlayCircleButton
        audioId="word_ilios"
        label="Listen again"
        ariaLabel="Replay sun audio"
        size="md"
        className="extra-wrapper"
      />,
    );

    const btn = screen.getByRole('button', { name: 'Replay sun audio' });
    expect(btn.className).toContain('h-16 w-16');
    expect(screen.getByText('Listen again')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain('extra-wrapper');

    fireEvent.click(btn);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_ilios');
  });

  it('hides label element when label is empty string', () => {
    render(<AudioPlayCircleButton audioId="word_mple" label="" />);

    expect(screen.queryByText('Άκουσε • Listen')).toBeNull();
    expect(screen.getByRole('button', { name: 'Play Greek audio' })).toBeTruthy();
  });

  it('disables button, greys out styles, and blocks audio playback when disabled is true', () => {
    render(<AudioPlayCircleButton audioId="word_delfini" disabled />);

    const btn = screen.getByRole('button', { name: 'Play Greek audio' }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.className).toContain('cursor-not-allowed');
    expect(screen.getByText('Άκουσε • Listen').className).toContain('opacity-65');

    fireEvent.click(btn);
    expect(mockPlayGreekAudio).not.toHaveBeenCalled();
  });
});

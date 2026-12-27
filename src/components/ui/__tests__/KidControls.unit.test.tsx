// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let isOnPlayCornerState = false;

vi.mock('lucide-react', () => ({
  Sparkles: () => <svg data-testid="icon-sparkles" />,
}));

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: (selector: (s: { isOnPlayCorner: boolean }) => unknown) =>
    selector({ isOnPlayCorner: isOnPlayCornerState }),
}));

import { KidControls } from '../KidControls';

describe('KidControls', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    isOnPlayCornerState = false;
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('renders nothing when child is not on play corner and celebration count is 0', () => {
    const { container } = render(<KidControls playCornerCelebrationCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows Play Rug badge while child is standing on play corner', () => {
    isOnPlayCornerState = true;
    render(<KidControls playCornerCelebrationCount={0} />);

    expect(screen.getByRole('status', { name: 'Play Corner Active' })).toBeInTheDocument();
    expect(screen.getByText(/Μπράβο! • Play Rug/)).toBeInTheDocument();
  });

  it('shows celebration badge temporarily for 3200ms then auto-dismisses', () => {
    render(<KidControls playCornerCelebrationCount={1} />);
    expect(screen.getByRole('status', { name: 'Play Corner Active' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3199);
    });
    expect(screen.getByRole('status', { name: 'Play Corner Active' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('re-shows celebration badge when playCornerCelebrationCount increments and cleans up timer', () => {
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { rerender, unmount } = render(<KidControls playCornerCelebrationCount={1} />);

    act(() => {
      vi.advanceTimersByTime(3200);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(<KidControls playCornerCelebrationCount={2} />);
    expect(screen.getByRole('status', { name: 'Play Corner Active' })).toBeInTheDocument();

    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });
});

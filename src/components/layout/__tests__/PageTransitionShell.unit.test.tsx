// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const useLocationMock = vi.fn<() => { pathname: string }>();

vi.mock('react-router-dom', () => ({
  useLocation: () => useLocationMock(),
}));

vi.mock('../../ui/MythPrimitives', () => ({
  MythCrest: () => <div data-testid="myth-crest" />,
}));

import { DelayedSuspenseFallback, PageTransitionShell } from '../PageTransitionShell';

describe('PageTransitionShell', () => {
  beforeEach(() => {
    useLocationMock.mockReturnValue({ pathname: '/kid/home' });
    document.getElementById('myth-apple-page-transition-styles')?.remove();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useLocationMock.mockReset();
  });

  it('renders children and injects transition stylesheet once into document head', () => {
    const { rerender } = render(
      <PageTransitionShell>
        <div>Page content</div>
      </PageTransitionShell>,
    );

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(document.querySelectorAll('#myth-apple-page-transition-styles')).toHaveLength(1);

    rerender(
      <PageTransitionShell>
        <div>Updated content</div>
      </PageTransitionShell>,
    );
    expect(screen.getByText('Updated content')).toBeInTheDocument();
    expect(document.querySelectorAll('#myth-apple-page-transition-styles')).toHaveLength(1);
  });

  it('applies the route pathname key so route changes remount the animated container', () => {
    const { container, rerender } = render(
      <PageTransitionShell>
        <span>Route A</span>
      </PageTransitionShell>,
    );
    const firstNode = container.querySelector('.myth-apple-page-enter');

    useLocationMock.mockReturnValue({ pathname: '/kid/map' });
    rerender(
      <PageTransitionShell>
        <span>Route B</span>
      </PageTransitionShell>,
    );
    const secondNode = container.querySelector('.myth-apple-page-enter');

    expect(secondNode).not.toBe(firstNode);
    expect(screen.getByText('Route B')).toBeInTheDocument();
  });
});

describe('DelayedSuspenseFallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.getElementById('myth-apple-page-transition-styles')?.remove();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('stays blank for the initial delay window then reveals loading card', () => {
    render(<DelayedSuspenseFallback delayMs={180} />);

    expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('myth-crest')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(179);
    });
    expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('myth-crest')).toBeInTheDocument();
    expect(screen.getByText(/Φόρτωση\.\.\. • Loading\.\.\./i)).toBeInTheDocument();
  });

  it('uses default delay of 180ms and cleans up pending timer on unmount', () => {
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { unmount } = render(<DelayedSuspenseFallback />);

    expect(screen.queryByTestId('myth-crest')).not.toBeInTheDocument();
    unmount();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('renders loading card immediately when delayMs is zero or negative', () => {
    render(<DelayedSuspenseFallback delayMs={0} />);
    expect(screen.getByTestId('myth-crest')).toBeInTheDocument();
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();

    cleanup();
    render(<DelayedSuspenseFallback delayMs={-50} />);
    expect(screen.getByTestId('myth-crest')).toBeInTheDocument();
  });
});

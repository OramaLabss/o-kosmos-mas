// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  Sparkles: ({ className }: { className?: string }) => (
    <span data-testid="sparkles-icon" className={className} />
  ),
}));

import { BalanceBar, CompassBadgeIcon } from '../ParentWidgets';

describe('ParentWidgets', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders CompassBadgeIcon using the Sparkles icon', () => {
    render(<CompassBadgeIcon />);
    expect(screen.getByTestId('sparkles-icon')).toHaveClass('h-3.5', 'w-3.5');
  });

  it('renders BalanceBar with label, rounded percentage, and matching bar width', () => {
    const { container } = render(
      <BalanceBar label="Odyssey Learning Levels" percent={65.4} barClass="bg-aegean-cobalt" />,
    );

    expect(screen.getByText('Odyssey Learning Levels')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
    const fill = container.querySelector('.bg-aegean-cobalt');
    expect(fill).toHaveStyle({ width: '65%' });
  });

  it('clamps negative, overflowing, NaN, and infinite percentages safely between 0% and 100%', () => {
    const { container, rerender } = render(
      <BalanceBar label="Negative" percent={-25} barClass="bar-neg" />,
    );
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(container.querySelector('.bar-neg')).toHaveStyle({ width: '0%' });

    rerender(<BalanceBar label="Overflow" percent={180} barClass="bar-over" />);
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(container.querySelector('.bar-over')).toHaveStyle({ width: '100%' });

    rerender(<BalanceBar label="Invalid NaN" percent={Number.NaN} barClass="bar-nan" />);
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(container.querySelector('.bar-nan')).toHaveStyle({ width: '0%' });

    rerender(
      <BalanceBar label="Invalid Infinity" percent={Number.POSITIVE_INFINITY} barClass="bar-inf" />,
    );
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(container.querySelector('.bar-inf')).toHaveStyle({ width: '0%' });
  });
});

// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfileSwitchFooter } from '../ProfileSwitchFooter';

vi.mock('lucide-react', () => ({
  Lock: ({ className }: { className?: string }) => (
    <svg data-testid="lock-icon" className={className} aria-hidden="true" />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    icon,
    onClick,
    variant,
    size,
  }: {
    children: ReactNode;
    icon?: ReactNode;
    onClick?: () => void;
    variant?: string;
    size?: string;
  }) => (
    <button type="button" data-variant={variant} data-size={size} onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
}));

describe('ProfileSwitchFooter', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders Parent Corner button and triggers callback on click', () => {
    const onParentCornerClick = vi.fn<() => void>();
    render(<ProfileSwitchFooter onParentCornerClick={onParentCornerClick} />);

    const btn = screen.getByRole('button', { name: 'Parent Corner (Γονείς)' });
    expect(btn).toHaveAttribute('data-variant', 'navy');
    expect(btn).toHaveAttribute('data-size', 'kid');
    expect(screen.getByTestId('lock-icon')).toBeInTheDocument();

    fireEvent.click(btn);
    expect(onParentCornerClick).toHaveBeenCalledTimes(1);
  });
});

// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  BookOpen: () => <span data-testid="icon-book" />,
  Play: () => <span data-testid="icon-play" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge">{children}</span>
  ),
  MythButton: ({
    children,
    icon,
    ...rest
  }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: string;
    size?: string;
    icon?: ReactNode;
  }) => (
    <button {...rest}>
      {icon}
      {children}
    </button>
  ),
}));

import { WelcomeHeroColumn } from '../WelcomeHeroColumn';

describe('WelcomeHeroColumn', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders marketing highlights, fable teaser image, and triggers preview callback', () => {
    const onPreviewStory = vi.fn<() => void>();
    render(<WelcomeHeroColumn onPreviewStory={onPreviewStory} />);

    expect(
      screen.getByRole('heading', { name: /Greek Adventures & Bedtime Aesop's Fables/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('4 Bedtime Fables')).toBeInTheDocument();
    expect(screen.getByText('Odyssey & 3D Village')).toBeInTheDocument();
    expect(screen.getByText('School-to-Home')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'The Tortoise and the Hare illustration' });
    expect(img).toHaveAttribute('src', '/images/mythiko/fable_tortoise_hare.webp');

    fireEvent.click(screen.getByRole('button', { name: /Listen Free Now/i }));
    expect(onPreviewStory).toHaveBeenCalledTimes(1);
  });
});

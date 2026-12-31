// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  BookOpen: ({ className }: { className?: string }) => (
    <span data-testid="book-open-icon" className={className} aria-hidden="true" />
  ),
}));

import { HeroWelcomeBanner } from '../HeroWelcomeBanner';

describe('HeroWelcomeBanner', () => {
  afterEach(() => {
    cleanup();
  });

  it('greets the child by name and invokes onOpenAlphabet when the Alphabet button is clicked', () => {
    const onOpenAlphabet = vi.fn<() => void>();
    render(<HeroWelcomeBanner childName="Ελένη" onOpenAlphabet={onOpenAlphabet} />);

    expect(screen.getByRole('region', { name: 'Hero welcome banner' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Γεια σου, Ελένη!');
    expect(screen.getByText('Τι θα παίξουμε σήμερα; • What shall we play today?')).toBeTruthy();

    const button = screen.getByRole('button', { name: 'Αλφάβητο (Greek Alphabet Practice)' });
    fireEvent.click(button);
    expect(onOpenAlphabet).toHaveBeenCalledTimes(1);
  });

  it('renders cleanly with an empty or long childName without crashing', () => {
    const onOpenAlphabet = vi.fn<() => void>();
    const { rerender } = render(<HeroWelcomeBanner childName="" onOpenAlphabet={onOpenAlphabet} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Γεια σου, !');

    const longName = 'Αλέξανδρος-Κωνσταντίνος';
    rerender(<HeroWelcomeBanner childName={longName} onOpenAlphabet={onOpenAlphabet} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`Γεια σου, ${longName}!`);
  });
});

// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable } from '../../../core/types';

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Check: () => <span data-testid="icon-check" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <div>
      <span>{el}</span>
      <span>{en}</span>
    </div>
  ),
  MythButton: ({ onClick, children }: { onClick?: () => void; children: ReactNode }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythModal: ({
    open,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
  }) => (open ? <div role="dialog">{children}</div> : null),
}));

import { StoryLibraryDesktopShelf, StoryLibraryModal } from '../StoryLibraryView';

const FABLE_A: AesopFable = {
  id: 'lion-and-mouse',
  title: 'The Lion & the Mouse',
  titleEl: 'Το Λιοντάρι και το Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Moral',
  moralEl: 'Δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  hotspots: [
    { id: 'h1', wordId: 'word_liontari', xPct: 40, yPct: 50 },
    { id: 'h2', wordId: 'word_pontiki', xPct: 70, yPct: 75 },
  ],
  choices: [],
  startNodeKey: 'intro',
  nodes: {},
};

const FABLE_B: AesopFable = {
  ...FABLE_A,
  id: 'fox-and-grapes',
  title: 'The Fox & the Grapes',
  titleEl: 'Η Αλεπού και τα Σταφύλια',
  durationLabel: '8m',
  hotspots: undefined,
};

describe('StoryLibraryView', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders StoryLibraryDesktopShelf with selected, completed, and discovered badges in family and guestPreview modes', () => {
    const onSelectFable = vi.fn<(f: AesopFable) => void>();
    const onGoToWelcome = vi.fn<() => void>();

    const { rerender } = render(
      <StoryLibraryDesktopShelf
        fables={[FABLE_A, FABLE_B]}
        activeFableId="lion-and-mouse"
        completedStoriesInSession={new Set(['lion-and-mouse'])}
        discoveredWordsByFable={{
          'lion-and-mouse': ['word_liontari' as GreekAudioId],
        }}
        guestPreview={false}
        onSelectFable={onSelectFable}
        onGoToWelcome={onGoToWelcome}
      />,
    );

    expect(screen.getByText('2 Ιστορίες')).toBeInTheDocument();
    expect(screen.getByLabelText('Completed in this session')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('Επιλεγμένο')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Η Αλεπού και τα Σταφύλια/ }));
    expect(onSelectFable).toHaveBeenCalledWith(FABLE_B);

    // Guest preview renders Free Preview (1/4) and upsell card
    rerender(
      <StoryLibraryDesktopShelf
        fables={[FABLE_A]}
        activeFableId="lion-and-mouse"
        completedStoriesInSession={new Set()}
        discoveredWordsByFable={{}}
        guestPreview
        onSelectFable={onSelectFable}
        onGoToWelcome={onGoToWelcome}
      />,
    );

    expect(screen.getByText('Free Preview (1/4)')).toBeInTheDocument();
    expect(screen.getByText('Ξεκλείδωσε Όλους τους Μύθους')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Εγγραφή • Sign Up Free/ }));
    expect(onGoToWelcome).toHaveBeenCalledTimes(1);
  });

  it('renders StoryLibraryModal cards when open and wires close and select callbacks', () => {
    const onClose = vi.fn<() => void>();
    const onSelectFable = vi.fn<(f: AesopFable) => void>();

    const { rerender } = render(
      <StoryLibraryModal
        open={false}
        fables={[FABLE_A, FABLE_B]}
        activeFableId="fox-and-grapes"
        completedStoriesInSession={new Set()}
        discoveredWordsByFable={{}}
        onClose={onClose}
        onSelectFable={onSelectFable}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <StoryLibraryModal
        open
        fables={[FABLE_A, FABLE_B]}
        activeFableId="fox-and-grapes"
        completedStoriesInSession={new Set()}
        discoveredWordsByFable={{}}
        onClose={onClose}
        onSelectFable={onSelectFable}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close fable picker' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Το Λιοντάρι και το Ποντίκι/ }));
    expect(onSelectFable).toHaveBeenCalledWith(FABLE_A);
  });
});

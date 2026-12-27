// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { VocabThemeDef } from '../../../core/islandQuests';

const mockThemes = vi.hoisted((): VocabThemeDef[] => [
  { key: 'all', labelEl: 'Όλα', labelEn: 'All Words', emoji: '✨', wordIds: [] },
  {
    key: 'colors',
    labelEl: 'Χρώματα',
    labelEn: 'Colors',
    emoji: '🎨',
    wordIds: ['word_ilios', 'word_thalassa'],
  },
  {
    key: 'shapes',
    labelEl: 'Σχήματα',
    labelEn: 'Shapes',
    emoji: '🔷',
    wordIds: ['word_elia'],
  },
  {
    key: 'colors_shapes',
    labelEl: 'Χρώματα & Σχήματα',
    labelEn: 'Colors & Shapes',
    emoji: '🌈',
    wordIds: ['word_ilios', 'word_elia', 'word_karavi'],
  },
  {
    key: 'animals',
    labelEl: 'Ζώα',
    labelEn: 'Animals',
    emoji: '🦉',
    wordIds: ['word_karavi'],
  },
]);

vi.mock('lucide-react', () => {
  const icon = (name: string) => () => <span data-testid={`icon-${name}`} aria-hidden="true" />;
  return {
    ArrowLeft: icon('arrow-left'),
    ChevronRight: icon('chevron-right'),
    Gamepad2: icon('gamepad'),
    Headphones: icon('headphones'),
    Layers: icon('layers'),
    Puzzle: icon('puzzle'),
    Shuffle: icon('shuffle'),
    Trophy: icon('trophy'),
    Volume2: icon('volume-on'),
    VolumeX: icon('volume-off'),
  };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} / {en}
    </span>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../core/islandQuests', () => ({
  VOCAB_THEMES: mockThemes,
}));

import { GAME_TYPES, MiniGamePickerView, type GameTypeDef } from '../MiniGamePickerView';

describe('MiniGamePickerView', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders step 1 game selector with zero games played showing dash for average score and hides starBalance when undefined', () => {
    const onSelectGame = vi.fn<(g: GameTypeDef) => void>();
    const onBackToHome = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <MiniGamePickerView
        selectedGame={null}
        activeGameDef={null}
        totalVocabularyCount={86}
        gamesPlayed={0}
        averageScore={0}
        soundMuted={false}
        onToggleSoundMuted={onToggleSoundMuted}
        onSelectGame={onSelectGame}
        onSelectTheme={vi.fn<(t: VocabThemeDef) => void>()}
        onSelectRandomTheme={vi.fn<() => void>()}
        onBackToGames={vi.fn<() => void>()}
        onBackToHome={onBackToHome}
      />,
    );

    expect(screen.getByText('—')).toBeTruthy();
    expect(screen.queryByText(/★/)).toBeNull();
    expect(screen.getByTestId('icon-volume-on')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Αρχική • Home' }));
    expect(onBackToHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Mute audio' }));
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Ακούω & Βρίσκω/ }));
    expect(onSelectGame).toHaveBeenCalledWith(GAME_TYPES[0]);
  });

  it('renders step 1 with stats, zero star balance, and muted icon', () => {
    render(
      <MiniGamePickerView
        selectedGame={null}
        activeGameDef={null}
        totalVocabularyCount={86}
        starBalance={0}
        gamesPlayed={5}
        averageScore={92}
        soundMuted
        onToggleSoundMuted={vi.fn<() => void>()}
        onSelectGame={vi.fn<(g: GameTypeDef) => void>()}
        onSelectTheme={vi.fn<(t: VocabThemeDef) => void>()}
        onSelectRandomTheme={vi.fn<() => void>()}
        onBackToGames={vi.fn<() => void>()}
        onBackToHome={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('0 ★')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('92%')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unmute audio' })).toBeTruthy();
    expect(screen.getByTestId('icon-volume-off')).toBeTruthy();
  });

  it('renders step 2 theme picker with Agora Memory progression tags and handles back/random/theme selection', () => {
    const onSelectTheme = vi.fn<(t: VocabThemeDef) => void>();
    const onSelectRandomTheme = vi.fn<() => void>();
    const onBackToGames = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <MiniGamePickerView
        selectedGame="agora_memory"
        activeGameDef={GAME_TYPES[2]}
        totalVocabularyCount={86}
        starBalance={18}
        gamesPlayed={2}
        averageScore={85}
        soundMuted={false}
        onToggleSoundMuted={onToggleSoundMuted}
        onSelectGame={vi.fn<(g: GameTypeDef) => void>()}
        onSelectTheme={onSelectTheme}
        onSelectRandomTheme={onSelectRandomTheme}
        onBackToGames={onBackToGames}
        onBackToHome={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('18 ★')).toBeTruthy();
    expect(screen.getByText('86 λέξεις • 86 words')).toBeTruthy();
    expect(screen.getByText('2 λέξεις • 2 words')).toBeTruthy();
    expect(screen.getByText('Step 1 • Paint Splatters')).toBeTruthy();
    expect(screen.getByText('Step 2 • Shapes')).toBeTruthy();
    expect(screen.getByText('Step 3 • Mixed Progression')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back to game selector' }));
    expect(onBackToGames).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Random Theme/ }));
    expect(onSelectRandomTheme).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Χρώματα \/ Colors/ }));
    expect(onSelectTheme).toHaveBeenCalledWith(mockThemes[1]);

    fireEvent.click(screen.getByRole('button', { name: 'Mute audio' }));
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);
  });

  it('omits Agora progression tags for non-memory games and hides starBalance when undefined on step 2', () => {
    render(
      <MiniGamePickerView
        selectedGame="listen_match"
        activeGameDef={GAME_TYPES[0]}
        totalVocabularyCount={86}
        gamesPlayed={1}
        averageScore={100}
        soundMuted
        onToggleSoundMuted={vi.fn<() => void>()}
        onSelectGame={vi.fn<(g: GameTypeDef) => void>()}
        onSelectTheme={vi.fn<(t: VocabThemeDef) => void>()}
        onSelectRandomTheme={vi.fn<() => void>()}
        onBackToGames={vi.fn<() => void>()}
        onBackToHome={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByText('Step 1 • Paint Splatters')).toBeNull();
    expect(screen.queryByText('Step 2 • Shapes')).toBeNull();
    expect(screen.queryByText('Step 3 • Mixed Progression')).toBeNull();
    expect(screen.queryByText(/★/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Unmute audio' })).toBeTruthy();
  });
});

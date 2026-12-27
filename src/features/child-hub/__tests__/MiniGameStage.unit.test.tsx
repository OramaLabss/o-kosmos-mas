// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { VocabThemeDef, VocabThemeKey } from '../../../core/islandQuests';
import type { MiniGameResult, VocabularyWord } from '../../../core/types';
import type { GameTypeDef } from '../MiniGamePickerView';

vi.mock('../games/FocusedGameShell', () => ({
  FocusedGameShell: ({
    titleEl,
    titleEn,
    titleIcon,
    themeBadge,
    starBalance,
    sessionEarnedStars,
    soundMuted,
    exitLabel,
    maxWidthClass,
    onToggleSoundMuted,
    onExit,
    children,
  }: {
    titleEl: string;
    titleEn: string;
    titleIcon: ReactNode;
    themeBadge: { emoji: string; label: string } | null;
    starBalance?: number;
    sessionEarnedStars: number;
    soundMuted: boolean;
    exitLabel: string;
    maxWidthClass: string;
    onToggleSoundMuted: () => void;
    onExit: () => void;
    children: ReactNode;
  }) => (
    <div
      data-testid="focused-game-shell"
      data-title-el={titleEl}
      data-title-en={titleEn}
      data-theme-badge={themeBadge ? `${themeBadge.emoji} ${themeBadge.label}` : ''}
      data-stars={starBalance === undefined ? '' : String(starBalance)}
      data-session-stars={String(sessionEarnedStars)}
      data-muted={String(soundMuted)}
      data-exit-label={exitLabel}
      data-max-width={maxWidthClass}
    >
      {titleIcon}
      <button type="button" onClick={onToggleSoundMuted}>
        toggle-mute
      </button>
      <button type="button" onClick={onExit}>
        shell-exit
      </button>
      {children}
    </div>
  ),
}));

vi.mock('../games/ListenAndMatchGame', () => ({
  ListenAndMatchGame: ({
    levelId,
    exitLabel,
    onComplete,
    onExit,
  }: {
    levelId?: string;
    exitLabel: string;
    onComplete: (r: MiniGameResult) => void;
    onExit: () => void;
  }) => (
    <div data-testid="listen-match-game" data-level={levelId ?? ''} data-exit-label={exitLabel}>
      <button
        type="button"
        onClick={() =>
          onComplete({
            gameType: 'listen_match',
            starsEarned: 3,
            score: 100,
            accuracy: 1,
            timeSpentSecs: 10,
            hintsUsed: 0,
            attempts: 1,
          })
        }
      >
        complete-listen
      </button>
      <button type="button" onClick={onExit}>
        exit-listen
      </button>
    </div>
  ),
}));

vi.mock('../games/GreekLetterBuilderGame', () => ({
  GreekLetterBuilderGame: ({
    themeKey,
    levelId,
    onComplete,
  }: {
    themeKey: VocabThemeKey;
    levelId?: string;
    onComplete: (r: MiniGameResult) => void;
  }) => (
    <div
      data-testid="letter-builder-game"
      data-theme={themeKey}
      data-level={levelId ?? ''}
    >
      <button
        type="button"
        onClick={() =>
          onComplete({
            gameType: 'letter_builder',
            starsEarned: 2,
            score: 80,
            accuracy: 0.8,
            timeSpentSecs: 20,
            hintsUsed: 1,
            attempts: 2,
          })
        }
      >
        complete-builder
      </button>
    </div>
  ),
}));

vi.mock('../games/AgoraMemoryGame', () => ({
  AgoraMemoryGame: ({
    themeKey,
    onSwitchTheme,
  }: {
    themeKey: VocabThemeKey;
    onSwitchTheme: (key: VocabThemeKey) => void;
  }) => (
    <div data-testid="agora-memory-game" data-theme={themeKey}>
      <button type="button" onClick={() => onSwitchTheme('shapes')}>
        switch-to-shapes
      </button>
    </div>
  ),
}));

import { MiniGameStage } from '../MiniGameStage';

const DummyIcon = ({ className }: { className?: string }) => (
  <span data-testid="active-game-icon" className={className} aria-hidden="true" />
);

const sampleGameDef: GameTypeDef = {
  id: 'listen_match',
  el: 'Ακούω & Βρίσκω',
  en: 'Listen & Match',
  description: 'desc',
  audioId: 'ui_akouo_vrisko',
  icon: DummyIcon as unknown as GameTypeDef['icon'],
  accentBg: 'bg-white',
};

const allTheme: VocabThemeDef = {
  key: 'all',
  labelEl: 'Όλες',
  labelEn: 'All',
  emoji: '✨',
  wordIds: [],
};

const colorsTheme: VocabThemeDef = {
  key: 'colors',
  labelEl: 'Χρώματα',
  labelEn: 'Colors',
  emoji: '🎨',
  wordIds: ['word_ilios'],
};

const sampleWords: VocabularyWord[] = [
  {
    id: 'word_ilios',
    wordEl: 'ήλιος',
    wordEn: 'sun',
    category: 'nature',
    audioUrlEl: '/audio/word_ilios.mp3',
  },
];

describe('MiniGameStage', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders ListenAndMatchGame with narrow max width, no badge for all theme, and game exit label', () => {
    const onComplete = vi.fn<(r: MiniGameResult) => void>();
    const onExit = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <MiniGameStage
        selectedGame="listen_match"
        selectedTheme="all"
        activeGameDef={sampleGameDef}
        activeThemeDef={allTheme}
        themedWords={sampleWords}
        starBalance={12}
        sessionEarnedStars={3}
        soundMuted={false}
        onToggleSoundMuted={onToggleSoundMuted}
        onComplete={onComplete}
        onSwitchTheme={vi.fn<(k: VocabThemeKey) => void>()}
        onExit={onExit}
      />,
    );

    const shell = screen.getByTestId('focused-game-shell');
    expect(shell.getAttribute('data-max-width')).toBe('max-w-[1040px]');
    expect(shell.getAttribute('data-theme-badge')).toBe('');
    expect(shell.getAttribute('data-exit-label')).toBe('Επιλογή Παιχνιδιού • Back to Games');
    expect(shell.getAttribute('data-stars')).toBe('12');
    expect(screen.getByTestId('listen-match-game')).toBeTruthy();
    expect(screen.queryByTestId('letter-builder-game')).toBeNull();
    expect(screen.queryByTestId('agora-memory-game')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'complete-listen' }));
    fireEvent.click(screen.getByRole('button', { name: 'shell-exit' }));
    fireEvent.click(screen.getByRole('button', { name: 'toggle-mute' }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);
  });

  it('renders GreekLetterBuilderGame with wide max width, theme badge, and map exit label when levelParam is set', () => {
    render(
      <MiniGameStage
        selectedGame="letter_builder"
        selectedTheme="colors"
        activeGameDef={{ ...sampleGameDef, id: 'letter_builder' }}
        activeThemeDef={colorsTheme}
        themedWords={sampleWords}
        levelParam="level-2"
        sessionEarnedStars={0}
        soundMuted
        onToggleSoundMuted={vi.fn<() => void>()}
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
        onSwitchTheme={vi.fn<(k: VocabThemeKey) => void>()}
        onExit={vi.fn<() => void>()}
      />,
    );

    const shell = screen.getByTestId('focused-game-shell');
    expect(shell.getAttribute('data-max-width')).toBe('max-w-[1220px]');
    expect(shell.getAttribute('data-theme-badge')).toBe('🎨 Χρώματα');
    expect(shell.getAttribute('data-exit-label')).toBe('Επιστροφή στον Χάρτη • Back to Map');
    expect(shell.getAttribute('data-muted')).toBe('true');

    const builder = screen.getByTestId('letter-builder-game');
    expect(builder.getAttribute('data-theme')).toBe('colors');
    expect(builder.getAttribute('data-level')).toBe('level-2');
    expect(screen.queryByTestId('listen-match-game')).toBeNull();
    expect(screen.queryByTestId('agora-memory-game')).toBeNull();
  });

  it('renders AgoraMemoryGame with wide max width and forwards onSwitchTheme', () => {
    const onSwitchTheme = vi.fn<(k: VocabThemeKey) => void>();

    render(
      <MiniGameStage
        selectedGame="agora_memory"
        selectedTheme="colors"
        activeGameDef={{ ...sampleGameDef, id: 'agora_memory' }}
        activeThemeDef={colorsTheme}
        themedWords={sampleWords}
        sessionEarnedStars={1}
        soundMuted={false}
        onToggleSoundMuted={vi.fn<() => void>()}
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
        onSwitchTheme={onSwitchTheme}
        onExit={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('focused-game-shell').getAttribute('data-max-width')).toBe(
      'max-w-[1220px]',
    );
    expect(screen.getByTestId('agora-memory-game')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'switch-to-shapes' }));
    expect(onSwitchTheme).toHaveBeenCalledWith('shapes');
  });
});

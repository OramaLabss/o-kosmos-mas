// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayTactileSfx = vi.fn<(sfx: string) => void>();

vi.mock('../../../../core/miniGamesEngine', () => ({
  MINI_GAME_LEVEL_META: {
    1: { level: 1, shortEl: 'Εύκολο', shortEn: 'Easy', labelEl: 'Εύκολο', labelEn: 'Easy', memoryPairs: 4 },
    2: { level: 2, shortEl: 'Μέτριο', shortEn: 'Medium', labelEl: 'Μέτριο', labelEn: 'Medium', memoryPairs: 6 },
    3: { level: 3, shortEl: 'Δύσκολο', shortEn: 'Hard', labelEl: 'Δύσκολο', labelEn: 'Hard', memoryPairs: 8 },
  },
}));

vi.mock('../../../../services/mythAudio', () => ({
  playTactileSfx: (...args: [string]) => mockPlayTactileSfx(...args),
}));

import { MiniGameLevelSelector } from '../MiniGameLevelSelector';

describe('MiniGameLevelSelector', () => {
  beforeEach(() => {
    mockPlayTactileSfx.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all three difficulty buttons with accessible group and aria-pressed state', () => {
    const onSelectLevel = vi.fn<(lvl: 1 | 2 | 3) => void>();
    render(<MiniGameLevelSelector gameLevel={2} onSelectLevel={onSelectLevel} />);

    const group = screen.getByRole('group', { name: 'Difficulty level' });
    expect(group).toBeTruthy();

    const easyBtn = screen.getByRole('button', { name: 'Εύκολο • Easy' });
    const mediumBtn = screen.getByRole('button', { name: 'Μέτριο • Medium' });
    const hardBtn = screen.getByRole('button', { name: 'Δύσκολο • Hard' });

    expect(easyBtn.getAttribute('aria-pressed')).toBe('false');
    expect(mediumBtn.getAttribute('aria-pressed')).toBe('true');
    expect(hardBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('plays pop sfx and invokes onSelectLevel when selecting a different level', () => {
    const onSelectLevel = vi.fn<(lvl: 1 | 2 | 3) => void>();
    render(<MiniGameLevelSelector gameLevel={1} onSelectLevel={onSelectLevel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Δύσκολο • Hard' }));

    expect(mockPlayTactileSfx).toHaveBeenCalledTimes(1);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(onSelectLevel).toHaveBeenCalledTimes(1);
    expect(onSelectLevel).toHaveBeenCalledWith(3);
  });

  it('does not play sfx or call onSelectLevel when clicking the already active level', () => {
    const onSelectLevel = vi.fn<(lvl: 1 | 2 | 3) => void>();
    render(<MiniGameLevelSelector gameLevel={2} onSelectLevel={onSelectLevel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Μέτριο • Medium' }));

    expect(mockPlayTactileSfx).not.toHaveBeenCalled();
    expect(onSelectLevel).not.toHaveBeenCalled();
  });
});

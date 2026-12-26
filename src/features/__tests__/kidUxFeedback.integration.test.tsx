// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getChildHomePath, resolveChildSchoolTier, type ChildProfile, type Classroom } from '../../core/types';
import { playGreekLetterAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { MiniGamesScreen } from '../child-hub/MiniGamesScreen';
import { OdysseyMapScreen } from '../odyssey-map/OdysseyMapScreen';

vi.mock('../../services/mythAudio', () => ({
  playGreekAudio: vi.fn<() => void>(),
  playGreekLetterAudio: vi.fn<() => void>(),
  playTactileSfx: vi.fn<() => void>(),
  stopGreekAudio: vi.fn<() => void>(),
  setAudioMuted: vi.fn<() => void>(),
}));

function seedChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  const child: ChildProfile = {
    id: 'child-konstantinos',
    displayName: 'Konstantinos',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'aegean_dolphin',
    starBalance: 12,
    laurelPoints: 4,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    miniGameStats: {
      gamesPlayed: 4,
      totalScore: 340,
      averageScore: 85,
    },
    ...overrides,
  };

  usePlatformStore.setState({
    accountRole: 'parent',
    children: [child],
    activeChildId: child.id,
    classroom: null,
    classrooms: [],
  });

  return child;
}

describe('Kid UX feedback flows', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
    seedChild();
  });

  afterEach(() => {
    cleanup();
  });

  it('routes child profiles automatically by age in family mode and by classroom in school mode', () => {
    expect(getChildHomePath({ age: 6, classroomId: null }, null)).toBe('/kid/home');
    expect(getChildHomePath({ age: 9, classroomId: null }, null)).toBe('/kid/middle-school');
    expect(getChildHomePath({ age: 14, classroomId: null }, null)).toBe('/kid/gcse');

    const gcseClassroom: Pick<Classroom, 'id' | 'className' | 'releases'> = {
      id: 'class-gcse',
      className: 'Year 9 GCSE Greek',
      releases: {},
    };
    expect(
      resolveChildSchoolTier({ age: 10, classroomId: 'class-gcse' }, gcseClassroom),
    ).toBe('gcse');

    const middleClassroom: Pick<Classroom, 'id' | 'className' | 'releases'> = {
      id: 'class-ms',
      className: 'Athena Class',
      releases: {
        'ms-articles-1': {
          levelId: 'ms-articles-1',
          status: 'unlocked',
          releaseAt: null,
          completedCount: 0,
          playingCount: 0,
        },
      },
    };
    expect(
      getChildHomePath({ age: 7, classroomId: 'class-ms' }, middleClassroom),
    ).toBe('/kid/middle-school');
  });

  it('walks through the 3-step MiniGamesScreen flow with stats, theme picker, random theme, and exit', () => {
    render(
      <MemoryRouter initialEntries={['/kid/games']}>
        <Routes>
          <Route path="/kid/games" element={<MiniGamesScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // Step 1: Main selector shows Games Played & Average Score
    expect(screen.getByText('Games Played')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Average Score')).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();

    // Select a game type -> moves to Step 2 (Theme Picker)
    fireEvent.click(screen.getByRole('button', { name: /Listen & Match/i }));
    expect(screen.getByRole('heading', { name: /Pick a Theme/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Random Theme/i })).toBeInTheDocument();

    // Pick Random Theme -> moves to Step 3 (Focused In-Game)
    fireEvent.click(screen.getByRole('button', { name: /Random Theme/i }));
    expect(screen.getByRole('button', { name: /Play Greek word/i })).toBeInTheDocument();

    // Exit returns back to Step 1 (Main Mini-Game Selector)
    fireEvent.click(screen.getByRole('button', { name: /Back to Games/i }));
    expect(screen.getByText(/Choose a Game/i)).toBeInTheDocument();
  });

  it('opens Odyssey island quests as a full page with centered play button and no word-chip clutter', () => {
    render(
      <MemoryRouter initialEntries={['/kid/map']}>
        <Routes>
          <Route path="/kid/map" element={<OdysseyMapScreen />} />
          <Route path="/kid/map/:levelId" element={<OdysseyMapScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // Map no longer renders the top Aegean scenery word strip or island word chips
    expect(screen.queryByLabelText(/Aegean Map Greek Words/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tap to Hear Greek/i)).not.toBeInTheDocument();

    // Clicking PLAY navigates to the dedicated full-page quest (not a dialog/modal)
    const playButtons = screen.getAllByRole('button', { name: /PLAY/i });
    fireEvent.click(playButtons[0]!);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play Greek question audio/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Back to Odyssey Map/i })).toBeInTheDocument();
  });

  it('plays Greek letter sound and animates letter for 1s to single-line slot in Greek Letter Builder', () => {
    vi.useFakeTimers();
    try {
      vi.mocked(playGreekLetterAudio).mockClear();

      render(
        <MemoryRouter initialEntries={['/kid/games?game=letter_builder&theme=colors']}>
          <Routes>
            <Route path="/kid/games" element={<MiniGamesScreen />} />
          </Routes>
        </MemoryRouter>,
      );

      const slotsRow = screen.getByLabelText('Word letter slots');
      expect(slotsRow.className).toContain('flex-nowrap');

      const letterButtons = screen.getAllByRole('button', { name: /^Letter /i });
      expect(letterButtons.length).toBeGreaterThan(0);

      fireEvent.click(letterButtons[0]!);

      // Immediately plays the phonetic Greek letter sound
      expect(playGreekLetterAudio).toHaveBeenCalledTimes(1);

      // Spawns the 1-second flying letter animation tile
      const flyingTile = screen.getByTestId('flying-letter-tile');
      expect(flyingTile.style.transition).toContain('1000ms');

      // Lands in slot 1 after 1000ms
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.queryByTestId('flying-letter-tile')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Slot 1: .*Tap to remove/i })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers separate Colours, Shapes, and Mixed Agora Memory games with paint splatters and level scaling', () => {
    render(
      <MemoryRouter initialEntries={['/kid/games?game=agora_memory']}>
        <Routes>
          <Route path="/kid/games" element={<MiniGamesScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // Step 2 shows separate Colours, Shapes, and Mixed progression themes
    expect(screen.getByRole('button', { name: /Χρώματα.*Step 1 • Paint Splatters/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Σχήματα.*Step 2 • Shapes/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Χρώματα & Σχήματα.*Step 3 • Mixed Progression/i })).toBeInTheDocument();

    // Launch Colours memory game -> starts at Level 1 (8 cards = 4 pairs)
    fireEvent.click(screen.getByRole('button', { name: /Χρώματα.*Step 1 • Paint Splatters/i }));
    const hiddenCardsL1 = screen.getAllByRole('button', { name: /Hidden Agora memory card/i });
    expect(hiddenCardsL1).toHaveLength(8);

    // Flip first colour card -> renders a paint splatter SVG
    fireEvent.click(hiddenCardsL1[0]!);
    expect(document.querySelector('[data-visual-kind="paint-splatter"]')).toBeInTheDocument();

    // Switch to Level 3 (Challenge) -> scales up to 16 cards (8 pairs)
    fireEvent.click(screen.getByRole('button', { name: /Επ\. 3 • Challenge/i }));
    expect(screen.getAllByRole('button', { name: /Hidden Agora memory card/i })).toHaveLength(16);
  });
});

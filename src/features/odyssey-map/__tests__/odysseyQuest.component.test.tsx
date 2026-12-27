// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ISLAND_QUESTS } from '../../../core/islandQuests';
import { CURRICULUM_LEVELS } from '../../../core/levelRelease';
import type { ChildProfile } from '../../../core/types';
import { usePlatformStore } from '../../../store/usePlatformStore';
import { useToastStore } from '../../../store/useToastStore';
import { OdysseyMapScreen } from '../OdysseyMapScreen';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockStopGreekAudio = vi.fn<() => void>();
const mockTrackLearningEvent = vi.fn<(payload: Record<string, unknown>) => void>();

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
  playGreekLetterAudio: vi.fn<() => void>(),
  playTactileSfx: vi.fn<() => void>(),
  stopGreekAudio: () => mockStopGreekAudio(),
  setAudioMuted: vi.fn<() => void>(),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (payload: Record<string, unknown>) => mockTrackLearningEvent(payload),
}));

vi.mock('../../../services/platformSupabase', () => ({
  isUuid: () => false,
  createCloudChildProfile: vi.fn<() => Promise<string | null>>().mockResolvedValue(null),
  linkCloudChildByClassCode: vi.fn<() => Promise<{ ok: boolean }>>().mockResolvedValue({ ok: false }),
  unlinkCloudChildFromClass: vi.fn<() => Promise<boolean>>().mockResolvedValue(false),
  persistCloudLevelCompletion: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  persistCloudMiniGameScore: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
}));

function seedFamilyChild(): ChildProfile {
  const child: ChildProfile = {
    id: 'child-journey-1',
    displayName: 'Eleni',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 3,
    laurelPoints: 1,
    dailyMinutesToday: 4,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };

  usePlatformStore.setState({
    accountRole: 'parent',
    children: [child],
    activeChildId: child.id,
    classroom: null,
    classrooms: [],
    soundMuted: false,
  });

  return child;
}

function renderJourney(initialPath = '/kid/map') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/kid/map" element={<OdysseyMapScreen />} />
        <Route path="/kid/map/:levelId" element={<OdysseyMapScreen />} />
        <Route path="/kid/home" element={<div data-testid="kid-home-route">Kid Home</div>} />
        <Route path="/kid/village" element={<div data-testid="kid-village-route">Village</div>} />
        <Route path="/kid/games" element={<div data-testid="kid-games-route">Mini Games</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Odyssey Map → Island Quest → Reward User Journey', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPlayGreekAudio.mockClear();
    mockStopGreekAudio.mockClear();
    mockTrackLearningEvent.mockClear();
    usePlatformStore.getState().resetAccountState();
    useToastStore.setState({ toasts: [] });
    seedFamilyChild();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('completes level 1 end-to-end with wrong try, listen button disabling, 5s auto-advance, and reward view', () => {
    const level1 = CURRICULUM_LEVELS[0];
    const quest1 = ISLAND_QUESTS[level1.id];
    expect(quest1.steps.length).toBeGreaterThanOrEqual(2);

    renderJourney('/kid/map');

    // Step 1: Child starts on Odyssey Map with Level 1 unlocked and Level 2 locked
    expect(screen.getByText('Χάρτης Οδύσσειας')).toBeInTheDocument();
    expect(screen.getByText('0/24 ★')).toBeInTheDocument();

    // Tapping locked level 2 plays locked audio feedback and displays toast
    const lockedButtons = screen.getAllByRole('button', {
      name: /Επίπεδο 2:.*Complete Level 1 first/i,
    });
    fireEvent.click(lockedButtons[0]);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_kleidomeno_daskala');
    expect(useToastStore.getState().toasts.length).toBeGreaterThan(0);

    // Child opens Level 1 from the map callout PLAY button
    fireEvent.click(screen.getByRole('button', { name: /PLAY • Πάμε!/i }));
    expect(screen.getByText(quest1.steps[0].promptEn)).toBeInTheDocument();

    // Autoplay triggers for step 1 after 180ms
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith(quest1.steps[0].audioId);

    // Listen button starts enabled
    const listenBtn = screen.getByRole('button', { name: 'Play Greek question audio' });
    expect(listenBtn).toBeEnabled();

    // Answer step 1 wrongly first -> reveals hint, disables wrong option, plays retry audio
    const step1Wrong = quest1.steps[0].options.find((o) => !o.isCorrect)!;
    const step1Correct = quest1.steps[0].options.find((o) => o.isCorrect)!;

    fireEvent.click(screen.getByRole('button', { name: new RegExp(step1Wrong.el) }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_prospathise_xana');
    expect(screen.getByText(quest1.steps[0].hintEn)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: new RegExp(step1Wrong.el) })).toBeDisabled();
    expect(screen.getByText('2 ★ Pace')).toBeInTheDocument();

    // Answer step 1 correctly -> listen button greys out (disabled) and 5s countdown begins
    fireEvent.click(screen.getByRole('button', { name: new RegExp(step1Correct.el) }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_bravo');
    expect(mockTrackLearningEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: 'child-journey-1',
        eventType: 'island_step',
        targetId: quest1.steps[0].audioId,
      }),
    );
    expect(screen.getByRole('button', { name: 'Play Greek question audio' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Επόμενο Βήμα • Next \(5s\)/i })).toBeInTheDocument();

    // Countdown ticks down visibly and auto-advances after 5 seconds
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('button', { name: /Επόμενο Βήμα • Next \(3s\)/i })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(screen.getByText(quest1.steps[1].promptEn)).toBeInTheDocument();

    // Complete all remaining steps correctly
    for (let i = 1; i < quest1.steps.length; i++) {
      const step = quest1.steps[i];
      const correctOption = step.options.find((o) => o.isCorrect)!;
      fireEvent.click(screen.getByRole('button', { name: new RegExp(correctOption.el) }));
      expect(screen.getByRole('button', { name: 'Play Greek question audio' })).toBeDisabled();

      if (i < quest1.steps.length - 1) {
        fireEvent.click(screen.getByRole('button', { name: /Επόμενο Βήμα • Next/i }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: /Δες Αστέρια • Finish/i }));
      }
    }

    // Verify QuestCompletionView reward screen & store progression (2 stars due to 1 mistake on step 1)
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_telos_paichnidiou');
    expect(screen.getByText('+2 ★ Κέρδισες! • Earned!')).toBeInTheDocument();
    expect(screen.getByText(/Μπράβο, Eleni!/)).toBeInTheDocument();

    const updatedChild = usePlatformStore.getState().children[0];
    expect(updatedChild.completedLevelIds).toContain(level1.id);
    expect(updatedChild.levelStars[level1.id]).toBe(2);
    expect(updatedChild.starBalance).toBe(5);

    // Clicking Open Village navigates cleanly to the village route
    fireEvent.click(screen.getByRole('button', { name: /Άνοιξε το Χωριό/i }));
    expect(screen.getByTestId('kid-village-route')).toBeInTheDocument();
  });

  it('keeps the map accessible and redirects gracefully when visiting a locked level URL directly', () => {
    renderJourney('/kid/map/level-2');

    expect(screen.getByText('Χάρτης Οδύσσειας')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play Greek question audio' })).not.toBeInTheDocument();
  });
});

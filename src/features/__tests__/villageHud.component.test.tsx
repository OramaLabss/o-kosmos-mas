// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { OpenWorldVillageScreen } from '../open-world/OpenWorldVillageScreen';

vi.mock('../../components/canvas/RoomScene', () => ({
  RoomScene: () => <div data-testid="mock-room-scene" />,
}));

vi.mock('../../services/mythAudio', () => ({
  playGreekAudio: vi.fn<() => void>(),
  playTactileSfx: vi.fn<() => void>(),
  stopGreekAudio: vi.fn<() => void>(),
  setAudioMuted: vi.fn<() => void>(),
}));

function seedChild(): ChildProfile {
  const child: ChildProfile = {
    id: 'child-eleni',
    displayName: 'Eleni',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 15,
    laurelPoints: 5,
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
  });

  return child;
}

describe('OpenWorldVillageScreen HUD & Settings UX', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePlatformStore.getState().resetAccountState();
    seedChild();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('auto-hides HUD options after a few seconds, keeps the HUD toggle in the exact same wrapper, and moves wearables/themes into Settings', () => {
    render(
      <MemoryRouter initialEntries={['/kid/village']}>
        <Routes>
          <Route path="/kid/village" element={<OpenWorldVillageScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    const toggleBtn = screen.getByTestId('village-hud-toggle');
    const toggleWrapperClassBefore = toggleBtn.parentElement?.className;

    // Initially HUD is briefly open
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    // Wearables and Themes are NOT cluttering the main screen
    expect(screen.queryByRole('region', { name: /Character Wearables/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Village Themes/i })).not.toBeInTheDocument();

    // After 4 seconds, HUD auto-hides while the toggle button stays in the exact same fixed position
    act(() => {
      vi.advanceTimersByTime(4100);
    });

    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(toggleBtn.parentElement?.className).toBe(toggleWrapperClassBefore);

    // Clicking the same fixed toggle re-opens the HUD
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    // Opening Settings reveals Character Wearables & Village Themes inside the Settings modal
    const settingsButtons = screen.getAllByRole('button', { name: /Village Settings/i });
    fireEvent.click(settingsButtons[0]!);

    expect(screen.getByRole('heading', { name: /Village Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Character Wearables/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Village Themes/i })).toBeInTheDocument();
  });
});

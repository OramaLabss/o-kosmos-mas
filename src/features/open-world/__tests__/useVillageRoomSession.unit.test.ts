// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { Dispatch, SetStateAction } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../../core/types';
import type { PlatformStoreState } from '../../../store/usePlatformStore';

const recordMiniGameResultMock = vi.fn<PlatformStoreState['recordMiniGameResult']>();
const handleEnterPlayCornerMock = vi.fn<() => void>();
const setHuntExpandedMock = vi.fn<Dispatch<SetStateAction<boolean>>>();
const setHuntActiveMock = vi.fn<Dispatch<SetStateAction<boolean>>>();
const setHintVisibleMock = vi.fn<Dispatch<SetStateAction<boolean>>>();

const useVillagePersistenceSpy = vi.fn<
  (opts: { childId: string | undefined; authUserEmail: string | null; isAuthenticated: boolean }) => {
    playCornerCelebrationCount: number;
    handleEnterPlayCorner: () => void;
  }
>();
const useScavengerHuntSpy = vi.fn<
  (opts: {
    childId: string | undefined;
    classroomId: string | undefined;
    recordMiniGameResult: PlatformStoreState['recordMiniGameResult'];
  }) => {
    setHuntExpanded: typeof setHuntExpandedMock;
    setHuntActive: typeof setHuntActiveMock;
    setHintVisible: typeof setHintVisibleMock;
  }
>();
const useVillageRewardsSpy = vi.fn<
  (opts: { activeChild: ChildProfile | undefined; setStarShopOpen: (open: boolean) => void }) => {
    activeZoneId: string;
  }
>();

const platformState: {
  children: ChildProfile[];
  activeChildId: string | null;
  authUser: { userId: string; email: string | null } | null;
  recordMiniGameResult: typeof recordMiniGameResultMock;
} = {
  children: [],
  activeChildId: null,
  authUser: null,
  recordMiniGameResult: recordMiniGameResultMock,
};

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: typeof platformState) => T): T => selector(platformState),
}));

vi.mock('../useVillagePersistence', () => ({
  useVillagePersistence: (opts: {
    childId: string | undefined;
    authUserEmail: string | null;
    isAuthenticated: boolean;
  }) => useVillagePersistenceSpy(opts),
}));

vi.mock('../useScavengerHunt', () => ({
  useScavengerHunt: (opts: {
    childId: string | undefined;
    classroomId: string | undefined;
    recordMiniGameResult: PlatformStoreState['recordMiniGameResult'];
  }) => useScavengerHuntSpy(opts),
}));

vi.mock('../useVillageRewards', () => ({
  useVillageRewards: (opts: {
    activeChild: ChildProfile | undefined;
    setStarShopOpen: (open: boolean) => void;
  }) => useVillageRewardsSpy(opts),
}));

import { useVillageRoomSession } from '../useVillageRoomSession';

function makeChild(id: string, classroomId: string | null = null): ChildProfile {
  return {
    id,
    displayName: `Child ${id}`,
    age: 6,
    classroomId,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 10,
    laurelPoints: 5,
    dailyMinutesToday: 3,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };
}

describe('useVillageRoomSession', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    vi.useFakeTimers();
    recordMiniGameResultMock.mockReset();
    handleEnterPlayCornerMock.mockReset();
    setHuntExpandedMock.mockReset();
    setHuntActiveMock.mockReset();
    setHintVisibleMock.mockReset();

    useVillagePersistenceSpy.mockReset().mockReturnValue({
      playCornerCelebrationCount: 3,
      handleEnterPlayCorner: handleEnterPlayCornerMock,
    });
    useScavengerHuntSpy.mockReset().mockReturnValue({
      setHuntExpanded: setHuntExpandedMock,
      setHuntActive: setHuntActiveMock,
      setHintVisible: setHintVisibleMock,
    });
    useVillageRewardsSpy.mockReset().mockReturnValue({
      activeZoneId: 'home',
    });

    platformState.children = [makeChild('c-1', null), makeChild('c-2', 'class-9')];
    platformState.activeChildId = 'c-2';
    platformState.authUser = { userId: 'u-1', email: 'parent@example.com' };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    vi.restoreAllMocks();
  });

  it('resolves activeChild across exact match, first-child fallback, and empty children list, wiring sub-hooks accurately', () => {
    const { result, rerender, unmount } = renderHook(() => useVillageRoomSession());

    expect(result.current.activeChild?.id).toBe('c-2');
    expect(useVillagePersistenceSpy).toHaveBeenCalledWith({
      childId: 'c-2',
      authUserEmail: 'parent@example.com',
      isAuthenticated: true,
    });
    expect(useScavengerHuntSpy).toHaveBeenCalledWith({
      childId: 'c-2',
      classroomId: 'class-9',
      recordMiniGameResult: recordMiniGameResultMock,
    });

    // Stale activeChildId falls back to children[0]; authUser with null email passes null
    platformState.activeChildId = 'non-existent';
    platformState.authUser = { userId: 'u-2', email: null };
    rerender();
    expect(result.current.activeChild?.id).toBe('c-1');
    expect(useVillagePersistenceSpy).toHaveBeenLastCalledWith({
      childId: 'c-1',
      authUserEmail: null,
      isAuthenticated: true,
    });
    expect(useScavengerHuntSpy).toHaveBeenLastCalledWith({
      childId: 'c-1',
      classroomId: undefined,
      recordMiniGameResult: recordMiniGameResultMock,
    });

    // Empty children list + unauthenticated guest
    platformState.children = [];
    platformState.authUser = null;
    rerender();
    expect(result.current.activeChild).toBeUndefined();
    expect(useVillagePersistenceSpy).toHaveBeenLastCalledWith({
      childId: undefined,
      authUserEmail: null,
      isAuthenticated: false,
    });

    unmount();
  });

  it('auto-hides HUD after 4000ms on initial mount and allows manual toggle/hide', () => {
    const { result } = renderHook(() => useVillageRoomSession());

    expect(result.current.hudHidden).toBe(false);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(result.current.hudHidden).toBe(true);

    // Calling toggle/hide when auto-hide timer is already null works cleanly
    act(() => {
      result.current.handleToggleHud();
    });
    expect(result.current.hudHidden).toBe(false);

    act(() => {
      result.current.handleHideHud();
    });
    expect(result.current.hudHidden).toBe(true);
  });

  it('cancels initial HUD auto-hide when opening trophies, star shop, or settings modals', () => {
    const { result } = renderHook(() => useVillageRoomSession());

    // Open trophies before 4000ms -> cancels auto-hide so HUD remains visible past 4000ms
    act(() => {
      vi.advanceTimersByTime(1500);
      result.current.handleOpenTrophies();
    });
    expect(result.current.trophiesOpen).toBe(true);

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(result.current.hudHidden).toBe(false);

    act(() => {
      result.current.handleCloseTrophies();
      result.current.handleOpenStarShop();
    });
    expect(result.current.trophiesOpen).toBe(false);
    expect(result.current.starShopOpen).toBe(true);

    act(() => {
      result.current.handleCloseStarShop();
    });
    expect(result.current.starShopOpen).toBe(false);

    // Settings explicitly hides HUD and opens settings modal
    act(() => {
      result.current.handleOpenSettings();
    });
    expect(result.current.settingsOpen).toBe(true);
    expect(result.current.hudHidden).toBe(true);

    act(() => {
      result.current.handleCloseSettings();
    });
    expect(result.current.settingsOpen).toBe(false);
  });

  it('handles 3D world interactions across desktop vs compact viewports and delegates hunt controls', () => {
    const { result } = renderHook(() => useVillageRoomSession());

    // Desktop (>= 1024px) cancels auto-hide without hiding HUD
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    act(() => {
      result.current.handleWorldInteract();
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.hudHidden).toBe(false);

    // Compact (< 1024px) hides HUD immediately on 3D world tap
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 768 });
    act(() => {
      result.current.handleWorldInteract();
    });
    expect(result.current.hudHidden).toBe(true);

    // Hunt panel expand / minimize / hint toggle callbacks
    act(() => {
      result.current.handleExpandHunt();
      result.current.handleMinimizeHunt();
      result.current.handleToggleHint();
    });
    expect(setHuntExpandedMock).toHaveBeenNthCalledWith(1, true);
    expect(setHuntActiveMock).toHaveBeenCalledWith(true);
    expect(setHuntExpandedMock).toHaveBeenNthCalledWith(2, false);
    expect(setHintVisibleMock).toHaveBeenCalledTimes(1);

    const hintUpdater = setHintVisibleMock.mock.calls[0]?.[0] as (visible: boolean) => boolean;
    expect(hintUpdater(false)).toBe(true);
    expect(hintUpdater(true)).toBe(false);
  });
});

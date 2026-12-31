// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomSyncStatus } from '../../../store/useRoomStore';
import type { RoomState } from '../../../types/room';

const saveLocalRoomStateMock = vi.fn<(state: RoomState, childId?: string) => void>();
const saveCloudRoomStateMock = vi.fn<(childId: string, state: RoomState) => Promise<boolean>>();
const playPlayCornerFanfareMock = vi.fn<(muted?: boolean) => void>();
const loadRoomForChildMock = vi.fn<(childId: string, email: string | null) => Promise<void>>();
const clearAuthSessionMock = vi.fn<() => void>();
const setSyncStatusMock = vi.fn<(status: RoomSyncStatus) => void>();

const baseRoomState: RoomState = {
  theme: 'cozy',
  wallColor: '#ffffff',
  floorColor: '#f5ebe0',
  rugColor: '#d4a373',
  interactables: {
    blindsOpen: true,
    ovenOn: false,
    sinkRunning: false,
    fridgeDispensing: false,
    tvOn: false,
    treeLightsOn: true,
    discoActive: false,
  },
  character: {
    position: [0, 0, 0],
    hat: null,
    outfitColor: '#2563eb',
  },
  props: [],
};

const roomStoreState = {
  currentState: baseRoomState,
  soundMuted: false,
  loadRoomForChild: loadRoomForChildMock,
  clearAuthSession: clearAuthSessionMock,
  setSyncStatus: setSyncStatusMock,
};

vi.mock('../../../services/roomPersistence', () => ({
  saveLocalRoomState: (state: RoomState, childId?: string) =>
    saveLocalRoomStateMock(state, childId),
  saveCloudRoomState: (childId: string, state: RoomState) =>
    saveCloudRoomStateMock(childId, state),
}));

vi.mock('../../../services/soundEffects', () => ({
  playPlayCornerFanfare: (muted?: boolean) => playPlayCornerFanfareMock(muted),
}));

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: Object.assign(
    <T,>(selector: (s: typeof roomStoreState) => T): T => selector(roomStoreState),
    { getState: () => roomStoreState },
  ),
}));

import { useVillagePersistence } from '../useVillagePersistence';

describe('useVillagePersistence', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    saveLocalRoomStateMock.mockReset();
    saveCloudRoomStateMock.mockReset().mockResolvedValue(true);
    playPlayCornerFanfareMock.mockReset();
    loadRoomForChildMock.mockReset().mockResolvedValue(undefined);
    clearAuthSessionMock.mockReset();
    setSyncStatusMock.mockReset();
    roomStoreState.currentState = baseRoomState;
    roomStoreState.soundMuted = false;
    delete document.documentElement.dataset.surface;
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    delete document.documentElement.dataset.surface;
    vi.restoreAllMocks();
  });

  it('locks open-world surface attribute on mount, removes it on unmount, and skips IO when childId is missing or empty', () => {
    const { unmount, rerender } = renderHook(
      (props: { childId: string | undefined }) =>
        useVillagePersistence({
          childId: props.childId,
          authUserEmail: null,
          isAuthenticated: false,
        }),
      { initialProps: { childId: undefined } },
    );

    expect(document.documentElement.dataset.surface).toBe('open-world');
    expect(loadRoomForChildMock).not.toHaveBeenCalled();
    expect(saveLocalRoomStateMock).not.toHaveBeenCalled();
    expect(saveCloudRoomStateMock).not.toHaveBeenCalled();

    rerender({ childId: '' });
    expect(loadRoomForChildMock).not.toHaveBeenCalled();
    expect(saveLocalRoomStateMock).not.toHaveBeenCalled();

    unmount();
    expect(document.documentElement.dataset.surface).toBeUndefined();
    expect(clearAuthSessionMock).not.toHaveBeenCalled();
  });

  it('loads and saves locally for unauthenticated child, clears auth session on unmount, and swallows load rejection', async () => {
    loadRoomForChildMock.mockRejectedValueOnce(new Error('storage offline'));

    const { unmount } = renderHook(() =>
      useVillagePersistence({
        childId: 'child-1',
        authUserEmail: null,
        isAuthenticated: false,
      }),
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(loadRoomForChildMock).toHaveBeenCalledWith('child-1', null);
    expect(saveLocalRoomStateMock).toHaveBeenCalledWith(baseRoomState, 'child-1');
    expect(setSyncStatusMock).not.toHaveBeenCalled();
    expect(saveCloudRoomStateMock).not.toHaveBeenCalled();

    unmount();
    expect(clearAuthSessionMock).toHaveBeenCalledTimes(1);
  });

  it('debounces cloud saves for authenticated user and updates syncStatus on true, false, and rejected responses', async () => {
    // 1. Successful cloud save -> 'synced'
    saveCloudRoomStateMock.mockResolvedValueOnce(true);
    const { rerender, unmount } = renderHook(
      ({ state }: { state: RoomState }) => {
        roomStoreState.currentState = state;
        return useVillagePersistence({
          childId: 'child-uuid',
          authUserEmail: 'parent@example.com',
          isAuthenticated: true,
        });
      },
      { initialProps: { state: baseRoomState } },
    );

    expect(loadRoomForChildMock).toHaveBeenCalledWith('child-uuid', 'parent@example.com');
    expect(setSyncStatusMock).toHaveBeenCalledWith('syncing');

    await act(async () => {
      vi.advanceTimersByTime(700);
      await Promise.resolve();
    });

    expect(saveCloudRoomStateMock).toHaveBeenCalledWith('child-uuid', baseRoomState);
    expect(setSyncStatusMock).toHaveBeenLastCalledWith('synced');

    // 2. Cloud save returning false -> 'local'
    saveCloudRoomStateMock.mockResolvedValueOnce(false);
    const state2: RoomState = { ...baseRoomState, theme: 'space' };
    rerender({ state: state2 });

    await act(async () => {
      vi.advanceTimersByTime(700);
      await Promise.resolve();
    });
    expect(setSyncStatusMock).toHaveBeenLastCalledWith('local');

    // 3. Cloud save rejecting -> 'error' (regression guard against unhandled rejection)
    saveCloudRoomStateMock.mockRejectedValueOnce(new Error('network drop'));
    const state3: RoomState = { ...baseRoomState, theme: 'dino' };
    rerender({ state: state3 });

    await act(async () => {
      vi.advanceTimersByTime(700);
      await Promise.resolve();
    });
    expect(setSyncStatusMock).toHaveBeenLastCalledWith('error');

    // Unmounting while authenticated preserves auth session
    unmount();
    expect(clearAuthSessionMock).not.toHaveBeenCalled();
  });

  it('cancels pending timers and ignores stale in-flight cloud responses after superseding edits or unmount', async () => {
    let resolveInFlight: ((ok: boolean) => void) | null = null;
    let rejectInFlight: ((err: Error) => void) | null = null;

    saveCloudRoomStateMock.mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          resolveInFlight = resolve;
        }),
    );

    const { rerender, unmount } = renderHook(
      ({ state }: { state: RoomState }) => {
        roomStoreState.currentState = state;
        return useVillagePersistence({
          childId: 'child-race',
          authUserEmail: 'parent@example.com',
          isAuthenticated: true,
        });
      },
      { initialProps: { state: baseRoomState } },
    );

    // Fire first cloud save after 700ms so it is in-flight
    await act(async () => {
      vi.advanceTimersByTime(700);
    });
    expect(saveCloudRoomStateMock).toHaveBeenCalledTimes(1);

    // Trigger newer edit before first request settles
    saveCloudRoomStateMock.mockImplementationOnce(
      () =>
        new Promise<boolean>((_, reject) => {
          rejectInFlight = reject;
        }),
    );
    const newerState: RoomState = { ...baseRoomState, theme: 'disco' };
    rerender({ state: newerState });
    setSyncStatusMock.mockClear();

    // Resolving the stale first request must NOT overwrite syncStatus
    await act(async () => {
      resolveInFlight?.(true);
      await Promise.resolve();
    });
    expect(setSyncStatusMock).not.toHaveBeenCalled();

    // Fire second save, then unmount while it is in-flight
    await act(async () => {
      vi.advanceTimersByTime(700);
    });
    unmount();
    setSyncStatusMock.mockClear();

    await act(async () => {
      rejectInFlight?.(new Error('late error'));
      await Promise.resolve();
    });
    expect(setSyncStatusMock).not.toHaveBeenCalled();
  });

  it('plays play-corner fanfare respecting mute flag and increments celebration counter', () => {
    const { result } = renderHook(() =>
      useVillagePersistence({
        childId: 'child-1',
        authUserEmail: null,
        isAuthenticated: false,
      }),
    );

    expect(result.current.playCornerCelebrationCount).toBe(0);

    act(() => {
      result.current.handleEnterPlayCorner();
    });
    expect(playPlayCornerFanfareMock).toHaveBeenCalledWith(false);
    expect(result.current.playCornerCelebrationCount).toBe(1);

    roomStoreState.soundMuted = true;
    act(() => {
      result.current.handleEnterPlayCorner();
    });
    expect(playPlayCornerFanfareMock).toHaveBeenCalledWith(true);
    expect(result.current.playCornerCelebrationCount).toBe(2);
  });
});

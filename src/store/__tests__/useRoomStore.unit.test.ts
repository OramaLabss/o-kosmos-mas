// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoomInteractables, RoomState, ThemeId } from '../../types/room';

const { BASE_ROOM, mocks } = vi.hoisted(() => {
  const BASE_ROOM: RoomState = {
    theme: 'cozy',
    wallColor: '#F8FAFC',
    floorColor: '#D99B66',
    rugColor: '#0B4F9C',
    interactables: {
      blindsOpen: true,
      ovenOn: false,
      sinkRunning: false,
      fridgeDispensing: false,
      tvOn: false,
      treeLightsOn: false,
      discoActive: false,
    },
    character: {
      position: [-1.5, 0, -1.2],
      hat: 'wizard_hat',
      outfitColor: '#0B4F9C',
    },
    props: [
      { id: 'sofa-1', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#0B4F9C' },
    ],
  };

  return {
    BASE_ROOM,
    mocks: {
      customizeRoomViaWorker:
        vi.fn<
          (
            transcript: string,
            state: RoomState,
          ) => Promise<
            { ok: true; nextState: RoomState; summary: string } | { ok: false; reason: string }
          >
        >(),
      loadCloudRoomState:
        vi.fn<(userId: string, fallback: RoomState) => Promise<RoomState | null>>(),
      loadLocalRoomState:
        vi.fn<(fallback: RoomState, childId?: string) => RoomState | null>(() => null),
      saveCloudRoomState: vi.fn<(userId: string, state: RoomState) => Promise<boolean>>(),
      saveLocalRoomState: vi.fn<(state: RoomState, childId?: string) => void>(),
      loadInitialSoundMuted: vi.fn<() => boolean>(() => false),
      playBlindsSlideSound: vi.fn<(open: boolean, muted: boolean) => void>(),
      playDiscoToggleSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playFloorTapSound: vi.fn<(muted: boolean) => void>(),
      playFridgeDispenserSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playMagicSparkleSound: vi.fn<(muted: boolean) => void>(),
      playOvenSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playSinkBubbleSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playTreeLightsSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playTvToggleSound: vi.fn<(on: boolean, muted: boolean) => void>(),
      playUndoSound: vi.fn<(muted: boolean) => void>(),
      saveSoundMuted: vi.fn<(muted: boolean) => void>(),
      clampWalkTargetToWalkable: vi.fn<
        (pos: [number, number, number], props: RoomState['props']) => [number, number, number]
      >((pos) => pos),
      runVoiceCommand: vi.fn<(transcript: string, actions: unknown) => boolean>(() => false),
    },
  };
});

vi.mock('../../services/roomAiClient', () => ({
  customizeRoomViaWorker: mocks.customizeRoomViaWorker,
}));

vi.mock('../../services/roomPersistence', () => ({
  loadCloudRoomState: mocks.loadCloudRoomState,
  loadLocalRoomState: mocks.loadLocalRoomState,
  saveCloudRoomState: mocks.saveCloudRoomState,
  saveLocalRoomState: mocks.saveLocalRoomState,
}));

vi.mock('../../services/soundEffects', () => ({
  loadInitialSoundMuted: mocks.loadInitialSoundMuted,
  playBlindsSlideSound: mocks.playBlindsSlideSound,
  playDiscoToggleSound: mocks.playDiscoToggleSound,
  playFloorTapSound: mocks.playFloorTapSound,
  playFridgeDispenserSound: mocks.playFridgeDispenserSound,
  playMagicSparkleSound: mocks.playMagicSparkleSound,
  playOvenSound: mocks.playOvenSound,
  playSinkBubbleSound: mocks.playSinkBubbleSound,
  playTreeLightsSound: mocks.playTreeLightsSound,
  playTvToggleSound: mocks.playTvToggleSound,
  playUndoSound: mocks.playUndoSound,
  saveSoundMuted: mocks.saveSoundMuted,
}));

vi.mock('../../utils/roomPhysics', () => ({
  clampWalkTargetToWalkable: mocks.clampWalkTargetToWalkable,
}));

vi.mock('../room/roomPresets', () => {
  const cloneRoomState = (s: RoomState): RoomState => ({
    ...s,
    interactables: { ...s.interactables },
    character: { ...s.character, position: [...s.character.position] as [number, number, number] },
    props: s.props.map((p) => ({ ...p, position: [...p.position] as [number, number, number] })),
  });
  return {
    INITIAL_ROOM_STATE: BASE_ROOM,
    cloneRoomState,
    THEME_PRESETS: {
      cozy: {
        wallColor: '#F8FAFC',
        floorColor: '#D99B66',
        rugColor: '#0B4F9C',
        hat: 'wizard_hat',
        outfitColor: '#0B4F9C',
        blindsOpen: true,
        props: BASE_ROOM.props,
      },
      space: {
        wallColor: '#162B54',
        floorColor: '#2A406E',
        rugColor: '#FBBF24',
        hat: 'space_helmet',
        outfitColor: '#38BDF8',
        blindsOpen: false,
        props: BASE_ROOM.props,
      },
      dino: {
        wallColor: '#ECFDF5',
        floorColor: '#B58A52',
        rugColor: '#166534',
        hat: 'dino_hood',
        outfitColor: '#166534',
        props: BASE_ROOM.props,
      },
      disco: {
        wallColor: '#FFFBEB',
        floorColor: '#E7C08A',
        rugColor: '#FBBF24',
        hat: 'pirate_hat',
        outfitColor: '#D97706',
        blindsOpen: true,
        props: BASE_ROOM.props,
      },
    },
  };
});

vi.mock('../room/voiceCommandAction', () => ({
  runVoiceCommand: mocks.runVoiceCommand,
}));

import { INITIAL_ROOM_STATE, useRoomStore } from '../useRoomStore';

describe('useRoomStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.clampWalkTargetToWalkable.mockImplementation((pos) => pos);
    useRoomStore.setState({
      currentState: structuredClone(BASE_ROOM),
      previousState: null,
      undoStack: [],
      isOnPlayCorner: false,
      isCustomizingRoom: false,
      lastSpokenAction: null,
      authUserId: null,
      authEmail: null,
      syncStatus: 'local',
      soundMuted: false,
      cameraResetCount: 0,
    });
  });

  it('re-exports INITIAL_ROOM_STATE and moves character using clamped walkable target', () => {
    expect(INITIAL_ROOM_STATE.theme).toBe('cozy');
    mocks.clampWalkTargetToWalkable.mockReturnValueOnce([2.5, 0, -1]);

    useRoomStore.getState().moveCharacter([99, 0, -99]);

    expect(mocks.clampWalkTargetToWalkable).toHaveBeenCalledWith(
      [99, 0, -99],
      BASE_ROOM.props,
    );
    expect(mocks.playFloorTapSound).toHaveBeenCalledWith(false);
    expect(useRoomStore.getState().currentState.character.position).toEqual([2.5, 0, -1]);
  });

  it('toggles all 7 interactables with dedicated sound effects and undo history', () => {
    const keys: Array<keyof RoomInteractables> = [
      'blindsOpen',
      'ovenOn',
      'sinkRunning',
      'fridgeDispensing',
      'tvOn',
      'treeLightsOn',
      'discoActive',
    ];

    for (const key of keys) {
      const before = useRoomStore.getState().currentState.interactables[key];
      useRoomStore.getState().toggleInteractable(key);
      expect(useRoomStore.getState().currentState.interactables[key]).toBe(!before);
    }

    expect(mocks.playBlindsSlideSound).toHaveBeenCalledWith(false, false);
    expect(mocks.playOvenSound).toHaveBeenCalledWith(true, false);
    expect(mocks.playSinkBubbleSound).toHaveBeenCalledWith(true, false);
    expect(mocks.playFridgeDispenserSound).toHaveBeenCalledWith(true, false);
    expect(mocks.playTvToggleSound).toHaveBeenCalledWith(true, false);
    expect(mocks.playTreeLightsSound).toHaveBeenCalledWith(true, false);
    expect(mocks.playDiscoToggleSound).toHaveBeenCalledWith(true, false);
    expect(useRoomStore.getState().undoStack).toHaveLength(7);
  });

  it('equips hats idempotently, applies themes (guarding invalid theme ids), and caps undoStack at 10', () => {
    // No-op when equipping current hat
    useRoomStore.getState().equipHat('wizard_hat');
    expect(useRoomStore.getState().undoStack).toHaveLength(0);

    useRoomStore.getState().equipHat('space_helmet');
    expect(useRoomStore.getState().currentState.character.hat).toBe('space_helmet');
    expect(useRoomStore.getState().undoStack).toHaveLength(1);

    // Invalid runtime theme is safely ignored
    useRoomStore.getState().applyTheme('atlantis' as ThemeId);
    expect(useRoomStore.getState().currentState.theme).toBe('cozy');

    useRoomStore.getState().applyTheme('space');
    expect(useRoomStore.getState().currentState.interactables.blindsOpen).toBe(false);
    expect(useRoomStore.getState().currentState.interactables.discoActive).toBe(false);

    // dino preset omits blindsOpen -> preserves current false value
    useRoomStore.getState().applyTheme('dino');
    expect(useRoomStore.getState().currentState.interactables.blindsOpen).toBe(false);

    useRoomStore.getState().applyTheme('disco');
    expect(useRoomStore.getState().currentState.interactables.discoActive).toBe(true);

    // Push >10 changes to verify stack cap at 10
    for (let i = 0; i < 12; i += 1) {
      useRoomStore.getState().toggleInteractable('tvOn');
    }
    expect(useRoomStore.getState().undoStack).toHaveLength(10);

    // Drain undo stack back to null previousState
    while (useRoomStore.getState().previousState) {
      useRoomStore.getState().undo();
    }
    expect(mocks.playUndoSound).toHaveBeenCalled();
    expect(useRoomStore.getState().undoStack).toEqual([]);
    expect(useRoomStore.getState().lastSpokenAction).toContain('Αναίρεση');

    // Extra undo when stack is empty is a safe no-op
    mocks.playUndoSound.mockClear();
    useRoomStore.getState().undo();
    expect(mocks.playUndoSound).not.toHaveBeenCalled();
  });

  it('handles submitVoiceCommand AI success, AI failure fallback, worker rejection, and undo shortcuts', async () => {
    expect(await useRoomStore.getState().submitVoiceCommand('   ')).toBe(false);
    expect(await useRoomStore.getState().submitVoiceCommand(null as never)).toBe(false);

    // Undo shortcut (Greek & English) bypasses worker
    useRoomStore.getState().equipHat(null);
    expect(await useRoomStore.getState().submitVoiceCommand('αναίρεση')).toBe(true);
    expect(useRoomStore.getState().currentState.character.hat).toBe('wizard_hat');
    expect(mocks.customizeRoomViaWorker).not.toHaveBeenCalled();

    // AI worker success preserves character position while applying room changes
    useRoomStore.getState().moveCharacter([3, 0, 4]);
    const aiState: RoomState = {
      ...structuredClone(BASE_ROOM),
      wallColor: '#112233',
      character: { position: [-9, 0, -9], hat: 'pirate_hat', outfitColor: '#D97706' },
    };
    mocks.customizeRoomViaWorker.mockResolvedValueOnce({
      ok: true,
      nextState: aiState,
      summary: '✨ Starlight room!',
    });

    expect(await useRoomStore.getState().submitVoiceCommand('make it starry')).toBe(true);
    expect(useRoomStore.getState().isCustomizingRoom).toBe(false);
    expect(useRoomStore.getState().currentState.wallColor).toBe('#112233');
    expect(useRoomStore.getState().currentState.character.position).toEqual([3, 0, 4]);
    expect(useRoomStore.getState().lastSpokenAction).toBe('✨ Starlight room!');

    // AI worker ok: false falls back to applyVoiceCommand -> runVoiceCommand
    mocks.customizeRoomViaWorker.mockResolvedValueOnce({ ok: false, reason: 'offline' });
    mocks.runVoiceCommand.mockImplementationOnce((_t, actions) => {
      const a = actions as { applyTheme: (t: ThemeId) => void; undo: () => void };
      a.applyTheme('cozy');
      a.undo();
      return true;
    });
    expect(await useRoomStore.getState().submitVoiceCommand('cozy villa')).toBe(true);
    expect(useRoomStore.getState().isCustomizingRoom).toBe(false);
    expect(mocks.runVoiceCommand).toHaveBeenCalledTimes(1);

    // AI worker rejection resets isCustomizingRoom and falls back to local parser
    mocks.customizeRoomViaWorker.mockRejectedValueOnce(new Error('Network down'));
    mocks.runVoiceCommand.mockReturnValueOnce(true);
    expect(await useRoomStore.getState().submitVoiceCommand('pink walls')).toBe(true);
    expect(useRoomStore.getState().isCustomizingRoom).toBe(false);
  });

  it('hydrates and syncs room state for cloud users and child profiles across success, miss, guest, and error paths', async () => {
    const cloudRoom: RoomState = { ...structuredClone(BASE_ROOM), wallColor: '#ABCDEF' };

    // hydrateFromCloud: cloud state exists
    mocks.loadCloudRoomState.mockResolvedValueOnce(cloudRoom);
    await useRoomStore.getState().hydrateFromCloud('user-1', 'p@example.com');
    expect(mocks.saveLocalRoomState).toHaveBeenCalledWith(cloudRoom, 'user-1');
    expect(useRoomStore.getState().currentState.wallColor).toBe('#ABCDEF');
    expect(useRoomStore.getState().syncStatus).toBe('synced');

    // hydrateFromCloud: cloud null -> uploads local (saved = false -> 'local', saved = true -> 'synced')
    mocks.loadCloudRoomState.mockResolvedValueOnce(null);
    mocks.saveCloudRoomState.mockResolvedValueOnce(false);
    await useRoomStore.getState().hydrateFromCloud('user-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('local');

    mocks.loadCloudRoomState.mockResolvedValueOnce(null);
    mocks.saveCloudRoomState.mockResolvedValueOnce(true);
    await useRoomStore.getState().hydrateFromCloud('user-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('synced');

    // hydrateFromCloud: rejection -> syncStatus = 'error'
    mocks.loadCloudRoomState.mockRejectedValueOnce(new Error('Supabase timeout'));
    await useRoomStore.getState().hydrateFromCloud('user-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('error');

    // loadRoomForChild: guest mode (authEmail = null)
    mocks.loadLocalRoomState.mockReturnValueOnce(null);
    await useRoomStore.getState().loadRoomForChild('child-guest', null);
    expect(useRoomStore.getState().authUserId).toBeNull();
    expect(useRoomStore.getState().syncStatus).toBe('local');

    // loadRoomForChild: authenticated -> cloud found, cloud null (saved true & false), cloud error
    mocks.loadLocalRoomState.mockReturnValueOnce(structuredClone(BASE_ROOM));
    mocks.loadCloudRoomState.mockResolvedValueOnce(cloudRoom);
    await useRoomStore.getState().loadRoomForChild('child-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('synced');

    mocks.loadCloudRoomState.mockResolvedValueOnce(null);
    mocks.saveCloudRoomState.mockResolvedValueOnce(true);
    await useRoomStore.getState().loadRoomForChild('child-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('synced');

    mocks.loadCloudRoomState.mockResolvedValueOnce(null);
    mocks.saveCloudRoomState.mockResolvedValueOnce(false);
    await useRoomStore.getState().loadRoomForChild('child-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('local');

    mocks.loadCloudRoomState.mockRejectedValueOnce(new Error('Offline'));
    await useRoomStore.getState().loadRoomForChild('child-1', 'p@example.com');
    expect(useRoomStore.getState().syncStatus).toBe('error');
  });

  it('manages play-corner flag, auth clearing, sync status, sound mute persistence, and camera resets', () => {
    useRoomStore.getState().setOnPlayCorner(true);
    expect(useRoomStore.getState().isOnPlayCorner).toBe(true);

    useRoomStore.getState().setSyncStatus('syncing');
    expect(useRoomStore.getState().syncStatus).toBe('syncing');

    useRoomStore.getState().clearAuthSession();
    expect(useRoomStore.getState().authUserId).toBeNull();
    expect(useRoomStore.getState().syncStatus).toBe('local');

    mocks.playMagicSparkleSound.mockClear();
    useRoomStore.getState().toggleSoundMuted();
    expect(useRoomStore.getState().soundMuted).toBe(true);
    expect(mocks.saveSoundMuted).toHaveBeenCalledWith(true);
    expect(mocks.playMagicSparkleSound).not.toHaveBeenCalled();

    useRoomStore.getState().toggleSoundMuted();
    expect(useRoomStore.getState().soundMuted).toBe(false);
    expect(mocks.playMagicSparkleSound).toHaveBeenCalledWith(false);

    useRoomStore.getState().resetCameraView();
    expect(useRoomStore.getState().cameraResetCount).toBe(1);
  });
});

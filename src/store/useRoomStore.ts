import { create } from 'zustand';
import { customizeRoomViaWorker } from '../services/roomAiClient';
import {
  loadCloudRoomState,
  loadLocalRoomState,
  saveCloudRoomState,
  saveLocalRoomState,
} from '../services/roomPersistence';
import {
  loadInitialSoundMuted,
  playBlindsSlideSound,
  playDiscoToggleSound,
  playFloorTapSound,
  playFridgeDispenserSound,
  playMagicSparkleSound,
  playOvenSound,
  playSinkBubbleSound,
  playTreeLightsSound,
  playTvToggleSound,
  playUndoSound,
  saveSoundMuted,
} from '../services/soundEffects';
import type {
  HatType,
  RoomInteractables,
  RoomState,
  ThemeId,
} from '../types/room';
import { clampWalkTargetToWalkable } from '../utils/roomPhysics';
import {
  INITIAL_ROOM_STATE,
  THEME_PRESETS,
  cloneRoomState,
} from './room/roomPresets';
import { runVoiceCommand } from './room/voiceCommandAction';

export { INITIAL_ROOM_STATE } from './room/roomPresets';

export type RoomSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface RoomStore {
  currentState: RoomState;
  previousState: RoomState | null;
  undoStack: RoomState[];
  isOnPlayCorner: boolean;
  isCustomizingRoom: boolean;
  lastSpokenAction: string | null;

  authUserId: string | null;
  authEmail: string | null;
  syncStatus: RoomSyncStatus;
  soundMuted: boolean;
  cameraResetCount: number;

  moveCharacter: (position: [number, number, number]) => void;
  toggleInteractable: (key: keyof RoomInteractables) => void;
  equipHat: (hat: HatType | null) => void;
  applyTheme: (theme: ThemeId) => void;
  applyVoiceCommand: (transcript: string) => boolean;
  submitVoiceCommand: (transcript: string) => Promise<boolean>;
  setOnPlayCorner: (onRug: boolean) => void;
  hydrateFromCloud: (userId: string, email: string | null) => Promise<void>;
  loadRoomForChild: (childId: string, authEmail: string | null) => Promise<void>;
  clearAuthSession: () => void;
  setSyncStatus: (status: RoomSyncStatus) => void;
  toggleSoundMuted: () => void;
  resetCameraView: () => void;
  undo: () => void;
}

export const useRoomStore = create<RoomStore>((set, get) => {
  const pushUndoSnapshot = (current: RoomState, stack: RoomState[]) => {
    const snapshot = cloneRoomState(current);
    const nextStack = [...stack.slice(-9), snapshot];
    return {
      previousState: snapshot,
      undoStack: nextStack,
    };
  };

  const initialHydrated =
    loadLocalRoomState(INITIAL_ROOM_STATE) ?? cloneRoomState(INITIAL_ROOM_STATE);

  return {
    currentState: initialHydrated,
    previousState: null,
    undoStack: [],
    isOnPlayCorner: false,
    isCustomizingRoom: false,
    lastSpokenAction: null,

    authUserId: null,
    authEmail: null,
    syncStatus: 'local',
    soundMuted: loadInitialSoundMuted(),
    cameraResetCount: 0,

    moveCharacter: (position) => {
      const clamped = clampWalkTargetToWalkable(position, get().currentState.props);
      playFloorTapSound(get().soundMuted);
      set((state) => ({
        currentState: {
          ...state.currentState,
          character: {
            ...state.currentState.character,
            position: clamped,
          },
        },
      }));
    },

    toggleInteractable: (key) => {
      const nextVal = !get().currentState.interactables[key];
      const muted = get().soundMuted;
      if (key === 'blindsOpen') playBlindsSlideSound(nextVal, muted);
      else if (key === 'ovenOn') playOvenSound(nextVal, muted);
      else if (key === 'sinkRunning') playSinkBubbleSound(nextVal, muted);
      else if (key === 'fridgeDispensing') playFridgeDispenserSound(nextVal, muted);
      else if (key === 'tvOn') playTvToggleSound(nextVal, muted);
      else if (key === 'treeLightsOn') playTreeLightsSound(nextVal, muted);
      else if (key === 'discoActive') playDiscoToggleSound(nextVal, muted);

      set((state) => {
        const history = pushUndoSnapshot(state.currentState, state.undoStack);
        return {
          ...history,
          currentState: {
            ...state.currentState,
            interactables: {
              ...state.currentState.interactables,
              [key]: nextVal,
            },
          },
        };
      });
    },

    equipHat: (hat) => {
      if (get().currentState.character.hat === hat) return;
      playMagicSparkleSound(get().soundMuted);
      set((state) => {
        const history = pushUndoSnapshot(state.currentState, state.undoStack);
        return {
          ...history,
          currentState: {
            ...state.currentState,
            character: {
              ...state.currentState.character,
              hat,
            },
          },
        };
      });
    },

    applyTheme: (theme) => {
      const preset = THEME_PRESETS[theme];
      if (!preset) return;
      playMagicSparkleSound(get().soundMuted);
      set((state) => {
        const history = pushUndoSnapshot(state.currentState, state.undoStack);
        return {
          ...history,
          lastSpokenAction: null,
          currentState: {
            ...state.currentState,
            theme,
            wallColor: preset.wallColor,
            floorColor: preset.floorColor,
            rugColor: preset.rugColor,
            interactables: {
              ...state.currentState.interactables,
              blindsOpen: preset.blindsOpen ?? state.currentState.interactables.blindsOpen,
              discoActive: theme === 'disco',
            },
            character: {
              ...state.currentState.character,
              hat: preset.hat,
              outfitColor: preset.outfitColor,
            },
            props: preset.props.map((p) => ({
              ...p,
              position: [...p.position] as [number, number, number],
            })),
          },
        };
      });
    },


    applyVoiceCommand: (rawTranscript) =>
      runVoiceCommand(rawTranscript, {
        getState: get,
        set,
        undo: () => get().undo(),
        applyTheme: (theme) => get().applyTheme(theme),
        pushUndoSnapshot,
      }),

    submitVoiceCommand: async (rawTranscript) => {
      if (typeof rawTranscript !== 'string') return false;
      const text = rawTranscript.trim();
      if (!text) return false;

      const lower = text.toLowerCase();
      if (
        lower.includes('undo') ||
        lower.includes('go back') ||
        lower.includes('αναίρεση') ||
        lower.includes('πίσω')
      ) {
        get().undo();
        return true;
      }

      set({ isCustomizingRoom: true });

      const snapshotBeforeRequest = get().currentState;
      let result: Awaited<ReturnType<typeof customizeRoomViaWorker>>;
      try {
        result = await customizeRoomViaWorker(text, snapshotBeforeRequest);
      } catch {
        set({ isCustomizingRoom: false });
        return get().applyVoiceCommand(text);
      }

      if (result.ok) {
        playMagicSparkleSound(get().soundMuted);
        set((state) => {
          const history = pushUndoSnapshot(state.currentState, state.undoStack);
          const mergedNext = cloneRoomState(result.nextState);
          mergedNext.character.position = [
            ...state.currentState.character.position,
          ] as [number, number, number];

          return {
            ...history,
            isCustomizingRoom: false,
            currentState: mergedNext,
            lastSpokenAction: result.summary,
          };
        });
        return true;
      }

      set({ isCustomizingRoom: false });
      return get().applyVoiceCommand(text);
    },

    setOnPlayCorner: (onRug) => {
      set({ isOnPlayCorner: onRug });
    },

    hydrateFromCloud: async (userId, email) => {
      set({ authUserId: userId, authEmail: email, syncStatus: 'syncing' });
      try {
        const cloudState = await loadCloudRoomState(userId, INITIAL_ROOM_STATE);
        if (cloudState) {
          saveLocalRoomState(cloudState, userId);
          set({
            currentState: cloudState,
            previousState: null,
            undoStack: [],
            syncStatus: 'synced',
          });
        } else {
          const saved = await saveCloudRoomState(userId, get().currentState);
          set({ syncStatus: saved ? 'synced' : 'local' });
        }
      } catch {
        set({ syncStatus: 'error' });
      }
    },

    loadRoomForChild: async (childId, authEmail) => {
      const localChildRoom = loadLocalRoomState(INITIAL_ROOM_STATE, childId) ?? cloneRoomState(INITIAL_ROOM_STATE);
      set({
        currentState: localChildRoom,
        previousState: null,
        undoStack: [],
        authUserId: authEmail ? childId : null,
        authEmail,
        syncStatus: authEmail ? 'syncing' : 'local',
      });
      if (!authEmail) return;
      try {
        const cloudState = await loadCloudRoomState(childId, localChildRoom);
        if (cloudState) {
          saveLocalRoomState(cloudState, childId);
          set({ currentState: cloudState, syncStatus: 'synced' });
        } else {
          const saved = await saveCloudRoomState(childId, localChildRoom);
          set({ syncStatus: saved ? 'synced' : 'local' });
        }
      } catch {
        set({ syncStatus: 'error' });
      }
    },

    clearAuthSession: () => {
      set({ authUserId: null, authEmail: null, syncStatus: 'local' });
    },

    setSyncStatus: (status) => {
      set({ syncStatus: status });
    },

    toggleSoundMuted: () => {
      const next = !get().soundMuted;
      saveSoundMuted(next);
      set({ soundMuted: next });
      if (!next) {
        playMagicSparkleSound(false);
      }
    },

    resetCameraView: () => {
      set((state) => ({ cameraResetCount: state.cameraResetCount + 1 }));
    },

    undo: () => {
      if (!get().previousState) return;
      playUndoSound(get().soundMuted);
      set((state) => {
        if (!state.previousState) return state;
        const nextStack = state.undoStack.slice(0, -1);
        const restored = cloneRoomState(state.previousState);
        return {
          currentState: restored,
          undoStack: nextStack,
          previousState: nextStack.length > 0 ? nextStack[nextStack.length - 1] : null,
          lastSpokenAction: '↩️ Αναίρεση • Undone!',
        };
      });
    },
  };
});

if (import.meta.env.DEV && typeof window !== 'undefined') {
  (window as Window & { __ROOM_STORE__?: typeof useRoomStore }).__ROOM_STORE__ = useRoomStore;
}


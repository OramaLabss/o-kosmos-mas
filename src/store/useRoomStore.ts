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
  PropItem,
  PropType,
  RoomInteractables,
  RoomState,
  ThemeId,
} from '../types/room';
import { clampWalkTargetToWalkable } from '../utils/roomPhysics';

const cloneRoomState = (state: RoomState): RoomState => ({
  ...state,
  interactables: { ...state.interactables },
  character: {
    ...state.character,
    position: [...state.character.position] as [number, number, number],
  },
  props: state.props.map((p) => ({
    ...p,
    position: [...p.position] as [number, number, number],
  })),
});

export const INITIAL_ROOM_STATE: RoomState = {
  theme: 'cozy',
  wallColor: '#F8FAFC', // Whitewashed Cycladic Villa walls
  floorColor: '#D99B66', // Warm terracotta / honey Cycladic floor
  rugColor: '#0B4F9C', // Aegean Cobalt play rug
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
    hat: 'wizard_hat', // Golden Olive-Laurel Wreath
    outfitColor: '#0B4F9C', // Aegean Cobalt tunic
  },
  props: [
    { id: 'sofa-family', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#0B4F9C' },
    { id: 'plant-dining', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#166534' },
    { id: 'beanbag-play', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#1D74D2' },
    { id: 'chest-play', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#D97706' },
  ],
};

const THEME_PRESETS: Record<
  ThemeId,
  Pick<RoomState, 'wallColor' | 'floorColor' | 'rugColor' | 'props'> & {
    hat: HatType | null;
    outfitColor: string;
    blindsOpen?: boolean;
  }
> = {
  cozy: {
    // Κυκλάδες (Cycladic Villa)
    wallColor: '#F8FAFC',
    floorColor: '#D99B66',
    rugColor: '#0B4F9C',
    hat: 'wizard_hat',
    outfitColor: '#0B4F9C',
    blindsOpen: true,
    props: [
      { id: 'sofa-cozy', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#0B4F9C' },
      { id: 'plant-cozy', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#166534' },
      { id: 'beanbag-cozy', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#1D74D2' },
      { id: 'chest-cozy', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#D97706' },
    ],
  },
  space: {
    // Νύχτα Αιγαίου (Starry Aegean)
    wallColor: '#162B54',
    floorColor: '#2A406E',
    rugColor: '#FBBF24',
    hat: 'space_helmet',
    outfitColor: '#38BDF8',
    blindsOpen: false,
    props: [
      { id: 'disco-space', type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#FDE68A' },
      { id: 'sofa-space', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#1D74D2' },
      { id: 'beanbag-space', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#38BDF8' },
      { id: 'chest-space', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#FBBF24' },
    ],
  },
  dino: {
    // Ελαιώνας (Olive Grove)
    wallColor: '#ECFDF5',
    floorColor: '#B58A52',
    rugColor: '#166534',
    hat: 'dino_hood',
    outfitColor: '#166534',
    blindsOpen: true,
    props: [
      { id: 'sofa-dino', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#166534' },
      { id: 'plant-dino-1', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.3, color: '#166534' },
      { id: 'plant-dino-2', type: 'plant', position: [-0.8, 0, 6.6], rotation: 1.1, color: '#15803D' },
      { id: 'beanbag-dino', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.5, color: '#65A30D' },
      { id: 'chest-dino', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#B45309' },
    ],
  },
  disco: {
    // Όλυμπος (Olympus Gold)
    wallColor: '#FFFBEB',
    floorColor: '#E7C08A',
    rugColor: '#FBBF24',
    hat: 'pirate_hat',
    outfitColor: '#D97706',
    blindsOpen: true,
    props: [
      { id: 'disco-party', type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#FBBF24' },
      { id: 'sofa-party', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#D97706' },
      { id: 'beanbag-party', type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#FBBF24' },
      { id: 'plant-party', type: 'plant', position: [7.8, 0, -6.8], rotation: 0.5, color: '#166534' },
      { id: 'chest-party', type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#B45309' },
    ],
  },
};

const DEFAULT_PROP_SLOTS: Record<PropType, Omit<PropItem, 'id'>> = {
  sofa: { type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#64748b' },
  dinosaur: { type: 'dinosaur', position: [2.1, 0, -1.8], rotation: 0.45, color: '#10b981' },
  beanbag: { type: 'beanbag', position: [6.4, 0, -2.3], rotation: -0.6, color: '#a855f7' },
  disco_ball: { type: 'disco_ball', position: [3.6, 3.45, -0.6], rotation: 0, color: '#f8fafc' },
  plant: { type: 'plant', position: [7.8, 0, -6.8], rotation: 0.4, color: '#22c55e' },
  toy_chest: { type: 'toy_chest', position: [6.8, 0, -4.4], rotation: -Math.PI / 2, color: '#ef4444' },
};

const COLOR_SWATCHES: Record<string, string> = {
  pink: '#fbcfe8',
  blue: '#bae6fd',
  green: '#bbf7d0',
  yellow: '#fef08a',
  purple: '#e9d5ff',
  orange: '#fed7aa',
  red: '#fecaca',
  teal: '#99f6e4',
  white: '#f8fafc',
};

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

    applyVoiceCommand: (rawTranscript) => {
      const text = rawTranscript.toLowerCase().trim();
      if (!text) return false;

      if (text.includes('undo') || text.includes('go back')) {
        get().undo();
        return true;
      }

      if (
        text.includes('monster') ||
        text.includes('zombie') ||
        text.includes('scary') ||
        text.includes('dragon') ||
        text.includes('spider')
      ) {
        get().applyTheme('dino');
        set({ lastSpokenAction: '🌿 Ελαιώνας • Peaceful Olive Grove!' });
        return true;
      }
      if (
        text.includes('ghost') ||
        text.includes('spooky') ||
        text.includes('haunted') ||
        text.includes('dark')
      ) {
        get().applyTheme('space');
        set({ lastSpokenAction: '🌙 Νύχτα Αιγαίου • Starry Aegean!' });
        return true;
      }
      if (text.includes('shark') || text.includes('battle') || text.includes('sword')) {
        get().applyTheme('cozy');
        set((state) => ({
          currentState: {
            ...state.currentState,
            wallColor: '#E6F4FE',
            character: {
              ...state.currentState.character,
              hat: 'dino_hood',
            },
          },
          lastSpokenAction: '⚓ Ναύτης Αιγαίου • Aegean Voyage!',
        }));
        return true;
      }
      if (text.includes('fire') || text.includes('volcano') || text.includes('explosion')) {
        playOvenSound(true, get().soundMuted);
        set((state) => {
          const history = pushUndoSnapshot(state.currentState, state.undoStack);
          return {
            ...history,
            currentState: {
              ...state.currentState,
              wallColor: '#FFFBEB',
              interactables: {
                ...state.currentState.interactables,
                ovenOn: true,
              },
            },
            lastSpokenAction: '☀️ Ζεστή Κουζίνα • Warm Kitchen!',
          };
        });
        return true;
      }

      if (
        text.includes('space room') ||
        text.includes('outer space') ||
        text.includes('aegean') ||
        text.includes('starry') ||
        text.includes('αιγαίο') ||
        text.includes('νύχτα')
      ) {
        get().applyTheme('space');
        set({ lastSpokenAction: '🌙 Νύχτα Αιγαίου • Starry Aegean!' });
        return true;
      }
      if (
        text.includes('jungle') ||
        text.includes('dino room') ||
        text.includes('olive') ||
        text.includes('grove') ||
        text.includes('ελαιώνας')
      ) {
        get().applyTheme('dino');
        set({ lastSpokenAction: '🌿 Ελαιώνας • Olive Grove!' });
        return true;
      }
      if (
        text.includes('party') ||
        text.includes('dance') ||
        text.includes('olympus') ||
        text.includes('gold') ||
        text.includes('όλυμπος')
      ) {
        get().applyTheme('disco');
        set({ lastSpokenAction: '☀️ Όλυμπος • Olympus Gold!' });
        return true;
      }
      if (
        text.includes('cozy') ||
        text.includes('cycladic') ||
        text.includes('villa') ||
        text.includes('κυκλάδες')
      ) {
        get().applyTheme('cozy');
        set({ lastSpokenAction: '🏛️ Κυκλάδες • Cycladic Villa!' });
        return true;
      }

      const current = get().currentState;
      const next = cloneRoomState(current);
      let matched = false;
      const summaryParts: string[] = [];

      for (const [colorName, hex] of Object.entries(COLOR_SWATCHES)) {
        if (text.includes(colorName)) {
          if (text.includes('floor')) {
            next.floorColor = hex;
            summaryParts.push(`🎨 ${colorName} floor`);
          } else if (text.includes('rug') || text.includes('carpet')) {
            next.rugColor = hex;
            summaryParts.push(`🎨 ${colorName} rug`);
          } else {
            next.wallColor = hex;
            summaryParts.push(`🎨 ${colorName} walls`);
          }
          matched = true;
          break;
        }
      }

      if (text.includes('no hat') || text.includes('take off') || text.includes('remove hat')) {
        next.character.hat = null;
        summaryParts.push('🙂 Χωρίς καπέλο');
        matched = true;
      } else if (
        text.includes('hermes') ||
        text.includes('wing') ||
        text.includes('ερμής') ||
        text.includes('space') ||
        text.includes('helmet') ||
        text.includes('astronaut')
      ) {
        next.character.hat = 'space_helmet';
        summaryParts.push('🪽 Ερμής • Hermes Cap');
        matched = true;
      } else if (
        text.includes('laurel') ||
        text.includes('wreath') ||
        text.includes('στεφάνι') ||
        text.includes('wizard') ||
        text.includes('magic')
      ) {
        next.character.hat = 'wizard_hat';
        summaryParts.push('🌿 Στεφάνι • Laurel Wreath');
        matched = true;
      } else if (
        text.includes('sun') ||
        text.includes('helios') ||
        text.includes('crown') ||
        text.includes('ήλιος') ||
        text.includes('pirate')
      ) {
        next.character.hat = 'pirate_hat';
        summaryParts.push('☀️ Ήλιος • Helios Crown');
        matched = true;
      } else if (
        text.includes('sailor') ||
        text.includes('anchor') ||
        text.includes('ναύτης') ||
        (text.includes('dino') && (text.includes('hat') || text.includes('hood') || !text.includes('dinosaur')))
      ) {
        next.character.hat = 'dino_hood';
        summaryParts.push('⚓ Ναύτης • Aegean Sailor');
        matched = true;
      }

      const maybeToggleProp = (propType: PropType, label: string) => {
        const exists = next.props.some((p) => p.type === propType);
        if (!exists) {
          const slot = DEFAULT_PROP_SLOTS[propType];
          next.props.push({
            id: `${propType}-${Date.now()}`,
            type: slot.type,
            position: [...slot.position] as [number, number, number],
            rotation: slot.rotation,
            color: slot.color,
          });
        }
        summaryParts.push(label);
        matched = true;
      };

      if (text.includes('disco')) {
        maybeToggleProp('disco_ball', '🪩 Disco Ball');
        next.interactables.discoActive = true;
      }
      if (text.includes('tv') || text.includes('television') || text.includes('cartoon')) {
        next.interactables.tvOn = !next.interactables.tvOn;
        summaryParts.push('📺 TV');
        matched = true;
      }
      if (text.includes('christmas') || text.includes('tree light') || text.includes('lights')) {
        next.interactables.treeLightsOn = !next.interactables.treeLightsOn;
        summaryParts.push('🎄 Tree Lights');
        matched = true;
      }
      if (text.includes('dinosaur') || text.includes('t-rex')) maybeToggleProp('dinosaur', '🦕 Dinosaur');
      if (text.includes('sofa') || text.includes('couch')) maybeToggleProp('sofa', '🛋️ Sofa');
      if (text.includes('beanbag') || text.includes('bean bag')) maybeToggleProp('beanbag', '🫘 Beanbag');
      if (text.includes('plant') || text.includes('tree')) maybeToggleProp('plant', '🪴 Plant');
      if (text.includes('toy') || text.includes('chest')) maybeToggleProp('toy_chest', '🧸 Toy Chest');

      if (text.includes('blind') || text.includes('window') || text.includes('curtain')) {
        if (text.includes('open')) next.interactables.blindsOpen = true;
        else if (text.includes('close') || text.includes('shut')) next.interactables.blindsOpen = false;
        else next.interactables.blindsOpen = !next.interactables.blindsOpen;
        summaryParts.push('🪟 Window Blinds');
        matched = true;
      }
      if (text.includes('oven') || text.includes('stove') || text.includes('bake')) {
        next.interactables.ovenOn = !next.interactables.ovenOn;
        summaryParts.push('🍕 Oven');
        matched = true;
      }
      if (text.includes('fridge') || text.includes('dispenser') || text.includes('ice')) {
        next.interactables.fridgeDispensing = !next.interactables.fridgeDispensing;
        summaryParts.push('🧊 Fridge Water');
        matched = true;
      } else if (text.includes('sink') || text.includes('water') || text.includes('faucet')) {
        next.interactables.sinkRunning = !next.interactables.sinkRunning;
        summaryParts.push('🚰 Sink');
        matched = true;
      }

      if (!matched) {
        return false;
      }

      playMagicSparkleSound(get().soundMuted);
      set((state) => {
        const history = pushUndoSnapshot(state.currentState, state.undoStack);
        return {
          ...history,
          currentState: next,
          lastSpokenAction: summaryParts.join(' • '),
        };
      });
      return true;
    },

    submitVoiceCommand: async (rawTranscript) => {
      const text = rawTranscript.trim();
      if (!text) return false;

      if (text.toLowerCase().includes('undo') || text.toLowerCase().includes('go back')) {
        get().undo();
        return true;
      }

      set({ isCustomizingRoom: true });

      const snapshotBeforeRequest = get().currentState;
      const result = await customizeRoomViaWorker(text, snapshotBeforeRequest);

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
      const cloudState = await loadCloudRoomState(childId, localChildRoom);
      if (cloudState) {
        saveLocalRoomState(cloudState, childId);
        set({ currentState: cloudState, syncStatus: 'synced' });
      } else {
        const saved = await saveCloudRoomState(childId, localChildRoom);
        set({ syncStatus: saved ? 'synced' : 'local' });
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

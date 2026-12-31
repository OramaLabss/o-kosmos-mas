import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PropItem, PropType, RoomState, ThemeId } from '../../../types/room';

const mocks = vi.hoisted(() => ({
  playMagicSparkleSound: vi.fn<(muted: boolean) => void>(),
  playOvenSound: vi.fn<(on: boolean, muted: boolean) => void>(),
}));

vi.mock('../../../services/soundEffects', () => ({
  playMagicSparkleSound: mocks.playMagicSparkleSound,
  playOvenSound: mocks.playOvenSound,
}));

vi.mock('../roomPresets', () => {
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
  };
  const cloneRoomState = (s: RoomState): RoomState => ({
    ...s,
    interactables: { ...s.interactables },
    character: { ...s.character, position: [...s.character.position] as [number, number, number] },
    props: s.props.map((p) => ({ ...p, position: [...p.position] as [number, number, number] })),
  });
  return { COLOR_SWATCHES, DEFAULT_PROP_SLOTS, cloneRoomState };
});

import { runVoiceCommand, type VoiceCommandActions } from '../voiceCommandAction';

function createBaseRoom(): RoomState {
  return {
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
      position: [0, 0, 0],
      hat: 'wizard_hat',
      outfitColor: '#0B4F9C',
    },
    props: [],
  };
}

function createActionHarness(soundMuted = false) {
  let currentState = createBaseRoom();
  let previousState: RoomState | null = null;
  let undoStack: RoomState[] = [];
  let lastSpokenAction: string | null = null;
  const undoSpy = vi.fn<() => void>();
  const applyThemeSpy = vi.fn<(theme: ThemeId) => void>((theme) => {
    currentState = { ...currentState, theme };
  });

  const actions: VoiceCommandActions = {
    getState: () => ({ currentState, undoStack, soundMuted }),
    set: (partial) => {
      const resolved =
        typeof partial === 'function' ? partial({ currentState, undoStack }) : partial;
      if ('currentState' in resolved && resolved.currentState) {
        currentState = resolved.currentState as RoomState;
      }
      if ('previousState' in resolved) {
        previousState = resolved.previousState as RoomState | null;
      }
      if ('undoStack' in resolved && Array.isArray(resolved.undoStack)) {
        undoStack = resolved.undoStack as RoomState[];
      }
      if ('lastSpokenAction' in resolved) {
        lastSpokenAction = resolved.lastSpokenAction as string | null;
      }
    },
    undo: undoSpy,
    applyTheme: applyThemeSpy,
    pushUndoSnapshot: (curr, stack) => {
      const snap = structuredClone(curr);
      return { previousState: snap, undoStack: [...stack, snap] };
    },
  };

  return {
    actions,
    undoSpy,
    applyThemeSpy,
    read: () => ({ currentState, previousState, undoStack, lastSpokenAction }),
  };
}

describe('runVoiceCommand', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['', '   ', 'lorem ipsum unrecognized gibberish', null, undefined, 42])(
    'returns false without mutating state on empty, unmatched, or malformed transcript (%s)',
    (input) => {
      const h = createActionHarness();
      expect(runVoiceCommand(input as string, h.actions)).toBe(false);
      expect(h.undoSpy).not.toHaveBeenCalled();
      expect(h.applyThemeSpy).not.toHaveBeenCalled();
      expect(h.read().undoStack).toHaveLength(0);
      expect(mocks.playMagicSparkleSound).not.toHaveBeenCalled();
    },
  );

  it.each(['undo', 'Please GO BACK now', 'αναίρεση', 'πήγαινε πίσω'])(
    'dispatches undo on English and Greek undo command "%s"',
    (phrase) => {
      const h = createActionHarness();
      expect(runVoiceCommand(phrase, h.actions)).toBe(true);
      expect(h.undoSpy).toHaveBeenCalledTimes(1);
    },
  );

  it('redirects scary/action prompts into calm Greek themes and warm kitchen state', () => {
    const h1 = createActionHarness();
    expect(runVoiceCommand('A scary dragon and spider!', h1.actions)).toBe(true);
    expect(h1.applyThemeSpy).toHaveBeenCalledWith('dino');
    expect(h1.read().lastSpokenAction).toContain('Ελαιώνας');

    const h2 = createActionHarness();
    expect(runVoiceCommand('spooky haunted ghost in the dark', h2.actions)).toBe(true);
    expect(h2.applyThemeSpy).toHaveBeenCalledWith('space');
    expect(h2.read().lastSpokenAction).toContain('Νύχτα Αιγαίου');

    const h3 = createActionHarness();
    expect(runVoiceCommand('shark sword battle', h3.actions)).toBe(true);
    expect(h3.applyThemeSpy).toHaveBeenCalledWith('cozy');
    expect(h3.read().currentState.wallColor).toBe('#E6F4FE');
    expect(h3.read().currentState.character.hat).toBe('dino_hood');

    const h4 = createActionHarness(true);
    expect(runVoiceCommand('volcano fire explosion', h4.actions)).toBe(true);
    expect(mocks.playOvenSound).toHaveBeenCalledWith(true, true);
    expect(h4.read().currentState.interactables.ovenOn).toBe(true);
    expect(h4.read().currentState.wallColor).toBe('#FFFBEB');
    expect(h4.read().undoStack).toHaveLength(1);
  });

  it.each<[string, ThemeId, string]>([
    ['νύχτα στο αιγαίο', 'space', 'Νύχτα Αιγαίου'],
    ['starry outer space room', 'space', 'Starry Aegean'],
    ['ελαιώνας olive grove', 'dino', 'Ελαιώνας'],
    ['όλυμπος dance party', 'disco', 'Όλυμπος'],
    ['κυκλάδες cycladic villa', 'cozy', 'Κυκλάδες'],
  ])('applies Greek/English room theme for "%s"', (transcript, expectedTheme, expectedLabel) => {
    const h = createActionHarness();
    expect(runVoiceCommand(transcript, h.actions)).toBe(true);
    expect(h.applyThemeSpy).toHaveBeenCalledWith(expectedTheme);
    expect(h.read().lastSpokenAction).toContain(expectedLabel);
  });

  it('paints walls, floor, and rug/carpet using named color swatches and records undo history', () => {
    const h = createActionHarness();
    expect(runVoiceCommand('paint blue', h.actions)).toBe(true);
    expect(h.read().currentState.wallColor).toBe('#bae6fd');

    expect(runVoiceCommand('green floor', h.actions)).toBe(true);
    expect(h.read().currentState.floorColor).toBe('#bbf7d0');

    expect(runVoiceCommand('pink carpet', h.actions)).toBe(true);
    expect(h.read().currentState.rugColor).toBe('#fbcfe8');
    expect(h.read().undoStack).toHaveLength(3);
    expect(mocks.playMagicSparkleSound).toHaveBeenCalledTimes(3);
  });

  it('equips and removes Greek/mythic hats in Greek and English without misclassifying dinosaur prop', () => {
    const h = createActionHarness();

    expect(runVoiceCommand('take off hat', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBeNull();

    expect(runVoiceCommand('ερμής wing helmet', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBe('space_helmet');

    expect(runVoiceCommand('στεφάνι laurel', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBe('wizard_hat');

    expect(runVoiceCommand('ήλιος crown', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBe('pirate_hat');

    expect(runVoiceCommand('ναύτης dino hood', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBe('dino_hood');

    // Saying "dinosaur" while wearing wizard_hat should add dinosaur prop without switching hat to dino_hood
    runVoiceCommand('laurel', h.actions);
    expect(runVoiceCommand('add a dinosaur', h.actions)).toBe(true);
    expect(h.read().currentState.character.hat).toBe('wizard_hat');
    expect(h.read().currentState.props.some((p) => p.type === 'dinosaur')).toBe(true);
  });

  it('spawns missing props idempotently and toggles all room interactables', () => {
    const h = createActionHarness();

    expect(
      runVoiceCommand(
        'disco sofa beanbag plant toy chest tv tree lights close window blinds bake oven fridge ice',
        h.actions,
      ),
    ).toBe(true);

    const s1 = h.read().currentState;
    expect(s1.props.map((p) => p.type)).toEqual([
      'disco_ball',
      'sofa',
      'beanbag',
      'plant',
      'toy_chest',
    ]);
    expect(s1.interactables).toEqual({
      blindsOpen: false,
      ovenOn: true,
      sinkRunning: false,
      fridgeDispensing: true,
      tvOn: true,
      treeLightsOn: true,
      discoActive: true,
    });

    // Repeat prop words + test open blinds, toggle blinds, and sink water branch
    expect(runVoiceCommand('disco sofa open curtain sink water', h.actions)).toBe(true);
    expect(h.read().currentState.props).toHaveLength(5);
    expect(h.read().currentState.interactables.blindsOpen).toBe(true);
    expect(h.read().currentState.interactables.sinkRunning).toBe(true);

    expect(runVoiceCommand('window', h.actions)).toBe(true);
    expect(h.read().currentState.interactables.blindsOpen).toBe(false);
  });
});

import { playMagicSparkleSound, playOvenSound } from '../../services/soundEffects';
import type { PropType, RoomState, ThemeId } from '../../types/room';
import { COLOR_SWATCHES, DEFAULT_PROP_SLOTS, cloneRoomState } from './roomPresets';

export interface VoiceCommandActions {
  getState: () => { currentState: RoomState; undoStack: RoomState[]; soundMuted: boolean };
  set: (
    partial:
      | Record<string, unknown>
      | ((state: { currentState: RoomState; undoStack: RoomState[] }) => Record<string, unknown>),
  ) => void;
  undo: () => void;
  applyTheme: (theme: ThemeId) => void;
  pushUndoSnapshot: (
    current: RoomState,
    undoStack: RoomState[],
  ) => { previousState: RoomState; undoStack: RoomState[] };
}

export function runVoiceCommand(rawTranscript: string, actions: VoiceCommandActions): boolean {
      if (typeof rawTranscript !== 'string') return false;
      const text = rawTranscript.toLowerCase().trim();
      if (!text) return false;

      if (
        text.includes('undo') ||
        text.includes('go back') ||
        text.includes('αναίρεση') ||
        text.includes('πίσω')
      ) {
        actions.undo();
        return true;
      }

      if (
        text.includes('monster') ||
        text.includes('zombie') ||
        text.includes('scary') ||
        text.includes('dragon') ||
        text.includes('spider')
      ) {
        actions.applyTheme('dino');
        actions.set({ lastSpokenAction: '🌿 Ελαιώνας • Peaceful Olive Grove!' });
        return true;
      }
      if (
        text.includes('ghost') ||
        text.includes('spooky') ||
        text.includes('haunted') ||
        text.includes('dark')
      ) {
        actions.applyTheme('space');
        actions.set({ lastSpokenAction: '🌙 Νύχτα Αιγαίου • Starry Aegean!' });
        return true;
      }
      if (text.includes('shark') || text.includes('battle') || text.includes('sword')) {
        actions.applyTheme('cozy');
        actions.set((state) => ({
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
        playOvenSound(true, actions.getState().soundMuted);
        actions.set((state) => {
          const history = actions.pushUndoSnapshot(state.currentState, state.undoStack);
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
        actions.applyTheme('space');
        actions.set({ lastSpokenAction: '🌙 Νύχτα Αιγαίου • Starry Aegean!' });
        return true;
      }
      if (
        text.includes('jungle') ||
        text.includes('dino room') ||
        text.includes('olive') ||
        text.includes('grove') ||
        text.includes('ελαιώνας')
      ) {
        actions.applyTheme('dino');
        actions.set({ lastSpokenAction: '🌿 Ελαιώνας • Olive Grove!' });
        return true;
      }
      if (
        text.includes('party') ||
        text.includes('dance') ||
        text.includes('olympus') ||
        text.includes('gold') ||
        text.includes('όλυμπος')
      ) {
        actions.applyTheme('disco');
        actions.set({ lastSpokenAction: '☀️ Όλυμπος • Olympus Gold!' });
        return true;
      }
      if (
        text.includes('cozy') ||
        text.includes('cycladic') ||
        text.includes('villa') ||
        text.includes('κυκλάδες')
      ) {
        actions.applyTheme('cozy');
        actions.set({ lastSpokenAction: '🏛️ Κυκλάδες • Cycladic Villa!' });
        return true;
      }

      const current = actions.getState().currentState;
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

      playMagicSparkleSound(actions.getState().soundMuted);
      actions.set((state) => {
        const history = actions.pushUndoSnapshot(state.currentState, state.undoStack);
        return {
          ...history,
          currentState: next,
          lastSpokenAction: summaryParts.join(' • '),
        };
      });
      return true;
}

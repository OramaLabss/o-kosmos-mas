import { describe, expect, it } from 'vitest';
import type { PropType, ThemeId } from '../../../types/room';
import {
  COLOR_SWATCHES,
  DEFAULT_PROP_SLOTS,
  INITIAL_ROOM_STATE,
  THEME_PRESETS,
  cloneRoomState,
} from '../roomPresets';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

describe('roomPresets', () => {
  it('defines a valid Cycladic cozy INITIAL_ROOM_STATE with 4 distinct props', () => {
    expect(INITIAL_ROOM_STATE.theme).toBe('cozy');
    expect(INITIAL_ROOM_STATE.wallColor).toMatch(HEX_COLOR_RE);
    expect(INITIAL_ROOM_STATE.floorColor).toMatch(HEX_COLOR_RE);
    expect(INITIAL_ROOM_STATE.rugColor).toMatch(HEX_COLOR_RE);
    expect(INITIAL_ROOM_STATE.character.hat).toBe('wizard_hat');
    expect(INITIAL_ROOM_STATE.character.position).toHaveLength(3);
    expect(INITIAL_ROOM_STATE.props).toHaveLength(4);
    const ids = new Set(INITIAL_ROOM_STATE.props.map((p) => p.id));
    expect(ids.size).toBe(4);
  });

  it.each<ThemeId>(['cozy', 'space', 'dino', 'disco'])(
    'provides complete valid preset geometry and palette for theme "%s"',
    (themeId) => {
      const preset = THEME_PRESETS[themeId];
      expect(preset).toBeDefined();
      expect(preset.wallColor).toMatch(HEX_COLOR_RE);
      expect(preset.floorColor).toMatch(HEX_COLOR_RE);
      expect(preset.rugColor).toMatch(HEX_COLOR_RE);
      expect(preset.outfitColor).toMatch(HEX_COLOR_RE);
      expect(typeof preset.blindsOpen).toBe('boolean');
      expect(preset.props.length).toBeGreaterThanOrEqual(4);

      for (const prop of preset.props) {
        expect(prop.id.length).toBeGreaterThan(0);
        expect(prop.position).toHaveLength(3);
        expect(prop.position.every((n) => Number.isFinite(n))).toBe(true);
        expect(Number.isFinite(prop.rotation)).toBe(true);
        expect(prop.color).toMatch(HEX_COLOR_RE);
      }
    },
  );

  it('returns undefined on unknown theme, prop slot, or color swatch lookups', () => {
    expect(THEME_PRESETS['atlantis' as ThemeId]).toBeUndefined();
    expect(DEFAULT_PROP_SLOTS['trident' as PropType]).toBeUndefined();
    expect(COLOR_SWATCHES['chartreuse']).toBeUndefined();
  });

  it('defines valid DEFAULT_PROP_SLOTS for every PropType and hex COLOR_SWATCHES', () => {
    const expectedProps: PropType[] = [
      'sofa',
      'dinosaur',
      'beanbag',
      'disco_ball',
      'plant',
      'toy_chest',
    ];
    expect(Object.keys(DEFAULT_PROP_SLOTS).sort()).toEqual([...expectedProps].sort());

    for (const key of expectedProps) {
      const slot = DEFAULT_PROP_SLOTS[key];
      expect(slot.type).toBe(key);
      expect(slot.position).toHaveLength(3);
      expect(slot.position.every((n) => Number.isFinite(n))).toBe(true);
      expect(slot.color).toMatch(HEX_COLOR_RE);
    }

    expect(Object.keys(COLOR_SWATCHES)).toEqual([
      'pink',
      'blue',
      'green',
      'yellow',
      'purple',
      'orange',
      'red',
      'teal',
      'white',
    ]);
    for (const hex of Object.values(COLOR_SWATCHES)) {
      expect(hex).toMatch(HEX_COLOR_RE);
    }
  });

  it('deep-clones RoomState so mutations to clone never affect source state', () => {
    const original = cloneRoomState(INITIAL_ROOM_STATE);
    const cloned = cloneRoomState(original);

    expect(cloned).toEqual(original);
    expect(cloned).not.toBe(original);
    expect(cloned.interactables).not.toBe(original.interactables);
    expect(cloned.character).not.toBe(original.character);
    expect(cloned.character.position).not.toBe(original.character.position);
    expect(cloned.props).not.toBe(original.props);
    expect(cloned.props[0]).not.toBe(original.props[0]);
    expect(cloned.props[0]?.position).not.toBe(original.props[0]?.position);

    cloned.wallColor = '#000000';
    cloned.interactables.tvOn = true;
    cloned.character.hat = null;
    cloned.character.position[0] = 99;
    cloned.props[0]!.position[1] = 42;
    cloned.props.pop();

    expect(original.wallColor).toBe(INITIAL_ROOM_STATE.wallColor);
    expect(original.interactables.tvOn).toBe(false);
    expect(original.character.hat).toBe('wizard_hat');
    expect(original.character.position[0]).toBe(-1.5);
    expect(original.props).toHaveLength(4);
    expect(original.props[0]?.position[1]).toBe(0);
  });

  it('fails fast with TypeError when cloneRoomState receives null or undefined', () => {
    expect(() => cloneRoomState(null as never)).toThrow(TypeError);
    expect(() => cloneRoomState(undefined as never)).toThrow(TypeError);
  });
});

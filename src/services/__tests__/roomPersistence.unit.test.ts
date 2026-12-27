// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockFrom = vi.fn<(table: string) => unknown>();
const supabaseState = vi.hoisted(() => ({
  current: null as { from: typeof mockFrom } | null,
}));

vi.mock('../../lib/supabase', () => ({
  get supabase() {
    return supabaseState.current;
  },
}));

vi.mock('../../types/room', () => ({
  ALLOWED_HATS: ['space_helmet', 'wizard_hat', 'pirate_hat', 'dino_hood'],
  ALLOWED_PROPS: ['sofa', 'dinosaur', 'beanbag', 'disco_ball', 'plant', 'toy_chest'],
}));

import type { RoomState } from '../../types/room';
import {
  loadCloudRoomState,
  loadLocalRoomState,
  sanitizePersistedRoomState,
  saveCloudRoomState,
  saveLocalRoomState,
} from '../roomPersistence';

const VALID_CHILD_ID = '11111111-1111-4111-8111-111111111111';

const FALLBACK_STATE: RoomState = {
  theme: 'cozy',
  wallColor: '#111111',
  floorColor: '#222222',
  rugColor: '#333333',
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
    position: [1, 0, 2],
    hat: 'wizard_hat',
    outfitColor: '#444444',
  },
  props: [
    { id: 'fb-1', type: 'plant', position: [0, 0, 0], rotation: 0 },
  ],
};

describe('roomPersistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    supabaseState.current = { from: mockFrom };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('sanitizePersistedRoomState', () => {
    it('returns null for non-object candidates', () => {
      expect(sanitizePersistedRoomState(null, FALLBACK_STATE)).toBeNull();
      expect(sanitizePersistedRoomState('bad', FALLBACK_STATE)).toBeNull();
      expect(sanitizePersistedRoomState(42, FALLBACK_STATE)).toBeNull();
    });

    it('preserves valid fields including null hat and prop hex colors', () => {
      const sanitized = sanitizePersistedRoomState(
        {
          theme: 'space',
          wallColor: '#aabbcc',
          floorColor: '#ddeeff',
          rugColor: '#001122',
          interactables: {
            blindsOpen: false,
            ovenOn: true,
            sinkRunning: true,
            fridgeDispensing: true,
            tvOn: true,
            treeLightsOn: false,
            discoActive: true,
          },
          character: {
            position: [2.5, 9, -1.5],
            hat: null,
            outfitColor: '#ff00aa',
          },
          props: [
            { id: 'p1', type: 'sofa', position: [1, 2, 3], rotation: 1.5, color: '#123456' },
            { id: '', type: 'dinosaur', position: [0, 0, 0], rotation: 0, color: 'red' },
          ],
        },
        FALLBACK_STATE,
      );

      expect(sanitized).toEqual({
        theme: 'space',
        wallColor: '#aabbcc',
        floorColor: '#ddeeff',
        rugColor: '#001122',
        interactables: {
          blindsOpen: false,
          ovenOn: true,
          sinkRunning: true,
          fridgeDispensing: true,
          tvOn: true,
          treeLightsOn: false,
          discoActive: true,
        },
        character: {
          position: [2.5, 0, -1.5],
          hat: null,
          outfitColor: '#ff00aa',
        },
        props: [
          { id: 'p1', type: 'sofa', position: [1, 2, 3], rotation: 1.5, color: '#123456' },
          { id: 'dinosaur-1', type: 'dinosaur', position: [0, 0, 0], rotation: 0, color: undefined },
        ],
      });
    });

    it('falls back invalid theme, colors, hat, position, interactables, and filters invalid props', () => {
      const sanitized = sanitizePersistedRoomState(
        {
          theme: 'underwater',
          wallColor: 'blue',
          floorColor: '#123',
          rugColor: 99,
          interactables: { blindsOpen: 'yes' },
          character: {
            position: [1, Number.NaN, 3],
            hat: 'top_hat',
            outfitColor: 'bad',
          },
          props: [
            null,
            { id: 'x', type: 'ufo', position: [0, 0, 0], rotation: 0 },
            { id: 'y', type: 'plant', position: [0, 0], rotation: 0 },
            { id: 'z', type: 'plant', position: [0, 0, 0], rotation: Number.POSITIVE_INFINITY },
            { id: 'ok', type: 'beanbag', position: [1, 0, 2], rotation: 0.5 },
          ],
        },
        FALLBACK_STATE,
      );

      expect(sanitized?.theme).toBe('cozy');
      expect(sanitized?.wallColor).toBe('#111111');
      expect(sanitized?.floorColor).toBe('#222222');
      expect(sanitized?.rugColor).toBe('#333333');
      expect(sanitized?.interactables).toEqual(FALLBACK_STATE.interactables);
      expect(sanitized?.character).toEqual(FALLBACK_STATE.character);
      expect(sanitized?.props).toEqual([
        { id: 'ok', type: 'beanbag', position: [1, 0, 2], rotation: 0.5, color: undefined },
      ]);

      // Valid hat + non-array props -> fallback props
      const withValidHat = sanitizePersistedRoomState(
        { character: { hat: 'pirate_hat' }, props: 'invalid' },
        FALLBACK_STATE,
      );
      expect(withValidHat?.character.hat).toBe('pirate_hat');
      expect(withValidHat?.props).toEqual(FALLBACK_STATE.props);
    });
  });

  describe('localStorage persistence', () => {
    it('saves and loads per-child and legacy room states', () => {
      expect(loadLocalRoomState(FALLBACK_STATE)).toBeNull();
      saveLocalRoomState(FALLBACK_STATE);
      expect(window.localStorage.getItem('family_world_room_state_v2')).toBeTruthy();
      expect(loadLocalRoomState(FALLBACK_STATE)).toEqual(FALLBACK_STATE);

      saveLocalRoomState({ ...FALLBACK_STATE, theme: 'disco' }, VALID_CHILD_ID);
      expect(loadLocalRoomState(FALLBACK_STATE, VALID_CHILD_ID)?.theme).toBe('disco');
    });

    it('handles corrupt JSON, storage errors, and undefined window gracefully', () => {
      window.localStorage.setItem(`mythiko_child_room_v1_${VALID_CHILD_ID}`, '{corrupt');
      expect(loadLocalRoomState(FALLBACK_STATE, VALID_CHILD_ID)).toBeNull();

      vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });
      expect(() => saveLocalRoomState(FALLBACK_STATE, VALID_CHILD_ID)).not.toThrow();

      const origWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      try {
        expect(loadLocalRoomState(FALLBACK_STATE)).toBeNull();
        expect(() => saveLocalRoomState(FALLBACK_STATE)).not.toThrow();
      } finally {
        vi.stubGlobal('window', origWindow);
      }
    });
  });

  describe('cloud persistence', () => {
    it('loadCloudRoomState guards null supabase/invalid UUID and handles error/empty/throw/success', async () => {
      supabaseState.current = null;
      expect(await loadCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBeNull();

      supabaseState.current = { from: mockFrom };
      expect(await loadCloudRoomState('bad-id', FALLBACK_STATE)).toBeNull();
      expect(mockFrom).not.toHaveBeenCalled();

      const maybeSingle = vi.fn<() => Promise<{ data: unknown; error: { message: string } | null }>>();
      mockFrom.mockReturnValue({
        select: () => ({ eq: () => ({ maybeSingle }) }),
      });

      maybeSingle.mockResolvedValueOnce({ data: null, error: { message: 'fail' } });
      expect(await loadCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBeNull();

      maybeSingle.mockResolvedValueOnce({ data: { room_state: null }, error: null });
      expect(await loadCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBeNull();

      maybeSingle.mockRejectedValueOnce(new Error('network'));
      expect(await loadCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBeNull();

      maybeSingle.mockResolvedValueOnce({ data: { room_state: { theme: 'dino' } }, error: null });
      const loaded = await loadCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE);
      expect(loaded?.theme).toBe('dino');
      expect(loaded?.wallColor).toBe('#111111');
    });

    it('saveCloudRoomState guards null supabase/invalid UUID and handles success/error/throw', async () => {
      supabaseState.current = null;
      expect(await saveCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBe(false);

      supabaseState.current = { from: mockFrom };
      expect(await saveCloudRoomState('not-uuid', FALLBACK_STATE)).toBe(false);

      const upsert = vi.fn<() => Promise<{ error: { message: string } | null }>>();
      mockFrom.mockReturnValue({ upsert });

      upsert.mockResolvedValueOnce({ error: null });
      expect(await saveCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBe(true);
      expect(upsert).toHaveBeenCalledWith(
        { child_id: VALID_CHILD_ID, room_state: FALLBACK_STATE },
        { onConflict: 'child_id' },
      );

      upsert.mockResolvedValueOnce({ error: { message: 'RLS denied' } });
      expect(await saveCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBe(false);

      upsert.mockRejectedValueOnce(new Error('offline'));
      expect(await saveCloudRoomState(VALID_CHILD_ID, FALLBACK_STATE)).toBe(false);
    });
  });
});

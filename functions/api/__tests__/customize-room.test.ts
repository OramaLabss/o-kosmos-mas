import { describe, expect, it } from 'vitest';
import type { RoomState } from '../../../src/types/room';
import {
  buildSanitizedRoomState,
  handleCustomizeRoomRequest,
  sanitizeKidHexColor,
} from '../customize-room';

const BASE_ROOM: RoomState = {
  theme: 'cozy',
  wallColor: '#e2e8f0',
  floorColor: '#cbd5e1',
  rugColor: '#fde68a',
  character: {
    position: [0, 0, 0],
    hat: null,
    outfitColor: '#38bdf8',
  },
  interactables: {
    blindsOpen: true,
    ovenOn: false,
    sinkRunning: false,
    fridgeDispensing: false,
    tvOn: false,
    treeLightsOn: false,
    discoActive: false,
  },
  props: [],
};

describe('functions/api/customize-room', () => {
  it('lifts overly dark hex colors and rejects invalid colors', () => {
    expect(sanitizeKidHexColor('#000000', '#ffffff')).not.toBe('#000000');
    expect(sanitizeKidHexColor('not-a-color', '#abcdef')).toBe('#abcdef');
    expect(sanitizeKidHexColor('#38bdf8', '#ffffff')).toBe('#38bdf8');
  });

  it('sanitizes raw LLM patches against strict allowlists', () => {
    const { nextState } = buildSanitizedRoomState(
      {
        theme: 'invalid_theme',
        hat: 'wizard_hat',
        wallColor: '#000000',
        props: [
          { type: 'dinosaur', color: '#10b981' },
          { type: 'not_allowed_prop', color: '#ff0000' },
        ],
        spokenSummary: 'Magic room!',
      },
      BASE_ROOM,
    );

    expect(nextState.theme).toBe('cozy');
    expect(nextState.character.hat).toBe('wizard_hat');
    expect(nextState.wallColor).not.toBe('#000000');
    expect(nextState.props).toHaveLength(1);
    expect(nextState.props[0].type).toBe('dinosaur');
  });

  it('returns graceful fallback when API key is missing', async () => {
    const req = new Request('https://example.com/api/customize-room', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'make it blue', currentState: BASE_ROOM }),
    });
    const res = await handleCustomizeRoomRequest(req, undefined);
    const data = (await res.json()) as { ok: boolean; fallback: boolean; code: string };
    expect(data.ok).toBe(false);
    expect(data.fallback).toBe(true);
    expect(data.code).toBe('MISSING_API_KEY');
  });
});

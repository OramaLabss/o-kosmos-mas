import { describe, expect, it } from 'vitest';
import type { RoomState } from '../../../src/types/room';
import {
  buildSanitizedRoomState,
  handleCustomizeRoomRequest,
  resolveGeminiApiUrl,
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

  it('rejects loopback GEMINI_API_BASE_URL by default and permits http://127.0.0.1:* only when allowLocalTestUrls=true', async () => {
    expect(resolveGeminiApiUrl()).toContain('https://generativelanguage.googleapis.com/');
    expect(
      resolveGeminiApiUrl({ geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini' }),
    ).toBeNull();
    expect(
      resolveGeminiApiUrl({
        geminiApiBaseUrl: 'http://169.254.169.254/gemini',
        allowLocalTestUrls: true,
      }),
    ).toBeNull();
    expect(
      resolveGeminiApiUrl({
        geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini',
        allowLocalTestUrls: true,
      }),
    ).toBe('http://127.0.0.1:4199/gemini/v1beta/models/gemini-3.5-flash-lite:generateContent');

    const blockedReq = new Request('https://example.com/api/customize-room', {
      method: 'POST',
      body: JSON.stringify({ transcript: 'space room', currentState: BASE_ROOM }),
    });
    const blockedRes = await handleCustomizeRoomRequest(blockedReq, 'stub-key', {
      geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini',
      allowLocalTestUrls: false,
    });
    expect(blockedRes.status).toBe(500);
    expect(await blockedRes.json()).toEqual({
      ok: false,
      fallback: true,
      code: 'INVALID_GEMINI_BASE_URL',
    });
  });
});

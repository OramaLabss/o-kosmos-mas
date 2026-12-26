import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/types/room.ts', () => ({
  ALLOWED_HATS: ['space_helmet', 'wizard_hat', 'pirate_hat', 'dino_hood'],
  ALLOWED_PROPS: ['sofa', 'dinosaur', 'beanbag', 'disco_ball', 'plant', 'toy_chest'],
}));

import type { RoomState } from '../../../src/types/room';
import {
  buildSanitizedRoomState,
  handleCustomizeRoomRequest,
  onRequestOptions,
  onRequestPost,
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
    hat: 'pirate_hat',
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
  props: [{ id: 'sofa-1', type: 'sofa', position: [4.8, 0, 0.95], rotation: Math.PI, color: '#64748b' }],
};

describe('functions/api/customize-room', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('resolveGeminiApiUrl', () => {
    it('returns default Gemini endpoint when base URL is omitted or blank', () => {
      expect(resolveGeminiApiUrl()).toContain('https://generativelanguage.googleapis.com/');
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: '   ' })).toContain(
        'https://generativelanguage.googleapis.com/',
      );
    });

    it('accepts safe HTTPS base URLs and strips trailing slashes', () => {
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://proxy.example.com///' })).toBe(
        'https://proxy.example.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      );
    });

    it('rejects malformed URLs, credentials, http non-loopback, and private hosts', () => {
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'not-a-url' })).toBeNull();
      expect(
        resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://user:pass@proxy.example.com' }),
      ).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://localhost/gemini' })).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://192.168.1.5/gemini' })).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://10.0.0.2/gemini' })).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://172.16.0.1/gemini' })).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://[::1]/gemini' })).toBeNull();
      expect(resolveGeminiApiUrl({ geminiApiBaseUrl: 'https://0.0.0.0/gemini' })).toBeNull();
      expect(
        resolveGeminiApiUrl({ geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini' }),
      ).toBeNull();
      expect(
        resolveGeminiApiUrl({
          geminiApiBaseUrl: 'http://169.254.169.254/gemini',
          allowLocalTestUrls: true,
        }),
      ).toBeNull();
    });

    it('permits http://127.0.0.1:* only when allowLocalTestUrls=true', () => {
      expect(
        resolveGeminiApiUrl({
          geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini/',
          allowLocalTestUrls: true,
        }),
      ).toBe('http://127.0.0.1:4199/gemini/v1beta/models/gemini-3.5-flash-lite:generateContent');
    });
  });

  describe('sanitizeKidHexColor', () => {
    it('lifts overly dark shades, trims/lowercases valid colors, and rejects invalid inputs', () => {
      expect(sanitizeKidHexColor('#000000', '#ffffff')).not.toBe('#000000');
      expect(sanitizeKidHexColor('  #38BDF8  ', '#ffffff')).toBe('#38bdf8');
      expect(sanitizeKidHexColor('not-a-color', '#abcdef')).toBe('#abcdef');
      expect(sanitizeKidHexColor('#fff', '#abcdef')).toBe('#abcdef');
      expect(sanitizeKidHexColor(null, '#abcdef')).toBe('#abcdef');
      expect(sanitizeKidHexColor(123, '#abcdef')).toBe('#abcdef');
    });
  });

  describe('buildSanitizedRoomState', () => {
    it('enforces allowlists, slot caps, boolean interactables, and summary truncation', () => {
      const { nextState, summary } = buildSanitizedRoomState(
        {
          theme: 'space',
          hat: 'wizard_hat',
          wallColor: '#000000',
          floorColor: '#aabbcc',
          rugColor: '#fde68a',
          outfitColor: '#f472b6',
          interactables: {
            blindsOpen: false,
            ovenOn: true,
            sinkRunning: true,
            fridgeDispensing: true,
            tvOn: true,
            treeLightsOn: true,
            discoActive: true,
          },
          props: [
            { type: 'sofa', color: '#334155' },
            { type: 'dinosaur', color: '#10b981' },
            { type: 'dinosaur', color: 'invalid' },
            { type: 'dinosaur', color: '#ff0000' }, // exceeds 2 slots
            { type: 'beanbag', color: '#a855f7' },
            { type: 'disco_ball', color: '#f8fafc' },
            { type: 'plant', color: '#22c55e' },
            { type: 'toy_chest', color: '#ef4444' },
            { type: 'not_allowed_prop', color: '#ff0000' },
          ],
          spokenSummary: `   ${'S'.repeat(60)}   `,
        },
        BASE_ROOM,
      );

      expect(nextState.theme).toBe('space');
      expect(nextState.character.hat).toBe('wizard_hat');
      expect(nextState.wallColor).not.toBe('#000000');
      expect(nextState.floorColor).toBe('#aabbcc');
      expect(nextState.interactables).toEqual({
        blindsOpen: false,
        ovenOn: true,
        sinkRunning: true,
        fridgeDispensing: true,
        tvOn: true,
        treeLightsOn: true,
        discoActive: true,
      });
      expect(nextState.props).toHaveLength(7);
      expect(nextState.props.map((p) => p.id)).toEqual([
        'sofa-1',
        'dinosaur-1',
        'dinosaur-2',
        'beanbag-1',
        'disco_ball-1',
        'plant-1',
        'toy_chest-1',
      ]);
      expect(nextState.props[2].color).toBe('#34d399');
      expect(summary).toHaveLength(48);
    });

    it('preserves base values on invalid/omitted fields and clears hat when "none"', () => {
      const { nextState, summary } = buildSanitizedRoomState(
        {
          theme: 'invalid_theme',
          hat: 'none',
          spokenSummary: '   ',
        },
        BASE_ROOM,
      );
      expect(nextState.theme).toBe('cozy');
      expect(nextState.character.hat).toBeNull();
      expect(nextState.props).toEqual(BASE_ROOM.props);
      expect(nextState.interactables).toEqual(BASE_ROOM.interactables);
      expect(summary).toBe('✨ Magic Room!');

      const keepHat = buildSanitizedRoomState({ hat: 'crown' }, BASE_ROOM);
      expect(keepHat.nextState.character.hat).toBe('pirate_hat');
    });
  });

  describe('onRequestOptions', () => {
    it('returns 204 with CORS headers', async () => {
      const res = await onRequestOptions();
      expect(res.status).toBe(204);
      expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
      expect(res.headers.get('Access-Control-Allow-Methods')).toBe('POST, OPTIONS');
    });
  });

  describe('handleCustomizeRoomRequest & onRequestPost', () => {
    it('returns MISSING_API_KEY when key is absent, blank, or placeholder', async () => {
      for (const key of [undefined, '   ', 'your_gemini_api_key_here']) {
        const req = new Request('https://example.com/api/customize-room', {
          method: 'POST',
          body: JSON.stringify({ transcript: 'make it blue', currentState: BASE_ROOM }),
        });
        const res = await handleCustomizeRoomRequest(req, key);
        expect(await res.json()).toMatchObject({ ok: false, fallback: true, code: 'MISSING_API_KEY' });
      }
    });

    it('returns 500 INVALID_GEMINI_BASE_URL when base URL is unsafe', async () => {
      const req = new Request('https://example.com/api/customize-room', {
        method: 'POST',
        body: JSON.stringify({ transcript: 'space room', currentState: BASE_ROOM }),
      });
      const res = await handleCustomizeRoomRequest(req, 'stub-key', {
        geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini',
        allowLocalTestUrls: false,
      });
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ ok: false, fallback: true, code: 'INVALID_GEMINI_BASE_URL' });
    });

    it.each([
      ['malformed JSON', '{nope'],
      ['JSON null', 'null'],
      ['JSON array', '[]'],
    ])('returns 400 INVALID_JSON for %s', async (_label, body) => {
      const req = new Request('https://example.com/api/customize-room', { method: 'POST', body });
      const res = await handleCustomizeRoomRequest(req, 'stub-key');
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, fallback: true, code: 'INVALID_JSON' });
    });

    it.each([
      ['empty transcript', { transcript: '   ', currentState: BASE_ROOM }],
      ['non-string transcript', { transcript: 123, currentState: BASE_ROOM }],
      ['missing currentState', { transcript: 'blue walls' }],
      ['array currentState', { transcript: 'blue walls', currentState: [] }],
    ])('returns 400 MISSING_INPUT for %s', async (_label, payload) => {
      const req = new Request('https://example.com/api/customize-room', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const res = await handleCustomizeRoomRequest(req, 'stub-key');
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, fallback: true, code: 'MISSING_INPUT' });
    });

    it('truncates oversized transcript, calls Gemini endpoint, and returns sanitized room state', async () => {
      const fetchImpl = vi.fn<typeof fetch>(
        async () =>
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          theme: 'dino',
                          wallColor: '#86efac',
                          hat: 'dino_hood',
                          spokenSummary: '🦖 Dino Party!',
                          props: [{ type: 'dinosaur', color: '#10b981' }],
                        }),
                      },
                    ],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
      );

      const req = new Request('https://example.com/api/customize-room', {
        method: 'POST',
        body: JSON.stringify({
          transcript: 'd'.repeat(400),
          currentState: {
            ...BASE_ROOM,
            character: { position: [0, 0, 0], hat: null, outfitColor: '' },
            props: [{ id: 'p1', type: 'plant', position: [0, 0, 0], rotation: 0 }],
          },
        }),
      });
      const res = await handleCustomizeRoomRequest(req, 'real-key', {
        geminiApiBaseUrl: 'http://127.0.0.1:4199/gemini',
        allowLocalTestUrls: true,
        fetchImpl,
      });

      expect(res.status).toBe(200);
      const json = (await res.json()) as { ok: boolean; source: string; summary: string; nextState: RoomState };
      expect(json.ok).toBe(true);
      expect(json.source).toBe('gemini-3.5-flash-lite');
      expect(json.summary).toBe('🦖 Dino Party!');
      expect(json.nextState.theme).toBe('dino');
      expect(json.nextState.character.hat).toBe('dino_hood');

      const sentBody = JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body)) as {
        contents: Array<{ parts: Array<{ text: string }> }>;
      };
      expect(sentBody.contents[0].parts[0].text).toContain(`"${'d'.repeat(280)}"`);
      expect(sentBody.contents[0].parts[0].text).not.toContain('d'.repeat(281));
    });

    it('returns UPSTREAM_GEMINI_ERROR, EMPTY_MODEL_RESPONSE, and WORKER_EXCEPTION cleanly', async () => {
      const makeReq = () =>
        new Request('https://example.com/api/customize-room', {
          method: 'POST',
          body: JSON.stringify({ transcript: 'space room', currentState: BASE_ROOM }),
        });

      const httpErrFetch = vi.fn<typeof fetch>(async () => new Response('err', { status: 503 }));
      const httpRes = await handleCustomizeRoomRequest(makeReq(), 'k', { fetchImpl: httpErrFetch });
      expect(await httpRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'UPSTREAM_GEMINI_ERROR',
        upstreamStatus: 503,
      });

      const emptyFetch = vi.fn<typeof fetch>(
        async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 }),
      );
      const emptyRes = await handleCustomizeRoomRequest(makeReq(), 'k', { fetchImpl: emptyFetch });
      expect(await emptyRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'EMPTY_MODEL_RESPONSE',
      });

      const badJsonFetch = vi.fn<typeof fetch>(
        async () =>
          new Response(
            JSON.stringify({ candidates: [{ content: { parts: [{ text: '{bad-json' }] } }] }),
            { status: 200 },
          ),
      );
      const badJsonRes = await handleCustomizeRoomRequest(makeReq(), 'k', { fetchImpl: badJsonFetch });
      expect(await badJsonRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'WORKER_EXCEPTION',
      });

      const throwFetch = vi.fn<typeof fetch>(async () => {
        throw new Error('network down');
      });
      const throwRes = await handleCustomizeRoomRequest(makeReq(), 'k', { fetchImpl: throwFetch });
      expect(await throwRes.json()).toEqual({
        ok: false,
        fallback: true,
        code: 'WORKER_EXCEPTION',
      });
    });

    it('delegates onRequestPost to handleCustomizeRoomRequest using env variables', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ candidates: [] }), { status: 200 }),
      );
      const req = new Request('https://example.com/api/customize-room', {
        method: 'POST',
        body: JSON.stringify({ transcript: 'cozy', currentState: BASE_ROOM }),
      });
      const res = await onRequestPost({
        request: req,
        env: {
          GEMINI_API_KEY: 'env-key',
          GEMINI_API_BASE_URL: 'http://127.0.0.1:4199/gemini',
          ALLOW_LOCAL_TEST_URLS: 'true',
        },
      });
      expect(fetchSpy).toHaveBeenCalledWith(
        'http://127.0.0.1:4199/gemini/v1beta/models/gemini-3.5-flash-lite:generateContent',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(await res.json()).toMatchObject({ ok: false, code: 'EMPTY_MODEL_RESPONSE' });
    });
  });
});

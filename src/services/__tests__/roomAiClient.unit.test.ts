// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSession = vi.fn<
  () => Promise<{ data: { session: { access_token?: string } | null } }>
>();

const supabaseState = vi.hoisted(() => ({
  current: null as { auth: { getSession: typeof mockGetSession } } | null,
}));

vi.mock('../../lib/supabase', () => ({
  APP_VERSION: 'test-1.2.3',
  get supabase() {
    return supabaseState.current;
  },
}));

vi.mock('../../types/room', () => ({
  ALLOWED_HATS: ['space_helmet', 'wizard_hat', 'pirate_hat', 'dino_hood'],
  ALLOWED_PROPS: ['sofa', 'dinosaur', 'beanbag', 'disco_ball', 'plant', 'toy_chest'],
}));

import type { RoomState } from '../../types/room';
import { customizeRoomViaWorker } from '../roomAiClient';

const SAMPLE_STATE: RoomState = {
  theme: 'cozy',
  wallColor: '#ffffff',
  floorColor: '#cccccc',
  rugColor: '#ffaaaa',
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
    outfitColor: '#3366ff',
  },
  props: [
    { id: 'p1', type: 'sofa', position: [1, 0, 1], rotation: 0 },
  ],
};

describe('roomAiClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    supabaseState.current = { auth: { getSession: mockGetSession } };
    mockGetSession.mockResolvedValue({ data: { session: null } });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('sends Bearer token when authenticated and returns valid nextState', async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: 'jwt-abc' } },
    });
    const nextState: RoomState = { ...SAMPLE_STATE, character: { ...SAMPLE_STATE.character, hat: null } };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          nextState,
          summary: 'Added cozy vibes!',
          source: 'worker-ai',
        }),
        { status: 200 },
      ),
    );

    const res = await customizeRoomViaWorker('make it cozy', SAMPLE_STATE);
    expect(res).toEqual({
      ok: true,
      nextState,
      summary: 'Added cozy vibes!',
      source: 'worker-ai',
    });

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('/api/customize-room');
    expect(init?.headers).toEqual({
      'Content-Type': 'application/json',
      'X-App-Version': 'test-1.2.3',
      Authorization: 'Bearer jwt-abc',
    });
  });

  it('omits Authorization when supabase is null or session lacks token, and applies default summary/source', async () => {
    supabaseState.current = null;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, nextState: SAMPLE_STATE }), { status: 200 }),
    );

    const res = await customizeRoomViaWorker('sparkle', SAMPLE_STATE);
    expect(res).toEqual({
      ok: true,
      nextState: SAMPLE_STATE,
      summary: '✨ Magic Room!',
      source: 'gemini-3.5-flash-lite',
    });
    const headers = fetchSpy.mock.calls[0]?.[1]?.headers as Record<string, string> | undefined;
    expect(headers?.Authorization).toBeUndefined();
  });

  it('returns HTTP error code on non-ok HTTP responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('oops', { status: 503 }));
    expect(await customizeRoomViaWorker('dino', SAMPLE_STATE)).toEqual({
      ok: false,
      fallback: true,
      code: 'HTTP_503',
    });
  });

  it('rejects ok=false and invalid RoomState shapes cleanly', async () => {
    const cases: Array<{ body: Record<string, unknown>; expectedCode: string }> = [
      { body: { ok: false, code: 'RATE_LIMIT' }, expectedCode: 'RATE_LIMIT' },
      { body: { ok: false }, expectedCode: 'FALLBACK' },
      { body: { ok: true, nextState: null }, expectedCode: 'FALLBACK' },
      { body: { ok: true, nextState: 'bad' }, expectedCode: 'FALLBACK' },
      { body: { ok: true, nextState: { ...SAMPLE_STATE, wallColor: 123 } }, expectedCode: 'FALLBACK' },
      { body: { ok: true, nextState: { ...SAMPLE_STATE, floorColor: null } }, expectedCode: 'FALLBACK' },
      {
        body: { ok: true, nextState: { ...SAMPLE_STATE, character: { ...SAMPLE_STATE.character, hat: 'crown' } } },
        expectedCode: 'FALLBACK',
      },
      { body: { ok: true, nextState: { ...SAMPLE_STATE, props: 'not-array' } }, expectedCode: 'FALLBACK' },
      {
        body: {
          ok: true,
          nextState: {
            ...SAMPLE_STATE,
            props: [{ id: 'bad', type: 'spaceship', position: [0, 0, 0], rotation: 0 }],
          },
        },
        expectedCode: 'FALLBACK',
      },
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    for (const c of cases) {
      fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify(c.body), { status: 200 }));
      expect(await customizeRoomViaWorker('test', SAMPLE_STATE)).toEqual({
        ok: false,
        fallback: true,
        code: c.expectedCode,
      });
    }
  });

  it('returns NETWORK_ERROR when fetch rejects or times out via AbortController', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    expect(await customizeRoomViaWorker('disco', SAMPLE_STATE)).toEqual({
      ok: false,
      fallback: true,
      code: 'NETWORK_ERROR',
    });

    vi.useFakeTimers();
    let aborted = false;
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce((_input, init) => {
      return new Promise((_resolve, reject) => {
        const signal = init?.signal;
        signal?.addEventListener('abort', () => {
          aborted = true;
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const pending = customizeRoomViaWorker('slow', SAMPLE_STATE);
    await vi.advanceTimersByTimeAsync(8500);
    const result = await pending;
    expect(aborted).toBe(true);
    expect(result).toEqual({ ok: false, fallback: true, code: 'NETWORK_ERROR' });
  });
});

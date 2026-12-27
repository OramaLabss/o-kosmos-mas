// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function createMockAudioContext(state: AudioContextState = 'running') {
  const osc = {
    type: 'sine' as OscillatorType,
    frequency: {
      setValueAtTime: vi.fn<(v: number, t: number) => void>(),
      exponentialRampToValueAtTime: vi.fn<(v: number, t: number) => void>(),
    },
    connect: vi.fn<(dest: unknown) => void>(),
    start: vi.fn<(t: number) => void>(),
    stop: vi.fn<(t: number) => void>(),
  };
  const gain = {
    gain: {
      setValueAtTime: vi.fn<(v: number, t: number) => void>(),
      linearRampToValueAtTime: vi.fn<(v: number, t: number) => void>(),
      exponentialRampToValueAtTime: vi.fn<(v: number, t: number) => void>(),
    },
    connect: vi.fn<(dest: unknown) => void>(),
  };
  const ctx = {
    currentTime: 10,
    destination: { node: 'dest' },
    state,
    resume: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    createOscillator: vi.fn<() => typeof osc>(() => osc),
    createGain: vi.fn<() => typeof gain>(() => gain),
  };
  return { ctx, osc, gain };
}

describe('soundEffects', () => {
  beforeEach(() => {
    vi.resetModules();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (window as { AudioContext?: unknown }).AudioContext;
    delete (window as { webkitAudioContext?: unknown }).webkitAudioContext;
  });

  it('loads and saves muted flag safely, including storage errors and undefined window', async () => {
    const mod = await import('../soundEffects');
    expect(mod.loadInitialSoundMuted()).toBe(false);

    mod.saveSoundMuted(true);
    expect(mod.loadInitialSoundMuted()).toBe(true);

    mod.saveSoundMuted(false);
    expect(mod.loadInitialSoundMuted()).toBe(false);

    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    expect(mod.loadInitialSoundMuted()).toBe(false);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('quota');
    });
    expect(() => mod.saveSoundMuted(true)).not.toThrow();

    const origWindow = globalThis.window;
    vi.stubGlobal('window', undefined);
    try {
      expect(mod.loadInitialSoundMuted()).toBe(false);
      expect(() => mod.saveSoundMuted(true)).not.toThrow();
    } finally {
      vi.stubGlobal('window', origWindow);
    }
  });

  it('does not play before user interaction or when muted', async () => {
    const { ctx } = createMockAudioContext();
    const AudioCtxCtor = vi.fn<() => typeof ctx>(function () {
      return ctx;
    });
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: AudioCtxCtor });

    const mod = await import('../soundEffects');
    mod.playFloorTapSound(false);
    expect(AudioCtxCtor).not.toHaveBeenCalled();

    // Unlock via pointerdown
    window.dispatchEvent(new Event('pointerdown'));
    mod.playFloorTapSound(true);
    expect(AudioCtxCtor).not.toHaveBeenCalled();
  });

  it('handles missing AudioContext, webkit fallback, suspended resume, and throwing constructor', async () => {
    // 1. Missing AudioContext
    let mod = await import('../soundEffects');
    window.dispatchEvent(new Event('keydown'));
    expect(() => mod.playUndoSound(false)).not.toThrow();

    // 2. webkitAudioContext + suspended resume
    vi.resetModules();
    const { ctx } = createMockAudioContext('suspended');
    Object.defineProperty(window, 'webkitAudioContext', {
      configurable: true,
      value: vi.fn<() => typeof ctx>(function () {
        return ctx;
      }),
    });
    mod = await import('../soundEffects');
    window.dispatchEvent(new Event('pointerdown'));
    mod.playFloorTapSound(false);
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.createOscillator).toHaveBeenCalledTimes(1);

    // 3. Constructor throws -> caught cleanly
    vi.resetModules();
    delete (window as { webkitAudioContext?: unknown }).webkitAudioContext;
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: vi.fn<() => never>(function () {
        throw new Error('Audio blocked');
      }),
    });
    mod = await import('../soundEffects');
    window.dispatchEvent(new Event('pointerdown'));
    expect(() => mod.playFloorTapSound(false)).not.toThrow();
  });

  it('plays every sound effect variant (on/off branches) cleanly', async () => {
    const { ctx, osc } = createMockAudioContext('running');
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: vi.fn<() => typeof ctx>(function () {
        return ctx;
      }),
    });

    const mod = await import('../soundEffects');
    window.dispatchEvent(new Event('pointerdown'));

    mod.playFloorTapSound(false);
    mod.playPlayCornerFanfare(false);
    mod.playMagicSparkleSound(false);
    mod.playOvenSound(true, false);
    mod.playOvenSound(false, false);
    mod.playSinkBubbleSound(true, false);
    mod.playSinkBubbleSound(false, false);
    mod.playBlindsSlideSound(true, false);
    mod.playBlindsSlideSound(false, false);
    mod.playUndoSound(false);
    mod.playFridgeDispenserSound(true, false);
    mod.playFridgeDispenserSound(false, false);
    mod.playTvToggleSound(true, false);
    mod.playTvToggleSound(false, false);
    mod.playTreeLightsSound(true, false);
    mod.playTreeLightsSound(false, false);
    mod.playDiscoToggleSound(true, false);
    mod.playDiscoToggleSound(false, false);
    mod.playClimbHopSound(true, false);
    mod.playClimbHopSound(false, false);

    // Every single call generated oscillators and started/stopped them
    expect(ctx.createOscillator.mock.calls.length).toBeGreaterThan(35);
    expect(osc.start).toHaveBeenCalled();
    expect(osc.stop).toHaveBeenCalled();
  });
});

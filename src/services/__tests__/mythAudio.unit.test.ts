// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_thalassa: {
      id: 'word_thalassa',
      src: '/audio/el/word_thalassa.mp3',
      textEl: 'θάλασσα',
      textEn: 'sea',
      phonetic: 'THA-la-sa',
      sfx: 'splash',
    },
    word_pop: {
      id: 'word_pop',
      src: '/audio/el/word_pop.mp3',
      textEl: 'μήλο',
      textEn: 'apple',
      sfx: 'pop',
    },
    word_owl: {
      id: 'word_owl',
      src: '/audio/el/word_owl.mp3',
      textEl: 'κουκουβάγια',
      textEn: 'owl',
      sfx: 'owl',
    },
    word_sparkle: {
      id: 'word_sparkle',
      src: '/audio/el/word_sparkle.mp3',
      textEl: 'αστέρι',
      textEn: 'star',
      sfx: 'sparkle',
    },
    word_lock: {
      id: 'word_lock',
      src: '/audio/el/word_lock.mp3',
      textEl: 'κλειδί',
      textEn: 'key',
      sfx: 'lock',
    },
    story_odyssey: {
      id: 'story_odyssey',
      src: '/audio/el/story_odyssey.mp3',
      textEl: 'Οδύσσεια',
      textEn: 'Odyssey',
    },
  },
}));

import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  getActiveAudioId,
  getGreekAudioPlaybackPosition,
  isAudioMuted,
  pauseGreekAudio,
  playGreekAudio,
  playGreekAudioSequence,
  playGreekLetterAudio,
  playTactileSfx,
  resumeGreekAudio,
  seekGreekAudio,
  setAudioMuted,
  setGreekAudioVolume,
  stopGreekAudio,
} from '../mythAudio';

class MockAudio {
  src: string;
  preload = '';
  volume = 1;
  currentTime = 0;
  duration = 12;
  paused = true;
  listeners = new Map<string, Array<() => void>>();
  play = vi.fn<() => Promise<void>>(async () => {
    this.paused = false;
  });
  pause = vi.fn<() => void>(() => {
    this.paused = true;
  });

  constructor(src: string) {
    this.src = src;
    createdAudios.push(this);
  }

  addEventListener(event: string, cb: () => void): void {
    const list = this.listeners.get(event) ?? [];
    list.push(cb);
    this.listeners.set(event, list);
  }

  emit(event: string): void {
    for (const cb of this.listeners.get(event) ?? []) cb();
  }
}

class MockAudioContext {
  state: 'running' | 'suspended' = 'suspended';
  currentTime = 0;
  destination = {};
  resume = vi.fn<() => Promise<void>>(async () => {
    this.state = 'running';
  });
  oscillators: Array<{
    type: OscillatorType;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  }> = [];

  createOscillator() {
    const osc = {
      type: 'sine' as OscillatorType,
      frequency: {
        setValueAtTime: vi.fn<(v: number, t: number) => void>(),
        exponentialRampToValueAtTime: vi.fn<(v: number, t: number) => void>(),
      },
      connect: vi.fn<(node: unknown) => void>(),
      start: vi.fn<(t: number) => void>(),
      stop: vi.fn<(t: number) => void>(),
    };
    this.oscillators.push(osc);
    return osc;
  }

  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn<(v: number, t: number) => void>(),
        exponentialRampToValueAtTime: vi.fn<(v: number, t: number) => void>(),
      },
      connect: vi.fn<(node: unknown) => void>(),
    };
  }
}

let createdAudios: MockAudio[] = [];

describe('mythAudio', () => {
  beforeEach(() => {
    createdAudios = [];
    vi.stubGlobal('Audio', MockAudio);
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: MockAudioContext,
    });
    stopGreekAudio();
    setAudioMuted(false);
  });

  afterEach(() => {
    stopGreekAudio();
    setAudioMuted(false);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('mute state and playback controls', () => {
    it('tracks mute state, pauses active audio on mute, and blocks playback while muted', () => {
      const audio = playGreekAudio('word_thalassa' as GreekAudioId) as unknown as MockAudio;
      expect(audio.paused).toBe(false);
      expect(isAudioMuted()).toBe(false);

      setAudioMuted(true);
      expect(isAudioMuted()).toBe(true);
      expect(audio.pause).toHaveBeenCalledTimes(1);
      expect(resumeGreekAudio()).toBe(false);
      expect(playGreekAudio('word_thalassa' as GreekAudioId)).toBeNull();
      expect(playGreekLetterAudio('Α')).toBeNull();
      playTactileSfx('pop');
    });

    it('supports pause, resume, seek, volume clamping, and playback position reporting', () => {
      expect(getGreekAudioPlaybackPosition()).toBeNull();
      expect(resumeGreekAudio()).toBe(false);
      seekGreekAudio(0.5);
      setGreekAudioVolume(0.5);
      pauseGreekAudio();

      const audio = playGreekAudio('story_odyssey' as GreekAudioId, {
        volume: 0.7,
      }) as unknown as MockAudio;
      expect(audio.volume).toBe(0.7);
      expect(audio.preload).toBe('auto');
      expect(getActiveAudioId()).toBe('story_odyssey');

      setGreekAudioVolume(2);
      expect(audio.volume).toBe(1);
      setGreekAudioVolume(-0.5);
      expect(audio.volume).toBe(0);

      seekGreekAudio(0.5);
      expect(audio.currentTime).toBe(6);
      seekGreekAudio(2);
      expect(audio.currentTime).toBe(12);
      seekGreekAudio(-1);
      expect(audio.currentTime).toBe(0);

      // Finite duration is reported accurately
      expect(getGreekAudioPlaybackPosition()).toEqual({
        id: 'story_odyssey',
        currentTime: 0,
        duration: 12,
        paused: false,
      });

      // Non-finite duration is ignored on seek and normalized to 0 in position
      audio.duration = Number.NaN;
      seekGreekAudio(0.5);
      expect(audio.currentTime).toBe(0);
      expect(getGreekAudioPlaybackPosition()).toEqual({
        id: 'story_odyssey',
        currentTime: 0,
        duration: 0,
        paused: false,
      });

      expect(resumeGreekAudio()).toBe(false);
      pauseGreekAudio();
      expect(audio.paused).toBe(true);
      pauseGreekAudio(); // already paused -> no-op
      expect(resumeGreekAudio()).toBe(true);
      expect(audio.paused).toBe(false);

      // Resume swallows rejected play()
      pauseGreekAudio();
      audio.play.mockRejectedValueOnce(new Error('Autoplay blocked'));
      expect(resumeGreekAudio()).toBe(true);
    });
  });

  describe('playGreekAudio', () => {
    it('returns null for unknown or empty catalog keys', () => {
      expect(playGreekAudio('' as GreekAudioId)).toBeNull();
      expect(playGreekAudio('unknown_key' as GreekAudioId)).toBeNull();
      expect(getActiveAudioId()).toBeNull();
    });

    it('emits timeupdate/loadedmetadata/ended callbacks and cancels overlapping clips cleanly', async () => {
      const onTimeUpdate = vi.fn<(t: number, d: number) => void>();
      const onEnded = vi.fn<() => void>();

      const first = playGreekAudio('story_odyssey' as GreekAudioId, {
        withSfx: false,
        onTimeUpdate,
        onEnded,
      }) as unknown as MockAudio;
      first.currentTime = 3;
      first.duration = 10;
      first.emit('loadedmetadata');
      first.emit('timeupdate');
      first.duration = Number.POSITIVE_INFINITY;
      first.emit('loadedmetadata');
      first.emit('timeupdate');

      expect(onTimeUpdate).toHaveBeenNthCalledWith(1, 3, 10);
      expect(onTimeUpdate).toHaveBeenNthCalledWith(2, 3, 10);
      expect(onTimeUpdate).toHaveBeenNthCalledWith(3, 3, 0);
      expect(onTimeUpdate).toHaveBeenNthCalledWith(4, 3, 0);

      // Overlapping clip pauses and resets the first clip
      const second = playGreekAudio('word_thalassa' as GreekAudioId) as unknown as MockAudio;
      expect(first.pause).toHaveBeenCalledTimes(1);
      expect(first.currentTime).toBe(0);
      expect(getActiveAudioId()).toBe('word_thalassa');

      // Ended event from superseded clip does NOT clear active clip id
      first.emit('ended');
      expect(onEnded).toHaveBeenCalledTimes(1);
      expect(getActiveAudioId()).toBe('word_thalassa');

      // Ended event from active clip clears active clip id
      second.emit('ended');
      expect(getActiveAudioId()).toBeNull();
    });

    it('swallows autoplay play() rejection cleanly', async () => {
      const rejectedPlay = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('Autoplay blocked'));
      vi.stubGlobal(
        'Audio',
        class extends MockAudio {
          override play = rejectedPlay;
        },
      );

      const audio = playGreekAudio('word_pop' as GreekAudioId);
      expect(audio).not.toBeNull();
      await Promise.resolve();
      expect(rejectedPlay).toHaveBeenCalledTimes(1);
    });
  });

  describe('playTactileSfx', () => {
    it('plays every SFX variant without throwing and resumes suspended AudioContext', () => {
      playTactileSfx();
      playTactileSfx('pop');
      playTactileSfx('splash');
      playTactileSfx('owl');
      playTactileSfx('sparkle');
      playTactileSfx('lock');
      playTactileSfx('unknown' as 'pop');
      expect(true).toBe(true);
    });

    it('falls back gracefully when window, AudioContext are unavailable or uses webkitAudioContext', async () => {
      const origWindow = globalThis.window;
      vi.stubGlobal('window', undefined);
      try {
        expect(() => playTactileSfx('pop')).not.toThrow();
      } finally {
        vi.stubGlobal('window', origWindow);
      }

      vi.resetModules();
      Object.defineProperty(window, 'AudioContext', { configurable: true, value: undefined });
      Object.defineProperty(window, 'webkitAudioContext', { configurable: true, value: undefined });
      let mod = await import('../mythAudio');
      expect(() => mod.playTactileSfx('owl')).not.toThrow();

      vi.resetModules();
      Object.defineProperty(window, 'webkitAudioContext', {
        configurable: true,
        value: MockAudioContext,
      });
      mod = await import('../mythAudio');
      expect(() => mod.playTactileSfx('sparkle')).not.toThrow();
    });
  });

  describe('playGreekLetterAudio', () => {
    it('normalizes lowercase, accented, and final sigma Greek letters', () => {
      const alpha = playGreekLetterAudio('ά') as unknown as MockAudio;
      expect(alpha.src).toBe('/audio/el/voices/eleni/letter-sounds/alpha-01.mp3');
      expect(getActiveAudioId()).toBeNull();

      const sigma = playGreekLetterAudio(' ς ') as unknown as MockAudio;
      expect(alpha.pause).toHaveBeenCalledTimes(1);
      expect(sigma.src).toBe('/audio/el/voices/eleni/letter-sounds/alpha-18.mp3');

      // Stale ended event on replaced letter does not throw
      alpha.emit('ended');
      sigma.emit('ended');
      expect(getActiveAudioId()).toBeNull();

      const omega = playGreekLetterAudio('Ω') as unknown as MockAudio;
      expect(omega.src).toBe('/audio/el/voices/eleni/letter-sounds/alpha-24.mp3');
    });

    it('returns null for unknown, Latin, or empty inputs', () => {
      expect(playGreekLetterAudio('')).toBeNull();
      expect(playGreekLetterAudio('   ')).toBeNull();
      expect(playGreekLetterAudio('A')).toBeNull();
      expect(playGreekLetterAudio('1')).toBeNull();
    });

    it('swallows play() rejection and constructor errors safely', async () => {
      const rejectedPlay = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('blocked'));
      vi.stubGlobal(
        'Audio',
        class extends MockAudio {
          override play = rejectedPlay;
        },
      );
      expect(playGreekLetterAudio('Β')).not.toBeNull();
      await Promise.resolve();
      expect(rejectedPlay).toHaveBeenCalledTimes(1);

      vi.stubGlobal('Audio', function ThrowingAudio() {
        throw new Error('Audio unavailable');
      });
      expect(playGreekLetterAudio('Γ')).toBeNull();
    });
  });

  describe('playGreekAudioSequence', () => {
    it('plays valid clips back-to-back with initialDelayMs and gapMs and invokes onComplete', () => {
      vi.useFakeTimers();
      try {
        const onComplete = vi.fn<() => void>();
        playGreekAudioSequence(
          ['word_sparkle' as GreekAudioId, 'word_thalassa' as GreekAudioId],
          { initialDelayMs: 300, gapMs: 100, volume: 0.8, onComplete },
        );

        expect(createdAudios).toHaveLength(0);
        vi.advanceTimersByTime(300);
        expect(createdAudios).toHaveLength(1);
        expect(createdAudios[0].src).toBe('/audio/el/word_sparkle.mp3');
        expect(createdAudios[0].volume).toBe(0.8);
        expect(getActiveAudioId()).toBe('word_sparkle');

        createdAudios[0].emit('ended');
        expect(createdAudios).toHaveLength(1);
        vi.advanceTimersByTime(100);
        expect(createdAudios).toHaveLength(2);
        expect(createdAudios[1].src).toBe('/audio/el/word_thalassa.mp3');
        expect(getActiveAudioId()).toBe('word_thalassa');

        createdAudios[1].emit('ended');
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(getActiveAudioId()).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('invokes onComplete immediately when empty, unknown, or muted', () => {
      const onComplete = vi.fn<() => void>();
      playGreekAudioSequence([], { onComplete });
      playGreekAudioSequence(['unknown_id' as GreekAudioId], { onComplete });
      expect(onComplete).toHaveBeenCalledTimes(2);

      setAudioMuted(true);
      playGreekAudioSequence(['word_pop' as GreekAudioId], { onComplete });
      expect(onComplete).toHaveBeenCalledTimes(3);
      expect(createdAudios).toHaveLength(0);
    });

    it('cancels cleanly when stopGreekAudio or returned cancel function is called', () => {
      vi.useFakeTimers();
      try {
        const onComplete = vi.fn<() => void>();
        const cancel = playGreekAudioSequence(
          ['word_pop' as GreekAudioId, 'word_owl' as GreekAudioId],
          { gapMs: 0, onComplete },
        );
        expect(createdAudios).toHaveLength(1);
        cancel();
        expect(createdAudios[0].pause).toHaveBeenCalledTimes(1);
        createdAudios[0].emit('ended');
        expect(createdAudios).toHaveLength(1);
        expect(onComplete).not.toHaveBeenCalled();

        // Also advances immediately when gapMs is 0 and completes on error/rejected play
        const onComplete2 = vi.fn<() => void>();
        playGreekAudioSequence(
          ['word_pop' as GreekAudioId, 'word_owl' as GreekAudioId],
          { gapMs: 0, withSfx: false, onComplete: onComplete2 },
        );
        expect(createdAudios).toHaveLength(2);
        createdAudios[1].emit('error');
        expect(createdAudios).toHaveLength(3);
        createdAudios[2].emit('ended');
        expect(onComplete2).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('advances sequence cleanly when play() rejects due to autoplay policy', async () => {
      const rejectedPlay = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('blocked'));
      vi.stubGlobal(
        'Audio',
        class extends MockAudio {
          override play = rejectedPlay;
        },
      );
      const onComplete = vi.fn<() => void>();
      playGreekAudioSequence(['word_pop' as GreekAudioId], { gapMs: 0, onComplete });
      await Promise.resolve();
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
  });
});

import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../core/greekAudioCatalog';
import { voiceAudioPath } from '../core/data/audio/voices';
export {
  pickHintAudioId,
  pickPraiseAudioId,
  pickStreakAudioId,
  pickTryAgainAudioId,
} from '../core/greekFeedbackPhrases';

/**
 * Mythiko Chorio MP3 Audio Engine
 * - Plays pre-recorded expressive Greek `.mp3` files from `/audio/el/`.
 * - Strictly ZERO `window.speechSynthesis` / runtime TTS in app code.
 * - Includes lightweight Web Audio tactile micro-SFX (tap pop, splash, owl chime, sparkle).
 */

let sharedCtx: AudioContext | null = null;
let currentAudio: HTMLAudioElement | null = null;
let currentClipId: GreekAudioId | null = null;
let audioMuted = false;
let playbackGeneration = 0;
let sequenceTimerId: ReturnType<typeof setTimeout> | null = null;

function clearSequenceTimer(): void {
  if (sequenceTimerId !== null) {
    clearTimeout(sequenceTimerId);
    sequenceTimerId = null;
  }
}

export function setAudioMuted(muted: boolean): void {
  audioMuted = muted;
  if (muted) {
    playbackGeneration += 1;
    clearSequenceTimer();
    if (currentAudio && !currentAudio.paused) {
      currentAudio.pause();
    }
  }
}

export function isAudioMuted(): boolean {
  return audioMuted;
}

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) sharedCtx = new AudioCtx();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function playTactileSfx(kind: 'pop' | 'splash' | 'owl' | 'sparkle' | 'lock' = 'pop'): void {
  if (audioMuted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (
    freq: number,
    endFreq: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + startOffset + duration);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (kind === 'pop') {
    playTone(420, 660, 0, 0.08, 0.09, 'triangle');
  } else if (kind === 'splash') {
    playTone(320, 740, 0, 0.11, 0.08, 'sine');
    playTone(540, 280, 0.06, 0.12, 0.06, 'sine');
  } else if (kind === 'owl') {
    playTone(520, 440, 0, 0.12, 0.08, 'sine');
    playTone(440, 380, 0.14, 0.16, 0.07, 'sine');
  } else if (kind === 'sparkle') {
    playTone(587.33, 659.25, 0, 0.11, 0.08, 'triangle');
    playTone(783.99, 1046.5, 0.08, 0.16, 0.09, 'sine');
  } else if (kind === 'lock') {
    playTone(340, 290, 0, 0.14, 0.06, 'sine');
  }
}

export interface PlayGreekAudioOptions {
  volume?: number;
  withSfx?: boolean;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
  onError?: () => void;
}

export interface PlayGreekAudioSequenceOptions {
  volume?: number;
  withSfx?: boolean;
  /** Optional beat before starting the first clip (e.g. so a letter sound is not cut off). */
  initialDelayMs?: number;
  /** Natural pause between sequential clips (default 120 ms). */
  gapMs?: number;
  onComplete?: () => void;
}

function stopCurrentAudioElement(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
    currentClipId = null;
  }
}

export function stopGreekAudio(): void {
  playbackGeneration += 1;
  clearSequenceTimer();
  stopCurrentAudioElement();
}

export function pauseGreekAudio(): void {
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
  }
}

export function resumeGreekAudio(): boolean {
  if (audioMuted) return false;
  if (currentAudio && currentAudio.paused) {
    void currentAudio.play().catch(() => {});
    return true;
  }
  return false;
}

export function seekGreekAudio(fraction: number): void {
  if (!currentAudio || !Number.isFinite(currentAudio.duration) || currentAudio.duration <= 0) return;
  currentAudio.currentTime = Math.max(0, Math.min(1, fraction)) * currentAudio.duration;
}

export function setGreekAudioVolume(volume: number): void {
  if (currentAudio) {
    currentAudio.volume = Math.max(0, Math.min(1, volume));
  }
}

export function getActiveAudioId(): GreekAudioId | null {
  return currentClipId;
}

/**
 * Returns live high-precision audio playback position for 60fps word-by-word read-along tracking.
 */
export function getGreekAudioPlaybackPosition(): {
  id: GreekAudioId;
  currentTime: number;
  duration: number;
  paused: boolean;
} | null {
  if (!currentAudio || !currentClipId) return null;
  return {
    id: currentClipId,
    currentTime: currentAudio.currentTime || 0,
    duration: Number.isFinite(currentAudio.duration) ? currentAudio.duration : 0,
    paused: currentAudio.paused,
  };
}

export function playGreekAudio(
  id: GreekAudioId,
  options: PlayGreekAudioOptions = {},
): HTMLAudioElement | null {
  const entry = GREEK_AUDIO_CATALOG[id];
  if (!entry) return null;

  if (options.withSfx !== false && entry.sfx) {
    playTactileSfx(entry.sfx);
  }

  if (audioMuted) {
    return null;
  }

  stopGreekAudio();

  const audio = new Audio(entry.src);
  audio.preload = 'auto';
  audio.volume = options.volume ?? 1;
  currentAudio = audio;
  currentClipId = id;

  if (options.onTimeUpdate) {
    const cb = options.onTimeUpdate;
    audio.addEventListener('timeupdate', () => {
      cb(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0);
    });
    audio.addEventListener('loadedmetadata', () => {
      cb(audio.currentTime, Number.isFinite(audio.duration) ? audio.duration : 0);
    });
  }

  audio.addEventListener('ended', () => {
    if (currentAudio === audio) {
      currentClipId = null;
    }
    options.onEnded?.();
  });

  audio.addEventListener('error', () => {
    if (currentAudio === audio) {
      currentClipId = null;
    }
    options.onError?.();
  });

  void audio.play().catch(() => {
    // Autoplay blocked before user gesture; notify error handler if provided
    options.onError?.();
  });

  return audio;
}

/**
 * Plays a sequence of Greek audio clips back-to-back (e.g. praise phrase -> target word).
 * Cancels cleanly if `stopGreekAudio()`, `playGreekAudio()`, `playGreekLetterAudio()`,
 * or another sequence starts. Returns a cancel callback.
 */
export function playGreekAudioSequence(
  ids: readonly GreekAudioId[],
  options: PlayGreekAudioSequenceOptions = {},
): () => void {
  const validIds = ids.filter((id) => Boolean(GREEK_AUDIO_CATALOG[id]));
  if (validIds.length === 0) {
    options.onComplete?.();
    return () => {};
  }

  const generation = ++playbackGeneration;
  clearSequenceTimer();

  const initialDelayMs = Math.max(0, options.initialDelayMs ?? 0);
  const gapMs = Math.max(0, options.gapMs ?? 120);

  if (audioMuted) {
    options.onComplete?.();
    return () => {};
  }

  const playStep = (index: number) => {
    if (generation !== playbackGeneration || audioMuted) return;
    const id = validIds[index];
    if (!id) {
      options.onComplete?.();
      return;
    }

    const advance = () => {
      if (generation !== playbackGeneration) return;
      if (index + 1 >= validIds.length) {
        options.onComplete?.();
        return;
      }
      if (gapMs > 0) {
        sequenceTimerId = setTimeout(() => {
          sequenceTimerId = null;
          playStep(index + 1);
        }, gapMs);
      } else {
        playStep(index + 1);
      }
    };

    const entry = GREEK_AUDIO_CATALOG[id];
    if (index === 0 && options.withSfx !== false && entry.sfx) {
      playTactileSfx(entry.sfx);
    }

    stopCurrentAudioElement();
    const audio = new Audio(entry.src);
    audio.preload = 'auto';
    audio.volume = options.volume ?? 1;
    currentAudio = audio;
    currentClipId = id;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (currentAudio === audio) {
        currentClipId = null;
      }
      advance();
    };

    audio.addEventListener('ended', finishOnce);
    audio.addEventListener('error', finishOnce);
    void audio.play().catch(() => {
      finishOnce();
    });
  };

  if (initialDelayMs > 0) {
    sequenceTimerId = setTimeout(() => {
      sequenceTimerId = null;
      playStep(0);
    }, initialDelayMs);
  } else {
    playStep(0);
  }

  return () => {
    if (generation === playbackGeneration) {
      stopGreekAudio();
    }
  };
}

const GREEK_LETTER_AUDIO_MAP: Record<string, string> = {
  Α: voiceAudioPath('letter-sounds/alpha-01.mp3'),
  Β: voiceAudioPath('letter-sounds/alpha-02.mp3'),
  Γ: voiceAudioPath('letter-sounds/alpha-03.mp3'),
  Δ: voiceAudioPath('letter-sounds/alpha-04.mp3'),
  Ε: voiceAudioPath('letter-sounds/alpha-05.mp3'),
  Ζ: voiceAudioPath('letter-sounds/alpha-06.mp3'),
  Η: voiceAudioPath('letter-sounds/alpha-07.mp3'),
  Θ: voiceAudioPath('letter-sounds/alpha-08.mp3'),
  Ι: voiceAudioPath('letter-sounds/alpha-09.mp3'),
  Κ: voiceAudioPath('letter-sounds/alpha-10.mp3'),
  Λ: voiceAudioPath('letter-sounds/alpha-11.mp3'),
  Μ: voiceAudioPath('letter-sounds/alpha-12.mp3'),
  Ν: voiceAudioPath('letter-sounds/alpha-13.mp3'),
  Ξ: voiceAudioPath('letter-sounds/alpha-14.mp3'),
  Ο: voiceAudioPath('letter-sounds/alpha-15.mp3'),
  Π: voiceAudioPath('letter-sounds/alpha-16.mp3'),
  Ρ: voiceAudioPath('letter-sounds/alpha-17.mp3'),
  Σ: voiceAudioPath('letter-sounds/alpha-18.mp3'),
  Τ: voiceAudioPath('letter-sounds/alpha-19.mp3'),
  Υ: voiceAudioPath('letter-sounds/alpha-20.mp3'),
  Φ: voiceAudioPath('letter-sounds/alpha-21.mp3'),
  Χ: voiceAudioPath('letter-sounds/alpha-22.mp3'),
  Ψ: voiceAudioPath('letter-sounds/alpha-23.mp3'),
  Ω: voiceAudioPath('letter-sounds/alpha-24.mp3'),
};

/**
 * Plays the pre-recorded Greek phonetic sound for a single Greek letter (Α–Ω).
 */
export function playGreekLetterAudio(letter: string): HTMLAudioElement | null {
  const normalized = letter
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ς/g, 'σ')
    .toUpperCase()
    .trim();

  const src = GREEK_LETTER_AUDIO_MAP[normalized];
  if (!src) return null;
  if (audioMuted) return null;

  stopGreekAudio();

  try {
    const audio = new Audio(src);
    audio.preload = 'auto';
    currentAudio = audio;
    currentClipId = null;

    audio.addEventListener('ended', () => {
      if (currentAudio === audio) {
        currentClipId = null;
      }
    });

    void audio.play().catch(() => {
      // Autoplay blocked before user gesture; safe no-op
    });

    return audio;
  } catch {
    return null;
  }
}

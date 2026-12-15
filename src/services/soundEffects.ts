const SOUND_MUTED_STORAGE_KEY = 'mythiko_chorio_sound_muted_v1';

let sharedAudioCtx: AudioContext | null = null;
let userInteracted = false;

if (typeof window !== 'undefined') {
  const unlock = () => {
    userInteracted = true;
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function loadInitialSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_MUTED_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function getReadyAudioContext(muted: boolean): AudioContext | null {
  if (muted || !userInteracted || typeof window === 'undefined') return null;

  try {
    const AudioCtx =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  options: {
    freqStart: number;
    freqEnd?: number;
    startTime: number;
    duration: number;
    gainPeak?: number;
    type?: OscillatorType;
  }
) {
  const {
    freqStart,
    freqEnd = freqStart,
    startTime,
    duration,
    gainPeak = 0.12,
    type = 'sine',
  } = options;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

/** Soft toy pop when tapping the 8x8 floor to walk */
export function playFloorTapSound(muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    freqStart: 420,
    freqEnd: 660,
    startTime: now,
    duration: 0.085,
    gainPeak: 0.09,
    type: 'sine',
  });
}

/** Rising xylophone fanfare when stepping onto the [2.5, 0.02, 2.5] Play Corner rug */
export function playPlayCornerFanfare(muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    playTone(ctx, {
      freqStart: freq,
      startTime: now + idx * 0.075,
      duration: 0.24,
      gainPeak: 0.11,
      type: 'triangle',
    });
  });
}

/** Sparkly chime when switching themes, equipping a hat, or applying voice magic */
export function playMagicSparkleSound(muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [587.33, 783.99, 987.77, 1174.66]; // D5, G5, B5, D6
  notes.forEach((freq, idx) => {
    playTone(ctx, {
      freqStart: freq,
      startTime: now + idx * 0.055,
      duration: 0.2,
      gainPeak: 0.095,
      type: 'sine',
    });
  });
}

/** Warm kitchen timer bell when toggling the oven */
export function playOvenSound(ovenTurningOn: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (ovenTurningOn) {
    playTone(ctx, {
      freqStart: 880,
      startTime: now,
      duration: 0.32,
      gainPeak: 0.12,
      type: 'sine',
    });
    playTone(ctx, {
      freqStart: 1318.5,
      startTime: now + 0.04,
      duration: 0.28,
      gainPeak: 0.08,
      type: 'triangle',
    });
  } else {
    playTone(ctx, {
      freqStart: 440,
      freqEnd: 310,
      startTime: now,
      duration: 0.11,
      gainPeak: 0.08,
      type: 'sine',
    });
  }
}

/** Playful bubbly droplets when toggling the kitchen sink */
export function playSinkBubbleSound(sinkTurningOn: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (sinkTurningOn) {
    [
      [380, 740, 0],
      [460, 880, 0.065],
      [520, 980, 0.13],
    ].forEach(([startF, endF, offset]) => {
      playTone(ctx, {
        freqStart: startF,
        freqEnd: endF,
        startTime: now + offset,
        duration: 0.09,
        gainPeak: 0.09,
        type: 'sine',
      });
    });
  } else {
    playTone(ctx, {
      freqStart: 560,
      freqEnd: 290,
      startTime: now,
      duration: 0.12,
      gainPeak: 0.08,
      type: 'sine',
    });
  }
}

/** Gentle wooden slat glissando when opening or closing window blinds */
export function playBlindsSlideSound(opening: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  const steps = opening ? [330, 392, 494, 587] : [587, 494, 392, 330];
  steps.forEach((freq, idx) => {
    playTone(ctx, {
      freqStart: freq,
      startTime: now + idx * 0.04,
      duration: 0.09,
      gainPeak: 0.075,
      type: 'triangle',
    });
  });
}

/** Playful downward boing when tapping the big Undo button */
export function playUndoSound(muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    freqStart: 640,
    freqEnd: 320,
    startTime: now,
    duration: 0.18,
    gainPeak: 0.11,
    type: 'triangle',
  });
}

/** Crisp ice-clink + chilled water pour sound when toggling the fridge water dispenser */
export function playFridgeDispenserSound(dispensing: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (dispensing) {
    // Two glassy ice clinks followed by chilled pouring water notes
    playTone(ctx, {
      freqStart: 1560,
      freqEnd: 1720,
      startTime: now,
      duration: 0.055,
      gainPeak: 0.08,
      type: 'triangle',
    });
    playTone(ctx, {
      freqStart: 1320,
      freqEnd: 1480,
      startTime: now + 0.06,
      duration: 0.055,
      gainPeak: 0.075,
      type: 'triangle',
    });
    [
      [480, 720, 0.12],
      [560, 860, 0.18],
      [640, 980, 0.24],
    ].forEach(([startF, endF, offset]) => {
      playTone(ctx, {
        freqStart: startF,
        freqEnd: endF,
        startTime: now + offset,
        duration: 0.08,
        gainPeak: 0.085,
        type: 'sine',
      });
    });
  } else {
    playTone(ctx, {
      freqStart: 620,
      freqEnd: 360,
      startTime: now,
      duration: 0.1,
      gainPeak: 0.075,
      type: 'sine',
    });
  }
}

/** Cheerful cartoon startup jingle when toggling the TVs */
export function playTvToggleSound(turningOn: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (turningOn) {
    [392, 523.25, 659.25].forEach((freq, idx) => {
      playTone(ctx, {
        freqStart: freq,
        startTime: now + idx * 0.055,
        duration: 0.14,
        gainPeak: 0.09,
        type: 'square',
      });
    });
  } else {
    playTone(ctx, {
      freqStart: 520,
      freqEnd: 180,
      startTime: now,
      duration: 0.12,
      gainPeak: 0.075,
      type: 'sine',
    });
  }
}

/** Twinkly sleigh-bell chime when toggling the Christmas tree lights */
export function playTreeLightsSound(turningOn: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (turningOn) {
    [1046.5, 1318.5, 1567.98, 2093].forEach((freq, idx) => {
      playTone(ctx, {
        freqStart: freq,
        startTime: now + idx * 0.045,
        duration: 0.18,
        gainPeak: 0.075,
        type: 'triangle',
      });
    });
  } else {
    playTone(ctx, {
      freqStart: 780,
      freqEnd: 390,
      startTime: now,
      duration: 0.11,
      gainPeak: 0.07,
      type: 'triangle',
    });
  }
}

/** Funky upbeat synth bounce when toggling the Disco Ball */
export function playDiscoToggleSound(turningOn: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (turningOn) {
    [329.63, 440, 554.37, 659.25].forEach((freq, idx) => {
      playTone(ctx, {
        freqStart: freq,
        freqEnd: freq * 1.06,
        startTime: now + idx * 0.05,
        duration: 0.16,
        gainPeak: 0.095,
        type: 'sawtooth',
      });
    });
  } else {
    playTone(ctx, {
      freqStart: 480,
      freqEnd: 220,
      startTime: now,
      duration: 0.14,
      gainPeak: 0.08,
      type: 'triangle',
    });
  }
}

/** Cute springy hop sound when jumping up onto or hopping off a sofa or table */
export function playClimbHopSound(jumpingUp: boolean, muted: boolean): void {
  const ctx = getReadyAudioContext(muted);
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, {
    freqStart: jumpingUp ? 340 : 520,
    freqEnd: jumpingUp ? 680 : 300,
    startTime: now,
    duration: 0.11,
    gainPeak: 0.08,
    type: 'sine',
  });
}

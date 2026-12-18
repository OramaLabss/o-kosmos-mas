import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../core/greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: {
    word_thalassa: {
      id: 'word_thalassa',
      src: '/audio/el/word_thalassa.mp3',
      textEl: 'θάλασσα',
      textEn: 'sea',
      phonetic: 'THA-la-sa',
    },
  },
}));

import {
  getActiveAudioId,
  isAudioMuted,
  playGreekAudio,
  resumeGreekAudio,
  setAudioMuted,
  stopGreekAudio,
} from '../mythAudio';

describe('mythAudio (isolated unit tests)', () => {
  afterEach(() => {
    stopGreekAudio();
    setAudioMuted(false);
  });

  it('tracks mute state cleanly without depending on Zustand stores', () => {
    expect(isAudioMuted()).toBe(false);
    setAudioMuted(true);
    expect(isAudioMuted()).toBe(true);
    expect(resumeGreekAudio()).toBe(false);
    expect(playGreekAudio('word_thalassa')).toBeNull();
    expect(getActiveAudioId()).toBeNull();
  });
});

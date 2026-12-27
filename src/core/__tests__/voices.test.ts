import { describe, expect, it } from 'vitest';
import { AESOP_FABLES } from '../levelRelease';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  DEFAULT_VOICE_ID,
  NARRATOR_VOICES,
  storyAudioPath,
  taleVoiceId,
  voiceAudioPath,
} from '../data/audio/voices';

describe('narrator voices', () => {
  it('defaults to Eleni', () => {
    expect(NARRATOR_VOICES[DEFAULT_VOICE_ID].label).toBe('Eleni');
  });

  it('builds a clip path inside the voice folder', () => {
    expect(voiceAudioPath('words/delfini.mp3')).toBe('/audio/el/voices/eleni/words/delfini.mp3');
    expect(voiceAudioPath('ui/pame.mp3', 'eleni')).toBe('/audio/el/voices/eleni/ui/pame.mp3');
  });

  it('plays each chapter from its tale narrator', () => {
    expect(storyAudioPath('lion_intro.mp3')).toBe(
      '/audio/el/voices/kostas/stories/lion_intro.mp3',
    );
    expect(taleVoiceId('unknown_intro')).toBe(DEFAULT_VOICE_ID);
  });

  it('keeps one narrator per tale and splits the tales evenly', () => {
    const narrators = AESOP_FABLES.map((fable) => {
      const used = new Set(
        Object.values(fable.nodes).map(
          (node) => GREEK_AUDIO_CATALOG[node.audioId].src.split('/')[4],
        ),
      );
      expect(used.size).toBe(1);
      return [...used][0];
    });
    expect(narrators.filter((voice) => voice === 'eleni')).toHaveLength(3);
    expect(narrators.filter((voice) => voice === 'kostas')).toHaveLength(3);
  });
});

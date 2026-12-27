/**
 * Narrator voices. Each has its own recordings under `public/audio/el/voices/<id>/`
 * and its own story word timings, because timing differs from voice to voice.
 */
export const NARRATOR_VOICES = {
  eleni: { id: 'eleni', label: 'Eleni' },
  kostas: { id: 'kostas', label: 'Kostas' },
} as const;

export type NarratorVoiceId = keyof typeof NARRATOR_VOICES;

export const DEFAULT_VOICE_ID: NarratorVoiceId = 'eleni';

/** `words/delfini.mp3` → `/audio/el/voices/eleni/words/delfini.mp3` */
export function voiceAudioPath(clip: string, voice: NarratorVoiceId = DEFAULT_VOICE_ID): string {
  return `/audio/el/voices/${voice}/${clip}`;
}

/** Each tale keeps one narrator for all its chapters; the six tales are split evenly. */
export const TALE_VOICES: Record<string, NarratorVoiceId> = {
  tortoise: 'eleni',
  lion: 'kostas',
  fox: 'eleni',
  ant: 'kostas',
  crow: 'eleni',
  shepherd: 'kostas',
};

/** `lion_intro` → the narrator of the lion tale. */
export function taleVoiceId(chapter: string): NarratorVoiceId {
  return TALE_VOICES[chapter.split('_')[0]] ?? DEFAULT_VOICE_ID;
}

/** `lion_intro.mp3` → that chapter's recording in its tale's voice. */
export function storyAudioPath(file: string): string {
  return voiceAudioPath(`stories/${file}`, taleVoiceId(file));
}

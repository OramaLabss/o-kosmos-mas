import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getReferencedAudioPaths } from '../referencedAudio';

describe('referenced audio', () => {
  const paths = getReferencedAudioPaths();

  it('points only at recordings that exist', () => {
    expect([...paths].filter((path) => !existsSync(`public${path}`))).toEqual([]);
  });

  it('includes every letter clip the word game plays', () => {
    const service = readFileSync('src/services/mythAudio.ts', 'utf8');
    const clips = [...service.matchAll(/voiceAudioPath\('(letter-sounds\/[^']+)'\)/g)];
    expect(clips).toHaveLength(24);
    for (const [, clip] of clips) {
      expect(paths.has(`/audio/el/voices/eleni/${clip}`)).toBe(true);
    }
  });

  it('leaves out spare takes', () => {
    expect(paths.has('/audio/el/voices/eleni/letters/alpha-01.mp3')).toBe(false);
    expect(paths.has('/audio/el/voices/kostas/words/delfini.mp3')).toBe(false);
    expect(paths.has('/audio/el/voices/eleni/stories/lion_intro.mp3')).toBe(false);
  });
});

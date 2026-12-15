import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG, WEEKLY_PRACTICE_WORDS } from '../greekAudioCatalog';
import { AESOP_FABLES } from '../levelRelease';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('Greek MP3 Audio & Artwork Asset Integrity (Zero-TTS Contract)', () => {
  it('ensures every entry in GREEK_AUDIO_CATALOG maps to an existing non-empty .mp3 file', () => {
    const entries = Object.values(GREEK_AUDIO_CATALOG);
    expect(entries.length).toBeGreaterThanOrEqual(50);

    for (const entry of entries) {
      expect(entry.src.endsWith('.mp3')).toBe(true);
      const diskPath = path.join(PUBLIC_DIR, entry.src.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing MP3 file for ${entry.id}: ${diskPath}`).toBe(true);
      const stat = fs.statSync(diskPath);
      expect(stat.size, `Empty MP3 file for ${entry.id}`).toBeGreaterThan(500);
    }
  });

  it('ensures every fable audio ID, featured word ID, and cover image exists', () => {
    for (const fable of AESOP_FABLES) {
      expect(GREEK_AUDIO_CATALOG[fable.introAudioId]).toBeDefined();
      expect(GREEK_AUDIO_CATALOG[fable.moralAudioId]).toBeDefined();
      for (const c of fable.choices) {
        expect(GREEK_AUDIO_CATALOG[c.audioId]).toBeDefined();
      }
      for (const w of fable.featuredWordIds) {
        expect(GREEK_AUDIO_CATALOG[w]).toBeDefined();
      }
      const coverPath = path.join(PUBLIC_DIR, fable.imageSrc.replace(/^\//, ''));
      expect(fs.existsSync(coverPath), `Missing cover art: ${coverPath}`).toBe(true);
    }
  });

  it('ensures all weekly practice words exist in the Greek audio catalog', () => {
    for (const id of WEEKLY_PRACTICE_WORDS) {
      expect(GREEK_AUDIO_CATALOG[id]).toBeDefined();
      expect(GREEK_AUDIO_CATALOG[id].phonetic).toBeTruthy();
    }
  });
});

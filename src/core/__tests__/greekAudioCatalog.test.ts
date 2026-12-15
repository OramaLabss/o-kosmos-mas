import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG, WEEKLY_PRACTICE_WORDS } from '../greekAudioCatalog';
import { AESOP_FABLES } from '../levelRelease';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('Greek MP3 Audio & Artwork Asset Integrity (Zero-TTS Contract)', () => {
  it('ensures every entry in GREEK_AUDIO_CATALOG maps to an existing non-empty .mp3 file', () => {
    const entries = Object.values(GREEK_AUDIO_CATALOG);
    expect(entries.length).toBeGreaterThanOrEqual(75);

    for (const entry of entries) {
      expect(entry.src.endsWith('.mp3')).toBe(true);
      const diskPath = path.join(PUBLIC_DIR, entry.src.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing MP3 file for ${entry.id}: ${diskPath}`).toBe(true);
      const stat = fs.statSync(diskPath);
      expect(stat.size, `Empty MP3 file for ${entry.id}`).toBeGreaterThan(500);
    }
  });

  it('ensures every fable has 7 bedtime chapters, glowing hotspots, reading prompts, and valid MP3s', () => {
    for (const fable of AESOP_FABLES) {
      expect(fable.durationSeconds).toBeGreaterThanOrEqual(600);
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

      // Glowing clickable image hotspots
      expect(fable.hotspots.length).toBeGreaterThanOrEqual(4);
      for (const hs of fable.hotspots) {
        expect(GREEK_AUDIO_CATALOG[hs.wordId], `Invalid hotspot wordId ${hs.wordId}`).toBeDefined();
        expect(hs.xPct).toBeGreaterThanOrEqual(5);
        expect(hs.xPct).toBeLessThanOrEqual(95);
        expect(hs.yPct).toBeGreaterThanOrEqual(5);
        expect(hs.yPct).toBeLessThanOrEqual(95);
      }

      // 7-chapter (9-node) bedtime graph integrity
      expect(fable.nodes[fable.startNodeKey]).toBeDefined();
      expect(fable.nodes.moral).toBeDefined();
      expect(Object.keys(fable.nodes).length).toBeGreaterThanOrEqual(9);
      let readPromptCount = 0;
      const distinctScenes = new Set<string>([fable.imageSrc]);
      for (const node of Object.values(fable.nodes)) {
        expect(GREEK_AUDIO_CATALOG[node.audioId], `Missing audioId ${node.audioId}`).toBeDefined();
        if (node.imageSrc) {
          distinctScenes.add(node.imageSrc);
          const scenePath = path.join(PUBLIC_DIR, node.imageSrc.replace(/^\//, ''));
          expect(fs.existsSync(scenePath), `Missing chapter scene art: ${scenePath}`).toBe(true);
        }
        if (node.hotspots) {
          expect(node.hotspots.length).toBeGreaterThanOrEqual(4);
          for (const hs of node.hotspots) {
            expect(GREEK_AUDIO_CATALOG[hs.wordId], `Invalid node hotspot ${hs.wordId}`).toBeDefined();
            expect(hs.xPct).toBeGreaterThanOrEqual(5);
            expect(hs.xPct).toBeLessThanOrEqual(95);
            expect(hs.yPct).toBeGreaterThanOrEqual(5);
            expect(hs.yPct).toBeLessThanOrEqual(95);
          }
        }
        if (node.readPromptWordId) {
          readPromptCount += 1;
          expect(GREEK_AUDIO_CATALOG[node.readPromptWordId]).toBeDefined();
        }
        if (node.choices) {
          for (const ch of node.choices) {
            expect(fable.nodes[ch.nextNodeKey], `Broken choice target ${ch.nextNodeKey}`).toBeDefined();
          }
        }
        if (node.nextNodeKey) {
          expect(fable.nodes[node.nextNodeKey], `Broken nextNodeKey ${node.nextNodeKey}`).toBeDefined();
        }
        if (node.wordIds) {
          for (const wid of node.wordIds) {
            expect(GREEK_AUDIO_CATALOG[wid], `Missing node wordId ${wid}`).toBeDefined();
          }
        }
      }
      expect(readPromptCount).toBeGreaterThanOrEqual(3);
      expect(distinctScenes.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('ensures all weekly practice words exist in the Greek audio catalog', () => {
    for (const id of WEEKLY_PRACTICE_WORDS) {
      expect(GREEK_AUDIO_CATALOG[id]).toBeDefined();
      expect(GREEK_AUDIO_CATALOG[id].phonetic).toBeTruthy();
    }
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  getUnlockedTrophiesForChild,
  isTrophyUnlockedForChild,
  VILLAGE_TROPHIES,
} from '../villageTrophies';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

describe('Village Trophies & Rewards Catalog Integrity', () => {
  it('ensures all 8 village trophies have valid Greek audio IDs, existing artwork, and positive star costs', () => {
    expect(VILLAGE_TROPHIES).toHaveLength(8);
    const ids = new Set<string>();
    for (const trophy of VILLAGE_TROPHIES) {
      ids.add(trophy.id);
      expect(GREEK_AUDIO_CATALOG[trophy.audioId], `Missing audio for ${trophy.id}`).toBeDefined();
      expect(trophy.starCost).toBeGreaterThan(0);
      const diskPath = path.join(PUBLIC_DIR, trophy.imageSrc.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing image for ${trophy.id}: ${diskPath}`).toBe(true);
    }
    expect(ids.size).toBe(8);
  });

  it('resolves unlocked trophies case-insensitively by gift name or trophy ID', () => {
    const child = {
      unlockedGifts: ['Cycladic Amphora Chest', 'golden lyre', 'trophy_wisdom_scroll'],
    };
    const unlocked = getUnlockedTrophiesForChild(child);
    expect(unlocked.map((t) => t.id)).toEqual([
      'trophy_cycladic_amphora',
      'trophy_golden_lyre',
      'trophy_wisdom_scroll',
    ]);
    expect(isTrophyUnlockedForChild(child, VILLAGE_TROPHIES[0])).toBe(true);
    expect(isTrophyUnlockedForChild(child, VILLAGE_TROPHIES[7])).toBe(false);
  });

  it('handles null, undefined, non-array, and malformed unlockedGifts defensively', () => {
    expect(isTrophyUnlockedForChild(null, VILLAGE_TROPHIES[0])).toBe(false);
    expect(isTrophyUnlockedForChild(undefined, VILLAGE_TROPHIES[0])).toBe(false);
    expect(getUnlockedTrophiesForChild(null)).toEqual([]);
    expect(getUnlockedTrophiesForChild(undefined)).toEqual([]);

    expect(
      isTrophyUnlockedForChild(
        { unlockedGifts: null as unknown as string[] },
        VILLAGE_TROPHIES[0],
      ),
    ).toBe(false);
    expect(
      getUnlockedTrophiesForChild({
        unlockedGifts: [null, 42, 'golden lyre'] as unknown as string[],
      }).map((t) => t.id),
    ).toEqual(['trophy_golden_lyre']);
  });
});

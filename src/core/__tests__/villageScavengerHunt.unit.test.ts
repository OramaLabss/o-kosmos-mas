import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  buildObstacleAwarePath,
  getClimbableSurfaceHeight,
  resolveSolidCollisions,
} from '../../utils/roomPhysics';
import {
  VILLAGE_DISCOVERY_ITEMS,
  VILLAGE_ZONES,
  buildScavengerHuntRound,
  getVillageZoneById,
  type VillageZoneId,
} from '../villageScavengerHunt';

describe('Village Scavenger Hunt & Zones Catalog', () => {
  it('covers all 6 expanded 36x33 village zones with expected target coordinates', () => {
    const expectedIds: VillageZoneId[] = [
      'home',
      'bedroom',
      'office',
      'agora',
      'garden',
      'beach',
    ];

    expect(VILLAGE_ZONES).toHaveLength(6);
    expect(VILLAGE_ZONES.map((z) => z.id)).toEqual(expectedIds);

    const byId = Object.fromEntries(VILLAGE_ZONES.map((z) => [z.id, z]));
    expect(byId.home.targetPos).toEqual([0, 0, -1.0]);
    expect(byId.bedroom.targetPos).toEqual([12.0, 0, -5.0]);
    expect(byId.office.targetPos).toEqual([12.5, 0, 0.5]);
    expect(byId.agora.targetPos).toEqual([12.8, 0, 5.2]);
    expect(byId.garden.targetPos).toEqual([2.5, 0, -11.5]);
    expect(byId.beach.targetPos).toEqual([0.5, 0, 10.5]);
  });

  it('ensures every VILLAGE_DISCOVERY_ITEMS entry maps to a valid GREEK_AUDIO_CATALOG wordId', () => {
    expect(VILLAGE_DISCOVERY_ITEMS.length).toBeGreaterThanOrEqual(20);

    const seenWordIds = new Set<string>();
    const validZones = new Set(VILLAGE_ZONES.map((z) => z.id));

    for (const item of VILLAGE_DISCOVERY_ITEMS) {
      expect(
        GREEK_AUDIO_CATALOG[item.wordId],
        `Missing GREEK_AUDIO_CATALOG entry for ${item.wordId}`,
      ).toBeDefined();
      expect(validZones.has(item.zoneId), `Invalid zoneId ${item.zoneId}`).toBe(true);
      expect(item.emoji.trim().length).toBeGreaterThan(0);
      expect(item.hintEl.trim().length).toBeGreaterThan(0);
      expect(item.hintEn.trim().length).toBeGreaterThan(0);
      expect(seenWordIds.has(item.wordId)).toBe(false);
      seenWordIds.add(item.wordId);
    }
  });

  it('buildScavengerHuntRound(42) returns 4 unique items spanning 4 different zones', () => {
    const round = buildScavengerHuntRound(42);
    expect(round).toHaveLength(4);

    const wordIds = new Set(round.map((item) => item.wordId));
    const zoneIds = new Set(round.map((item) => item.zoneId));

    expect(wordIds.size).toBe(4);
    expect(zoneIds.size).toBe(4);

    // Must include 1 Bedroom or Office item, 1 Agora item, 1 Garden item, and 1 Beach item
    expect(round.some((item) => item.zoneId === 'bedroom' || item.zoneId === 'office')).toBe(true);
    expect(round.some((item) => item.zoneId === 'agora')).toBe(true);
    expect(round.some((item) => item.zoneId === 'garden')).toBe(true);
    expect(round.some((item) => item.zoneId === 'beach')).toBe(true);

    // Deterministic output for the same seed
    expect(buildScavengerHuntRound(42)).toEqual(round);
  });

  it('resolves zones by ID with safe fallback to home, and handles unseeded/non-finite seeds', () => {
    expect(getVillageZoneById('beach').labelEn).toBe('Aegean Beach');
    expect(getVillageZoneById('agora').id).toBe('agora');
    expect(getVillageZoneById('unknown_zone' as VillageZoneId).id).toBe('home');

    for (const seed of [undefined, Number.NaN, Number.POSITIVE_INFINITY, -1, 0]) {
      const round = buildScavengerHuntRound(seed);
      expect(round).toHaveLength(4);
      expect(new Set(round.map((i) => i.zoneId)).size).toBe(4);
    }
  });
});

describe('Expanded 36x33 3D Village Physics (Climbable Surfaces, Obstacles & 8-Zone Pathfinding)', () => {
  it('returns climbable elevations for Bedroom bed, Office chair, Garden picnic table, and Beach boat/lounger', () => {
    expect(getClimbableSurfaceHeight(16.4, -5.6, [])).toBeCloseTo(0.56, 2); // Bedroom bed
    expect(getClimbableSurfaceHeight(15.55, 0.2, [])).toBeCloseTo(0.48, 2); // Office chair
    expect(getClimbableSurfaceHeight(15.2, -12.4, [])).toBeCloseTo(0.76, 2); // Garden picnic table
    expect(getClimbableSurfaceHeight(4.35, 10.8, [])).toBeCloseTo(0.4, 2); // Beach sun lounger
    expect(getClimbableSurfaceHeight(12.5, 12.8, [])).toBeCloseTo(0.48, 2); // Beach boat deck
  });

  it('blocks non-climbable solid obstacles (Wardrobe, Desk, Sandcastle, Olive Tree) and clamps deep sea', () => {
    // Sandcastle center [-1.5, 12.3] should be pushed out
    const [sx, sz] = resolveSolidCollisions(-1.5, 12.3, []);
    expect(sx !== -1.5 || sz !== 12.3).toBe(true);

    // Bedroom Wardrobe center [10.0, -7.0] should be pushed out
    const [wx, wz] = resolveSolidCollisions(10.0, -7.0, []);
    expect(wx !== 10.0 || wz !== -7.0).toBe(true);

    // Office Desk center [17.0, 0.2] should be pushed out
    const [dx, dz] = resolveSolidCollisions(17.0, 0.2, []);
    expect(dx !== 17.0 || dz !== 0.2).toBe(true);

    // Garden Olive Tree trunk center [10.5, -13.2] should be pushed out
    const [ox, oz] = resolveSolidCollisions(10.5, -13.2, []);
    expect(ox !== 10.5 || oz !== -13.2).toBe(true);

    // Deep Aegean sea (z = 16.0) should clamp back to safe shore (<= 13.95)
    const [, shoreZ] = resolveSolidCollisions(2.0, 16.0, []);
    expect(shoreZ).toBeLessThanOrEqual(13.95);
  });

  it('builds multi-zone doorway waypoints from Core Home to Bedroom, Olive Garden, and Sandy Beach', () => {
    const toGarden = buildObstacleAwarePath(0, -1, 2.5, -11.5, []);
    expect(toGarden.length).toBeGreaterThanOrEqual(2);
    expect(toGarden[toGarden.length - 1]).toEqual([2.5, -11.5]);

    const toBedroom = buildObstacleAwarePath(0, -1, 12.0, -5.0, []);
    expect(toBedroom.length).toBeGreaterThanOrEqual(2);
    expect(toBedroom[toBedroom.length - 1]).toEqual([12.0, -5.0]);

    const toBeach = buildObstacleAwarePath(12.0, -5.0, 0.5, 10.5, []);
    expect(toBeach.length).toBeGreaterThanOrEqual(3);
    expect(toBeach[toBeach.length - 1]).toEqual([0.5, 10.5]);
  });
});

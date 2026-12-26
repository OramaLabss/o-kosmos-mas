import { beforeEach, describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import {
  PLAYFUL_VILLAGE_REACTIONS,
  VILLAGE_STAR_PROPS,
  getUnlockedVillagePropIds,
  isVillagePropUnlocked,
  type PlayfulVillageActionId,
} from '../villageStarShop';
import type { ChildProfile } from '../types';
import { EMPTY_ACCOUNT_STATE, usePlatformStore } from '../../store/usePlatformStore';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-local-1',
    displayName: 'Niko',
    age: 5,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 0,
    laurelPoints: 0,
    dailyMinutesToday: 0,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

describe('villageStarShop catalog & reactions', () => {
  it('defines all 6 village star props with unique IDs, positive star costs, and valid Greek audio IDs', () => {
    expect(VILLAGE_STAR_PROPS).toHaveLength(6);

    const ids = new Set<string>();
    for (const prop of VILLAGE_STAR_PROPS) {
      expect(ids.has(prop.id)).toBe(false);
      ids.add(prop.id);
      expect(prop.starCost).toBeGreaterThan(0);
      expect(GREEK_AUDIO_CATALOG[prop.audioId]).toBeDefined();
      expect(prop.nameEl.length).toBeGreaterThan(0);
      expect(prop.nameEn.length).toBeGreaterThan(0);
      expect(prop.targetPos).toHaveLength(3);
    }

    expect(VILLAGE_STAR_PROPS.map((p) => p.starCost)).toEqual([2, 3, 3, 4, 4, 5]);
  });

  it('defines all 5 playful village reactions with valid Greek audio IDs', () => {
    const actionIds: PlayfulVillageActionId[] = [
      'pet_puppy',
      'pet_cat',
      'pet_sheep',
      'bounce_bed',
      'sail_boat',
    ];
    expect(Object.keys(PLAYFUL_VILLAGE_REACTIONS).sort()).toEqual([...actionIds].sort());

    for (const actionId of actionIds) {
      const reaction = PLAYFUL_VILLAGE_REACTIONS[actionId];
      expect(reaction).toBeDefined();
      expect(reaction.emoji.length).toBeGreaterThan(0);
      expect(reaction.titleEl.length).toBeGreaterThan(0);
      expect(reaction.titleEn.length).toBeGreaterThan(0);
      expect(GREEK_AUDIO_CATALOG[reaction.audioId]).toBeDefined();
    }
  });

  it('checks unlocked props by both prop.id and prop.nameEn', () => {
    const sandBucket = VILLAGE_STAR_PROPS[0];
    const starMobile = VILLAGE_STAR_PROPS[5];

    expect(isVillagePropUnlocked(null, sandBucket)).toBe(false);
    expect(isVillagePropUnlocked(undefined, sandBucket)).toBe(false);
    expect(
      isVillagePropUnlocked(
        { unlockedGifts: null as unknown as string[] },
        sandBucket,
      ),
    ).toBe(false);
    expect(getUnlockedVillagePropIds(null)).toEqual([]);

    const child = makeChild({
      unlockedGifts: [sandBucket.id, starMobile.nameEn],
    });

    expect(isVillagePropUnlocked(child, sandBucket)).toBe(true);
    expect(isVillagePropUnlocked(child, starMobile)).toBe(true);
    expect(getUnlockedVillagePropIds(child)).toEqual([sandBucket.id, starMobile.id]);
  });
});

describe('usePlatformStore.unlockVillagePropWithStars', () => {
  beforeEach(() => {
    usePlatformStore.setState({
      ...EMPTY_ACCOUNT_STATE,
      authUser: null,
      children: [makeChild({ id: 'child-1', starBalance: 5, unlockedGifts: [] })],
      activeChildId: 'child-1',
    });
  });

  it('rejects unknown prop or unknown child', () => {
    const badProp = usePlatformStore
      .getState()
      .unlockVillagePropWithStars('child-1', 'prop_does_not_exist');
    expect(badProp.ok).toBe(false);
    expect(badProp.error).toBeTruthy();

    const badChild = usePlatformStore
      .getState()
      .unlockVillagePropWithStars('child-missing', 'prop_sand_bucket');
    expect(badChild.ok).toBe(false);
    expect(badChild.error).toBeTruthy();
  });

  it('rejects unlock when star balance is insufficient without deducting stars', () => {
    usePlatformStore.setState({
      children: [makeChild({ id: 'child-1', starBalance: 1, unlockedGifts: [] })],
    });

    const result = usePlatformStore
      .getState()
      .unlockVillagePropWithStars('child-1', 'prop_sand_bucket');

    expect(result.ok).toBe(false);
    expect(result.error).toContain('2 ★');

    const child = usePlatformStore.getState().children[0];
    expect(child.starBalance).toBe(1);
    expect(child.unlockedGifts).toEqual([]);
  });

  it('succeeds, deducts stars, persists in unlockedGifts, and is idempotent on repeat unlock', () => {
    const first = usePlatformStore
      .getState()
      .unlockVillagePropWithStars('child-1', 'prop_aegean_kite');

    expect(first).toEqual({ ok: true });

    let child = usePlatformStore.getState().children[0];
    expect(child.starBalance).toBe(2); // 5 - 3
    expect(child.unlockedGifts).toContain('prop_aegean_kite');
    expect(getUnlockedVillagePropIds(child)).toEqual(['prop_aegean_kite']);

    // Repeat unlock is idempotent and does not deduct stars again
    const second = usePlatformStore
      .getState()
      .unlockVillagePropWithStars('child-1', 'prop_aegean_kite');

    expect(second).toEqual({ ok: true });

    child = usePlatformStore.getState().children[0];
    expect(child.starBalance).toBe(2);
    expect(child.unlockedGifts).toEqual(['prop_aegean_kite']);
  });
});

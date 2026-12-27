// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VillageZone, VillageZoneId } from '../../../core/villageScavengerHunt';
import type { VillageStarProp } from '../../../core/villageStarShop';

const isCompactViewportMock = vi.fn<(width: number, height: number) => boolean>();
const getVillageZoneByIdMock = vi.fn<(zoneId: VillageZoneId) => VillageZone | undefined>();

vi.mock('../../../core/deviceViewportMatrix', () => ({
  isCompactViewport: (width: number, height: number) => isCompactViewportMock(width, height),
}));

vi.mock('../../../core/villageScavengerHunt', () => ({
  getVillageZoneById: (zoneId: VillageZoneId) => getVillageZoneByIdMock(zoneId),
}));

import {
  STAR_PROP_VISIT_POSITIONS,
  getStarPropVisitPosition,
  isDesktopInitialViewport,
} from '../villageConstants';

function makeProp(overrides: Partial<VillageStarProp> = {}): VillageStarProp {
  return {
    id: 'prop_sand_bucket',
    nameEl: 'Κουβαδάκι',
    nameEn: 'Sand Bucket',
    descriptionEl: 'Περιγραφή',
    emoji: '🪣',
    starCost: 6,
    audioId: 'sea_thalassa',
    zoneId: 'harbor',
    zoneLabelEl: 'Λιμάνι',
    zoneLabelEn: 'Harbor',
    targetPos: [9, 0, 9],
    ...overrides,
  };
}

describe('villageConstants', () => {
  const originalInnerWidth = window.innerWidth;
  const originalInnerHeight = window.innerHeight;

  beforeEach(() => {
    isCompactViewportMock.mockReset().mockReturnValue(false);
    getVillageZoneByIdMock.mockReset();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: originalInnerHeight,
    });
    vi.restoreAllMocks();
  });

  it('defines finite 3D coordinates for every star prop visit position', () => {
    const entries = Object.entries(STAR_PROP_VISIT_POSITIONS);
    expect(entries).toHaveLength(6);
    for (const [, coords] of entries) {
      expect(coords).toHaveLength(3);
      expect(coords.every((n) => Number.isFinite(n))).toBe(true);
    }
  });

  it('evaluates desktop initial viewport across desktop, mobile, landscape compact, and SSR boundaries', () => {
    isCompactViewportMock.mockReturnValue(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
    expect(isDesktopInitialViewport()).toBe(true);
    expect(isCompactViewportMock).toHaveBeenCalledWith(1024, 768);

    // Wide phone landscape where innerWidth >= 768 but deviceViewportMatrix flags compact
    isCompactViewportMock.mockReturnValue(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 844 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 390 });
    expect(isDesktopInitialViewport()).toBe(false);

    // Narrow mobile / zero / negative width short-circuits without calling isCompactViewport
    isCompactViewportMock.mockClear();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    expect(isDesktopInitialViewport()).toBe(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 0 });
    expect(isDesktopInitialViewport()).toBe(false);
    expect(isCompactViewportMock).not.toHaveBeenCalled();

    // Non-browser / SSR environment where window is undefined defaults to true
    vi.stubGlobal('window', undefined);
    expect(isDesktopInitialViewport()).toBe(true);
  });

  it('resolves star prop visit position from curated map, then zone targetPos, then prop targetPos', () => {
    const knownProp = makeProp({ id: 'prop_brass_telescope', targetPos: [99, 0, 99] });
    expect(getStarPropVisitPosition(knownProp)).toEqual([14.5, 0, 1.8]);
    expect(getVillageZoneByIdMock).not.toHaveBeenCalled();

    const unknownIdWithKnownZone = makeProp({
      id: 'prop_unknown_custom' as VillageStarProp['id'],
      zoneId: 'agora',
      targetPos: [50, 0, 50],
    });
    getVillageZoneByIdMock.mockReturnValueOnce({
      id: 'agora',
      labelEl: 'Αγορά',
      labelEn: 'Agora',
      emoji: '🏛️',
      targetPos: [-4, 0, 7.5],
    });
    expect(getStarPropVisitPosition(unknownIdWithKnownZone)).toEqual([-4, 0, 7.5]);
    expect(getVillageZoneByIdMock).toHaveBeenCalledWith('agora');

    const unknownIdAndUnknownZone = makeProp({
      id: 'prop_unknown_custom' as VillageStarProp['id'],
      zoneId: 'missing_zone' as VillageZoneId,
      targetPos: [3.2, 0, -6.1],
    });
    getVillageZoneByIdMock.mockReturnValueOnce(undefined);
    expect(getStarPropVisitPosition(unknownIdAndUnknownZone)).toEqual([3.2, 0, -6.1]);
  });
});

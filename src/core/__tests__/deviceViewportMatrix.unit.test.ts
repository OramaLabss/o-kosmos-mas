import { describe, expect, it } from 'vitest';
import {
  ANDROID_UK_EU_DEVICES,
  APPLE_FOLDABLE_DEVICES,
  DEVICE_VIEWPORT_MATRIX,
  MAX_CHROME_HEIGHT_RATIO,
  MIN_CONTENT_HEIGHT_RATIO,
  estimateChromeBudgetPx,
  getDeviceViewportById,
  isCompactViewport,
  isFoldableUnfoldedViewport,
} from '../deviceViewportMatrix';

describe('deviceViewportMatrix (10-Device Mobile & Foldable UX Audit)', () => {
  it('defines exactly 10 devices: 5 Apple/Foldables + 5 UK/EU Android phones', () => {
    expect(DEVICE_VIEWPORT_MATRIX).toHaveLength(10);
    expect(APPLE_FOLDABLE_DEVICES).toHaveLength(5);
    expect(ANDROID_UK_EU_DEVICES).toHaveLength(5);

    const uniqueIds = new Set(DEVICE_VIEWPORT_MATRIX.map((d) => d.id));
    expect(uniqueIds.size).toBe(10);

    const expectedIds = [
      'iphone-duo-external',
      'iphone-duo-internal',
      'iphone-13',
      'iphone-17-pro',
      'iphone-17-pro-max',
      'galaxy-s25',
      'galaxy-a55',
      'redmi-note-14',
      'pixel-9',
      'galaxy-s25-ultra',
    ];
    expect(DEVICE_VIEWPORT_MATRIX.map((d) => d.id)).toEqual(expectedIds);
  });

  it('accounts for mobile browser chrome so usableHeight < hardwareHeight on every device', () => {
    for (const device of DEVICE_VIEWPORT_MATRIX) {
      expect(device.usableWidth).toBe(device.hardwareWidth);
      expect(device.usableHeight).toBeLessThan(device.hardwareHeight);
      expect(device.hardwareHeight - device.usableHeight).toBe(device.browserChromePx);
      expect(device.browserChromePx).toBeGreaterThanOrEqual(100);
    }
  });

  it('matches exact hardware and usable dimensions for key reference devices', () => {
    expect(getDeviceViewportById('iphone-duo-external')).toMatchObject({
      hardwareWidth: 360,
      hardwareHeight: 780,
      usableWidth: 360,
      usableHeight: 640,
    });
    expect(getDeviceViewportById('iphone-duo-internal')).toMatchObject({
      hardwareWidth: 768,
      hardwareHeight: 840,
      usableWidth: 768,
      usableHeight: 720,
    });
    expect(getDeviceViewportById('iphone-13')).toMatchObject({
      hardwareWidth: 390,
      hardwareHeight: 844,
      usableWidth: 390,
      usableHeight: 664,
    });
    expect(getDeviceViewportById('galaxy-s25')).toMatchObject({
      hardwareWidth: 360,
      hardwareHeight: 780,
      usableWidth: 360,
      usableHeight: 640,
    });
    expect(getDeviceViewportById('galaxy-s25-ultra')).toMatchObject({
      hardwareWidth: 448,
      hardwareHeight: 998,
      usableWidth: 448,
      usableHeight: 838,
    });
  });

  it('classifies compact mobile viewports and unfolded foldable viewports accurately', () => {
    const duoCover = getDeviceViewportById('iphone-duo-external')!;
    const duoInternal = getDeviceViewportById('iphone-duo-internal')!;
    const iphone13 = getDeviceViewportById('iphone-13')!;
    const s25 = getDeviceViewportById('galaxy-s25')!;
    const s25Ultra = getDeviceViewportById('galaxy-s25-ultra')!;

    // Portrait phones are compact; unfolded foldable and desktop are not
    expect(isCompactViewport(duoCover.usableWidth, duoCover.usableHeight)).toBe(true);
    expect(isCompactViewport(iphone13.usableWidth, iphone13.usableHeight)).toBe(true);
    expect(isCompactViewport(s25.usableWidth, s25.usableHeight)).toBe(true);
    expect(isCompactViewport(s25Ultra.usableWidth, s25Ultra.usableHeight)).toBe(true);
    expect(isCompactViewport(duoInternal.usableWidth, duoInternal.usableHeight)).toBe(false);
    expect(isCompactViewport(1280, 800)).toBe(false);
    // Short landscape phone is compact
    expect(isCompactViewport(664, 390)).toBe(true);

    // Only unfolded foldable matches isFoldableUnfoldedViewport
    expect(isFoldableUnfoldedViewport(duoInternal.usableWidth, duoInternal.usableHeight)).toBe(
      true,
    );
    expect(isFoldableUnfoldedViewport(duoCover.usableWidth, duoCover.usableHeight)).toBe(false);
    expect(isFoldableUnfoldedViewport(iphone13.usableWidth, iphone13.usableHeight)).toBe(false);
    expect(isFoldableUnfoldedViewport(1280, 800)).toBe(false);
  });

  it('calculates chrome budget <= 22% of usableHeight (>= 78% content/action space)', () => {
    expect(MAX_CHROME_HEIGHT_RATIO).toBe(0.22);
    expect(MIN_CONTENT_HEIGHT_RATIO).toBeCloseTo(0.78, 5);

    expect(estimateChromeBudgetPx(640)).toBe(140);
    expect(estimateChromeBudgetPx(664)).toBe(146);
    expect(estimateChromeBudgetPx(720)).toBe(158);
    expect(estimateChromeBudgetPx(0)).toBe(0);
    expect(estimateChromeBudgetPx(-100)).toBe(0);

    for (const device of DEVICE_VIEWPORT_MATRIX) {
      const budget = estimateChromeBudgetPx(device.usableHeight);
      const chromeRatio = budget / device.usableHeight;
      const contentRatio = (device.usableHeight - budget) / device.usableHeight;
      expect(chromeRatio).toBeLessThanOrEqual(MAX_CHROME_HEIGHT_RATIO);
      expect(contentRatio).toBeGreaterThanOrEqual(MIN_CONTENT_HEIGHT_RATIO);
    }
  });

  it('handles lookup misses and boundary/non-finite dimensions defensively', () => {
    expect(getDeviceViewportById('unknown-device')).toBeUndefined();
    expect(getDeviceViewportById('')).toBeUndefined();

    // Compact viewport exact boundaries (width < 640 or height < 700)
    expect(isCompactViewport(639, 800)).toBe(true);
    expect(isCompactViewport(640, 700)).toBe(false);
    expect(isCompactViewport(800, 699)).toBe(true);

    // Foldable unfolded viewport exact boundaries (w: 680..1024, h: 640..960, aspect <= 1.35)
    expect(isFoldableUnfoldedViewport(679, 680)).toBe(false);
    expect(isFoldableUnfoldedViewport(1025, 900)).toBe(false);
    expect(isFoldableUnfoldedViewport(800, 639)).toBe(false);
    expect(isFoldableUnfoldedViewport(800, 961)).toBe(false);
    expect(isFoldableUnfoldedViewport(950, 640)).toBe(false); // aspect 1.484 > 1.35
    expect(isFoldableUnfoldedViewport(680, 640)).toBe(true); // aspect 1.0625 <= 1.35
    expect(isFoldableUnfoldedViewport(1024, 960)).toBe(true);

    // Non-finite chrome budgets return 0
    expect(estimateChromeBudgetPx(Number.NaN)).toBe(0);
    expect(estimateChromeBudgetPx(Number.POSITIVE_INFINITY)).toBe(0);
    expect(estimateChromeBudgetPx(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

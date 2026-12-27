import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AZIMUTH,
  DEFAULT_ELEVATION,
  DEFAULT_RADIUS,
  MAX_AZIMUTH,
  MAX_ELEVATION,
  MAX_RADIUS,
  MIN_AZIMUTH,
  MIN_ELEVATION,
  MIN_RADIUS,
  MULTI_TOUCH_TAP_COOLDOWN_MS,
  ZOOM_RANGE_FRACTION,
  applyTwoFingerGestureDelta,
  clampValue,
  computeTwoFingerSnapshot,
  createDefaultSphericalState,
  normalizeAngleDelta,
} from '../dollhouseCameraMath';

describe('dollhouseCameraMath', () => {
  it('exposes consistent default spherical constants and ±30% zoom bounds', () => {
    expect(ZOOM_RANGE_FRACTION).toBe(0.3);
    expect(MIN_RADIUS).toBeCloseTo(DEFAULT_RADIUS * 0.7, 2);
    expect(MAX_RADIUS).toBeCloseTo(DEFAULT_RADIUS * 1.3, 2);
    expect(MULTI_TOUCH_TAP_COOLDOWN_MS).toBeGreaterThan(0);

    const state = createDefaultSphericalState();
    expect(state).toEqual({
      azimuth: DEFAULT_AZIMUTH,
      elevation: DEFAULT_ELEVATION,
      radius: DEFAULT_RADIUS,
    });
  });

  it('clamps numeric values within min and max bounds', () => {
    expect(clampValue(5, 0, 10)).toBe(5);
    expect(clampValue(-2, 0, 10)).toBe(0);
    expect(clampValue(15, 0, 10)).toBe(10);
    expect(clampValue(0, 0, 0)).toBe(0);
  });

  it('normalizes angle deltas across multiple turns and branch cuts', () => {
    expect(normalizeAngleDelta(0)).toBe(0);
    expect(normalizeAngleDelta(Math.PI)).toBe(Math.PI);
    expect(normalizeAngleDelta(-Math.PI)).toBe(-Math.PI);
    expect(normalizeAngleDelta(Math.PI * 1.9)).toBeCloseTo(-Math.PI * 0.1, 5);
    expect(normalizeAngleDelta(-Math.PI * 1.9)).toBeCloseTo(Math.PI * 0.1, 5);
    expect(normalizeAngleDelta(Math.PI * 5.5)).toBeCloseTo(-Math.PI * 0.5, 5);
    expect(normalizeAngleDelta(-Math.PI * 5.5)).toBeCloseTo(Math.PI * 0.5, 5);
  });

  it('returns 0 from normalizeAngleDelta for non-finite inputs instead of looping forever', () => {
    expect(normalizeAngleDelta(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeAngleDelta(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(normalizeAngleDelta(Number.NaN)).toBe(0);
  });

  it('computes midpoint, Euclidean distance, and angle for two touch points', () => {
    const snap = computeTwoFingerSnapshot(10, 20, 13, 24);
    expect(snap.midX).toBe(11.5);
    expect(snap.midY).toBe(22);
    expect(snap.distance).toBeCloseTo(5, 5);
    expect(snap.angle).toBeCloseTo(Math.atan2(4, 3), 5);

    const zeroDist = computeTwoFingerSnapshot(50, 50, 50, 50);
    expect(zeroDist.distance).toBe(0);
    expect(zeroDist.angle).toBe(0);
  });

  it('rotates azimuth and tilts elevation on 2-finger drag within safe cutaway bounds', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);
    const next = computeTwoFingerSnapshot(180, 260, 280, 260);

    const updated = applyTwoFingerGestureDelta(start, prev, next);
    expect(updated.azimuth).toBeLessThan(start.azimuth);
    expect(updated.elevation).toBeGreaterThan(start.elevation);
    expect(updated.radius).toBeCloseTo(start.radius, 5);
    expect(updated.azimuth).toBeGreaterThanOrEqual(MIN_AZIMUTH);
    expect(updated.azimuth).toBeLessThanOrEqual(MAX_AZIMUTH);
    expect(updated.elevation).toBeGreaterThanOrEqual(MIN_ELEVATION);
    expect(updated.elevation).toBeLessThanOrEqual(MAX_ELEVATION);
  });

  it('clamps extreme azimuth and elevation drags to min and max cutaway limits', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);

    const dragRightDown = computeTwoFingerSnapshot(2100, 2200, 2200, 2200);
    const clampedLowAzHighEl = applyTwoFingerGestureDelta(start, prev, dragRightDown);
    expect(clampedLowAzHighEl.azimuth).toBe(MIN_AZIMUTH);
    expect(clampedLowAzHighEl.elevation).toBe(MAX_ELEVATION);

    const dragLeftUp = computeTwoFingerSnapshot(-1900, -1800, -1800, -1800);
    const clampedHighAzLowEl = applyTwoFingerGestureDelta(start, prev, dragLeftUp);
    expect(clampedHighAzLowEl.azimuth).toBe(MAX_AZIMUTH);
    expect(clampedHighAzLowEl.elevation).toBe(MIN_ELEVATION);
  });

  it('supports 2-finger twist rotation across the ±PI branch cut', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(200, 200, 100, 199); // angle near -PI
    const next = computeTwoFingerSnapshot(200, 200, 100, 201); // angle near +PI
    const updated = applyTwoFingerGestureDelta(start, prev, next);
    expect(updated.azimuth).toBeGreaterThan(start.azimuth);
    expect(updated.azimuth).toBeLessThan(start.azimuth + 0.05);
  });

  it('zooms in on pinch-out and zooms out on pinch-in, strictly clamped to ±30%', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);

    const spread = computeTwoFingerSnapshot(0, 200, 1000, 200);
    expect(applyTwoFingerGestureDelta(start, prev, spread).radius).toBe(MIN_RADIUS);

    const widePrev = computeTwoFingerSnapshot(0, 200, 1000, 200);
    const pinched = computeTwoFingerSnapshot(145, 200, 155, 200);
    expect(applyTwoFingerGestureDelta(start, widePrev, pinched).radius).toBe(MAX_RADIUS);
  });

  it('leaves state unchanged when prev and next snapshots are identical', () => {
    const start = createDefaultSphericalState();
    const snap = computeTwoFingerSnapshot(100, 150, 220, 260);
    expect(applyTwoFingerGestureDelta(start, snap, snap)).toEqual(start);
  });
});

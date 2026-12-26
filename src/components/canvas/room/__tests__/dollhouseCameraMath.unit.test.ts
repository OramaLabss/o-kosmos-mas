import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RADIUS,
  MAX_AZIMUTH,
  MAX_ELEVATION,
  MAX_RADIUS,
  MIN_AZIMUTH,
  MIN_ELEVATION,
  MIN_RADIUS,
  applyTwoFingerGestureDelta,
  computeTwoFingerSnapshot,
  createDefaultSphericalState,
  normalizeAngleDelta,
} from '../dollhouseCameraMath';

describe('dollhouseCameraMath', () => {
  it('clamps zoom bounds to approximately ±30% around default radius', () => {
    expect(MIN_RADIUS).toBeCloseTo(DEFAULT_RADIUS * 0.7, 2);
    expect(MAX_RADIUS).toBeCloseTo(DEFAULT_RADIUS * 1.3, 2);
  });

  it('rotates azimuth and tilts elevation on 2-finger drag within safe cutaway bounds', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);
    // Drag both fingers right (+80px) and down (+60px) with same distance & angle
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

  it('supports 2-finger twist rotation and normalizes branch-cut wraparound', () => {
    expect(normalizeAngleDelta(Math.PI * 1.9)).toBeCloseTo(-Math.PI * 0.1, 5);
    expect(normalizeAngleDelta(-Math.PI * 1.9)).toBeCloseTo(Math.PI * 0.1, 5);

    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);
    // Rotate fingers counter-clockwise around the same midpoint (150, 200)
    const next = computeTwoFingerSnapshot(150, 150, 150, 250);
    const updated = applyTwoFingerGestureDelta(start, prev, next);
    expect(updated.azimuth).not.toBeCloseTo(start.azimuth, 3);
  });

  it('zooms in on pinch-out and zooms out on pinch-in, strictly clamped to ±30%', () => {
    const start = createDefaultSphericalState();
    const prev = computeTwoFingerSnapshot(100, 200, 200, 200);

    // Huge spread (zoom in) should clamp at MIN_RADIUS
    const spread = computeTwoFingerSnapshot(0, 200, 1000, 200);
    const zoomedIn = applyTwoFingerGestureDelta(start, prev, spread);
    expect(zoomedIn.radius).toBe(MIN_RADIUS);

    // Huge pinch (zoom out) should clamp at MAX_RADIUS
    const widePrev = computeTwoFingerSnapshot(0, 200, 1000, 200);
    const pinched = computeTwoFingerSnapshot(145, 200, 155, 200);
    const zoomedOut = applyTwoFingerGestureDelta(start, widePrev, pinched);
    expect(zoomedOut.radius).toBe(MAX_RADIUS);
  });
});

import { describe, expect, it } from 'vitest';
import {
  CHAR_COLLISION_RADIUS,
  buildObstacleAwarePath,
  clampWalkTargetToWalkable,
  getClimbableSurfaceHeight,
  getSolidObstacles,
  resolveSolidCollisions,
} from '../roomPhysics';

describe('roomPhysics', () => {
  it('returns static obstacles and adds dynamic prop obstacles', () => {
    const base = getSolidObstacles([]);
    expect(base.length).toBeGreaterThan(0);

    const withProp = getSolidObstacles([
      {
        id: 'prop-1',
        type: 'dino',
        position: [0, 0, 0],
        scale: 1,
        rotationY: 0,
      },
    ]);
    expect(withProp.length).toBeGreaterThanOrEqual(base.length);
  });

  it('clamps out-of-bounds walk targets inside the walkable village bounds', () => {
    const [x, y, z] = clampWalkTargetToWalkable([999, 0, -999], []);
    expect(y).toBe(0);
    expect(x).toBeLessThanOrEqual(18);
    expect(z).toBeGreaterThanOrEqual(-16);
  });

  it('resolves collisions against props and room boundaries', () => {
    const [x, z] = resolveSolidCollisions(
      0,
      0,
      [{ id: 'prop-1', type: 'dino', position: [0, 0, 0], scale: 1, rotationY: 0 }],
      CHAR_COLLISION_RADIUS,
    );
    expect(Number.isFinite(x)).toBe(true);
    expect(Number.isFinite(z)).toBe(true);
  });

  it('returns a finite climbable surface height for any room coordinate', () => {
    const h = getClimbableSurfaceHeight(0, 0, []);
    expect(Number.isFinite(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
  });

  it('builds a non-empty obstacle-aware path ending near the destination', () => {
    const path = buildObstacleAwarePath(0, 0, 2, 2, []);
    expect(path.length).toBeGreaterThanOrEqual(1);
    const last = path[path.length - 1];
    expect(Math.hypot(last[0] - 2, last[1] - 2)).toBeLessThan(1.5);
  });
});

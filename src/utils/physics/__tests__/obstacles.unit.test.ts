import { describe, expect, it } from 'vitest';
import type { PropItem } from '../../../types/room';
import {
  CHAR_COLLISION_RADIUS,
  ROOM_MAX_X,
  ROOM_MAX_Z,
  ROOM_MIN_X,
  ROOM_MIN_Z,
  clampWalkTargetToWalkable,
  getClimbableSurfaceHeight,
  getSolidObstacles,
  resolveSolidCollisions,
} from '../obstacles';

function makeProp(overrides: Partial<PropItem> & { id: string; type: PropItem['type'] }): PropItem {
  return {
    position: [0, 0, 0],
    rotation: 0,
    ...overrides,
  };
}

describe('physics/obstacles', () => {
  describe('getSolidObstacles', () => {
    it('returns static obstacles when no dynamic props are supplied', () => {
      const obstacles = getSolidObstacles([]);
      expect(obstacles.length).toBeGreaterThan(20);
      expect(obstacles.some((b) => b.id === 'kitchen-island')).toBe(true);
    });

    it('skips climbable sofas, hanging disco balls, and elevated props above y = 1.5', () => {
      const base = getSolidObstacles([]);
      const withIgnored = getSolidObstacles([
        makeProp({ id: 'sofa-1', type: 'sofa', position: [0, 0, 0] }),
        makeProp({ id: 'disco-1', type: 'disco_ball', position: [0, 3.4, 0] }),
        makeProp({ id: 'high-dino', type: 'dinosaur', position: [0, 1.51, 0] }),
      ]);
      expect(withIgnored).toHaveLength(base.length);
    });

    it('converts dinosaur, beanbag, plant, and toy_chest (both orientations) into AABBs', () => {
      const obstacles = getSolidObstacles([
        makeProp({ id: 'dino-1', type: 'dinosaur', position: [2, 0, -2] }),
        makeProp({ id: 'bag-1', type: 'beanbag', position: [4, 0, -2] }),
        makeProp({ id: 'plant-1', type: 'plant', position: [6, 0, -2] }),
        makeProp({ id: 'chest-flat', type: 'toy_chest', position: [0, 0, 0], rotation: 0 }),
        makeProp({
          id: 'chest-rot',
          type: 'toy_chest',
          position: [1, 0, 0],
          rotation: Math.PI / 2,
        }),
      ]);

      const byId = new Map(obstacles.map((b) => [b.id, b]));
      expect(byId.get('dino-1')).toEqual({
        id: 'dino-1',
        minX: 1.65,
        maxX: 2.35,
        minZ: -2.38,
        maxZ: -1.62,
      });
      expect(byId.get('bag-1')?.maxX - byId.get('bag-1')!.minX).toBeCloseTo(1.04, 5);
      expect(byId.get('plant-1')?.maxX - byId.get('plant-1')!.minX).toBeCloseTo(0.6, 5);

      const flat = byId.get('chest-flat')!;
      const rot = byId.get('chest-rot')!;
      expect(flat.maxX - flat.minX).toBeCloseTo(1.0, 5);
      expect(flat.maxZ - flat.minZ).toBeCloseTo(0.64, 5);
      expect(rot.maxX - rot.minX).toBeCloseTo(0.64, 5);
      expect(rot.maxZ - rot.minZ).toBeCloseTo(1.0, 5);
    });
  });

  describe('getClimbableSurfaceHeight', () => {
    it('returns 0 on open floor and for NaN coordinates', () => {
      expect(getClimbableSurfaceHeight(0, 0, [])).toBe(0);
      expect(getClimbableSurfaceHeight(Number.NaN, 0, [])).toBe(0);
      expect(getClimbableSurfaceHeight(0, Number.NaN, [])).toBe(0);
    });

    it('returns accurate heights for core home climbable furniture', () => {
      // Dining table & chairs
      expect(getClimbableSurfaceHeight(0.7, -5.1, [])).toBe(0.79);
      expect(getClimbableSurfaceHeight(-0.3, -5.1, [])).toBe(0.49);
      expect(getClimbableSurfaceHeight(1.7, -5.1, [])).toBe(0.49);
      // Coffee table
      expect(getClimbableSurfaceHeight(2.55, 4.15, [])).toBe(0.39);
      // L-shaped sofa (backrest, left arm, right arm, main cushion, chaise cushion)
      expect(getClimbableSurfaceHeight(2.5, 2.3, [])).toBe(0.88);
      expect(getClimbableSurfaceHeight(1.1, 3.0, [])).toBe(0.69);
      expect(getClimbableSurfaceHeight(4.08, 2.8, [])).toBe(0.69);
      expect(getClimbableSurfaceHeight(2.5, 2.8, [])).toBe(0.44);
      expect(getClimbableSurfaceHeight(1.8, 3.5, [])).toBe(0.44);
    });

    it('handles dynamic rotated sofa props (backrest, armrests, cushions, non-sofa ignored)', () => {
      const props: PropItem[] = [
        makeProp({ id: 'dyn-sofa', type: 'sofa', position: [5, 0, -1], rotation: 0 }),
        makeProp({ id: 'rot-sofa', type: 'sofa', position: [0, 0, 5], rotation: Math.PI / 2 }),
        makeProp({ id: 'ignored-plant', type: 'plant', position: [5, 0, -1] }),
      ];

      expect(getClimbableSurfaceHeight(5, -1.3, props)).toBe(0.93);
      expect(getClimbableSurfaceHeight(5.9, -0.9, props)).toBe(0.7);
      expect(getClimbableSurfaceHeight(5, -0.9, props)).toBe(0.49);
      expect(getClimbableSurfaceHeight(0, 5, props)).toBe(0.49);
      expect(getClimbableSurfaceHeight(0, 6.5, props)).toBe(0);
    });

    it('returns accurate heights for East Wing, Garden, and Beach fixtures', () => {
      // Bedroom
      expect(getClimbableSurfaceHeight(17.5, -5.5, [])).toBe(0.85);
      expect(getClimbableSurfaceHeight(16.5, -5.5, [])).toBe(0.56);
      expect(getClimbableSurfaceHeight(16.5, -4.0, [])).toBe(0.42);
      // Office
      expect(getClimbableSurfaceHeight(15.5, 0.2, [])).toBe(0.48);
      expect(getClimbableSurfaceHeight(10.0, 0.0, [])).toBe(0.44);
      // Agora
      expect(getClimbableSurfaceHeight(17.0, 6.0, [])).toBe(0.45);
      expect(getClimbableSurfaceHeight(11.4, 5.2, [])).toBe(0.35);
      expect(getClimbableSurfaceHeight(12.2, 5.2, [])).toBe(0.58);
      expect(getClimbableSurfaceHeight(11.4, 6.2, [])).toBe(0.35);
      expect(getClimbableSurfaceHeight(12.2, 6.2, [])).toBe(0.58);
      // Garden
      expect(getClimbableSurfaceHeight(-1.2, -12.6, [])).toBe(0.46);
      expect(getClimbableSurfaceHeight(15.0, -12.4, [])).toBe(0.76);
      expect(getClimbableSurfaceHeight(15.0, -13.2, [])).toBe(0.44);
      expect(getClimbableSurfaceHeight(8.2, -13.4, [])).toBe(0.3);
      expect(getClimbableSurfaceHeight(9.05, -14.2, [])).toBe(0.48);
      // Beach
      expect(getClimbableSurfaceHeight(4.3, 10.5, [])).toBe(0.4);
      expect(getClimbableSurfaceHeight(-5.5, 12.2, [])).toBe(0.38);
      expect(getClimbableSurfaceHeight(-4.4, 12.5, [])).toBe(0.62);
      expect(getClimbableSurfaceHeight(12.5, 12.8, [])).toBe(0.48);
      expect(getClimbableSurfaceHeight(9.5, 12.5, [])).toBe(0.34);
    });
  });

  describe('resolveSolidCollisions & clampWalkTargetToWalkable', () => {
    it('leaves clear coordinates unchanged and clamps out-of-bounds values', () => {
      expect(resolveSolidCollisions(0, 0, [])).toEqual([0, 0]);
      const [maxX, minZ] = resolveSolidCollisions(999, -999, []);
      expect(maxX).toBe(ROOM_MAX_X);
      expect(minZ).toBe(ROOM_MIN_Z);
      const [minX, maxZ] = resolveSolidCollisions(-999, 999, []);
      expect(minX).toBe(ROOM_MIN_X);
      expect(maxZ).toBe(ROOM_MAX_Z);
    });

    it('sanitizes NaN coordinates and invalid radii defensively', () => {
      const [x, z] = resolveSolidCollisions(Number.NaN, Number.NaN, [], Number.NaN);
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(z)).toBe(true);
      expect(resolveSolidCollisions(0, 0, [], -2)).toEqual([0, 0]);
    });

    it('pushes overlapping circles outside obstacle edges and resolves strictly interior points', () => {
      const props: PropItem[] = [
        makeProp({ id: 'center-dino', type: 'dinosaur', position: [0, 0, 0] }),
      ];

      // Strictly inside the dino AABB -> pushed cleanly out
      const [insideX, insideZ] = resolveSolidCollisions(0, 0, props, CHAR_COLLISION_RADIUS);
      const outsideDist =
        Math.abs(insideX) >= 0.35 + CHAR_COLLISION_RADIUS ||
        Math.abs(insideZ) >= 0.38 + CHAR_COLLISION_RADIUS;
      expect(outsideDist).toBe(true);

      // Edge overlap (circle center outside maxX but within radius)
      const [edgeX] = resolveSolidCollisions(0.5, 0, props, CHAR_COLLISION_RADIUS);
      expect(edgeX).toBeGreaterThanOrEqual(0.35 + CHAR_COLLISION_RADIUS);

      // Push via top, bottom, and right faces of interior obstacles
      // Left face of kitchen island (minX = -5.58, maxX = -3.34, minZ = -5.6, maxZ = -1.8)
      const [leftX] = resolveSolidCollisions(-5.5, -3.5, [], CHAR_COLLISION_RADIUS);
      expect(leftX).toBeLessThan(-5.58);
      // Right face of kitchen island
      const [rightX] = resolveSolidCollisions(-3.4, -3.5, [], CHAR_COLLISION_RADIUS);
      expect(rightX).toBeGreaterThan(-3.34);
      // Top face of kitchen island
      const [, topZ] = resolveSolidCollisions(-4.5, -5.55, [], CHAR_COLLISION_RADIUS);
      expect(topZ).toBeLessThan(-5.6);
      // Bottom face of kitchen island
      const [, bottomZ] = resolveSolidCollisions(-4.5, -1.85, [], CHAR_COLLISION_RADIUS);
      expect(bottomZ).toBeGreaterThan(-1.8);
    });

    it('handles obstacles touching room boundaries without pushing out of bounds', () => {
      // Kitchen west wall starts at minX = -9.0 (past ROOM_MIN_X = -8.45), so dLeft is Infinity
      const [x, z] = resolveSolidCollisions(-8.4, -3.0, [], CHAR_COLLISION_RADIUS);
      expect(x).toBeGreaterThanOrEqual(ROOM_MIN_X);
      expect(x).toBeLessThanOrEqual(ROOM_MAX_X);
      expect(z).toBeGreaterThanOrEqual(ROOM_MIN_Z);
      expect(z).toBeLessThanOrEqual(ROOM_MAX_Z);
    });

    it('clamps walk targets to rounded walkable coordinates with y = 0', () => {
      const [x, y, z] = clampWalkTargetToWalkable([999, 5, -999], []);
      expect(y).toBe(0);
      expect(x).toBe(Number(ROOM_MAX_X.toFixed(2)));
      expect(z).toBe(Number(ROOM_MIN_Z.toFixed(2)));

      const [safeX, safeY, safeZ] = clampWalkTargetToWalkable([Number.NaN, 3, Number.NaN], []);
      expect(safeY).toBe(0);
      expect(safeX).toBe(0);
      expect(safeZ).toBe(0);
    });
  });
});

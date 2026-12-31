import { describe, expect, it, vi } from 'vitest';
import type { PropItem } from '../../types/room';

const mockGetSolidObstacles = vi.fn<(props: readonly PropItem[]) => unknown[]>();
const mockGetClimbableSurfaceHeight =
  vi.fn<(x: number, z: number, props: readonly PropItem[]) => number>();
const mockResolveSolidCollisions =
  vi.fn<(x: number, z: number, props: readonly PropItem[], r?: number) => [number, number]>();
const mockClampWalkTargetToWalkable =
  vi.fn<(pos: [number, number, number], props: readonly PropItem[]) => [number, number, number]>();
const mockBuildObstacleAwarePath =
  vi.fn<
    (sx: number, sz: number, tx: number, tz: number, props: readonly PropItem[]) => Array<[number, number]>
  >();

vi.mock('../physics/obstacles', () => ({
  CHAR_COLLISION_RADIUS: 0.32,
  getSolidObstacles: (props: readonly PropItem[]) => mockGetSolidObstacles(props),
  getClimbableSurfaceHeight: (x: number, z: number, props: readonly PropItem[]) =>
    mockGetClimbableSurfaceHeight(x, z, props),
  resolveSolidCollisions: (x: number, z: number, props: readonly PropItem[], r?: number) =>
    mockResolveSolidCollisions(x, z, props, r),
  clampWalkTargetToWalkable: (pos: [number, number, number], props: readonly PropItem[]) =>
    mockClampWalkTargetToWalkable(pos, props),
}));

vi.mock('../physics/pathfinding', () => ({
  buildObstacleAwarePath: (
    sx: number,
    sz: number,
    tx: number,
    tz: number,
    props: readonly PropItem[],
  ) => mockBuildObstacleAwarePath(sx, sz, tx, tz, props),
}));

import {
  CHAR_COLLISION_RADIUS,
  buildObstacleAwarePath,
  clampWalkTargetToWalkable,
  getClimbableSurfaceHeight,
  getSolidObstacles,
  resolveSolidCollisions,
} from '../roomPhysics';

describe('roomPhysics facade', () => {
  const sampleProps: PropItem[] = [
    { id: 'prop-1', type: 'dinosaur', position: [1, 0, 2], rotation: 0 },
  ];

  it('re-exports CHAR_COLLISION_RADIUS from physics/obstacles', () => {
    expect(CHAR_COLLISION_RADIUS).toBe(0.32);
  });

  it('delegates obstacle and collision functions to physics/obstacles', () => {
    mockGetSolidObstacles.mockReturnValue([{ id: 'box' }]);
    mockGetClimbableSurfaceHeight.mockReturnValue(0.49);
    mockResolveSolidCollisions.mockReturnValue([1.5, 2.5]);
    mockClampWalkTargetToWalkable.mockReturnValue([18, 0, -16]);

    expect(getSolidObstacles(sampleProps)).toEqual([{ id: 'box' }]);
    expect(mockGetSolidObstacles).toHaveBeenCalledWith(sampleProps);

    expect(getClimbableSurfaceHeight(1, 2, sampleProps)).toBe(0.49);
    expect(mockGetClimbableSurfaceHeight).toHaveBeenCalledWith(1, 2, sampleProps);

    expect(resolveSolidCollisions(1, 2, sampleProps, 0.5)).toEqual([1.5, 2.5]);
    expect(mockResolveSolidCollisions).toHaveBeenCalledWith(1, 2, sampleProps, 0.5);

    expect(clampWalkTargetToWalkable([999, 0, -999], sampleProps)).toEqual([18, 0, -16]);
    expect(mockClampWalkTargetToWalkable).toHaveBeenCalledWith([999, 0, -999], sampleProps);
  });

  it('delegates buildObstacleAwarePath to physics/pathfinding', () => {
    mockBuildObstacleAwarePath.mockReturnValue([
      [1, 1],
      [2, 2],
    ]);

    expect(buildObstacleAwarePath(0, 0, 2, 2, sampleProps)).toEqual([
      [1, 1],
      [2, 2],
    ]);
    expect(mockBuildObstacleAwarePath).toHaveBeenCalledWith(0, 0, 2, 2, sampleProps);
  });
});

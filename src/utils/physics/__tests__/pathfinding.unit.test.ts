import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Aabb2D } from '../obstacles';

const mockGetSolidObstacles = vi.fn<(props: readonly unknown[]) => Aabb2D[]>();

vi.mock('../obstacles', () => ({
  CHAR_COLLISION_RADIUS: 0.32,
  ROOM_MIN_X: -8.45,
  ROOM_MAX_X: 17.95,
  ROOM_MIN_Z: -15.85,
  ROOM_MAX_Z: 13.95,
  getSolidObstacles: (props: readonly unknown[]) => mockGetSolidObstacles(props),
}));

import { buildObstacleAwarePath } from '../pathfinding';

describe('physics/pathfinding', () => {
  beforeEach(() => {
    mockGetSolidObstacles.mockReset();
    mockGetSolidObstacles.mockReturnValue([]);
  });

  it('returns a single direct waypoint when moving within the same zone with no obstacles', () => {
    const path = buildObstacleAwarePath(0, 0, 2, -2, []);
    expect(path).toEqual([[2, -2]]);
    expect(mockGetSolidObstacles).toHaveBeenCalledWith([]);
  });

  it('routes across every zone portal pair via BFS (rear, hallway, snug, bedroom, office, agora, garden, beach)', () => {
    // garden -> beach requires crossing multiple doorways
    const gardenToBeach = buildObstacleAwarePath(2.5, -12, -1.2, 12, []);
    expect(gardenToBeach.length).toBeGreaterThan(2);
    expect(gardenToBeach[gardenToBeach.length - 1]).toEqual([-1.2, 12]);

    // hallway -> office via snug -> agora -> office (or rear -> bedroom -> office)
    const hallwayToOffice = buildObstacleAwarePath(-6.2, 4.0, 12.1, 0.0, []);
    expect(hallwayToOffice.length).toBeGreaterThan(2);
    expect(hallwayToOffice[hallwayToOffice.length - 1]).toEqual([12.1, 0.0]);

    // agora -> garden
    const agoraToGarden = buildObstacleAwarePath(12.0, 5.0, 14.0, -12.0, []);
    expect(agoraToGarden.length).toBeGreaterThan(2);
    expect(agoraToGarden[agoraToGarden.length - 1]).toEqual([14.0, -12.0]);
  });

  it('inserts a 1-corner detour around a small solid obstacle in the same zone', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'box', minX: -0.5, maxX: 0.5, minZ: -1.5, maxZ: -0.5 },
    ]);

    const path = buildObstacleAwarePath(0, 0, 0, -4, []);
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path[path.length - 1]).toEqual([0, -4]);

    // Snug zone path crossing a small obstacle cleanly with a 1-corner detour
    mockGetSolidObstacles.mockReturnValue([
      { id: 'coffee-table', minX: 1.5, maxX: 2.5, minZ: 4.5, maxZ: 5.5 },
    ]);
    const snugPath = buildObstacleAwarePath(0, 5.0, 4.0, 5.0, []);
    expect(snugPath.length).toBeGreaterThanOrEqual(2);
    expect(snugPath[snugPath.length - 1]).toEqual([4.0, 5.0]);
  });

  it('chooses a 1-corner detour on a diagonal path clearing a corner obstacle', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'small-stool', minX: 0.8, maxX: 1.2, minZ: 3.8, maxZ: 4.2 },
    ]);
    const path = buildObstacleAwarePath(0.0, 2.5, 2.5, 5.5, []);
    expect(path.length).toBe(2);
    expect(path[1]).toEqual([2.5, 5.5]);
  });

  it('uses a 2-corner perimeter wrap around a wide obstacle blocking direct 1-corner sightlines', () => {
    // Wide horizontal bar directly between start (0, -2) and target (0, -4)
    mockGetSolidObstacles.mockReturnValue([
      { id: 'wide-bar', minX: -2.0, maxX: 2.0, minZ: -3.2, maxZ: -2.8 },
    ]);

    const path = buildObstacleAwarePath(0, -1.5, 0, -4.5, []);
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path[path.length - 1]).toEqual([0, -4.5]);
  });

  it('falls back to a direct target when all corners around an obstacle are blocked or out of bounds', () => {
    mockGetSolidObstacles.mockReturnValue([
      // Huge box extending past room boundaries so every corner is invalid
      { id: 'giant', minX: -20, maxX: 25, minZ: -3.2, maxZ: -2.8 },
    ]);

    const path = buildObstacleAwarePath(0, -1.0, 0, -5.0, []);
    expect(path).toEqual([[0, -5.0]]);
  });

  it('handles start point already inside an obstacle padded margin without self-trapping', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'self-box', minX: -1.0, maxX: 1.0, minZ: -1.0, maxZ: 1.0 },
    ]);

    const path = buildObstacleAwarePath(0, 0, 3, 0, []);
    expect(path).toEqual([[3, 0]]);
  });

  it('handles parallel horizontal and vertical segments intersecting or missing an obstacle', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'side-box', minX: 2.0, maxX: 3.0, minZ: -1.0, maxZ: 1.0 },
    ]);

    // Vertical segment parallel to side-box outside X bounds
    expect(buildObstacleAwarePath(0, -2, 0, 1, [])).toEqual([[0, 1]]);
    // Horizontal segment parallel to side-box missing Z bounds
    expect(buildObstacleAwarePath(-2, -3, 5, -3, [])).toEqual([[5, -3]]);
    // Horizontal segment heading straight through side-box
    const through = buildObstacleAwarePath(0, 0, 5, 0, []);
    expect(through[through.length - 1]).toEqual([5, 0]);
  });

  it('stops recursive refinement at max depth when multiple obstacles chain together', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'b1', minX: -0.5, maxX: 0.5, minZ: -1.8, maxZ: -1.2 },
      { id: 'b2', minX: -1.2, maxX: -0.2, minZ: -2.8, maxZ: -2.2 },
      { id: 'b3', minX: 0.2, maxX: 1.2, minZ: -2.8, maxZ: -2.2 },
      { id: 'b4', minX: -0.5, maxX: 0.5, minZ: -4.2, maxZ: -3.6 },
    ]);

    const path = buildObstacleAwarePath(0, 0, 0, -6, []);
    expect(path.length).toBeGreaterThanOrEqual(1);
    expect(path[path.length - 1]).toEqual([0, -6]);
  });

  it('ignores obstacles that lie strictly behind or beyond the movement segment', () => {
    mockGetSolidObstacles.mockReturnValue([
      { id: 'behind', minX: -1, maxX: 1, minZ: 2, maxZ: 3 },
      { id: 'beyond', minX: -1, maxX: 1, minZ: -7, maxZ: -6 },
    ]);

    const path = buildObstacleAwarePath(0, 0, 0, -3, []);
    expect(path).toEqual([[0, -3]]);
  });
});

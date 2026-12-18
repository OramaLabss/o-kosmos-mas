import type { PropItem } from '../../types/room';
import {
  CHAR_COLLISION_RADIUS,
  ROOM_MAX_X,
  ROOM_MAX_Z,
  ROOM_MIN_X,
  ROOM_MIN_Z,
  getSolidObstacles,
  type Aabb2D,
} from './obstacles';

function isPointBlocked(x: number, z: number, obstacles: readonly Aabb2D[], pad: number): boolean {
  if (x < ROOM_MIN_X || x > ROOM_MAX_X || z < ROOM_MIN_Z || z > ROOM_MAX_Z) return true;
  for (const b of obstacles) {
    if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) {
      return true;
    }
  }
  return false;
}

/**
 * Liang-Barsky segment-vs-expanded-AABB intersection check.
 * Returns the earliest intersecting obstacle along segment `A -> B`, or `null` if clear.
 */
function findFirstBlockingObstacle(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  obstacles: readonly Aabb2D[],
  pad: number
): Aabb2D | null {
  const dx = bx - ax;
  const dz = bz - az;
  let bestT = Infinity;
  let bestBox: Aabb2D | null = null;

  for (const box of obstacles) {
    const minX = box.minX - pad;
    const maxX = box.maxX + pad;
    const minZ = box.minZ - pad;
    const maxZ = box.maxZ + pad;

    // Skip if start point is already slightly inside this padded margin to avoid self-trapping
    if (ax > minX + 0.02 && ax < maxX - 0.02 && az > minZ + 0.02 && az < maxZ - 0.02) {
      continue;
    }

    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dz, dz];
    const q = [ax - minX, maxX - ax, az - minZ, maxZ - az];
    let hit = true;

    for (let i = 0; i < 4; i++) {
      const pi = p[i]!;
      const qi = q[i]!;
      if (Math.abs(pi) < 1e-8) {
        if (qi < 0) {
          hit = false;
          break;
        }
      } else {
        const t = qi / pi;
        if (pi < 0) {
          if (t > t1) {
            hit = false;
            break;
          }
          if (t > t0) t0 = t;
        } else {
          if (t < t0) {
            hit = false;
            break;
          }
          if (t < t1) t1 = t;
        }
      }
    }

    if (hit && t0 < t1 && t0 < bestT) {
      bestT = t0;
      bestBox = box;
    }
  }

  return bestBox;
}

type HomeZone =
  | 'rear'
  | 'hallway'
  | 'snug'
  | 'bedroom'
  | 'office'
  | 'agora'
  | 'garden'
  | 'beach';

function getZone(x: number, z: number): HomeZone {
  if (z < -8.0) return 'garden';
  if (z > 8.0) return 'beach';
  if (x >= 9.0) {
    if (z < -2.5) return 'bedroom';
    if (z < 3.0) return 'office';
    return 'agora';
  }
  if (z < 1.8) return 'rear';
  if (x < -4.5) return 'hallway';
  return 'snug';
}

interface ZonePortalEdge {
  to: HomeZone;
  exitPt: [number, number];
  enterPt: [number, number];
}

const ZONE_PORTAL_GRAPH: Record<HomeZone, readonly ZonePortalEdge[]> = {
  rear: [
    { to: 'hallway', exitPt: [-6.2, 1.15], enterPt: [-6.2, 2.45] },
    { to: 'garden', exitPt: [2.5, -7.25], enterPt: [2.5, -8.75] },
    { to: 'bedroom', exitPt: [8.25, -4.5], enterPt: [9.75, -4.5] },
  ],
  hallway: [
    { to: 'rear', exitPt: [-6.2, 2.45], enterPt: [-6.2, 1.15] },
    { to: 'snug', exitPt: [-5.25, 4.2], enterPt: [-3.75, 4.2] },
  ],
  snug: [
    { to: 'hallway', exitPt: [-3.75, 4.2], enterPt: [-5.25, 4.2] },
    { to: 'agora', exitPt: [8.25, 6.2], enterPt: [9.75, 6.2] },
    { to: 'beach', exitPt: [-1.2, 7.25], enterPt: [-1.2, 8.75] },
  ],
  bedroom: [
    { to: 'rear', exitPt: [9.75, -4.5], enterPt: [8.25, -4.5] },
    { to: 'garden', exitPt: [14.0, -7.25], enterPt: [14.0, -8.75] },
    { to: 'office', exitPt: [12.1, -3.25], enterPt: [12.1, -1.75] },
  ],
  office: [
    { to: 'bedroom', exitPt: [12.1, -1.75], enterPt: [12.1, -3.25] },
    { to: 'agora', exitPt: [12.1, 2.25], enterPt: [12.1, 3.75] },
  ],
  agora: [
    { to: 'office', exitPt: [12.1, 3.75], enterPt: [12.1, 2.25] },
    { to: 'snug', exitPt: [9.75, 6.2], enterPt: [8.25, 6.2] },
    { to: 'beach', exitPt: [14.0, 7.25], enterPt: [14.0, 8.75] },
  ],
  garden: [
    { to: 'rear', exitPt: [2.5, -8.75], enterPt: [2.5, -7.25] },
    { to: 'bedroom', exitPt: [14.0, -8.75], enterPt: [14.0, -7.25] },
  ],
  beach: [
    { to: 'snug', exitPt: [-1.2, 8.75], enterPt: [-1.2, 7.25] },
    { to: 'agora', exitPt: [14.0, 8.75], enterPt: [14.0, 7.25] },
  ],
};

function buildDoorwayMacroWaypoints(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number
): Array<[number, number]> {
  const from = getZone(startX, startZ);
  const to = getZone(targetX, targetZ);

  if (from === to) return [[targetX, targetZ]];

  const visited = new Set<HomeZone>([from]);
  const parent = new Map<HomeZone, { prev: HomeZone; edge: ZonePortalEdge }>();
  const queue: HomeZone[] = [from];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === to) break;

    for (const edge of ZONE_PORTAL_GRAPH[current]) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      parent.set(edge.to, { prev: current, edge });
      queue.push(edge.to);
    }
  }

  if (!parent.has(to)) {
    return [[targetX, targetZ]];
  }

  const edges: ZonePortalEdge[] = [];
  let cursor: HomeZone = to;
  while (cursor !== from) {
    const step = parent.get(cursor);
    if (!step) break;
    edges.unshift(step.edge);
    cursor = step.prev;
  }

  const waypoints: Array<[number, number]> = [];
  for (const edge of edges) {
    waypoints.push(edge.exitPt, edge.enterPt);
  }
  waypoints.push([targetX, targetZ]);
  return waypoints;
}

/**
 * Inserts smooth 1-corner or 2-corner detour waypoints around solid non-climbable furniture
 * (such as the Kitchen Island, Christmas Trees, TVs, Sideboard, Dinosaur, Beanbag, Toy Chest)
 * while allowing paths to pass straight over climbable Sofas and Tables!
 */
function refineSegmentAroundObstacles(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  obstacles: readonly Aabb2D[],
  depth = 0
): Array<[number, number]> {
  if (depth >= 3) return [[bx, bz]];

  const pad = CHAR_COLLISION_RADIUS + 0.03;
  const blocker = findFirstBlockingObstacle(ax, az, bx, bz, obstacles, pad);
  if (!blocker) return [[bx, bz]];

  const cornerPad = CHAR_COLLISION_RADIUS + 0.16;
  const corners: Array<[number, number]> = [
    [blocker.minX - cornerPad, blocker.minZ - cornerPad], // 0: NW
    [blocker.maxX + cornerPad, blocker.minZ - cornerPad], // 1: NE
    [blocker.maxX + cornerPad, blocker.maxZ + cornerPad], // 2: SE
    [blocker.minX - cornerPad, blocker.maxZ + cornerPad], // 3: SW
  ];

  const singleBox = [blocker];
  const validCorner = (c: [number, number]) =>
    !isPointBlocked(c[0], c[1], obstacles, pad * 0.85) &&
    Math.hypot(c[0] - ax, c[1] - az) > 0.12 &&
    Math.hypot(c[0] - bx, c[1] - bz) > 0.12;

  let bestSeq: Array<[number, number]> | null = null;
  let bestCost = Infinity;

  // Test 1-corner detours that clear `blocker` on both legs
  for (const c of corners) {
    if (!validCorner(c)) continue;
    const clear1 = !findFirstBlockingObstacle(ax, az, c[0], c[1], singleBox, pad * 0.9);
    const clear2 = !findFirstBlockingObstacle(c[0], c[1], bx, bz, singleBox, pad * 0.9);
    if (clear1 && clear2) {
      const cost = Math.hypot(c[0] - ax, c[1] - az) + Math.hypot(bx - c[0], bz - c[1]);
      if (cost < bestCost) {
        bestCost = cost;
        bestSeq = [c];
      }
    }
  }

  // Test 2-corner perimeter wraps around `blocker` (for wide obstacles like the Kitchen Island)
  if (!bestSeq) {
    const adjacentPairs: Array<[number, number]> = [
      [0, 1],
      [1, 0],
      [1, 2],
      [2, 1],
      [2, 3],
      [3, 2],
      [3, 0],
      [0, 3],
    ];
    for (const [i, j] of adjacentPairs) {
      const c1 = corners[i]!;
      const c2 = corners[j]!;
      if (!validCorner(c1) || !validCorner(c2)) continue;
      const clear1 = !findFirstBlockingObstacle(ax, az, c1[0], c1[1], singleBox, pad * 0.9);
      const clear2 = !findFirstBlockingObstacle(c2[0], c2[1], bx, bz, singleBox, pad * 0.9);
      if (clear1 && clear2) {
        const cost =
          Math.hypot(c1[0] - ax, c1[1] - az) +
          Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) +
          Math.hypot(bx - c2[0], bz - c2[1]);
        if (cost < bestCost) {
          bestCost = cost;
          bestSeq = [c1, c2];
        }
      }
    }
  }

  if (!bestSeq) {
    return [[bx, bz]];
  }

  const waypoints = [...bestSeq, [bx, bz] as [number, number]];
  const result: Array<[number, number]> = [];
  let curX = ax;
  let curZ = az;

  for (const [wx, wz] of waypoints) {
    const sub = refineSegmentAroundObstacles(curX, curZ, wx, wz, obstacles, depth + 1);
    result.push(...sub);
    curX = wx;
    curZ = wz;
  }

  return result;
}

export function buildObstacleAwarePath(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
  props: readonly PropItem[]
): Array<[number, number]> {
  const macro = buildDoorwayMacroWaypoints(startX, startZ, targetX, targetZ);
  const obstacles = getSolidObstacles(props);

  const fullPath: Array<[number, number]> = [];
  let curX = startX;
  let curZ = startZ;

  for (const [wx, wz] of macro) {
    const refined = refineSegmentAroundObstacles(curX, curZ, wx, wz, obstacles, 0);
    fullPath.push(...refined);
    curX = wx;
    curZ = wz;
  }

  return fullPath;
}


import type { PropItem } from '../types/room.ts';

export interface Aabb2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CHAR_COLLISION_RADIUS = 0.32;

const ROOM_MIN_X = -8.45;
const ROOM_MAX_X = 8.45;
const ROOM_MIN_Z = -7.45;
const ROOM_MAX_Z = 7.45;

/**
 * Static non-climbable solid obstacles across the 18x16 home:
 * - Interior partition walls (with doorway openings preserved)
 * - Entire Kitchen (tall fridge/ovens/hob wall, under-window sink counter, center island + barstools)
 * - Both Christmas Trees (Playroom tree & Front Bay Window tree + bay sill)
 * - Both TVs & media units (Playroom TV/media wall + cubby bookcase, Snug Wall TV + under-TV stand)
 * - Staircase, WC nook, shoe bench, mini piano desk, and Snug sideboard + floor lamp
 */
const STATIC_SOLID_OBSTACLES: readonly Aabb2D[] = [
  // Interior Partition 1 (z = 1.8, open doorway at x in [-7.0, -5.4])
  { id: 'part-z18-left', minX: -9.0, maxX: -7.0, minZ: 1.68, maxZ: 1.92 },
  { id: 'part-z18-right', minX: -5.4, maxX: 9.0, minZ: 1.68, maxZ: 1.92 },
  { id: 'hallway-open-door', minX: -5.6, maxX: -5.28, minZ: 0.78, maxZ: 1.72 },

  // Interior Partition 2 (x = -4.5, open doorway at z in [3.4, 5.0])
  { id: 'part-xm45-rear', minX: -4.62, maxX: -4.38, minZ: 1.8, maxZ: 3.4 },
  { id: 'part-xm45-front', minX: -4.62, maxX: -4.38, minZ: 5.0, maxZ: 8.0 },

  // Kitchen (STRICTLY NON-CLIMBABLE)
  { id: 'kitchen-west-wall', minX: -9.0, maxX: -7.86, minZ: -8.0, maxZ: 1.38 },
  { id: 'kitchen-north-sink', minX: -9.0, maxX: -4.35, minZ: -8.0, maxZ: -6.9 },
  { id: 'kitchen-island', minX: -5.58, maxX: -3.34, minZ: -5.6, maxZ: -1.8 },

  // Playroom non-climbable fixtures (Cubby Bookcase, TV & Media Wall, Christmas Tree, Mini Piano)
  { id: 'playroom-cubby', minX: 7.92, maxX: 9.0, minZ: -3.76, maxZ: -2.62 },
  { id: 'playroom-tv-wall', minX: 7.9, maxX: 9.0, minZ: -2.6, maxZ: -0.3 },
  { id: 'playroom-tree', minX: 7.46, maxX: 8.64, minZ: -0.24, maxZ: 0.94 },
  { id: 'playroom-piano', minX: 6.7, maxX: 7.7, minZ: 0.64, maxZ: 1.58 },

  // Hallway Staircase, WC, and Shoe Bench
  { id: 'hallway-stairs', minX: -9.0, maxX: -7.78, minZ: 1.98, maxZ: 5.08 },
  { id: 'hallway-wc', minX: -9.0, maxX: -7.26, minZ: 5.46, maxZ: 7.04 },
  { id: 'hallway-shoe-bench', minX: -7.54, maxX: -6.66, minZ: 7.1, maxZ: 7.62 },

  // Front Snug non-climbable fixtures (Wall TV + Stand, Sideboard + Lamp, Bay Window Tree & Sill)
  { id: 'snug-tv-unit', minX: -4.5, maxX: -3.64, minZ: 5.5, maxZ: 7.2 },
  { id: 'snug-sideboard', minX: 7.56, maxX: 9.0, minZ: 3.28, maxZ: 5.32 },
  { id: 'snug-floor-lamp', minX: 7.7, maxX: 8.2, minZ: 2.7, maxZ: 3.2 },
  { id: 'snug-bay-tree', minX: 1.9, maxX: 3.1, minZ: 6.8, maxZ: 8.0 },
  { id: 'snug-bay-sill', minX: 0.76, maxX: 4.24, minZ: 7.55, maxZ: 8.1 },
];

/**
 * Converts dynamic non-climbable floor props (`dinosaur`, `beanbag`, `plant`, `toy_chest`)
 * into solid 2D AABBs so the character cannot walk through them.
 * (`sofa` is climbable; `disco_ball` hangs from the ceiling at y = 3.45.)
 */
export function getSolidObstacles(props: readonly PropItem[]): Aabb2D[] {
  const obstacles: Aabb2D[] = [...STATIC_SOLID_OBSTACLES];

  for (const item of props) {
    if (item.type === 'sofa' || item.type === 'disco_ball') continue;
    const [px, py, pz] = item.position;
    if (py > 1.5) continue;

    if (item.type === 'dinosaur') {
      obstacles.push({
        id: item.id,
        minX: px - 0.35,
        maxX: px + 0.35,
        minZ: pz - 0.38,
        maxZ: pz + 0.38,
      });
    } else if (item.type === 'beanbag') {
      obstacles.push({
        id: item.id,
        minX: px - 0.52,
        maxX: px + 0.52,
        minZ: pz - 0.52,
        maxZ: pz + 0.52,
      });
    } else if (item.type === 'plant') {
      obstacles.push({
        id: item.id,
        minX: px - 0.3,
        maxX: px + 0.3,
        minZ: pz - 0.3,
        maxZ: pz + 0.3,
      });
    } else if (item.type === 'toy_chest') {
      const rotated90 = Math.abs(Math.sin(item.rotation)) > 0.7;
      const halfX = rotated90 ? 0.32 : 0.5;
      const halfZ = rotated90 ? 0.5 : 0.32;
      obstacles.push({
        id: item.id,
        minX: px - halfX,
        maxX: px + halfX,
        minZ: pz - halfZ,
        maxZ: pz + halfZ,
      });
    }
  }

  return obstacles;
}

/**
 * Returns the surface elevation `y` (>= 0) at world `(x, z)` for CLIMBABLE furniture:
 * - Family Dining Table (`y = 0.79`) & Dining Chairs (`y = 0.49`)
 * - Front Snug Dark Coffee Table (`y = 0.39`)
 * - Front Snug Beige L-Shaped Chaise Sofa (`y = 0.44` cushions, `y = 0.69` armrests, `y = 0.88` backrest)
 * - Dynamic `sofa` Prop(s) (`y = 0.49` cushions, `y = 0.70` armrests, `y = 0.93` backrest)
 */
export function getClimbableSurfaceHeight(
  x: number,
  z: number,
  props: readonly PropItem[]
): number {
  let maxY = 0;

  // 1. Family Dining Table ([0.7, 0, -5.1]) & 6 Dining Chairs
  if (x >= -0.12 && x <= 1.52 && z >= -6.56 && z <= -3.64) {
    maxY = Math.max(maxY, 0.79);
  } else if (
    ((x >= -0.5 && x < -0.12) || (x > 1.52 && x <= 1.9)) &&
    z >= -6.32 &&
    z <= -3.88
  ) {
    maxY = Math.max(maxY, 0.49);
  }

  // 2. Front Snug Dark Coffee Table ([2.55, 0, 4.15])
  if (x >= 1.96 && x <= 3.14 && z >= 3.8 && z <= 4.5) {
    maxY = Math.max(maxY, 0.39);
  }

  // 3. Front Snug Beige L-Shaped Chaise Sofa ([2.6, 0, 2.65])
  if (x >= 1.02 && x <= 4.18 && z >= 2.16 && z <= 2.42) {
    maxY = Math.max(maxY, 0.88);
  } else if (x >= 1.02 && x < 1.22 && z > 2.42 && z <= 3.86) {
    maxY = Math.max(maxY, 0.69);
  } else if (x > 3.98 && x <= 4.18 && z > 2.42 && z <= 3.14) {
    maxY = Math.max(maxY, 0.69);
  } else if (x >= 1.22 && x <= 3.98 && z > 2.42 && z <= 3.14) {
    maxY = Math.max(maxY, 0.44);
  } else if (x >= 1.22 && x <= 2.26 && z > 3.14 && z <= 3.86) {
    maxY = Math.max(maxY, 0.44);
  }

  // 4. Dynamic `sofa` Prop(s) from PropCatalog
  for (const item of props) {
    if (item.type !== 'sofa') continue;
    const dx = x - item.position[0];
    const dz = z - item.position[2];
    const cos = Math.cos(-item.rotation);
    const sin = Math.sin(-item.rotation);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    if (Math.abs(lx) <= 1.0 && lz >= -0.44 && lz <= 0.44) {
      if (lz < -0.19) {
        maxY = Math.max(maxY, 0.93);
      } else if (Math.abs(lx) > 0.77) {
        maxY = Math.max(maxY, 0.7);
      } else {
        maxY = Math.max(maxY, 0.49);
      }
    }
  }

  return maxY;
}

/**
 * Pushes a circle `(x, z, radius)` out of all solid non-climbable obstacles and room boundaries.
 */
export function resolveSolidCollisions(
  rawX: number,
  rawZ: number,
  props: readonly PropItem[],
  radius = CHAR_COLLISION_RADIUS
): [number, number] {
  let x = Math.max(ROOM_MIN_X, Math.min(ROOM_MAX_X, rawX));
  let z = Math.max(ROOM_MIN_Z, Math.min(ROOM_MAX_Z, rawZ));
  const obstacles = getSolidObstacles(props);

  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const box of obstacles) {
      const closestX = Math.max(box.minX, Math.min(box.maxX, x));
      const closestZ = Math.max(box.minZ, Math.min(box.maxZ, z));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        moved = true;
        if (distSq > 1e-6) {
          // Circle overlaps outside edge/corner of AABB
          const dist = Math.sqrt(distSq);
          const push = radius - dist + 0.005;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Point is strictly inside AABB — push out via nearest IN-BOUNDS room face
          const dLeft =
            box.minX - radius - 0.01 >= ROOM_MIN_X ? Math.abs(x - box.minX) : Infinity;
          const dRight =
            box.maxX + radius + 0.01 <= ROOM_MAX_X ? Math.abs(box.maxX - x) : Infinity;
          const dTop =
            box.minZ - radius - 0.01 >= ROOM_MIN_Z ? Math.abs(z - box.minZ) : Infinity;
          const dBottom =
            box.maxZ + radius + 0.01 <= ROOM_MAX_Z ? Math.abs(box.maxZ - z) : Infinity;
          const minEdge = Math.min(dLeft, dRight, dTop, dBottom);

          if (minEdge === dLeft) x = box.minX - radius - 0.01;
          else if (minEdge === dRight) x = box.maxX + radius + 0.01;
          else if (minEdge === dTop) z = box.minZ - radius - 0.01;
          else if (Number.isFinite(dBottom)) z = box.maxZ + radius + 0.01;
        }

        x = Math.max(ROOM_MIN_X, Math.min(ROOM_MAX_X, x));
        z = Math.max(ROOM_MIN_Z, Math.min(ROOM_MAX_Z, z));
      }
    }
    if (!moved) break;
  }

  return [x, z];
}

/**
 * Clamps a requested floor/furniture click target `[x, y, z]` to a valid walkable or climbable coordinate.
 */
export function clampWalkTargetToWalkable(
  pos: [number, number, number],
  props: readonly PropItem[]
): [number, number, number] {
  const [safeX, safeZ] = resolveSolidCollisions(pos[0], pos[2], props, CHAR_COLLISION_RADIUS + 0.02);
  return [Number(safeX.toFixed(2)), 0, Number(safeZ.toFixed(2))];
}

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

type HomeZone = 'rear' | 'hallway' | 'snug';

function getZone(x: number, z: number): HomeZone {
  if (z < 1.8) return 'rear';
  if (x < -4.5) return 'hallway';
  return 'snug';
}

function buildDoorwayMacroWaypoints(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number
): Array<[number, number]> {
  const from = getZone(startX, startZ);
  const to = getZone(targetX, targetZ);

  if (from === to) return [[targetX, targetZ]];
  if (from === 'rear' && to === 'hallway') {
    return [
      [-6.2, 1.15],
      [-6.2, 2.45],
      [targetX, targetZ],
    ];
  }
  if (from === 'hallway' && to === 'rear') {
    return [
      [-6.2, 2.45],
      [-6.2, 1.15],
      [targetX, targetZ],
    ];
  }
  if (from === 'rear' && to === 'snug') {
    return [
      [-6.2, 1.15],
      [-6.05, 4.2],
      [-3.7, 4.2],
      [targetX, targetZ],
    ];
  }
  if (from === 'snug' && to === 'rear') {
    return [
      [-3.7, 4.2],
      [-6.05, 4.2],
      [-6.2, 1.15],
      [targetX, targetZ],
    ];
  }
  if (from === 'hallway' && to === 'snug') {
    return [
      [-5.35, 4.2],
      [-3.7, 4.2],
      [targetX, targetZ],
    ];
  }
  return [
    [-3.7, 4.2],
    [-5.35, 4.2],
    [targetX, targetZ],
  ];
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

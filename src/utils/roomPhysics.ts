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
const ROOM_MAX_X = 17.95;
const ROOM_MIN_Z = -15.85;
const ROOM_MAX_Z = 13.95;

/**
 * Static non-climbable solid obstacles across the 36x33 Aegean Village Estate:
 * - Core 18x16 home partition walls & fixtures (preserved identically)
 * - North, East Core, East Wing dividers, and South walls with open doorway portals
 * - East Wing rooms (Bedroom, Study/Office, Agora Food & Colours) non-climbable fixtures
 * - North Olive & Pet Garden and South Aegean Beach non-climbable fixtures
 */
const STATIC_SOLID_OBSTACLES: readonly Aabb2D[] = [
  // Interior Partition 1 (z = 1.8, open doorway at x in [-7.0, -5.4])
  { id: 'part-z18-left', minX: -9.0, maxX: -7.0, minZ: 1.68, maxZ: 1.92 },
  { id: 'part-z18-right', minX: -5.4, maxX: 9.0, minZ: 1.68, maxZ: 1.92 },
  { id: 'hallway-open-door', minX: -5.6, maxX: -5.28, minZ: 0.78, maxZ: 1.72 },

  // Interior Partition 2 (x = -4.5, open doorway at z in [3.4, 5.0])
  { id: 'part-xm45-rear', minX: -4.62, maxX: -4.38, minZ: 1.8, maxZ: 3.4 },
  { id: 'part-xm45-front', minX: -4.62, maxX: -4.38, minZ: 5.0, maxZ: 8.0 },

  // North Wall (z = -8.0) separating Core Home & Bedroom from North Garden
  // Open doorways at x in [1.2, 3.8] (Core Home <-> Garden) & x in [13.0, 15.0] (Bedroom <-> Garden)
  { id: 'wall-north-west', minX: -9.0, maxX: 1.2, minZ: -8.12, maxZ: -7.88 },
  { id: 'wall-north-mid', minX: 3.8, maxX: 13.0, minZ: -8.12, maxZ: -7.88 },
  { id: 'wall-north-east', minX: 15.0, maxX: 18.6, minZ: -8.12, maxZ: -7.88 },

  // East Core Wall (x = 9.0) separating Core Home from East Wing
  // Open doorways at z in [-5.4, -3.6] (Playroom <-> Bedroom) & z in [5.4, 7.0] (Snug <-> Agora Room)
  { id: 'wall-east-core-north', minX: 8.88, maxX: 9.12, minZ: -8.0, maxZ: -5.4 },
  { id: 'wall-east-core-mid', minX: 8.88, maxX: 9.12, minZ: -3.6, maxZ: 5.4 },
  { id: 'wall-east-core-south', minX: 8.88, maxX: 9.12, minZ: 7.0, maxZ: 8.0 },

  // East Wing Interior Dividers
  // z = -2.5 (Bedroom <-> Office), open doorway at x in [11.2, 13.0]
  { id: 'wall-east-bed-office-left', minX: 9.0, maxX: 11.2, minZ: -2.62, maxZ: -2.38 },
  { id: 'wall-east-bed-office-right', minX: 13.0, maxX: 18.6, minZ: -2.62, maxZ: -2.38 },
  // z = 3.0 (Office <-> Agora Room), open doorway at x in [11.2, 13.0]
  { id: 'wall-east-office-agora-left', minX: 9.0, maxX: 11.2, minZ: 2.88, maxZ: 3.12 },
  { id: 'wall-east-office-agora-right', minX: 13.0, maxX: 18.6, minZ: 2.88, maxZ: 3.12 },

  // South Wall (z = 8.0) separating Core Home & Agora Room from South Beach
  // Open doorways at x in [-2.6, 0.2] (Snug <-> Beach) & x in [13.0, 15.0] (Agora Room <-> Beach)
  { id: 'wall-south-west', minX: -9.0, maxX: -2.6, minZ: 7.88, maxZ: 8.12 },
  { id: 'wall-south-mid', minX: 0.2, maxX: 13.0, minZ: 7.88, maxZ: 8.12 },
  { id: 'wall-south-east', minX: 15.0, maxX: 18.6, minZ: 7.88, maxZ: 8.12 },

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

  // Bedroom (East Wing North, x in [9, 18.5], z in [-8, -2.5])
  { id: 'bedroom-wardrobe', minX: 9.35, maxX: 10.65, minZ: -7.75, maxZ: -6.35 },
  { id: 'bedroom-bookshelf', minX: 10.85, maxX: 12.55, minZ: -7.8, maxZ: -7.05 },

  // Study / Home Office (East Wing Mid, x in [9, 18.5], z in [-2.5, 3.0])
  { id: 'office-desk', minX: 16.25, maxX: 17.65, minZ: -0.9, maxZ: 1.3 },
  { id: 'office-bookcase', minX: 14.15, maxX: 16.05, minZ: -2.3, maxZ: -1.5 },

  // Agora Food & Colours Room (East Wing South, x in [9, 18.5], z in [3.0, 8.0])
  { id: 'agora-market-stall', minX: 14.75, maxX: 17.45, minZ: 3.4, maxZ: 4.7 },
  { id: 'agora-easel', minX: 9.6, maxX: 10.6, minZ: 3.5, maxZ: 4.5 },

  // North Olive & Pet Garden (x in [-9, 18.5], z in [-16.5, -8.0])
  { id: 'garden-olive-trunk', minX: 9.85, maxX: 11.15, minZ: -13.85, maxZ: -12.55 },
  { id: 'garden-fountain', minX: 1.55, maxX: 3.45, minZ: -13.75, maxZ: -11.85 },
  { id: 'garden-flowerbed-west', minX: -6.2, maxX: -4.2, minZ: -11.9, maxZ: -10.5 },
  { id: 'garden-flowerbed-east', minX: 5.5, maxX: 7.5, minZ: -11.6, maxZ: -10.2 },
  { id: 'garden-kennel', minX: -7.55, maxX: -6.05, minZ: -14.85, maxZ: -13.55 },

  // South Aegean Sandy Beach & Cove (x in [-9, 18.5], z in [8.0, 16.0])
  { id: 'beach-umbrella-pole', minX: 2.95, maxX: 3.45, minZ: 10.35, maxZ: 10.85 },
  { id: 'beach-sandcastle', minX: -2.25, maxX: -0.75, minZ: 11.55, maxZ: 13.05 },
  { id: 'beach-coastal-tree', minX: -7.7, maxX: -6.7, minZ: 9.7, maxZ: 10.7 },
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

  // 5. Bedroom (Aegean Bed mattress y=0.56 / headboard y=0.85, Bedside Stool y=0.42)
  if (x >= 17.35 && x <= 17.68 && z >= -6.55 && z <= -4.65) {
    maxY = Math.max(maxY, 0.85);
  } else if (x >= 15.4 && x < 17.35 && z >= -6.5 && z <= -4.7) {
    maxY = Math.max(maxY, 0.56);
  }
  if (x >= 16.18 && x <= 16.82 && z >= -4.35 && z <= -3.75) {
    maxY = Math.max(maxY, 0.42);
  }

  // 6. Study / Home Office (Desk Chair y=0.48, Reading Bench y=0.44)
  if (x >= 15.2 && x <= 15.9 && z >= -0.15 && z <= 0.55) {
    maxY = Math.max(maxY, 0.48);
  }
  if (x >= 9.5 && x <= 10.35 && z >= -0.6 && z <= 1.2) {
    maxY = Math.max(maxY, 0.44);
  }

  // 7. Agora Food & Colours Room (Market Bench y=0.45, Colour Stepping Cubes y=0.35 & 0.58)
  if (x >= 16.6 && x <= 17.4 && z >= 5.5 && z <= 7.1) {
    maxY = Math.max(maxY, 0.45);
  }
  if (x >= 11.05 && x <= 11.75 && z >= 4.85 && z <= 5.55) {
    maxY = Math.max(maxY, 0.35); // Red cube
  }
  if (x >= 11.9 && x <= 12.6 && z >= 4.85 && z <= 5.55) {
    maxY = Math.max(maxY, 0.58); // Blue cube
  }
  if (x >= 11.05 && x <= 11.75 && z >= 5.85 && z <= 6.55) {
    maxY = Math.max(maxY, 0.35); // Yellow cube
  }
  if (x >= 11.9 && x <= 12.6 && z >= 5.85 && z <= 6.55) {
    maxY = Math.max(maxY, 0.58); // Green cube
  }

  // 8. North Olive & Pet Garden (Stone Bench y=0.46, Picnic Table y=0.76 / Benches y=0.44, Tree Stumps y=0.30 & 0.48)
  if (x >= -2.1 && x <= -0.3 && z >= -13.0 && z <= -12.2) {
    maxY = Math.max(maxY, 0.46);
  }
  if (x >= 14.3 && x <= 16.1 && z >= -12.9 && z <= -11.9) {
    maxY = Math.max(maxY, 0.76);
  } else if (
    x >= 14.3 &&
    x <= 16.1 &&
    ((z >= -13.45 && z <= -13.0) || (z >= -11.8 && z <= -11.35))
  ) {
    maxY = Math.max(maxY, 0.44);
  }
  if (Math.hypot(x - 8.2, z + 13.4) <= 0.44 || Math.hypot(x - 7.3, z + 14.2) <= 0.44) {
    maxY = Math.max(maxY, 0.3);
  }
  if (Math.hypot(x - 9.05, z + 14.2) <= 0.44) {
    maxY = Math.max(maxY, 0.48);
  }

  // 9. South Aegean Sandy Beach (Sun Lounger y=0.40, Beach Rocks y=0.38 & 0.62, Boat y=0.48, Pier y=0.34)
  if (x >= 3.85 && x <= 4.85 && z >= 9.85 && z <= 11.75) {
    maxY = Math.max(maxY, 0.4);
  }
  if (Math.hypot(x + 5.5, z - 12.2) <= 0.65) {
    maxY = Math.max(maxY, 0.38);
  }
  if (Math.hypot(x + 4.4, z - 12.5) <= 0.6) {
    maxY = Math.max(maxY, 0.62);
  }
  if (x >= 11.2 && x <= 13.8 && z >= 12.15 && z <= 13.45) {
    maxY = Math.max(maxY, 0.48);
  }
  if (x >= 8.6 && x <= 10.4 && z >= 11.0 && z <= 14.0) {
    maxY = Math.max(maxY, 0.34);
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

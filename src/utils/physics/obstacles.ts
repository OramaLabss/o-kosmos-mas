import type { PropItem } from '../../types/room.ts';

export interface Aabb2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CHAR_COLLISION_RADIUS = 0.32;

export const ROOM_MIN_X = -8.45;
export const ROOM_MAX_X = 17.95;
export const ROOM_MIN_Z = -15.85;
export const ROOM_MAX_Z = 13.95;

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
  const safeRawX = Number.isNaN(rawX) ? 0 : rawX;
  const safeRawZ = Number.isNaN(rawZ) ? 0 : rawZ;
  const safeRadius = Number.isFinite(radius) && radius >= 0 ? radius : CHAR_COLLISION_RADIUS;
  let x = Math.max(ROOM_MIN_X, Math.min(ROOM_MAX_X, safeRawX));
  let z = Math.max(ROOM_MIN_Z, Math.min(ROOM_MAX_Z, safeRawZ));
  const obstacles = getSolidObstacles(props);

  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const box of obstacles) {
      const closestX = Math.max(box.minX, Math.min(box.maxX, x));
      const closestZ = Math.max(box.minZ, Math.min(box.maxZ, z));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < safeRadius * safeRadius) {
        moved = true;
        if (distSq > 1e-6) {
          // Circle overlaps outside edge/corner of AABB
          const dist = Math.sqrt(distSq);
          const push = safeRadius - dist + 0.005;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Point is strictly inside AABB — push out via nearest IN-BOUNDS room face
          const dLeft =
            box.minX - safeRadius - 0.01 >= ROOM_MIN_X ? Math.abs(x - box.minX) : Infinity;
          const dRight =
            box.maxX + safeRadius + 0.01 <= ROOM_MAX_X ? Math.abs(box.maxX - x) : Infinity;
          const dTop =
            box.minZ - safeRadius - 0.01 >= ROOM_MIN_Z ? Math.abs(z - box.minZ) : Infinity;
          const dBottom =
            box.maxZ + safeRadius + 0.01 <= ROOM_MAX_Z ? Math.abs(box.maxZ - z) : Infinity;
          const minEdge = Math.min(dLeft, dRight, dTop, dBottom);

          if (minEdge === dLeft) x = box.minX - safeRadius - 0.01;
          else if (minEdge === dRight) x = box.maxX + safeRadius + 0.01;
          else if (minEdge === dTop) z = box.minZ - safeRadius - 0.01;
          else if (Number.isFinite(dBottom)) z = box.maxZ + safeRadius + 0.01;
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

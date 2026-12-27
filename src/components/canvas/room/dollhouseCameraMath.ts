export const DEFAULT_AZIMUTH = Math.PI / 4; // 45° diagonal isometric
export const MIN_AZIMUTH = 0.12; // ~7° (safe front-facing cutaway limit — never behind z=-8 wall)
export const MAX_AZIMUTH = 1.45; // ~83° (safe kitchen-facing cutaway limit — never behind x=-9 wall)

export const DEFAULT_ELEVATION = 0.6; // ~34.4° dollhouse tilt
export const MIN_ELEVATION = 0.28; // ~16° low-angle dollhouse peek
export const MAX_ELEVATION = 1.28; // ~73° top-down bird's-eye floorplan view

export const DEFAULT_RADIUS = 26.5;
/** Allow ~30% zoom in and ~30% zoom out around DEFAULT_RADIUS (not unlimited) */
export const ZOOM_RANGE_FRACTION = 0.3;
export const MIN_RADIUS = Number((DEFAULT_RADIUS * (1 - ZOOM_RANGE_FRACTION)).toFixed(2)); // 18.55
export const MAX_RADIUS = Number((DEFAULT_RADIUS * (1 + ZOOM_RANGE_FRACTION)).toFixed(2)); // 34.45

export const MULTI_TOUCH_TAP_COOLDOWN_MS = 260;

export interface SphericalCameraState {
  azimuth: number;
  elevation: number;
  radius: number;
}

export interface TwoFingerTouchSnapshot {
  midX: number;
  midY: number;
  distance: number;
  angle: number;
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createDefaultSphericalState(): SphericalCameraState {
  return {
    azimuth: DEFAULT_AZIMUTH,
    elevation: DEFAULT_ELEVATION,
    radius: DEFAULT_RADIUS,
  };
}

/**
 * Normalizes an angular delta in radians to [-PI, PI] to avoid sudden jumps
 * when two fingers cross the +/-PI branch cut.
 */
export function normalizeAngleDelta(deltaRad: number): number {
  if (!Number.isFinite(deltaRad)) return 0;
  let d = deltaRad;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function computeTwoFingerSnapshot(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): TwoFingerTouchSnapshot {
  const dx = x1 - x0;
  const dy = y1 - y0;
  return {
    midX: (x0 + x1) / 2,
    midY: (y0 + y1) / 2,
    distance: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
  };
}

/**
 * Applies a two-finger touch move delta (drag + twist + pinch) to the spherical camera state,
 * clamped to the safe cutaway quadrant and ±30% zoom bounds.
 */
export function applyTwoFingerGestureDelta(
  current: SphericalCameraState,
  prev: TwoFingerTouchSnapshot,
  next: TwoFingerTouchSnapshot,
): SphericalCameraState {
  const dx = next.midX - prev.midX;
  const dy = next.midY - prev.midY;
  const dDist = next.distance - prev.distance;
  const dAngle = normalizeAngleDelta(next.angle - prev.angle);

  // Two-finger horizontal drag or twist rotates azimuth; vertical drag tilts elevation.
  const azimuthDelta = -dx * 0.0055 - dAngle * 0.85;
  const elevationDelta = dy * 0.005;
  // Spreading fingers (dDist > 0) zooms in (smaller radius); pinching zooms out.
  const radiusDelta = -dDist * 0.055;

  return {
    azimuth: clampValue(current.azimuth + azimuthDelta, MIN_AZIMUTH, MAX_AZIMUTH),
    elevation: clampValue(current.elevation + elevationDelta, MIN_ELEVATION, MAX_ELEVATION),
    radius: clampValue(current.radius + radiusDelta, MIN_RADIUS, MAX_RADIUS),
  };
}

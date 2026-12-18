import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomStore } from '../../../store/useRoomStore';

const DEFAULT_AZIMUTH = Math.PI / 4; // 45° diagonal isometric
const MIN_AZIMUTH = 0.12; // ~7° (safe front-facing cutaway limit — never behind z=-8 wall)
const MAX_AZIMUTH = 1.45; // ~83° (safe kitchen-facing cutaway limit — never behind x=-9 wall)

const DEFAULT_ELEVATION = 0.6; // ~34.4° dollhouse tilt
const MIN_ELEVATION = 0.28; // ~16° low-angle dollhouse peek
const MAX_ELEVATION = 1.28; // ~73° top-down bird's-eye floorplan view

const DEFAULT_RADIUS = 26.5;
const MIN_RADIUS = 14.5;
const MAX_RADIUS = 44;

/**
 * Clamped Dollhouse Camera Rig:
 * - Left/Right scroll (`deltaX` or Left/Right arrows) rotates azimuth within the safe front-cutaway quadrant
 * - Up/Down scroll (`deltaY` or Up/Down arrows) tilts elevation between low dollhouse & bird's-eye top-down
 * - Pinch-to-zoom (`ctrlKey` wheel or +/-) zooms smoothly within safe distance bounds
 * - Continues softly tracking the character across rooms without ever clipping behind walls
 */
export function DollhouseCameraRig({
  containerRef,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const { camera } = useThree();
  const charPos = useRoomStore((s) => s.currentState.character.position);
  const cameraResetCount = useRoomStore((s) => s.cameraResetCount);

  const lookTarget = useRef(new THREE.Vector3(0, 0.7, 0));
  const targetSpherical = useRef({
    azimuth: DEFAULT_AZIMUTH,
    elevation: DEFAULT_ELEVATION,
    radius: DEFAULT_RADIUS,
  });
  const currentSpherical = useRef({
    azimuth: DEFAULT_AZIMUTH,
    elevation: DEFAULT_ELEVATION,
    radius: DEFAULT_RADIUS,
  });

  useEffect(() => {
    if (cameraResetCount === 0) return;
    targetSpherical.current = {
      azimuth: DEFAULT_AZIMUTH,
      elevation: DEFAULT_ELEVATION,
      radius: DEFAULT_RADIUS,
    };
  }, [cameraResetCount]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch-to-zoom
        targetSpherical.current.radius = THREE.MathUtils.clamp(
          targetSpherical.current.radius + e.deltaY * 0.045,
          MIN_RADIUS,
          MAX_RADIUS,
        );
        return;
      }

      // Support both 2-axis trackpads and Shift + single-axis mouse wheels
      const rawDx = e.deltaX !== 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      const rawDy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;

      targetSpherical.current.azimuth = THREE.MathUtils.clamp(
        targetSpherical.current.azimuth + rawDx * 0.0028,
        MIN_AZIMUTH,
        MAX_AZIMUTH,
      );
      targetSpherical.current.elevation = THREE.MathUtils.clamp(
        targetSpherical.current.elevation + rawDy * 0.0028,
        MIN_ELEVATION,
        MAX_ELEVATION,
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const step = 0.08;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        targetSpherical.current.azimuth = THREE.MathUtils.clamp(
          targetSpherical.current.azimuth - step,
          MIN_AZIMUTH,
          MAX_AZIMUTH,
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        targetSpherical.current.azimuth = THREE.MathUtils.clamp(
          targetSpherical.current.azimuth + step,
          MIN_AZIMUTH,
          MAX_AZIMUTH,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        targetSpherical.current.elevation = THREE.MathUtils.clamp(
          targetSpherical.current.elevation + step,
          MIN_ELEVATION,
          MAX_ELEVATION,
        );
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        targetSpherical.current.elevation = THREE.MathUtils.clamp(
          targetSpherical.current.elevation - step,
          MIN_ELEVATION,
          MAX_ELEVATION,
        );
      } else if (e.key === '=' || e.key === '+') {
        targetSpherical.current.radius = THREE.MathUtils.clamp(
          targetSpherical.current.radius - 1.5,
          MIN_RADIUS,
          MAX_RADIUS,
        );
      } else if (e.key === '-' || e.key === '_') {
        targetSpherical.current.radius = THREE.MathUtils.clamp(
          targetSpherical.current.radius + 1.5,
          MIN_RADIUS,
          MAX_RADIUS,
        );
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      el.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const damp = Math.min(1, dt * 8.5);

    currentSpherical.current.azimuth = THREE.MathUtils.lerp(
      currentSpherical.current.azimuth,
      targetSpherical.current.azimuth,
      damp,
    );
    currentSpherical.current.elevation = THREE.MathUtils.lerp(
      currentSpherical.current.elevation,
      targetSpherical.current.elevation,
      damp,
    );
    currentSpherical.current.radius = THREE.MathUtils.lerp(
      currentSpherical.current.radius,
      targetSpherical.current.radius,
      damp,
    );

    const followX = charPos[0] * 0.78;
    const followZ = charPos[2] * 0.78;
    const desiredLook = new THREE.Vector3(followX, 0.7, followZ);
    lookTarget.current.lerp(desiredLook, dt * 3.5);

    const { azimuth, elevation, radius } = currentSpherical.current;
    const horizDist = radius * Math.cos(elevation);
    const offsetX = horizDist * Math.sin(azimuth);
    const offsetY = radius * Math.sin(elevation);
    const offsetZ = horizDist * Math.cos(azimuth);

    camera.position.set(
      lookTarget.current.x + offsetX,
      lookTarget.current.y + offsetY,
      lookTarget.current.z + offsetZ,
    );
    camera.lookAt(lookTarget.current);
  });

  return null;
}

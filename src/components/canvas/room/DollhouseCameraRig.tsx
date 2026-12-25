import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomStore } from '../../../store/useRoomStore';
import {
  MAX_AZIMUTH,
  MAX_ELEVATION,
  MAX_RADIUS,
  MIN_AZIMUTH,
  MIN_ELEVATION,
  MIN_RADIUS,
  applyTwoFingerGestureDelta,
  computeTwoFingerSnapshot,
  createDefaultSphericalState,
  type TwoFingerTouchSnapshot,
} from './dollhouseCameraMath';

export interface MultiTouchGuardState {
  active: boolean;
  lastEndedAt: number;
}

/**
 * Clamped Dollhouse Camera Rig:
 * - Touch: 2-finger drag/twist rotates azimuth & tilts elevation; 2-finger pinch zooms ±30%
 * - Left/Right scroll (`deltaX` or Left/Right arrows) rotates azimuth within the safe front-cutaway quadrant
 * - Up/Down scroll (`deltaY` or Up/Down arrows) tilts elevation between low dollhouse & bird's-eye top-down
 * - Pinch-to-zoom (`ctrlKey` wheel or +/-) zooms smoothly within ±30% of default distance
 * - Continues softly tracking the character across rooms without ever clipping behind walls
 */
export function DollhouseCameraRig({
  containerRef,
  multiTouchGuardRef,
  onCameraInteract,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  multiTouchGuardRef?: MutableRefObject<MultiTouchGuardState>;
  onCameraInteract?: () => void;
}) {
  const { camera } = useThree();
  const charPos = useRoomStore((s) => s.currentState.character.position);
  const cameraResetCount = useRoomStore((s) => s.cameraResetCount);

  const lookTarget = useRef(new THREE.Vector3(0, 0.7, 0));
  const targetSpherical = useRef(createDefaultSphericalState());
  const currentSpherical = useRef(createDefaultSphericalState());
  const prevTwoFingerRef = useRef<TwoFingerTouchSnapshot | null>(null);
  const onCameraInteractRef = useRef(onCameraInteract);
  useEffect(() => {
    onCameraInteractRef.current = onCameraInteract;
  }, [onCameraInteract]);

  useEffect(() => {
    if (cameraResetCount === 0) return;
    targetSpherical.current = createDefaultSphericalState();
  }, [cameraResetCount]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      onCameraInteractRef.current?.();

      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch-to-zoom (±30% around default radius)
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

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        prevTwoFingerRef.current = computeTwoFingerSnapshot(
          t0.clientX,
          t0.clientY,
          t1.clientX,
          t1.clientY,
        );
        if (multiTouchGuardRef) {
          multiTouchGuardRef.current.active = true;
        }
        onCameraInteractRef.current?.();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const next = computeTwoFingerSnapshot(
        t0.clientX,
        t0.clientY,
        t1.clientX,
        t1.clientY,
      );

      if (prevTwoFingerRef.current) {
        targetSpherical.current = applyTwoFingerGestureDelta(
          targetSpherical.current,
          prevTwoFingerRef.current,
          next,
        );
      }
      prevTwoFingerRef.current = next;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2 && prevTwoFingerRef.current !== null) {
        prevTwoFingerRef.current = null;
        if (multiTouchGuardRef) {
          multiTouchGuardRef.current.active = false;
          multiTouchGuardRef.current.lastEndedAt = Date.now();
        }
      }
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
    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, multiTouchGuardRef]);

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

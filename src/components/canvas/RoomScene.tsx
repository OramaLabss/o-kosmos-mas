import { useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useRoomStore } from '../../store/useRoomStore';
import {
  clampWalkTargetToWalkable,
  getClimbableSurfaceHeight,
} from '../../utils/roomPhysics';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../core/villageStarShop';
import { Character } from './Character';
import { PropCatalog } from './PropCatalog';
import { VillageExpansionWorld } from './VillageExpansionWorld';
import { VillageTrophyShelf } from './VillageTrophyShelf';

function setPointerCursor(active: boolean) {
  document.body.style.cursor = active ? 'pointer' : 'auto';
}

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
function DollhouseCameraRig({ containerRef }: { containerRef: RefObject<HTMLDivElement | null> }) {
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
          MAX_RADIUS
        );
        return;
      }

      // Support both 2-axis trackpads and Shift + single-axis mouse wheels
      const rawDx = e.deltaX !== 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      const rawDy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;

      targetSpherical.current.azimuth = THREE.MathUtils.clamp(
        targetSpherical.current.azimuth + rawDx * 0.0028,
        MIN_AZIMUTH,
        MAX_AZIMUTH
      );
      targetSpherical.current.elevation = THREE.MathUtils.clamp(
        targetSpherical.current.elevation + rawDy * 0.0028,
        MIN_ELEVATION,
        MAX_ELEVATION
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
          MAX_AZIMUTH
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        targetSpherical.current.azimuth = THREE.MathUtils.clamp(
          targetSpherical.current.azimuth + step,
          MIN_AZIMUTH,
          MAX_AZIMUTH
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        targetSpherical.current.elevation = THREE.MathUtils.clamp(
          targetSpherical.current.elevation + step,
          MIN_ELEVATION,
          MAX_ELEVATION
        );
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        targetSpherical.current.elevation = THREE.MathUtils.clamp(
          targetSpherical.current.elevation - step,
          MIN_ELEVATION,
          MAX_ELEVATION
        );
      } else if (e.key === '=' || e.key === '+') {
        targetSpherical.current.radius = THREE.MathUtils.clamp(
          targetSpherical.current.radius - 1.5,
          MIN_RADIUS,
          MAX_RADIUS
        );
      } else if (e.key === '-' || e.key === '_') {
        targetSpherical.current.radius = THREE.MathUtils.clamp(
          targetSpherical.current.radius + 1.5,
          MIN_RADIUS,
          MAX_RADIUS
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
      damp
    );
    currentSpherical.current.elevation = THREE.MathUtils.lerp(
      currentSpherical.current.elevation,
      targetSpherical.current.elevation,
      damp
    );
    currentSpherical.current.radius = THREE.MathUtils.lerp(
      currentSpherical.current.radius,
      targetSpherical.current.radius,
      damp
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
      lookTarget.current.z + offsetZ
    );
    camera.lookAt(lookTarget.current);
  });

  return null;
}

function DynamicRoomLighting({ blindsOpen }: { blindsOpen: boolean }) {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunPatchMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sinkSunPatchMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (sunRef.current) {
      const targetSun = blindsOpen ? 2.1 : 0.3;
      sunRef.current.intensity = THREE.MathUtils.lerp(sunRef.current.intensity, targetSun, dt * 4.5);
    }
    if (ambientRef.current) {
      const targetAmb = blindsOpen ? 0.78 : 0.45;
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targetAmb,
        dt * 4.5
      );
    }
    const targetOpacity = blindsOpen ? 0.22 : 0.0;
    if (sunPatchMatRef.current) {
      sunPatchMatRef.current.opacity = THREE.MathUtils.lerp(
        sunPatchMatRef.current.opacity,
        targetOpacity,
        dt * 4.5
      );
    }
    if (sinkSunPatchMatRef.current) {
      sinkSunPatchMatRef.current.opacity = THREE.MathUtils.lerp(
        sinkSunPatchMatRef.current.opacity,
        targetOpacity,
        dt * 4.5
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.78} color="#fffbeb" />
      <hemisphereLight args={['#fef9c3', '#cbd5e1', 0.5]} />
      <directionalLight
        ref={sunRef}
        position={[-6, 22, -10]}
        intensity={2.1}
        color="#ffedd5"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={64}
        shadow-camera-left={-22}
        shadow-camera-right={24}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.0004}
      />

      {/* Warm sunlit patches streaming from the Garden Bi-Fold Doors & Kitchen Sink Window */}
      <mesh position={[-1.2, 0.012, -5.8]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[4.8, 2.8]} />
        <meshBasicMaterial ref={sunPatchMatRef} color="#fef08a" transparent opacity={0.22} />
      </mesh>
      <mesh position={[-6.2, 0.012, -5.9]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[2.1, 1.9]} />
        <meshBasicMaterial ref={sinkSunPatchMatRef} color="#fef08a" transparent opacity={0.22} />
      </mesh>
    </>
  );
}

/**
 * Interactive 3-Panel Garden Bi-Fold Patio Doors (`z = -8`, `x in [-3.8, 1.4]`)
 * with festive triangular bunting and animated Venetian blinds.
 */
function GardenBifoldPatioDoors({
  blindsOpen,
  onToggle,
}: {
  blindsOpen: boolean;
  onToggle: () => void;
}) {
  const slatRefs = useRef<(THREE.Mesh | null)[]>([]);
  const progressRef = useRef(blindsOpen ? 1 : 0);
  const slatCount = 8;

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = blindsOpen ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, dt * 6.5);
    const p = progressRef.current;

    for (let i = 0; i < slatCount; i++) {
      const slat = slatRefs.current[i];
      if (!slat) continue;
      const closedY = 2.65 - i * 0.33;
      const openY = 2.76 - i * 0.03;
      slat.position.y = THREE.MathUtils.lerp(closedY, openY, p);
      slat.rotation.x = THREE.MathUtils.lerp(1.2, 0.06, p);
    }
  });

  const buntingColors = ['#fbcfe8', '#fde68a', '#bae6fd', '#bbf7d0', '#e9d5ff', '#fecdd3', '#fde68a'];

  return (
    <group position={[-1.2, 0, -8.0]}>
      {/* Dark anthracite 3-panel bi-fold outer & vertical frames */}
      <mesh position={[0, 2.96, 0.02]}>
        <boxGeometry args={[5.28, 0.1, 0.28]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.05, 0.02]}>
        <boxGeometry args={[5.28, 0.1, 0.3]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      {[-2.58, -0.86, 0.86, 2.58].map((fx, idx) => (
        <mesh key={idx} position={[fx, 1.5, 0.02]}>
          <boxGeometry args={[0.09, 2.9, 0.26]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
      ))}

      {/* Subtle glass sheen */}
      <mesh position={[0, 1.5, 0]}>
        <planeGeometry args={[5.1, 2.8]} />
        <meshStandardMaterial color="#e0f2fe" transparent opacity={0.2} roughness={0.1} />
      </mesh>

      {/* Festive pastel bunting flags strung across patio doors (from video 00:03) */}
      {buntingColors.map((col, idx) => (
        <mesh
          key={idx}
          position={[-1.8 + idx * 0.6, 2.42 - Math.sin((idx / 6) * Math.PI) * 0.18, 0.16]}
          rotation={[0, 0, Math.PI]}
        >
          <coneGeometry args={[0.14, 0.24, 3]} />
          <meshStandardMaterial color={col} roughness={0.5} />
        </mesh>
      ))}

      {/* Animated Patio Blinds */}
      {Array.from({ length: slatCount }).map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            slatRefs.current[idx] = el;
          }}
          position={[0, 2.65 - idx * 0.33, 0.12]}
          castShadow
        >
          <boxGeometry args={[5.02, 0.03, 0.16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.45} />
        </mesh>
      ))}

      {/* Kid-friendly click hitbox */}
      <mesh
        position={[0, 1.5, 0.16]}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        <boxGeometry args={[5.3, 3.0, 0.35]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Zone 1: Sleek Modern Kitchen Wall + L-Counter Sink + Center Island
 * Extracted directly from `IMG_0190.MOV` (00:00 – 00:03):
 * - Double-door stainless steel fridge with water dispenser & family magnets
 * - Built-in eye-level twin black-glass wall ovens + wide white drawers
 * - Grey base cabinets + white upper cabinets + 5-burner gas hob
 * - Under-window running kitchen sink along North garden wall
 * - White-quartz & charcoal center island with 3 grey barstools & pendant lights
 */
/**
 * Kitchen Window above the sink (`x = -6.2, y = 2.05, z = -8.0`) with an animated
 * Venetian blind synchronized with `blindsOpen` on the Garden Bi-Fold Patio Doors.
 */
function KitchenSinkWindowWithBlinds({
  blindsOpen,
  onToggle,
}: {
  blindsOpen: boolean;
  onToggle: () => void;
}) {
  const slatRefs = useRef<(THREE.Mesh | null)[]>([]);
  const progressRef = useRef(blindsOpen ? 1 : 0);
  const slatCount = 6;

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const target = blindsOpen ? 1 : 0;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, dt * 6.5);
    const p = progressRef.current;

    for (let i = 0; i < slatCount; i++) {
      const slat = slatRefs.current[i];
      if (!slat) continue;
      const closedY = 0.52 - i * 0.21;
      const openY = 0.57 - i * 0.024;
      slat.position.y = THREE.MathUtils.lerp(closedY, openY, p);
      slat.rotation.x = THREE.MathUtils.lerp(1.2, 0.06, p);
    }
  });

  return (
    <group position={[0, 2.05, -0.56]}>
      {/* Outdoor sky & garden hedge backdrop */}
      <mesh position={[0, 0, -0.2]}>
        <planeGeometry args={[2.3, 1.45]} />
        <meshBasicMaterial color={blindsOpen ? '#7dd3fc' : '#38bdf8'} />
      </mesh>
      <mesh position={[0, -0.45, -0.18]}>
        <planeGeometry args={[2.3, 0.5]} />
        <meshBasicMaterial color="#4ade80" />
      </mesh>

      {/* Crisp white window frame */}
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[2.28, 0.09, 0.28]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.68, 0]}>
        <boxGeometry args={[2.32, 0.09, 0.32]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[-1.1, 0, 0]}>
        <boxGeometry args={[0.09, 1.4, 0.28]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[1.1, 0, 0]}>
        <boxGeometry args={[0.09, 1.4, 0.28]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>

      {/* Top blind valence box */}
      <mesh position={[0, 0.61, 0.1]} castShadow>
        <boxGeometry args={[2.12, 0.1, 0.14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>

      {/* Synced animated Venetian blind slats */}
      {Array.from({ length: slatCount }).map((_, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            slatRefs.current[idx] = el;
          }}
          position={[0, 0.52 - idx * 0.21, 0.1]}
          castShadow
        >
          <boxGeometry args={[2.06, 0.026, 0.15]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
      ))}

      {/* Pull cord & toggle bead */}
      <mesh position={[0.92, 0.12, 0.15]}>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
        <meshStandardMaterial color="#fde68a" />
      </mesh>
      <mesh position={[0.92, -0.34, 0.15]}>
        <sphereGeometry args={[0.048, 10, 10]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.4} />
      </mesh>

      {/* Click hitbox dedicated to toggling blindsOpen */}
      <mesh
        position={[0, 0, 0.14]}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        <boxGeometry args={[2.35, 1.5, 0.35]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function ModernKitchenZone({
  blindsOpen,
  ovenOn,
  sinkRunning,
  fridgeDispensing,
  onToggleBlinds,
  onToggleOven,
  onToggleSink,
  onToggleFridge,
}: {
  blindsOpen: boolean;
  ovenOn: boolean;
  sinkRunning: boolean;
  fridgeDispensing: boolean;
  onToggleBlinds: () => void;
  onToggleOven: () => void;
  onToggleSink: () => void;
  onToggleFridge: () => void;
}) {
  const ovenGlowMat1 = useRef<THREE.MeshStandardMaterial>(null);
  const ovenGlowMat2 = useRef<THREE.MeshStandardMaterial>(null);
  const waterStreamRef = useRef<THREE.Mesh>(null);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const fridgeUpperStreamRef = useRef<THREE.Mesh>(null);
  const fridgeSpillStreamRef = useRef<THREE.Mesh>(null);
  const fridgePuddleRef = useRef<THREE.Mesh>(null);
  const fridgeDropletRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const glow = 1.65 + Math.sin(t * 5) * 0.25;
    if (ovenGlowMat1.current && ovenOn) ovenGlowMat1.current.emissiveIntensity = glow;
    if (ovenGlowMat2.current && ovenOn) ovenGlowMat2.current.emissiveIntensity = glow;

    if (waterStreamRef.current && sinkRunning) {
      waterStreamRef.current.scale.x = 1 + Math.sin(t * 18) * 0.14;
      waterStreamRef.current.scale.z = 1 + Math.cos(t * 18) * 0.14;
    }
    if (sinkRunning) {
      bubbleRefs.current.forEach((b, idx) => {
        if (!b) return;
        const phase = (t * 1.8 + idx * 0.35) % 1;
        b.position.y = 0.92 + phase * 0.18;
        const s = Math.sin(phase * Math.PI) * 1.1;
        b.scale.setScalar(Math.max(0.1, s));
      });
    }

    if (fridgeDispensing) {
      if (fridgeUpperStreamRef.current) {
        fridgeUpperStreamRef.current.scale.x = 1 + Math.sin(t * 22) * 0.16;
        fridgeUpperStreamRef.current.scale.z = 1 + Math.cos(t * 22) * 0.16;
      }
      if (fridgeSpillStreamRef.current) {
        fridgeSpillStreamRef.current.scale.x = 1 + Math.cos(t * 20) * 0.15;
        fridgeSpillStreamRef.current.scale.z = 1 + Math.sin(t * 20) * 0.15;
      }
      if (fridgePuddleRef.current) {
        const pulse = 1 + Math.sin(t * 7) * 0.07;
        fridgePuddleRef.current.scale.set(pulse, pulse, 1);
      }
      fridgeDropletRefs.current.forEach((drop, idx) => {
        if (!drop) return;
        const phase = (t * 2.4 + idx * 0.28) % 1;
        const spreadAngle = (idx / 6) * Math.PI * 1.1 - Math.PI * 0.55;
        const radius = 0.1 + phase * 0.34;
        // Alternate between tray-level splashes and floor-puddle splashes
        const baseHeight = idx % 2 === 0 ? 1.16 : 0.03;
        const jumpHeight = Math.sin(phase * Math.PI) * (idx % 2 === 0 ? 0.14 : 0.22);
        drop.position.set(
          0.62 + Math.cos(spreadAngle) * radius,
          baseHeight + jumpHeight,
          0.39 + Math.sin(spreadAngle) * radius
        );
        drop.scale.setScalar(Math.max(0.15, Math.sin(phase * Math.PI) * 1.15));
      });
    }
  });

  return (
    <group name="modern-kitchen-zone">
      {/* === 1. INTERACTIVE DOUBLE STAINLESS FRIDGE WITH POURING WATER DISPENSER (x = -8.42, z = 0.35) === */}
      <group
        position={[-8.42, 0, 0.35]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleFridge();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Tall white left end pantry */}
        <mesh position={[0, 1.75, 1.02]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 3.5, 0.55]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        {/* Upper white bridge cabinets above fridge */}
        <mesh position={[0, 2.95, 0]} castShadow>
          <boxGeometry args={[0.9, 1.1, 1.52]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        {/* Double-door stainless steel American fridge-freezer */}
        <mesh position={[0.05, 1.2, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 2.38, 0.72]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.68} roughness={0.28} />
        </mesh>
        <mesh position={[0.05, 1.2, 0.39]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 2.38, 0.72]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.68} roughness={0.28} />
        </mesh>

        {/* 3D Framed Water & Ice Dispenser Bay on Left Fridge Door */}
        <group position={[0, 0, 0.39]}>
          {/* Dark dispenser backplate */}
          <mesh position={[0.525, 1.36, 0]}>
            <boxGeometry args={[0.02, 0.46, 0.34]} />
            <meshStandardMaterial
              color={fridgeDispensing ? '#0c4a6e' : '#1e293b'}
              emissive={fridgeDispensing ? '#0284c7' : '#000000'}
              emissiveIntensity={fridgeDispensing ? 0.55 : 0}
              roughness={0.3}
            />
          </mesh>
          {/* Top dispenser hood + LED indicator bar */}
          <mesh position={[0.56, 1.57, 0]} castShadow>
            <boxGeometry args={[0.09, 0.055, 0.34]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0.608, 1.57, 0]}>
            <boxGeometry args={[0.012, 0.025, 0.26]} />
            <meshStandardMaterial
              color={fridgeDispensing ? '#7dd3fc' : '#475569'}
              emissive={fridgeDispensing ? '#38bdf8' : '#000000'}
              emissiveIntensity={fridgeDispensing ? 1.8 : 0}
            />
          </mesh>
          {/* Side bezel walls */}
          <mesh position={[0.555, 1.36, -0.155]}>
            <boxGeometry args={[0.08, 0.46, 0.03]} />
            <meshStandardMaterial color="#334155" roughness={0.35} />
          </mesh>
          <mesh position={[0.555, 1.36, 0.155]}>
            <boxGeometry args={[0.08, 0.46, 0.03]} />
            <meshStandardMaterial color="#334155" roughness={0.35} />
          </mesh>
          {/* Bottom drip-tray shelf */}
          <mesh position={[0.575, 1.14, 0]} castShadow>
            <boxGeometry args={[0.12, 0.035, 0.34]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.28} />
          </mesh>
          {/* Silver push paddle & water nozzle */}
          <mesh
            position={[0.545, 1.36, 0]}
            rotation={[0, 0, fridgeDispensing ? 0.18 : -0.05]}
          >
            <boxGeometry args={[0.018, 0.18, 0.11]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0.585, 1.525, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.05, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.2} />
          </mesh>
        </group>

        {/* Animated Pouring Water Stream, Cascade & Floor Puddle when Active */}
        {fridgeDispensing && (
          <group>
            {/* Stream pouring from nozzle onto dispenser drip tray */}
            <mesh ref={fridgeUpperStreamRef} position={[0.585, 1.335, 0.39]}>
              <cylinderGeometry args={[0.022, 0.034, 0.35, 12]} />
              <meshStandardMaterial
                color="#67e8f9"
                emissive="#06b6d4"
                emissiveIntensity={0.9}
                transparent
                opacity={0.88}
              />
            </mesh>
            {/* Pooled water overflowing the drip tray */}
            <mesh position={[0.585, 1.165, 0.39]}>
              <boxGeometry args={[0.11, 0.025, 0.28]} />
              <meshStandardMaterial
                color="#22d3ee"
                emissive="#0891b2"
                emissiveIntensity={0.7}
                transparent
                opacity={0.85}
              />
            </mesh>
            {/* Playful waterfall stream cascading out of dispenser onto kitchen tiles */}
            <mesh
              ref={fridgeSpillStreamRef}
              position={[0.66, 0.59, 0.39]}
              rotation={[0, 0, -0.08]}
            >
              <cylinderGeometry args={[0.024, 0.046, 1.15, 12]} />
              <meshStandardMaterial
                color="#67e8f9"
                emissive="#06b6d4"
                emissiveIntensity={0.85}
                transparent
                opacity={0.84}
              />
            </mesh>
            {/* Shimmering chilled water puddle on floor */}
            <mesh
              ref={fridgePuddleRef}
              position={[0.74, 0.016, 0.39]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <circleGeometry args={[0.42, 24]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.55}
                transparent
                opacity={0.76}
                roughness={0.15}
              />
            </mesh>
            {/* Bouncing water splash droplets */}
            {Array.from({ length: 6 }).map((_, idx) => (
              <mesh
                key={idx}
                ref={(el) => {
                  fridgeDropletRefs.current[idx] = el;
                }}
                position={[0.68, 0.2, 0.39]}
              >
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial
                  color="#ecfeff"
                  emissive="#38bdf8"
                  emissiveIntensity={0.85}
                />
              </mesh>
            ))}
            {/* Cool icy dispenser glow light */}
            <pointLight position={[0.95, 1.32, 0.39]} color="#38bdf8" intensity={2.2} distance={3.2} />
          </group>
        )}

        {/* Colorful family magnets: school photo, calendar grid, rainbow star wheel! */}
        <mesh position={[0.53, 1.95, 0.45]}>
          <boxGeometry args={[0.02, 0.26, 0.32]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0.53, 1.92, -0.32]}>
          <boxGeometry args={[0.02, 0.36, 0.48]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0.535, 1.48, -0.45]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.14, 16]} />
          <meshStandardMaterial color="#f43f5e" />
        </mesh>
        <mesh position={[0.538, 1.48, -0.45]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.08, 16]} />
          <meshStandardMaterial color="#fde047" />
        </mesh>

        {/* Generous invisible hitbox for easy kid-friendly tapping */}
        <mesh position={[0.15, 1.25, 0.02]}>
          <boxGeometry args={[1.15, 2.5, 1.6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* === 2. INTERACTIVE TWIN EYE-LEVEL WALL OVENS & TALL WHITE CABINETS (x = -8.42, z = -1.9) === */}
      <group
        position={[-8.42, 0, -1.95]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOven();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Tall matte-white column housing */}
        <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 3.5, 2.35]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        {/* Lower drawer shadow lines */}
        <mesh position={[0.46, 0.52, 0]}>
          <boxGeometry args={[0.02, 0.025, 1.7]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>

        {/* Twin Eye-Level Built-In Ovens (side-by-side at y = 1.48) */}
        {[-0.44, 0.44].map((oz, idx) => (
          <group key={idx} position={[0.46, 1.48, oz]}>
            {/* Black glass bezel */}
            <mesh>
              <boxGeometry args={[0.04, 0.72, 0.82]} />
              <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.4} />
            </mesh>
            {/* Brushed steel top control bar & handle */}
            <mesh position={[0.02, 0.28, 0]}>
              <boxGeometry args={[0.03, 0.1, 0.78]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Glowing oven interior glass */}
            <mesh position={[0.025, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.66, 0.44]} />
              <meshStandardMaterial
                ref={idx === 0 ? ovenGlowMat1 : ovenGlowMat2}
                color={ovenOn ? '#ffedd5' : '#1e293b'}
                emissive={ovenOn ? '#f97316' : '#000000'}
                emissiveIntensity={ovenOn ? 1.7 : 0}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {ovenOn && (
          <pointLight position={[1.1, 1.45, 0]} color="#fb923c" intensity={3.2} distance={4.5} />
        )}
      </group>

      {/* === 3. HOB COUNTER, GREY BASE CABINETS & WHITE UPPERS (x = -8.42, z = -4.95) === */}
      <group
        position={[-8.42, 0, -4.95]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOven();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Dark grey lower cabinets */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.9, 3.65]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
        {/* White quartz countertop */}
        <mesh position={[0.02, 0.93, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.06, 3.68]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        {/* Dark mirror splashback */}
        <mesh position={[-0.42, 1.45, 0]}>
          <boxGeometry args={[0.04, 0.98, 3.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.12} />
        </mesh>
        {/* Sleek white upper wall cabinets */}
        <mesh position={[-0.14, 2.72, 0]} castShadow>
          <boxGeometry args={[0.62, 1.55, 3.65]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>

        {/* 5-Burner Gas Hob on quartz counter */}
        <mesh position={[0.06, 0.968, 0.35]}>
          <boxGeometry args={[0.58, 0.02, 0.92]} />
          <meshStandardMaterial color="#0f172a" roughness={0.25} />
        </mesh>
        {[
          [-0.14, -0.26],
          [0.16, -0.26],
          [0.01, 0.0],
          [-0.14, 0.26],
          [0.16, 0.26],
        ].map(([hx, hz], idx) => (
          <mesh key={idx} position={[0.06 + hx, 0.982, 0.35 + hz]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.055, 0.1, 16]} />
            <meshStandardMaterial
              color={ovenOn ? '#fb923c' : '#475569'}
              emissive={ovenOn ? '#ea580c' : '#000000'}
              emissiveIntensity={ovenOn ? 1.5 : 0}
            />
          </mesh>
        ))}
      </group>

      {/* === 4. L-CORNER UNDER-WINDOW RUNNING SINK (z = -7.42, x = -6.2) === */}
      <group
        position={[-6.2, 0, -7.42]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSink();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Kitchen Window above sink with synced animated blind */}
        <KitchenSinkWindowWithBlinds blindsOpen={blindsOpen} onToggle={onToggleBlinds} />

        {/* Grey lower L-cabinet */}
        <mesh position={[-0.35, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.3, 0.9, 0.92]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
        {/* Recessed white-quartz countertop surround */}
        <mesh position={[-1.45, 0.93, 0]} castShadow>
          <boxGeometry args={[2.1, 0.06, 0.96]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[0.42, 0.93, 0]} castShadow>
          <boxGeometry args={[0.76, 0.06, 0.96]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 0.93, -0.34]} castShadow>
          <boxGeometry args={[0.88, 0.06, 0.28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 0.93, 0.36]} castShadow>
          <boxGeometry args={[0.88, 0.06, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>

        {/* Sink basin interior */}
        <mesh position={[-0.18, 0.86, 0.02]}>
          <boxGeometry args={[0.86, 0.04, 0.44]} />
          <meshStandardMaterial color={sinkRunning ? '#38bdf8' : '#cbd5e1'} roughness={0.25} />
        </mesh>

        {/* Sleek modern arched mixer tap */}
        <mesh position={[-0.18, 1.1, -0.26]} castShadow>
          <cylinderGeometry args={[0.03, 0.035, 0.32, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 1.24, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.26, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Animated running water & bubbles */}
        {sinkRunning && (
          <group position={[-0.18, 0, 0]}>
            <mesh ref={waterStreamRef} position={[0, 1.04, -0.02]}>
              <cylinderGeometry args={[0.028, 0.048, 0.32, 10]} />
              <meshStandardMaterial
                color="#67e8f9"
                emissive="#06b6d4"
                emissiveIntensity={0.75}
                transparent
                opacity={0.85}
              />
            </mesh>
            <mesh position={[0, 0.9, 0.02]}>
              <boxGeometry args={[0.84, 0.05, 0.42]} />
              <meshStandardMaterial
                color="#22d3ee"
                emissive="#0891b2"
                emissiveIntensity={0.5}
                transparent
                opacity={0.8}
              />
            </mesh>
            {[
              [-0.18, 0.02],
              [0.15, 0.06],
              [-0.04, 0.12],
              [0.2, -0.05],
              [-0.2, -0.06],
            ].map(([bx, bz], idx) => (
              <mesh
                key={idx}
                ref={(el) => {
                  bubbleRefs.current[idx] = el;
                }}
                position={[bx, 0.94, bz]}
              >
                <sphereGeometry args={[0.06, 10, 10]} />
                <meshStandardMaterial color="#ecfeff" emissive="#bae6fd" emissiveIntensity={0.5} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* === 5. CENTER KITCHEN ISLAND WITH BARSTOOLS & PENDANT CHANDELIERS (NON-CLIMBABLE) === */}
      <group
        position={[-4.65, 0, -3.7]}
        onClick={(e) => {
          // Block raycast click-through to distant floor behind the kitchen island
          e.stopPropagation();
        }}
      >
        {/* Dark charcoal base */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.9, 3.6]} />
          <meshStandardMaterial color="#475569" roughness={0.55} />
        </mesh>
        {/* Crisp white quartz waterfall top */}
        <mesh position={[0.08, 0.93, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.07, 3.72]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} />
        </mesh>
        {/* 3 Upholstered Grey Barstools tucked along the +X dining overhang */}
        {[-1.1, 0, 1.1].map((sz, idx) => (
          <group key={idx} position={[1.05, 0, sz]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 0.68, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.03, 14]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.69, 0]} castShadow>
              <boxGeometry args={[0.42, 0.08, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.6} />
            </mesh>
            <mesh position={[0.17, 0.86, 0]} castShadow>
              <boxGeometry args={[0.08, 0.28, 0.4]} />
              <meshStandardMaterial color="#64748b" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* 2 Geometric Wireframe Pendant Lights overhead (from video 00:02) */}
        {[-0.85, 0.85].map((lz, idx) => (
          <group key={idx} position={[0, 2.75, lz]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 1.1, 6]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#1e293b" wireframe />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Animated 3D Kid Cartoon Screen mounted on the front (+X local normal) of an interactive TV!
 * When `tvOn` is true, renders a glowing sky, rolling green hills, pulsing sun, drifting cloud,
 * and a hopping colorful toy rocket/buddy + room-facing screen glow.
 */
function InteractiveCartoonTv({
  width = 1.65,
  height = 0.92,
  tvOn,
  onToggle,
}: {
  width?: number;
  height?: number;
  tvOn: boolean;
  onToggle: () => void;
}) {
  const cloudRef = useRef<THREE.Group>(null);
  const buddyRef = useRef<THREE.Group>(null);
  const sunRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!tvOn) return;
    const t = state.clock.elapsedTime;
    const travelSpan = width * 0.34;

    if (cloudRef.current) {
      cloudRef.current.position.z = Math.sin(t * 0.9) * travelSpan;
    }
    if (buddyRef.current) {
      buddyRef.current.position.z = Math.cos(t * 1.9) * travelSpan;
      buddyRef.current.position.y = -height * 0.08 + Math.abs(Math.sin(t * 4.5)) * (height * 0.28);
      buddyRef.current.rotation.x = Math.sin(t * 3.8) * 0.22;
    }
    if (sunRef.current) {
      const s = 1 + Math.sin(t * 4) * 0.12;
      sunRef.current.scale.setScalar(s);
    }
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerCursor(true);
      }}
      onPointerOut={() => setPointerCursor(false)}
    >
      {/* Sleek black TV bezel */}
      <mesh castShadow>
        <boxGeometry args={[0.07, height, width]} />
        <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.35} />
      </mesh>

      {/* Power indicator LED on bottom corner */}
      <mesh position={[0.038, -height * 0.43, width * 0.42]}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshBasicMaterial color={tvOn ? '#4ade80' : '#ef4444'} />
      </mesh>

      {tvOn ? (
        <group position={[0.038, 0, 0]}>
          {/* Bright glowing cartoon sky screen */}
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[width - 0.1, height - 0.1]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>

          {/* Rolling green cartoon hills along bottom of screen */}
          <mesh position={[0.004, -height * 0.28, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[width - 0.1, height * 0.32]} />
            <meshBasicMaterial color="#4ade80" />
          </mesh>

          {/* Rainbow arch */}
          <mesh position={[0.006, -height * 0.12, -width * 0.08]} rotation={[0, Math.PI / 2, 0]}>
            <ringGeometry args={[height * 0.24, height * 0.31, 20, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#f472b6" />
          </mesh>
          <mesh position={[0.007, -height * 0.12, -width * 0.08]} rotation={[0, Math.PI / 2, 0]}>
            <ringGeometry args={[height * 0.18, height * 0.24, 20, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>

          {/* Pulsing golden cartoon sun */}
          <mesh
            ref={sunRef}
            position={[0.009, height * 0.25, -width * 0.32]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <circleGeometry args={[height * 0.12, 16]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>

          {/* Drifting white cloud */}
          <group ref={cloudRef} position={[0.01, height * 0.24, 0.15]}>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[height * 0.085, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, -0.02, 0.09]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[height * 0.065, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, -0.02, -0.09]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[height * 0.065, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>

          {/* Hopping colorful cartoon star-rocket buddy */}
          <group ref={buddyRef} position={[0.014, -height * 0.05, 0]}>
            <mesh>
              <sphereGeometry args={[height * 0.11, 12, 12]} />
              <meshBasicMaterial color="#fb7185" />
            </mesh>
            <mesh position={[0.01, height * 0.08, 0.04]}>
              <sphereGeometry args={[height * 0.045, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0.02, height * 0.08, 0.04]}>
              <sphereGeometry args={[height * 0.022, 8, 8]} />
              <meshBasicMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0, height * 0.13, -0.02]}>
              <coneGeometry args={[height * 0.07, height * 0.14, 6]} />
              <meshBasicMaterial color="#facc15" />
            </mesh>
          </group>

          {/* Ambient screen light cast onto floor & furniture in front of TV */}
          <pointLight position={[0.75, 0, 0]} color="#38bdf8" intensity={2.2} distance={4.2} />
        </group>
      ) : (
        /* Glossy dark standby screen */
        <mesh position={[0.037, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[width - 0.1, height - 0.1]} />
          <meshStandardMaterial color="#1e293b" roughness={0.15} metalness={0.5} />
        </mesh>
      )}

      {/* Generous tap hitbox */}
      <mesh position={[0.08, 0, 0]}>
        <boxGeometry args={[0.35, height + 0.3, width + 0.3]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Zone 2 & 3: Garden Dining Table, World Map Wall Art, & Family Playroom Zone
 * Extracted from `IMG_0190.MOV` (00:03 – 00:08)
 */
function DiningAndFamilyPlayZone({
  tvOn,
  treeLightsOn,
  onToggleTv,
  onToggleTreeLights,
  onClimbableClick,
}: {
  tvOn: boolean;
  treeLightsOn: boolean;
  onToggleTv: () => void;
  onToggleTreeLights: () => void;
  onClimbableClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  return (
    <group name="dining-and-family-playroom">
      {/* === CLIMBABLE FAMILY DINING TABLE & 6 GREY CHAIRS (x = 0.7, z = -5.1) === */}
      <group
        position={[0.7, 0, -5.1]}
        onClick={onClimbableClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Table legs */}
        {[
          [-0.6, 0.36, -1.2],
          [0.6, 0.36, -1.2],
          [-0.6, 0.36, 1.2],
          [0.6, 0.36, 1.2],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.045, 0.035, 0.72, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        ))}
        {/* Table top with crisp white tablecloth */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.08, 2.85]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
        {/* 6 Grey Upholstered Dining Chairs */}
        {[-0.95, 0, 0.95].flatMap((cz, idx) => [
          <group key={`L-${idx}`} position={[-0.95, 0, cz]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.44, 0.07, 0.44]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
            <mesh position={[-0.19, 0.72, 0]} castShadow>
              <boxGeometry args={[0.07, 0.48, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          </group>,
          <group key={`R-${idx}`} position={[0.95, 0, cz]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.44, 0.07, 0.44]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
            <mesh position={[0.19, 0.72, 0]} castShadow>
              <boxGeometry args={[0.07, 0.48, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          </group>,
        ])}
      </group>

      {/* === FRAMED WORLD MAP ABOVE STAIRCASE ON WEST WALL (clear of North Trophy Alcove) === */}
      <group position={[-8.84, 2.75, 3.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.95, 1.25, 0.06]} />
          <meshStandardMaterial color="#92400e" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.8, 1.1]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        {/* Stylized continents */}
        <mesh position={[-0.48, 0.12, 0.04]}>
          <boxGeometry args={[0.42, 0.48, 0.01]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
        <mesh position={[0.15, 0.16, 0.04]}>
          <boxGeometry args={[0.65, 0.44, 0.01]} />
          <meshStandardMaterial color="#b45309" />
        </mesh>
        <mesh position={[0.55, -0.26, 0.04]}>
          <boxGeometry args={[0.26, 0.2, 0.01]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>

      {/* === CUBBY BOOKCASE + SMILING YELLOW SUN CUSHION + PARTY BALLOONS (NON-CLIMBABLE) === */}
      <group position={[8.25, 0, -3.2]} onClick={onClimbableClick}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 1.1, 1.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        {/* Colorful storage cubbies */}
        <mesh position={[-0.04, 0.3, -0.24]}>
          <boxGeometry args={[0.5, 0.42, 0.42]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[-0.04, 0.3, 0.24]}>
          <boxGeometry args={[0.5, 0.42, 0.42]} />
          <meshStandardMaterial color="#fb7185" />
        </mesh>
        {/* Cheerful Yellow Sun Cushion on top! */}
        <mesh position={[0, 1.38, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.12, 16]} />
          <meshStandardMaterial color="#facc15" roughness={0.5} />
        </mesh>
        {/* Floating Gold & Pink Foil Balloons */}
        <mesh position={[-0.1, 2.35, 0.25]} castShadow>
          <sphereGeometry args={[0.22, 14, 14]} />
          <meshStandardMaterial color="#ec4899" metalness={0.45} roughness={0.2} />
        </mesh>
        <mesh position={[-0.05, 2.55, -0.15]} castShadow>
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.55} roughness={0.2} />
        </mesh>
      </group>

      {/* === PLAYROOM WALL-MOUNTED TV & LOW MEDIA WALL (angled so cartoon screen faces Play Corner & camera!) === */}
      <group position={[8.65, 0, -1.45]} rotation={[0, -0.45, 0]}>
        <mesh position={[0.12, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2.1, 2.3]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
        </mesh>
        <group position={[0, 1.32, 0]} rotation={[0, Math.PI, 0]}>
          <InteractiveCartoonTv width={1.85} height={1.05} tvOn={tvOn} onToggle={onToggleTv} />
        </group>
      </group>

      {/* === CLICKABLE FLASHING PLAYROOM CHRISTMAS TREE (x = 8.05, z = 0.35 — video 00:06) === */}
      <FestiveTree
        position={[8.05, 0, 0.35]}
        colorfulLights
        lightsOn={treeLightsOn}
        onToggle={onToggleTreeLights}
      />

      {/* === KIDS' MINI PIANO KEYBOARD DESK & LITTLE WHITE CHAIR (NON-CLIMBABLE) === */}
      <group position={[7.2, 0, 1.25]} rotation={[0, Math.PI, 0]} onClick={onClimbableClick}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.92, 0.06, 0.52]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {[-0.4, 0.4].flatMap((kx) =>
          [-0.2, 0.2].map((kz, i) => (
            <mesh key={`${kx}-${i}`} position={[kx, 0.22, kz]} castShadow>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          ))
        )}
        {/* Little pink & black toy keyboard */}
        <mesh position={[0, 0.52, -0.04]} castShadow>
          <boxGeometry args={[0.68, 0.08, 0.26]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.57, 0.03]}>
          <boxGeometry args={[0.58, 0.02, 0.1]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.64, -0.14]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.03]} />
          <meshStandardMaterial color="#f472b6" />
        </mesh>
        {/* Little white kid chair */}
        <mesh position={[0, 0.24, 0.42]} castShadow>
          <boxGeometry args={[0.36, 0.05, 0.36]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
}

function FestiveTree({
  position,
  colorfulLights = false,
  purpleBow = false,
  lightsOn,
  onToggle,
}: {
  position: [number, number, number];
  colorfulLights?: boolean;
  purpleBow?: boolean;
  lightsOn: boolean;
  onToggle: () => void;
}) {
  const bulbColors = colorfulLights
    ? ['#ef4444', '#38bdf8', '#facc15', '#ec4899', '#4ade80']
    : ['#fef08a', '#fde047', '#fbbf24', '#fffbeb'];

  const bulbMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const bulbMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const treeLightRef = useRef<THREE.PointLight>(null);
  const bulbCount = 18;

  useFrame((state) => {
    if (!lightsOn) return;
    const t = state.clock.elapsedTime;

    for (let idx = 0; idx < bulbCount; idx++) {
      const mat = bulbMatRefs.current[idx];
      const mesh = bulbMeshRefs.current[idx];
      if (!mat || !mesh) continue;

      // Multi-pattern festive flash & chase wave
      const wave = Math.sin(t * 7.5 - idx * 1.25);
      const isLit = wave > -0.15;
      mat.emissiveIntensity = isLit ? 2.4 + wave * 0.9 : 0.08;
      mesh.scale.setScalar(isLit ? 1.3 : 0.82);
    }

    if (treeLightRef.current) {
      treeLightRef.current.intensity = 1.9 + Math.sin(t * 8) * 0.65;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerCursor(true);
      }}
      onPointerOut={() => setPointerCursor(false)}
    >
      {/* Snowy white tree skirt */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.62, 0.66, 0.04, 18]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
      </mesh>
      {/* Layered evergreen cones */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <coneGeometry args={[0.56, 0.9, 10]} />
        <meshStandardMaterial color="#15803d" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <coneGeometry args={[0.44, 0.82, 10]} />
        <meshStandardMaterial color="#16a34a" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <coneGeometry args={[0.3, 0.72, 10]} />
        <meshStandardMaterial color="#22c55e" roughness={0.65} flatShading />
      </mesh>

      {/* Interactive Flashing Fairy Light Bulbs */}
      {Array.from({ length: bulbCount }).map((_, idx) => {
        const angle = idx * 1.35;
        const frac = idx / bulbCount;
        const y = 0.28 + frac * 1.38;
        const r = (1 - frac * 0.66) * 0.5;
        const col = bulbColors[idx % bulbColors.length]!;
        return (
          <mesh
            key={idx}
            ref={(el) => {
              bulbMeshRefs.current[idx] = el;
            }}
            position={[Math.cos(angle) * r, y, Math.sin(angle) * r]}
          >
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial
              ref={(el) => {
                bulbMatRefs.current[idx] = el;
              }}
              color={lightsOn ? col : '#94a3b8'}
              emissive={lightsOn ? col : '#000000'}
              emissiveIntensity={lightsOn ? 2.2 : 0}
            />
          </mesh>
        );
      })}

      {/* Tree topper: Purple Bow (Front Bay Window Tree) or Gold Star */}
      {purpleBow ? (
        <group position={[0, 1.88, 0]}>
          <mesh position={[-0.1, 0, 0]} rotation={[0, 0, 0.35]}>
            <boxGeometry args={[0.2, 0.12, 0.08]} />
            <meshStandardMaterial
              color="#581c87"
              emissive={lightsOn ? '#a855f7' : '#000000'}
              emissiveIntensity={lightsOn ? 0.8 : 0}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.2, 0.12, 0.08]} />
            <meshStandardMaterial
              color="#581c87"
              emissive={lightsOn ? '#a855f7' : '#000000'}
              emissiveIntensity={lightsOn ? 0.8 : 0}
              roughness={0.5}
            />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 1.9, 0]}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshStandardMaterial
            color={lightsOn ? '#fde047' : '#ca8a04'}
            emissive={lightsOn ? '#facc15' : '#000000'}
            emissiveIntensity={lightsOn ? 1.8 : 0}
          />
        </mesh>
      )}

      {/* Flashing festive tree glow light when active */}
      {lightsOn && (
        <pointLight
          ref={treeLightRef}
          position={[0, 1.1, 0]}
          color={colorfulLights ? '#f472b6' : '#fde047'}
          intensity={2.0}
          distance={3.6}
        />
      )}

      {/* Generous invisible hitbox for easy tapping */}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.7, 0.75, 2.1, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/**
 * Zone 4 & 5: Cutaway Interior Partitions, Entrance Hallway (Stairs + WC + Front Door),
 * and Front Living Room / Snug (Beige L-Chaise Sofa, Sideboard, TV, Bay Window Tree)
 * Extracted from `IMG_0190.MOV` (00:08 – 00:21)
 */
function HallwayAndFrontSnugZones({
  wallColor,
  tvOn,
  treeLightsOn,
  onToggleTv,
  onToggleTreeLights,
  onClimbableClick,
}: {
  wallColor: string;
  tvOn: boolean;
  treeLightsOn: boolean;
  onToggleTv: () => void;
  onToggleTreeLights: () => void;
  onClimbableClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const partitionHeight = 1.32;

  return (
    <group name="hallway-and-front-snug">
      {/* === CUTAWAY INTERIOR PARTITION WALLS (height = 1.32 so camera sees clearly into every room!) === */}
      {/* Partition 1: Rear Kitchen/Playroom <-> Front Hallway & Snug (z = 1.8, open doorway at x in [-7.0, -5.4]) */}
      <mesh position={[-8.0, partitionHeight / 2, 1.8]} castShadow receiveShadow>
        <boxGeometry args={[2.0, partitionHeight, 0.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.75} />
      </mesh>
      <mesh position={[1.8, partitionHeight / 2, 1.8]} castShadow receiveShadow>
        <boxGeometry args={[14.4, partitionHeight, 0.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.75} />
      </mesh>
      {/* Open white hallway door leaf at x = -5.45, z = 1.35 */}
      <mesh position={[-5.45, 0.64, 1.25]} rotation={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.08, 1.28, 0.95]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>

      {/* Partition 2: Hallway <-> Front Snug (x = -4.5, z in [1.8, 8.0], open doorway at z in [3.4, 5.0]) */}
      <mesh position={[-4.5, partitionHeight / 2, 2.6]} castShadow receiveShadow>
        <boxGeometry args={[0.2, partitionHeight, 1.6]} />
        <meshStandardMaterial color={wallColor} roughness={0.75} />
      </mesh>
      <mesh position={[-4.5, partitionHeight / 2, 6.5]} castShadow receiveShadow>
        <boxGeometry args={[0.2, partitionHeight, 3.0]} />
        <meshStandardMaterial color={wallColor} roughness={0.75} />
      </mesh>

      {/* === ZONE 4: ENTRANCE HALLWAY, STAIRCASE & WC (x in [-9, -4.5], z in [1.8, 8.0] — video 00:10 – 00:15) === */}
      {/* Ascending White Staircase with Black Handrail along West Wall (NON-CLIMBABLE) */}
      <group position={[-8.35, 0, 2.2]} onClick={onClimbableClick}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <group key={idx} position={[0, (idx + 1) * 0.2, idx * 0.34]}>
            <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.05, (idx + 1) * 0.2, 0.34]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.45} />
            </mesh>
            {/* White vertical spindle */}
            <mesh position={[0.46, 0.38, 0]} castShadow>
              <boxGeometry args={[0.045, 0.75, 0.045]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
        {/* Sleek black sloped handrail */}
        <mesh position={[0.46, 1.25, 1.18]} rotation={[-0.53, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 0.07, 3.15]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} />
        </mesh>
      </group>

      {/* Downstairs Cloakroom / WC Nook (NON-CLIMBABLE) */}
      <group position={[-8.05, 0, 6.25]} onClick={onClimbableClick}>
        <mesh position={[0.7, 0.55, 0]} castShadow>
          <boxGeometry args={[0.14, 1.1, 1.5]} />
          <meshStandardMaterial color={wallColor} roughness={0.75} />
        </mesh>
        {/* White mini vanity basin */}
        <mesh position={[-0.25, 0.42, 0]} castShadow>
          <boxGeometry args={[0.48, 0.84, 0.56]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {/* Dark oval mirror */}
        <mesh position={[-0.78, 1.25, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.26, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.2} />
        </mesh>
      </group>

      {/* Hallway Console Shelf, Shoe Bench & White Front Entrance Door (z = 7.85, x = -6.1) */}
      <mesh position={[-4.65, 0.85, 6.2]} castShadow>
        <boxGeometry args={[0.22, 0.06, 1.1]} />
        <meshStandardMaterial color="#78350f" />
      </mesh>
      <mesh position={[-7.1, 0.24, 7.35]} castShadow>
        <boxGeometry args={[0.8, 0.46, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Low cutaway White Front Entrance Door frame + welcome mat */}
      <mesh position={[-6.0, 0.015, 7.35]} receiveShadow>
        <boxGeometry args={[1.3, 0.025, 0.75]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} />
      </mesh>
      <mesh position={[-6.0, 0.65, 7.9]} castShadow>
        <boxGeometry args={[1.35, 1.3, 0.16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} />
      </mesh>

      {/* === ZONE 5: FRONT LIVING ROOM / SNUG (x in [-4.5, 9.0], z in [1.8, 8.0] — video 00:16 – 00:21) === */}
      {/* Cozy Soft Plush Rug in Front Snug */}
      <mesh position={[2.2, 0.014, 4.7]} receiveShadow onClick={onClimbableClick}>
        <boxGeometry args={[4.4, 0.02, 3.2]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.85} />
      </mesh>

      {/* CLIMBABLE Beige / Taupe L-Shaped Chaise Sofa against z = 2.55 interior wall */}
      <group
        position={[2.6, 0, 2.65]}
        onClick={onClimbableClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Main 3-seat section */}
        <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.36, 0.96]} />
          <meshStandardMaterial color="#d6c7b8" roughness={0.7} />
        </mesh>
        {/* Left L-chaise lounge extension */}
        <mesh position={[-0.95, 0.26, 0.78]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.36, 0.85]} />
          <meshStandardMaterial color="#d6c7b8" roughness={0.7} />
        </mesh>
        {/* Back cushions */}
        <mesh position={[0, 0.62, -0.35]} castShadow>
          <boxGeometry args={[3.06, 0.52, 0.24]} />
          <meshStandardMaterial color="#cbbba8" roughness={0.7} />
        </mesh>
        {/* Armrests */}
        <mesh position={[-1.48, 0.48, 0.35]} castShadow>
          <boxGeometry args={[0.18, 0.42, 1.65]} />
          <meshStandardMaterial color="#cbbba8" roughness={0.7} />
        </mesh>
        <mesh position={[1.48, 0.48, 0]} castShadow>
          <boxGeometry args={[0.18, 0.42, 0.96]} />
          <meshStandardMaterial color="#cbbba8" roughness={0.7} />
        </mesh>
      </group>

      {/* CLIMBABLE Dark Coffee Table in front of Chaise Sofa */}
      <group
        position={[2.55, 0, 4.15]}
        onClick={onClimbableClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.06, 0.62]} />
          <meshStandardMaterial color="#292524" roughness={0.5} />
        </mesh>
        {[-0.48, 0.48].flatMap((tx) =>
          [-0.24, 0.24].map((tz, i) => (
            <mesh key={`${tx}-${i}`} position={[tx, 0.18, tz]} castShadow>
              <boxGeometry args={[0.05, 0.36, 0.05]} />
              <meshStandardMaterial color="#292524" />
            </mesh>
          ))
        )}
      </group>

      {/* White & Oak Sideboard Cabinet + Sunflowers + Brass Floor Lamp (NON-CLIMBABLE) */}
      <group position={[7.95, 0, 4.3]} onClick={onClimbableClick}>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.78, 1.95]} />
          <meshStandardMaterial color="#d97706" roughness={0.55} />
        </mesh>
        <mesh position={[-0.35, 0.46, 0]}>
          <boxGeometry args={[0.03, 0.7, 1.85]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
        {/* Vase with cheerful yellow sunflowers */}
        <mesh position={[0, 0.96, 0.45]} castShadow>
          <cylinderGeometry args={[0.1, 0.08, 0.24, 10]} />
          <meshStandardMaterial color="#fef3c7" />
        </mesh>
        <mesh position={[0, 1.18, 0.45]} castShadow>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color="#facc15" roughness={0.5} />
        </mesh>
        {/* Tall floor lamp */}
        <mesh position={[0, 0.95, -1.35]}>
          <cylinderGeometry args={[0.025, 0.025, 1.9, 8]} />
          <meshStandardMaterial color="#ca8a04" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.92, -1.35]}>
          <coneGeometry args={[0.24, 0.22, 14, 1, true]} />
          <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.6} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Interactive Snug Wall TV + Soundbar + Nested Oak Tables on x = -4.5 Partition (NON-CLIMBABLE) */}
      <group position={[-4.34, 0, 6.35]} onClick={(e) => e.stopPropagation()}>
        <group position={[0.04, 1.02, 0]}>
          <InteractiveCartoonTv width={1.65} height={0.92} tvOn={tvOn} onToggle={onToggleTv} />
        </group>
        {/* Soundbar */}
        <mesh position={[0.06, 0.46, 0]}>
          <boxGeometry args={[0.07, 0.07, 1.25]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Nested oak tables underneath */}
        <mesh position={[0.38, 0.34, 0]} castShadow>
          <boxGeometry args={[0.55, 0.05, 1.1]} />
          <meshStandardMaterial color="#b45309" roughness={0.55} />
        </mesh>
      </group>

      {/* Front Bay Window Alcove Sill + Interactive Flashing Bow-Topped Tree (z = 7.55, x = 2.5 — video 00:19) */}
      <group position={[2.5, 0, 7.55]}>
        <mesh position={[0, 0.28, 0.32]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.56, 0.35]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        <FestiveTree
          position={[0, 0, -0.15]}
          purpleBow
          lightsOn={treeLightsOn}
          onToggle={onToggleTreeLights}
        />
      </group>
    </group>
  );
}

function PlayCornerRug({
  rugColor,
  isActive,
  onRugClick,
}: {
  rugColor: string;
  isActive: boolean;
  onRugClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const magicRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (magicRingRef.current) {
      magicRingRef.current.rotation.z = state.clock.elapsedTime * 0.8;
      const pulse = isActive ? 1 + Math.sin(state.clock.elapsedTime * 5) * 0.05 : 1;
      magicRingRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={[3.6, 0.02, -0.6]} onClick={onRugClick}>
      <mesh receiveShadow>
        <cylinderGeometry args={[1.48, 1.5, 0.022, 36]} />
        <meshStandardMaterial color="#facc15" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <cylinderGeometry args={[1.2, 1.22, 0.022, 36]} />
        <meshStandardMaterial color={rugColor} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.016, 0]} receiveShadow>
        <cylinderGeometry args={[0.84, 0.86, 0.022, 36]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.024, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.022, 5]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive={isActive ? '#facc15' : '#000000'}
          emissiveIntensity={isActive ? 0.6 : 0}
          roughness={0.6}
        />
      </mesh>

      <mesh ref={magicRingRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.56, isActive ? 0.05 : 0.024, 12, 40]} />
        <meshStandardMaterial
          color={isActive ? '#fde047' : '#f472b6'}
          emissive={isActive ? '#facc15' : '#000000'}
          emissiveIntensity={isActive ? 1.3 : 0}
        />
      </mesh>
    </group>
  );
}

function TapTargetRing({ position }: { position: [number, number, number] | null }) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ringRef.current) {
      const s = 0.85 + Math.sin(state.clock.elapsedTime * 7) * 0.14;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  if (!position) return null;

  return (
    <mesh
      ref={ringRef}
      position={[position[0], position[1], position[2]]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[0.2, 0.3, 24]} />
      <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
    </mesh>
  );
}

export interface RoomSceneProps {
  onEnterPlayCorner?: () => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  unlockedPropIds?: string[];
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}

export function RoomScene({
  onEnterPlayCorner,
  onWordTap,
  unlockedPropIds,
  onPlayfulAction,
}: RoomSceneProps) {
  const wallColor = useRoomStore((s) => s.currentState.wallColor);
  const floorColor = useRoomStore((s) => s.currentState.floorColor);
  const rugColor = useRoomStore((s) => s.currentState.rugColor);
  const interactables = useRoomStore((s) => s.currentState.interactables);
  const props = useRoomStore((s) => s.currentState.props);
  const isOnPlayCorner = useRoomStore((s) => s.isOnPlayCorner);

  const moveCharacter = useRoomStore((s) => s.moveCharacter);
  const toggleInteractable = useRoomStore((s) => s.toggleInteractable);

  const [tapTarget, setTapTarget] = useState<[number, number, number] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleWalkTo = (pt: [number, number, number]) => {
    const clamped = clampWalkTargetToWalkable([pt[0], 0, pt[2]], props);
    const surfaceY = getClimbableSurfaceHeight(clamped[0], clamped[2], props);
    moveCharacter(clamped);
    setTapTarget([clamped[0], surfaceY + 0.028, clamped[2]]);
  };

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    handleWalkTo([e.point.x, 0, e.point.z]);
  };

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        shadows
        camera={{ position: [14.2, 14.5, 14.2], fov: 35 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[interactables.blindsOpen ? '#fef9c3' : '#e0e7ff']} />

        <DollhouseCameraRig containerRef={containerRef} />
        <DynamicRoomLighting blindsOpen={interactables.blindsOpen} />

        {/* === CLICKABLE 18x16 PORCELAIN TILE FLOOR === */}
        <group>
          <mesh position={[0, -0.14, 0]} receiveShadow onClick={handleFloorClick}>
            <boxGeometry args={[18, 0.28, 16]} />
            <meshStandardMaterial color={floorColor} roughness={0.62} />
          </mesh>

          {/* Large modern 2x2 porcelain tile grout lines */}
          {[-7, -5, -3, -1, 1, 3, 5, 7].map((x) => (
            <mesh key={`gx-${x}`} position={[x, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.02, 16]} />
              <meshBasicMaterial color="#64748b" transparent opacity={0.16} />
            </mesh>
          ))}
          {[-6, -4, -2, 0, 2, 4, 6].map((z) => (
            <mesh key={`gz-${z}`} position={[0, 0.003, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[18, 0.02]} />
              <meshBasicMaterial color="#64748b" transparent opacity={0.16} />
            </mesh>
          ))}
        </group>

        {/* === TWO TALL OUTER CUTAWAY BACK WALLS === */}
        {/* 1. West Tall Back Wall (x = -9.0, z in [-8.12, 8.0]) */}
        <group>
          <mesh position={[-9.0, 1.9, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 3.8, 16.12]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          <mesh position={[-9.0, 3.83, -0.06]}>
            <boxGeometry args={[0.28, 0.08, 16.16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>

        {/* 2. North Rear Garden Wall (z = -8.0, x in [-9.12, 9.0]) with cutouts for Sink Window & Bi-Fold Doors */}
        <group>
          {/* Far-left corner pier: x from -9.12 to -7.32 */}
          <mesh position={[-8.22, 1.9, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 3.8, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          {/* Below & above Kitchen Sink Window (x from -7.32 to -5.08, opening y in [1.35, 2.75]) */}
          <mesh position={[-6.2, 0.675, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[2.24, 1.35, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          <mesh position={[-6.2, 3.275, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[2.24, 1.05, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          {/* Pier between Sink Window and Patio Bi-Fold Doors: x from -5.08 to -3.8 */}
          <mesh position={[-4.44, 1.9, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[1.28, 3.8, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          {/* Header above Patio Bi-Fold Doors (x from -3.8 to 1.4, y from 3.0 to 3.8) */}
          <mesh position={[-1.2, 3.4, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 0.8, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          {/* Open North Garden Archway (x from 1.4 to 3.8, clearance y in [0, 1.88] under Trophy Shelf) */}
          <mesh position={[2.6, 2.84, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 1.92, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          <mesh position={[1.44, 0.94, -8.0]} castShadow>
            <boxGeometry args={[0.1, 1.88, 0.28]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
          <mesh position={[3.76, 0.94, -8.0]} castShadow>
            <boxGeometry args={[0.1, 1.88, 0.28]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
          <mesh position={[2.6, 1.86, -8.0]}>
            <boxGeometry args={[2.42, 0.09, 0.28]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
          {/* Right Dining & Playroom Wall: x from 3.8 to 9.0 */}
          <mesh position={[6.4, 1.9, -8.0]} castShadow receiveShadow>
            <boxGeometry args={[5.2, 3.8, 0.24]} />
            <meshStandardMaterial color={wallColor} roughness={0.8} />
          </mesh>
          {/* Top cap */}
          <mesh position={[-0.06, 3.83, -8.0]}>
            <boxGeometry args={[18.16, 0.08, 0.28]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>

        {/* === INTERACTIVE 3-PANEL GARDEN BI-FOLD DOORS WITH BUNTING & ANIMATED BLINDS === */}
        <GardenBifoldPatioDoors
          blindsOpen={interactables.blindsOpen}
          onToggle={() => toggleInteractable('blindsOpen')}
        />

        {/* === ZONE 1: MODERN KITCHEN, FRIDGE, TWIN OVENS, HOB, SINK & ISLAND === */}
        <ModernKitchenZone
          blindsOpen={interactables.blindsOpen}
          ovenOn={interactables.ovenOn}
          sinkRunning={interactables.sinkRunning}
          fridgeDispensing={interactables.fridgeDispensing}
          onToggleBlinds={() => toggleInteractable('blindsOpen')}
          onToggleOven={() => toggleInteractable('ovenOn')}
          onToggleSink={() => toggleInteractable('sinkRunning')}
          onToggleFridge={() => toggleInteractable('fridgeDispensing')}
        />

        {/* === ZONE 2 & 3: DINING TABLE, WORLD MAP, SUN-CUSHION CUBBY, PLAYROOM TV, TREE & MINI PIANO === */}
        <DiningAndFamilyPlayZone
          tvOn={interactables.tvOn}
          treeLightsOn={interactables.treeLightsOn}
          onToggleTv={() => toggleInteractable('tvOn')}
          onToggleTreeLights={() => toggleInteractable('treeLightsOn')}
          onClimbableClick={handleFloorClick}
        />

        {/* === ZONE 4 & 5: INTERIOR PARTITIONS, HALLWAY STAIRS & WC, AND FRONT LIVING ROOM / SNUG === */}
        <HallwayAndFrontSnugZones
          wallColor={wallColor}
          tvOn={interactables.tvOn}
          treeLightsOn={interactables.treeLightsOn}
          onToggleTv={() => toggleInteractable('tvOn')}
          onToggleTreeLights={() => toggleInteractable('treeLightsOn')}
          onClimbableClick={handleFloorClick}
        />

        {/* === EXPANDED "PLAY CORNER" RUG AT [3.6, 0.02, -0.6] === */}
        <PlayCornerRug
          rugColor={rugColor}
          isActive={isOnPlayCorner}
          onRugClick={handleFloorClick}
        />

        {/* === FLOOR TAP TARGET INDICATOR === */}
        <TapTargetRing position={tapTarget} />

        {/* === EXPANDED 36x33 AEGEAN VILLAGE ESTATE (EAST WING, NORTH GARDEN, SOUTH BEACH) === */}
        <VillageExpansionWorld
          onWalkTo={handleWalkTo}
          onWordTap={onWordTap}
          unlockedPropIds={unlockedPropIds}
          onPlayfulAction={onPlayfulAction}
        />

        {/* === CYCLADIC MARBLE TROPHY SHELF ALCOVE === */}
        <VillageTrophyShelf />

        {/* === CUSTOMIZABLE PROPS === */}
        <PropCatalog />

        {/* === STYLIZED CHARACTER + DOORWAY PATHFINDING === */}
        <Character onEnterPlayCorner={onEnterPlayCorner} />
      </Canvas>
    </div>
  );
}

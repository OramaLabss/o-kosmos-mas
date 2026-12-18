import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { setPointerCursor } from '../canvasCursor';

export function DynamicRoomLighting({ blindsOpen }: { blindsOpen: boolean }) {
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
        dt * 4.5,
      );
    }
    const targetOpacity = blindsOpen ? 0.22 : 0.0;
    if (sunPatchMatRef.current) {
      sunPatchMatRef.current.opacity = THREE.MathUtils.lerp(
        sunPatchMatRef.current.opacity,
        targetOpacity,
        dt * 4.5,
      );
    }
    if (sinkSunPatchMatRef.current) {
      sinkSunPatchMatRef.current.opacity = THREE.MathUtils.lerp(
        sinkSunPatchMatRef.current.opacity,
        targetOpacity,
        dt * 4.5,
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
export function GardenBifoldPatioDoors({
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
 * Kitchen Window above the sink (`x = -6.2, y = 2.05, z = -8.0`) with an animated
 * Venetian blind synchronized with `blindsOpen` on the Garden Bi-Fold Patio Doors.
 */
export function KitchenSinkWindowWithBlinds({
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

import { useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { setPointerCursor } from '../canvasCursor';

export interface InteractiveWordMeshProps {
  wordId: GreekAudioId;
  onWordTap?: (wordId: GreekAudioId) => void;
  onAlsoWalkTo?: (pt: [number, number, number]) => void;
  onExtraClick?: () => void;
  position?: [number, number, number];
  rotation?: [number, number, number];
  children: ReactNode;
}

/**
 * Lightweight wrapper for every Greek-speaking 3D object & pet animal.
 * Sets pointer cursor on hover, triggers a playful scale bounce on tap,
 * stops event propagation, and invokes `onWordTap(wordId)`.
 */
export function InteractiveWordMesh({
  wordId,
  onWordTap,
  onAlsoWalkTo,
  onExtraClick,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  children,
}: InteractiveWordMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bounceRef = useRef(0);

  useFrame((_state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    if (bounceRef.current > 0) {
      bounceRef.current = Math.max(0, bounceRef.current - Math.min(delta, 0.05) * 4.2);
      const pulse = 1 + Math.sin(bounceRef.current * Math.PI) * 0.16;
      group.scale.setScalar(pulse);
    } else if (group.scale.x !== 1) {
      group.scale.setScalar(1);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    bounceRef.current = 1;
    onWordTap?.(wordId);
    onExtraClick?.();
    if (onAlsoWalkTo) {
      onAlsoWalkTo([e.point.x, e.point.y, e.point.z]);
    }
  };

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerCursor(true);
      }}
      onPointerOut={() => setPointerCursor(false)}
    >
      {children}
    </group>
  );
}

/**
 * Pre-allocated rising cluster of 3 golden/coral heart-star particles.
 * Zero per-frame allocations: stays hidden until `timerRef.current > 0`.
 */
export function RisingSparkleCluster({
  timerRef,
  duration,
  baseY = 0.65,
  variant = 'hearts',
}: {
  timerRef: { current: number };
  duration: number;
  baseY?: number;
  variant?: 'hearts' | 'stars';
}) {
  const groupRef = useRef<THREE.Group>(null);
  const p0Ref = useRef<THREE.Mesh>(null);
  const p1Ref = useRef<THREE.Mesh>(null);
  const p2Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const remaining = timerRef.current;
    if (remaining <= 0) {
      if (group.visible) group.visible = false;
      return;
    }
    if (!group.visible) group.visible = true;

    const p = 1 - remaining / duration;
    const t = state.clock.elapsedTime;
    const scaleEnv = Math.sin(p * Math.PI);
    const meshes = [p0Ref.current, p1Ref.current, p2Ref.current];
    const offsets = [-0.26, 0, 0.26];
    const zOffsets = [0.12, -0.14, 0.08];

    for (let i = 0; i < 3; i++) {
      const mesh = meshes[i];
      if (!mesh) continue;
      const stagger = Math.min(1, Math.max(0, p * 1.18 - i * 0.1));
      mesh.position.set(
        offsets[i] * (0.6 + stagger * 0.9) + Math.sin(t * 6 + i * 2) * 0.05,
        baseY + stagger * 0.92 + i * 0.08,
        zOffsets[i] * (0.6 + stagger * 0.8),
      );
      mesh.rotation.y = t * 4.5 + i * 1.4;
      mesh.rotation.x = t * 2.2 + i;
      const s = Math.max(0.001, scaleEnv * (i === 1 ? 1.15 : 0.92));
      mesh.scale.setScalar(s);
    }
  });

  const isStars = variant === 'stars';

  return (
    <group ref={groupRef} visible={false}>
      <mesh ref={p0Ref}>
        {isStars ? <octahedronGeometry args={[0.085, 0]} /> : <sphereGeometry args={[0.07, 10, 10]} />}
        <meshStandardMaterial
          color={isStars ? '#fde047' : '#fb7185'}
          emissive={isStars ? '#f59e0b' : '#f43f5e'}
          emissiveIntensity={0.75}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={p1Ref}>
        <octahedronGeometry args={[0.095, 0]} />
        <meshStandardMaterial
          color="#fde047"
          emissive="#facc15"
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={p2Ref}>
        {isStars ? <octahedronGeometry args={[0.08, 0]} /> : <sphereGeometry args={[0.068, 10, 10]} />}
        <meshStandardMaterial
          color={isStars ? '#fef08a' : '#fb923c'}
          emissive={isStars ? '#eab308' : '#f97316'}
          emissiveIntensity={0.75}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

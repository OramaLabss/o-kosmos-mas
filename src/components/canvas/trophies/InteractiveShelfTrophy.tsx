import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VillageTrophyDef } from '../../../core/villageTrophies';
import { playGreekAudio } from '../../../services/mythAudio';
import { showToast } from '../../../store/useToastStore';
import { setPointerCursor } from '../canvasCursor';
import { TrophyMeshModel } from './TrophyMeshModel';

export function InteractiveShelfTrophy({
  trophy,
  slotX,
  index,
}: {
  trophy: VillageTrophyDef;
  slotX: number;
  index: number;
}) {
  const animRef = useRef<THREE.Group>(null);
  const spinStartRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    const group = animRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;

    const idleBob = Math.sin(t * 2.2 + index * 0.9) * 0.022;
    const idleSway = Math.sin(t * 1.4 + index * 1.1) * 0.08;

    let hopY = 0;
    let spinY = 0;
    let popScale = hovered ? 1.1 : 1.0;

    if (spinStartRef.current !== null) {
      const elapsed = (performance.now() - spinStartRef.current) / 1000;
      const duration = 0.78;
      if (elapsed < duration) {
        const p = elapsed / duration;
        spinY = p * Math.PI * 2;
        hopY = Math.sin(p * Math.PI) * 0.28;
        popScale = 1 + Math.sin(p * Math.PI) * 0.2;
      } else {
        spinStartRef.current = null;
      }
    }

    group.position.y = 0.045 + idleBob + hopY;
    group.rotation.y = idleSway + spinY;
    group.scale.setScalar(popScale);
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    spinStartRef.current = performance.now();
    playGreekAudio(trophy.audioId);
    showToast({
      message: trophy.giftNameEl,
      subMessage: `${trophy.giftNameEn} • ${trophy.sourceLabelEn}`,
      tone: 'gold',
    });
  };

  return (
    <group position={[slotX, 0.045, 0.03]}>
      {/* Mini Cycladic marble & gold trophy pedestal */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.22, 0.04, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.041, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.008, 16]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={hovered ? 0.65 : 0.25}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>

      {/* Animated stylized 3D trophy */}
      <group ref={animRef} position={[0, 0.045, 0]}>
        <TrophyMeshModel kind={trophy.meshKind} accentHex={trophy.accentHex} />
      </group>

      {/* Generous kid-friendly touch/click hitbox */}
      <mesh
        position={[0, 0.26, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          setPointerCursor(true);
        }}
        onPointerOut={() => {
          setHovered(false);
          setPointerCursor(false);
        }}
      >
        <cylinderGeometry args={[0.26, 0.26, 0.56, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

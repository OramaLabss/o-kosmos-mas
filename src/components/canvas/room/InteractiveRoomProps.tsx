import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { setPointerCursor } from '../canvasCursor';

/**
 * Animated 3D Kid Cartoon Screen mounted on the front (+X local normal) of an interactive TV!
 * When `tvOn` is true, renders a glowing sky, rolling green hills, pulsing sun, drifting cloud,
 * and a hopping colorful toy rocket/buddy + room-facing screen glow.
 */
export function InteractiveCartoonTv({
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

export function FestiveTree({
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

export function PlayCornerRug({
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

export function TapTargetRing({ position }: { position: [number, number, number] | null }) {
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

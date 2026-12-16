import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../core/villageStarShop';

function setPointerCursor(active: boolean) {
  document.body.style.cursor = active ? 'pointer' : 'auto';
}

interface InteractiveWordMeshProps {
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
function InteractiveWordMesh({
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
 * Animated Hanging Moon & Stars Mobile above the Aegean Bed.
 */
function MoonStarsMobile({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
  const mobileRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (mobileRef.current) {
      mobileRef.current.rotation.y = state.clock.elapsedTime * 0.45;
      mobileRef.current.position.y = 2.45 + Math.sin(state.clock.elapsedTime * 1.4) * 0.04;
    }
  });

  return (
    <group ref={mobileRef} position={[16.4, 2.45, -5.6]}>
      {/* Wooden mobile crossbar */}
      <mesh castShadow>
        <cylinderGeometry args={[0.02, 0.02, 1.05, 8]} />
        <meshStandardMaterial color="#b45309" roughness={0.6} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.95, 8]} />
        <meshStandardMaterial color="#b45309" roughness={0.6} />
      </mesh>

      {/* Crescent Moon (word_feggari) */}
      <InteractiveWordMesh wordId="word_feggari" onWordTap={onWordTap} position={[0, -0.32, 0]}>
        <mesh rotation={[0, 0, 0.4]} castShadow>
          <torusGeometry args={[0.16, 0.05, 10, 20, Math.PI * 1.35]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#facc15"
            emissiveIntensity={0.35}
            roughness={0.3}
          />
        </mesh>
      </InteractiveWordMesh>

      {/* Hanging Golden Stars (word_asteri) */}
      {[
        [-0.38, -0.25, 0.12],
        [0.38, -0.28, -0.1],
        [0, -0.22, 0.38],
      ].map(([sx, sy, sz], idx) => (
        <InteractiveWordMesh
          key={idx}
          wordId="word_asteri"
          onWordTap={onWordTap}
          position={[sx, sy, sz]}
        >
          <mesh rotation={[0.4, idx * 0.8, 0]} castShadow>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fbbf24"
              emissiveIntensity={0.45}
              roughness={0.25}
            />
          </mesh>
        </InteractiveWordMesh>
      ))}
    </group>
  );
}

/**
 * Pre-allocated rising cluster of 3 golden/coral heart-star particles.
 * Zero per-frame allocations: stays hidden until `timerRef.current > 0`.
 */
function RisingSparkleCluster({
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

/**
 * Animated Garden Pets: Puppy (word_skilos), Cozy Cat (word_gata),
 * Fluffy Sheep (word_provato), and Fluttering Butterfly (word_petalouda).
 * Clicking any pet triggers a 1.6s joyful hop + wiggle/spin + rising heart-star sparkles.
 */
function AnimatedGardenPets({
  onWordTap,
  onPlayfulAction,
  puppyTimerRef,
}: {
  onWordTap?: (wordId: GreekAudioId) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
  puppyTimerRef: { current: number };
}) {
  const puppyTailRef = useRef<THREE.Mesh>(null);
  const puppyBodyRef = useRef<THREE.Group>(null);
  const catBodyRef = useRef<THREE.Group>(null);
  const catTailRef = useRef<THREE.Mesh>(null);
  const sheepHeadRef = useRef<THREE.Group>(null);
  const sheepBodyRef = useRef<THREE.Group>(null);
  const butterflyOrbitRef = useRef<THREE.Group>(null);
  const butterflyLeftWingRef = useRef<THREE.Mesh>(null);
  const butterflyRightWingRef = useRef<THREE.Mesh>(null);

  const catTimerRef = useRef(0);
  const sheepTimerRef = useRef(0);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (puppyTimerRef.current > 0) {
      puppyTimerRef.current = Math.max(0, puppyTimerRef.current - dt);
    }
    if (catTimerRef.current > 0) {
      catTimerRef.current = Math.max(0, catTimerRef.current - dt);
    }
    if (sheepTimerRef.current > 0) {
      sheepTimerRef.current = Math.max(0, sheepTimerRef.current - dt);
    }

    // Puppy animation + joyful hop/spin
    if (puppyTimerRef.current > 0) {
      const p = 1 - puppyTimerRef.current / 1.6;
      if (puppyTailRef.current) {
        puppyTailRef.current.rotation.z = Math.sin(t * 24) * 0.72;
      }
      if (puppyBodyRef.current) {
        puppyBodyRef.current.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.34;
        puppyBodyRef.current.rotation.y = p * Math.PI * 2 + Math.sin(p * Math.PI * 6) * 0.18;
      }
    } else {
      if (puppyTailRef.current) {
        puppyTailRef.current.rotation.z = Math.sin(t * 9) * 0.48;
      }
      if (puppyBodyRef.current) {
        puppyBodyRef.current.position.y = Math.abs(Math.sin(t * 3.2)) * 0.04;
        puppyBodyRef.current.rotation.y = 0;
      }
    }

    // Cat animation + happy hop/wiggle
    if (catTimerRef.current > 0) {
      const p = 1 - catTimerRef.current / 1.6;
      if (catBodyRef.current) {
        catBodyRef.current.position.y = Math.abs(Math.sin(p * Math.PI * 2.5)) * 0.28;
        catBodyRef.current.rotation.y = Math.sin(p * Math.PI * 4) * 0.58;
        catBodyRef.current.scale.y = 1 + Math.sin(p * Math.PI * 5) * 0.14;
      }
      if (catTailRef.current) {
        catTailRef.current.rotation.z = Math.sin(t * 16) * 0.58;
      }
    } else {
      if (catBodyRef.current) {
        catBodyRef.current.position.y = 0;
        catBodyRef.current.rotation.y = 0;
        catBodyRef.current.scale.y = 1 + Math.sin(t * 2.2) * 0.035;
      }
      if (catTailRef.current) {
        catTailRef.current.rotation.z = Math.sin(t * 2.1) * 0.25;
      }
    }

    // Sheep animation + bouncy wool-hop/wiggle
    if (sheepTimerRef.current > 0) {
      const p = 1 - sheepTimerRef.current / 1.6;
      if (sheepBodyRef.current) {
        sheepBodyRef.current.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.3;
        sheepBodyRef.current.rotation.y = Math.sin(p * Math.PI * 4) * 0.45;
      }
      if (sheepHeadRef.current) {
        sheepHeadRef.current.rotation.x = -0.1 + Math.sin(p * Math.PI * 6) * 0.24;
      }
    } else {
      if (sheepHeadRef.current) {
        sheepHeadRef.current.rotation.x = 0.25 + Math.sin(t * 1.8) * 0.18;
      }
      if (sheepBodyRef.current) {
        sheepBodyRef.current.position.y = Math.sin(t * 1.8) * 0.015;
        sheepBodyRef.current.rotation.y = 0;
      }
    }

    if (butterflyOrbitRef.current) {
      const angle = t * 1.1;
      butterflyOrbitRef.current.position.set(
        6.5 + Math.cos(angle) * 0.85,
        1.05 + Math.sin(t * 3.4) * 0.14,
        -10.9 + Math.sin(angle * 2) * 0.45
      );
      butterflyOrbitRef.current.rotation.y = -angle + Math.PI / 2;
    }
    if (butterflyLeftWingRef.current && butterflyRightWingRef.current) {
      const flap = Math.sin(t * 14) * 0.65;
      butterflyLeftWingRef.current.rotation.z = flap;
      butterflyRightWingRef.current.rotation.z = -flap;
    }
  });

  return (
    <group name="garden-animated-pets">
      {/* Wooden Kennel (solid obstacle at [-6.8, 0, -14.2]) */}
      <group position={[-6.8, 0, -14.2]}>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.72, 1.0]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
        {/* Pitched Cycladic roof */}
        <mesh position={[-0.32, 0.86, 0]} rotation={[0, 0, 0.55]} castShadow>
          <boxGeometry args={[0.78, 0.08, 1.12]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.55} />
        </mesh>
        <mesh position={[0.32, 0.86, 0]} rotation={[0, 0, -0.55]} castShadow>
          <boxGeometry args={[0.78, 0.08, 1.12]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.55} />
        </mesh>
        {/* Dark arched doorway */}
        <mesh position={[0.58, 0.28, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.24, 14, 0, Math.PI]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0.58, 0.14, 0]}>
          <boxGeometry args={[0.02, 0.28, 0.48]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>

      {/* Puppy (word_skilos) beside kennel */}
      <InteractiveWordMesh
        wordId="word_skilos"
        onWordTap={onWordTap}
        onExtraClick={() => {
          puppyTimerRef.current = 1.6;
          onPlayfulAction?.('pet_puppy');
        }}
        position={[-5.5, 0, -13.7]}
        rotation={[0, 0.45, 0]}
      >
        <RisingSparkleCluster timerRef={puppyTimerRef} duration={1.6} baseY={0.62} variant="hearts" />
        <group ref={puppyBodyRef}>
          {/* Torso */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <capsuleGeometry args={[0.14, 0.26, 6, 10]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.6} />
          </mesh>
          {/* Legs */}
          {[
            [-0.08, 0.09, 0.1],
            [0.08, 0.09, 0.1],
            [-0.08, 0.09, -0.1],
            [0.08, 0.09, -0.1],
          ].map(([lx, ly, lz], idx) => (
            <mesh key={idx} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.04, 0.035, 0.18, 8]} />
              <meshStandardMaterial color="#d97706" roughness={0.65} />
            </mesh>
          ))}
          {/* Head */}
          <mesh position={[0, 0.44, 0.15]} castShadow>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.55} />
          </mesh>
          {/* Floppy ears */}
          {[-0.12, 0.12].map((ex, idx) => (
            <mesh key={idx} position={[ex, 0.43, 0.13]} rotation={[0.2, 0, ex > 0 ? -0.35 : 0.35]} castShadow>
              <boxGeometry args={[0.05, 0.14, 0.08]} />
              <meshStandardMaterial color="#92400e" roughness={0.7} />
            </mesh>
          ))}
          {/* Nose & eyes */}
          <mesh position={[0, 0.42, 0.29]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} />
          </mesh>
          {[-0.055, 0.055].map((ex, idx) => (
            <mesh key={idx} position={[ex, 0.47, 0.26]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          ))}
          {/* Blue collar */}
          <mesh position={[0, 0.34, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.11, 0.02, 8, 16]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
          {/* Wagging tail */}
          <mesh ref={puppyTailRef} position={[0, 0.32, -0.18]} rotation={[0.7, 0, 0]} castShadow>
            <capsuleGeometry args={[0.03, 0.14, 4, 8]} />
            <meshStandardMaterial color="#d97706" />
          </mesh>
        </group>
      </InteractiveWordMesh>

      {/* Cozy Cat (word_gata) beside sunny stone bench */}
      <InteractiveWordMesh
        wordId="word_gata"
        onWordTap={onWordTap}
        onExtraClick={() => {
          catTimerRef.current = 1.6;
          onPlayfulAction?.('pet_cat');
        }}
        position={[-2.35, 0, -12.5]}
        rotation={[0, 0.7, 0]}
      >
        <RisingSparkleCluster timerRef={catTimerRef} duration={1.6} baseY={0.55} variant="hearts" />
        <group ref={catBodyRef}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <sphereGeometry args={[0.17, 14, 12]} />
            <meshStandardMaterial color="#fdba74" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.34, 0.11]} castShadow>
            <sphereGeometry args={[0.12, 14, 12]} />
            <meshStandardMaterial color="#fed7aa" roughness={0.6} />
          </mesh>
          {/* Pointy cat ears */}
          {[-0.075, 0.075].map((ex, idx) => (
            <mesh key={idx} position={[ex, 0.45, 0.1]} rotation={[0, 0, ex > 0 ? -0.25 : 0.25]} castShadow>
              <coneGeometry args={[0.045, 0.09, 4]} />
              <meshStandardMaterial color="#fb923c" />
            </mesh>
          ))}
          {/* Eyes & pink nose */}
          {[-0.045, 0.045].map((ex, idx) => (
            <mesh key={idx} position={[ex, 0.36, 0.215]}>
              <sphereGeometry args={[0.018, 8, 8]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          ))}
          <mesh position={[0, 0.33, 0.23]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#fb7185" />
          </mesh>
          {/* Curled swaying tail */}
          <mesh ref={catTailRef} position={[0, 0.18, -0.18]} rotation={[0.8, 0, 0]} castShadow>
            <capsuleGeometry args={[0.025, 0.18, 4, 8]} />
            <meshStandardMaterial color="#fb923c" />
          </mesh>
        </group>
      </InteractiveWordMesh>

      {/* Fluffy White Sheep (word_provato) grazing near olive tree */}
      <InteractiveWordMesh
        wordId="word_provato"
        onWordTap={onWordTap}
        onExtraClick={() => {
          sheepTimerRef.current = 1.6;
          onPlayfulAction?.('pet_sheep');
        }}
        position={[12.3, 0, -13.6]}
        rotation={[0, -0.6, 0]}
      >
        <RisingSparkleCluster timerRef={sheepTimerRef} duration={1.6} baseY={0.68} variant="hearts" />
        <group ref={sheepBodyRef}>
          {/* Legs */}
          {[
            [-0.12, 0.12, 0.14],
            [0.12, 0.12, 0.14],
            [-0.12, 0.12, -0.14],
            [0.12, 0.12, -0.14],
          ].map(([lx, ly, lz], idx) => (
            <mesh key={idx} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.038, 0.034, 0.24, 8]} />
              <meshStandardMaterial color="#334155" roughness={0.7} />
            </mesh>
          ))}
          {/* Fluffy wool clusters */}
          <mesh position={[0, 0.36, 0]} castShadow>
            <sphereGeometry args={[0.26, 14, 14]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
          <mesh position={[0.08, 0.38, -0.12]} castShadow>
            <sphereGeometry args={[0.2, 12, 12]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.85} />
          </mesh>
          <mesh position={[-0.08, 0.38, 0.1]} castShadow>
            <sphereGeometry args={[0.19, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} />
          </mesh>
          {/* Grazing Head */}
          <group ref={sheepHeadRef} position={[0, 0.42, 0.24]}>
            <mesh castShadow>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#334155" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.09, -0.02]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.85} />
            </mesh>
            {[-0.05, 0.05].map((ex, idx) => (
              <mesh key={idx} position={[ex, 0.03, 0.11]}>
                <sphereGeometry args={[0.018, 8, 8]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
            ))}
          </group>
        </group>
      </InteractiveWordMesh>

      {/* Fluttering Butterfly (word_petalouda) circling flowerbed 2 */}
      <group ref={butterflyOrbitRef} position={[6.5, 1.05, -10.9]}>
        <InteractiveWordMesh wordId="word_petalouda" onWordTap={onWordTap}>
          <mesh castShadow>
            <capsuleGeometry args={[0.022, 0.12, 4, 8]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh ref={butterflyLeftWingRef} position={[-0.08, 0.01, 0]} castShadow>
            <boxGeometry args={[0.16, 0.012, 0.2]} />
            <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.25} />
          </mesh>
          <mesh ref={butterflyRightWingRef} position={[0.08, 0.01, 0]} castShadow>
            <boxGeometry args={[0.16, 0.012, 0.2]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.25} />
          </mesh>
        </InteractiveWordMesh>
      </group>
    </group>
  );
}

/**
 * Animated Shimmering Aegean Sea, Jumping Dolphin (word_delfini), and Swimming Fish (word_psari).
 */
function AnimatedAegeanSea({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
  const seaRef = useRef<THREE.Mesh>(null);
  const dolphinRef = useRef<THREE.Group>(null);
  const fish1Ref = useRef<THREE.Group>(null);
  const fish2Ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (seaRef.current) {
      seaRef.current.position.y = -0.05 + Math.sin(t * 1.6) * 0.035;
    }
    if (dolphinRef.current) {
      const cycle = (t * 0.75) % (Math.PI * 2);
      const jump = Math.max(0, Math.sin(cycle));
      dolphinRef.current.position.y = 0.05 + jump * 0.95;
      dolphinRef.current.rotation.x = -Math.cos(cycle) * 0.55;
      dolphinRef.current.position.x = 9.5 + Math.sin(t * 0.4) * 1.1;
    }
    if (fish1Ref.current) {
      fish1Ref.current.position.x = 3.5 + Math.cos(t * 0.9) * 0.9;
      fish1Ref.current.position.z = 15.1 + Math.sin(t * 0.9) * 0.4;
      fish1Ref.current.rotation.y = -t * 0.9;
    }
    if (fish2Ref.current) {
      fish2Ref.current.position.x = 14.5 + Math.sin(t * 1.1) * 0.8;
      fish2Ref.current.position.z = 15.4 + Math.cos(t * 1.1) * 0.4;
      fish2Ref.current.rotation.y = t * 1.1;
    }
  });

  return (
    <group name="aegean-sea-and-wildlife">
      {/* Seafoam shallow edge */}
      <mesh position={[4.75, -0.02, 14.28]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[27.5, 0.42]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.75} roughness={0.25} />
      </mesh>

      {/* Shimmering Turquoise Aegean Sea (word_thalassa) */}
      <InteractiveWordMesh wordId="word_thalassa" onWordTap={onWordTap}>
        <mesh ref={seaRef} position={[4.75, -0.05, 15.5]} receiveShadow>
          <boxGeometry args={[27.5, 0.18, 2.6]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#0284c7"
            emissiveIntensity={0.22}
            roughness={0.18}
            metalness={0.12}
          />
        </mesh>
      </InteractiveWordMesh>

      {/* Jumping Aegean Dolphin (word_delfini) */}
      <group ref={dolphinRef} position={[9.5, 0.35, 15.3]}>
        <InteractiveWordMesh wordId="word_delfini" onWordTap={onWordTap}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.16, 0.62, 6, 12]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.25} metalness={0.15} />
          </mesh>
          {/* Dorsal fin */}
          <mesh position={[0, 0.18, -0.05]} rotation={[-0.3, 0, 0]} castShadow>
            <coneGeometry args={[0.07, 0.22, 4]} />
            <meshStandardMaterial color="#0284c7" roughness={0.3} />
          </mesh>
          {/* Snout */}
          <mesh position={[0, -0.02, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.07, 0.22, 10]} />
            <meshStandardMaterial color="#7dd3fc" roughness={0.3} />
          </mesh>
          {/* Tail fluke */}
          <mesh position={[0, 0, -0.45]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.04, 0.34, 0.16]} />
            <meshStandardMaterial color="#0284c7" roughness={0.3} />
          </mesh>
        </InteractiveWordMesh>
      </group>

      {/* Shimmering Fish 1 & 2 (word_psari) */}
      {[fish1Ref, fish2Ref].map((ref, idx) => (
        <group
          key={idx}
          ref={ref}
          position={[idx === 0 ? 3.5 : 14.5, 0.08, idx === 0 ? 15.1 : 15.4]}
        >
          <InteractiveWordMesh wordId="word_psari" onWordTap={onWordTap}>
            <mesh scale={[1.4, 0.9, 0.7]} castShadow>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial
                color={idx === 0 ? '#fb923c' : '#fde047'}
                emissive={idx === 0 ? '#f97316' : '#eab308'}
                emissiveIntensity={0.25}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[-0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.09, 0.14, 4]} />
              <meshStandardMaterial color={idx === 0 ? '#f97316' : '#facc15'} />
            </mesh>
          </InteractiveWordMesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Interactive Climbable Aegean Bed (word_krevati) with springy 1.2s boing bounce
 * on the mattress/pillows + rising golden sleepy stars.
 */
function AnimatedAegeanBed({
  onWordTap,
  onWalkTo,
  onPlayfulAction,
}: {
  onWordTap?: (wordId: GreekAudioId) => void;
  onWalkTo: (pt: [number, number, number]) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}) {
  const mattressRef = useRef<THREE.Group>(null);
  const bounceTimerRef = useRef(0);

  useFrame((_state, delta) => {
    if (bounceTimerRef.current <= 0) return;
    const dt = Math.min(delta, 0.05);
    bounceTimerRef.current = Math.max(0, bounceTimerRef.current - dt);

    const group = mattressRef.current;
    if (!group) return;

    if (bounceTimerRef.current <= 0) {
      group.position.y = 0;
      group.scale.set(1, 1, 1);
      return;
    }

    const p = 1 - bounceTimerRef.current / 1.2;
    const spring = Math.sin(p * Math.PI * 4) * Math.exp(-p * 2.6);
    group.position.y = Math.max(-0.04, spring * 0.24);
    group.scale.set(1 - spring * 0.05, 1 + spring * 0.16, 1 - spring * 0.05);
  });

  return (
    <InteractiveWordMesh
      wordId="word_krevati"
      onWordTap={onWordTap}
      onAlsoWalkTo={onWalkTo}
      onExtraClick={() => {
        bounceTimerRef.current = 1.2;
        onPlayfulAction?.('bounce_bed');
      }}
      position={[16.52, 0, -5.6]}
    >
      <RisingSparkleCluster timerRef={bounceTimerRef} duration={1.2} baseY={0.82} variant="stars" />

      {/* Bed base */}
      <mesh position={[-0.1, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.36, 1.85]} />
        <meshStandardMaterial color="#d97706" roughness={0.6} />
      </mesh>

      {/* Springy mattress, blanket & pillows */}
      <group ref={mattressRef}>
        <mesh position={[-0.12, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.2, 1.76]} />
          <meshStandardMaterial color="#ffffff" roughness={0.65} />
        </mesh>
        <mesh position={[-0.36, 0.47, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.21, 1.78]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.7} />
        </mesh>
        {[-0.42, 0.42].map((pz, idx) => (
          <mesh key={idx} position={[0.56, 0.6, pz]} castShadow>
            <boxGeometry args={[0.36, 0.12, 0.64]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* Headboard */}
      <mesh position={[0.98, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.82, 1.9]} />
        <meshStandardMaterial color="#1d74d2" roughness={0.5} />
      </mesh>
    </InteractiveWordMesh>
  );
}

/**
 * Interactive Climbable Wooden Fishing Boat (word_karavi) with 1.8s wave-rock,
 * forward glide bob & expanding turquoise foam splash ring around the hull.
 */
function AnimatedFishingBoat({
  onWordTap,
  onWalkTo,
  onPlayfulAction,
}: {
  onWordTap?: (wordId: GreekAudioId) => void;
  onWalkTo: (pt: [number, number, number]) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}) {
  const hullRef = useRef<THREE.Group>(null);
  const splashRingRef = useRef<THREE.Mesh>(null);
  const splashMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sailTimerRef = useRef(0);

  useFrame((_state, delta) => {
    if (sailTimerRef.current <= 0) return;
    const dt = Math.min(delta, 0.05);
    sailTimerRef.current = Math.max(0, sailTimerRef.current - dt);

    const hull = hullRef.current;
    const ring = splashRingRef.current;
    const mat = splashMatRef.current;

    if (sailTimerRef.current <= 0) {
      if (hull) {
        hull.position.set(0, 0, 0);
        hull.rotation.set(0, 0, 0);
      }
      if (ring) {
        ring.visible = false;
        ring.scale.setScalar(1);
      }
      if (mat) mat.opacity = 0;
      return;
    }

    const p = 1 - sailTimerRef.current / 1.8;
    const env = Math.sin(p * Math.PI);

    if (hull) {
      hull.rotation.z = Math.sin(p * Math.PI * 5) * 0.14 * env;
      hull.rotation.x = Math.cos(p * Math.PI * 4) * 0.09 * env;
      hull.position.y = Math.abs(Math.sin(p * Math.PI * 3)) * 0.16 * env;
      hull.position.x = Math.sin(p * Math.PI * 2) * 0.24 * env;
    }
    if (ring) {
      ring.visible = true;
      const expand = 0.72 + p * 1.15;
      ring.scale.set(expand * 1.25, expand * 0.85, 1);
    }
    if (mat) {
      mat.opacity = Math.max(0, (1 - p) * 0.82);
    }
  });

  return (
    <InteractiveWordMesh
      wordId="word_karavi"
      onWordTap={onWordTap}
      onAlsoWalkTo={onWalkTo}
      onExtraClick={() => {
        sailTimerRef.current = 1.8;
        onPlayfulAction?.('sail_boat');
      }}
      position={[12.5, 0, 12.8]}
    >
      {/* Expanding turquoise foam splash ring */}
      <mesh
        ref={splashRingRef}
        position={[0, 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.92, 1.18, 28]} />
        <meshBasicMaterial
          ref={splashMatRef}
          color="#67e8f9"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group ref={hullRef}>
        {/* Hull & Deck */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.48, 1.24]} />
          <meshStandardMaterial color="#ffffff" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.08, 1.08]} />
          <meshStandardMaterial color="#d97706" roughness={0.65} />
        </mesh>
        {/* Aegean blue gunwale stripe */}
        <mesh position={[0, 0.42, 0.63]}>
          <boxGeometry args={[2.52, 0.12, 0.04]} />
          <meshStandardMaterial color="#1d74d2" />
        </mesh>
        <mesh position={[0, 0.42, -0.63]}>
          <boxGeometry args={[2.52, 0.12, 0.04]} />
          <meshStandardMaterial color="#1d74d2" />
        </mesh>
        {/* Mast & white triangular sail */}
        <mesh position={[-0.2, 1.22, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 1.55, 8]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0.18, 1.32, 0]} rotation={[0, 0, -0.22]} castShadow>
          <coneGeometry args={[0.48, 1.1, 3]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>
    </InteractiveWordMesh>
  );
}

/**
 * Star Shop Prop: Colourful Aegean Diamond Kite swaying in the sea breeze (`prop_aegean_kite`).
 */
function AegeanKiteProp({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
  const kiteRef = useRef<THREE.Group>(null);
  const tail0Ref = useRef<THREE.Mesh>(null);
  const tail1Ref = useRef<THREE.Mesh>(null);
  const tail2Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (kiteRef.current) {
      kiteRef.current.position.y = 3.6 + Math.sin(t * 1.9) * 0.16;
      kiteRef.current.position.x = 5.2 + Math.cos(t * 1.2) * 0.14;
      kiteRef.current.rotation.z = Math.sin(t * 1.7) * 0.16;
      kiteRef.current.rotation.y = Math.sin(t * 1.1) * 0.22;
    }
    if (tail0Ref.current) tail0Ref.current.position.x = Math.sin(t * 4.2) * 0.1;
    if (tail1Ref.current) tail1Ref.current.position.x = Math.sin(t * 4.2 - 0.9) * 0.14;
    if (tail2Ref.current) tail2Ref.current.position.x = Math.sin(t * 4.2 - 1.8) * 0.18;
  });

  return (
    <group ref={kiteRef} position={[5.2, 3.6, 10.6]}>
      <InteractiveWordMesh wordId="word_paralia" onWordTap={onWordTap}>
        {/* Diamond kite sail */}
        <mesh rotation={[0.15, 0, Math.PI / 4]} castShadow>
          <boxGeometry args={[0.68, 0.68, 0.04]} />
          <meshStandardMaterial color="#0284c7" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.025]} rotation={[0.15, 0, Math.PI / 4]}>
          <boxGeometry args={[0.42, 0.42, 0.02]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.25} />
        </mesh>
        {/* Cross wooden spars */}
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.03, 0.95, 0.03]} />
          <meshStandardMaterial color="#b45309" />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[0.95, 0.03, 0.03]} />
          <meshStandardMaterial color="#b45309" />
        </mesh>
        {/* Streaming tail ribbons */}
        <mesh ref={tail0Ref} position={[0, -0.68, 0]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[0.14, 0.18, 0.02]} />
          <meshStandardMaterial color="#fb7185" roughness={0.4} />
        </mesh>
        <mesh ref={tail1Ref} position={[0, -0.96, 0]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.14, 0.18, 0.02]} />
          <meshStandardMaterial color="#fde047" roughness={0.4} />
        </mesh>
        <mesh ref={tail2Ref} position={[0, -1.24, 0]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[0.14, 0.18, 0.02]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.4} />
        </mesh>
      </InteractiveWordMesh>
    </group>
  );
}

/**
 * Star Shop Prop: Deluxe Golden Starlight Mobile above the Bedroom bed (`prop_star_mobile`).
 */
function StarShopMobileProp({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
  const mobileRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (mobileRef.current) {
      mobileRef.current.rotation.y = state.clock.elapsedTime * 0.55;
      mobileRef.current.position.y = 2.7 + Math.sin(state.clock.elapsedTime * 1.5) * 0.05;
    }
  });

  return (
    <group ref={mobileRef} position={[16.3, 2.7, -5.6]}>
      {/* Gleaming golden ring hoop */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.56, 0.026, 10, 28]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.22} />
      </mesh>

      {/* Glowing Crescent Moon (word_feggari) */}
      <InteractiveWordMesh wordId="word_feggari" onWordTap={onWordTap} position={[0, -0.34, 0]}>
        <mesh rotation={[0, 0, 0.4]} castShadow>
          <torusGeometry args={[0.2, 0.06, 12, 22, Math.PI * 1.38]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#facc15"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </InteractiveWordMesh>

      {/* Four Hanging Golden Stars (word_asteri) */}
      {[
        [-0.48, -0.28, 0],
        [0.48, -0.3, 0],
        [0, -0.26, 0.48],
        [0, -0.32, -0.48],
      ].map(([sx, sy, sz], idx) => (
        <InteractiveWordMesh
          key={idx}
          wordId="word_asteri"
          onWordTap={onWordTap}
          position={[sx, sy, sz]}
        >
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.28, 4]} />
            <meshStandardMaterial color="#fde68a" />
          </mesh>
          <mesh rotation={[0.4, idx * 0.9, 0]} castShadow>
            <octahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f59e0b"
              emissiveIntensity={0.6}
              roughness={0.2}
            />
          </mesh>
        </InteractiveWordMesh>
      ))}
    </group>
  );
}

/**
 * Full Aegean Village Expansion:
 * - East Wing (Bedroom, Study / Home Office, Agora Food & Colours Room)
 * - North Olive & Pet Garden
 * - South Aegean Sandy Beach & Cove
 */
export function VillageExpansionWorld({
  onWalkTo,
  onWordTap,
  unlockedPropIds = [],
  onPlayfulAction,
}: {
  onWalkTo: (pt: [number, number, number]) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  unlockedPropIds?: string[];
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}) {
  const puppyTimerRef = useRef(0);
  const unlockedSet = useMemo(() => new Set(unlockedPropIds), [unlockedPropIds]);

  const handleWalkClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onWalkTo([e.point.x, e.point.y, e.point.z]);
  };

  const cutawayWallH = 1.32;
  const southWallH = 1.05;

  return (
    <group name="aegean-village-expansion">
      {/* =================================================================== */}
      {/* 1. WALKABLE FLOORS, LAWN & BEACH SAND                               */}
      {/* =================================================================== */}

      {/* East Wing Cycladic Travertine Floor (x in [9.0, 18.5], z in [-8.0, 8.0]) */}
      <mesh position={[13.75, -0.14, 0]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[9.5, 0.28, 16.0]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.68} />
      </mesh>
      {/* East Wing room zone rugs */}
      <mesh position={[14.2, 0.012, -5.2]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[3.4, 0.02, 2.8]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.85} />
      </mesh>
      <mesh position={[13.6, 0.012, 0.2]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[3.2, 0.02, 2.8]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.85} />
      </mesh>
      <mesh position={[13.8, 0.012, 5.5]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[4.2, 0.02, 3.0]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.82} />
      </mesh>

      {/* North Olive & Pet Garden Sunlit Lawn (x in [-9.0, 18.5], z in [-16.5, -8.0]) */}
      <mesh position={[4.75, -0.155, -12.25]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[27.5, 0.3, 8.5]} />
        <meshStandardMaterial color="#86efac" roughness={0.88} />
      </mesh>
      {/* Cycladic Stone Garden Pathways */}
      {[
        [2.5, -9.2],
        [2.5, -10.5],
        [4.2, -12.2],
        [5.8, -12.2],
        [14.0, -9.2],
        [14.0, -10.6],
      ].map(([px, pz], idx) => (
        <mesh
          key={`path-${idx}`}
          position={[px, 0.008, pz]}
          rotation={[-Math.PI / 2, 0, idx * 0.2]}
          receiveShadow
          onClick={handleWalkClick}
        >
          <circleGeometry args={[0.62, 10]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
      ))}

      {/* South Aegean Golden Sand Beach (x in [-9.0, 18.5], z in [8.0, 14.25]) */}
      <mesh position={[4.75, -0.155, 11.125]} receiveShadow onClick={handleWalkClick}>
        <boxGeometry args={[27.5, 0.3, 6.25]} />
        <meshStandardMaterial color="#fde68a" roughness={0.92} />
      </mesh>

      {/* =================================================================== */}
      {/* 2. PARTITION & CUTAWAY PERIMETER WALLS WITH OPEN DOORWAYS           */}
      {/* =================================================================== */}

      {/* North Wall East Wing Continuation (z = -8.0, open doorway at x in [13.0, 15.0]) */}
      <group name="north-wall-east-extension">
        <mesh position={[11.0, 1.9, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[4.0, 3.8, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.78} />
        </mesh>
        <mesh position={[14.0, 3.0, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 1.6, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.78} />
        </mesh>
        <mesh position={[16.8, 1.9, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 3.8, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.78} />
        </mesh>
        {/* Top white coping */}
        <mesh position={[13.8, 3.83, -8.0]}>
          <boxGeometry args={[9.6, 0.08, 0.28]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
        {/* Aegean-blue archway jambs on Bedroom <-> Garden doorway */}
        {[12.95, 15.05].map((jx, idx) => (
          <mesh key={idx} position={[jx, 1.1, -8.0]} castShadow>
            <boxGeometry args={[0.12, 2.2, 0.28]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* East Core Wall (x = 9.0, cutaway height = 1.32, open z in [-5.4, -3.6] & [5.4, 7.0]) */}
      <group name="east-core-cutaway-wall">
        <mesh position={[9.0, cutawayWallH / 2, -6.7]} castShadow receiveShadow>
          <boxGeometry args={[0.22, cutawayWallH, 2.6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[9.0, cutawayWallH / 2, 0.9]} castShadow receiveShadow>
          <boxGeometry args={[0.22, cutawayWallH, 9.0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[9.0, cutawayWallH / 2, 7.5]} castShadow receiveShadow>
          <boxGeometry args={[0.22, cutawayWallH, 1.0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
      </group>

      {/* East Wing Interior Dividers (z = -2.5 & z = 3.0, open x in [11.2, 13.0]) */}
      <group name="east-wing-dividers">
        {/* Bedroom <-> Office (z = -2.5) */}
        <mesh position={[10.1, cutawayWallH / 2, -2.5]} castShadow receiveShadow>
          <boxGeometry args={[2.2, cutawayWallH, 0.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[15.75, cutawayWallH / 2, -2.5]} castShadow receiveShadow>
          <boxGeometry args={[5.5, cutawayWallH, 0.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        {/* Office <-> Agora Room (z = 3.0) */}
        <mesh position={[10.1, cutawayWallH / 2, 3.0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, cutawayWallH, 0.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[15.75, cutawayWallH / 2, 3.0]} castShadow receiveShadow>
          <boxGeometry args={[5.5, cutawayWallH, 0.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        {/* Outer East Cutaway Wall (x = 18.5, low height 1.1m) */}
        <mesh position={[18.5, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 1.1, 16.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[18.5, 1.12, 0]}>
          <boxGeometry args={[0.26, 0.06, 16.24]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
      </group>

      {/* South Cycladic Cutaway Wall (z = 8.0, open x in [-2.6, 0.2] & [13.0, 15.0], avoiding Front Door & Bay Sill) */}
      <group name="south-beach-cutaway-wall">
        {[
          [-7.85, 2.3],
          [-3.95, 2.7],
          [0.49, 0.58],
          [8.6, 8.8],
          [16.75, 3.5],
        ].map(([cx, w], idx) => (
          <group key={idx} position={[cx, 0, 8.02]}>
            <mesh position={[0, southWallH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, southWallH, 0.22]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.75} />
            </mesh>
            <mesh position={[0, southWallH + 0.03, 0]}>
              <boxGeometry args={[w + 0.02, 0.06, 0.26]} />
              <meshStandardMaterial color="#1d74d2" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Low Cycladic Garden Perimeter Wall & Fence (z = -16.4, x = -9.0, x = 18.5) */}
      <group name="garden-perimeter">
        <mesh position={[4.75, 0.52, -16.4]} castShadow receiveShadow>
          <boxGeometry args={[27.7, 1.04, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
        <mesh position={[4.75, 1.07, -16.4]}>
          <boxGeometry args={[27.74, 0.07, 0.28]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
        <mesh position={[-9.0, 0.48, -12.2]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.96, 8.4]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
        <mesh position={[18.5, 0.48, -12.2]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.96, 8.4]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} />
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 3. ROOM 1: BEDROOM (Υπνοδωμάτιο, x in [9, 18.5], z in [-8, -2.5])   */}
      {/* =================================================================== */}
      <group name="east-wing-bedroom">
        {/* Climbable Aegean Bed with springy boing bounce + sleepy stars */}
        <AnimatedAegeanBed
          onWordTap={onWordTap}
          onWalkTo={onWalkTo}
          onPlayfulAction={onPlayfulAction}
        />

        {/* Climbable Bedside Stool (y=0.42) */}
        <group
          position={[16.5, 0, -4.05]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.08, 16]} />
            <meshStandardMaterial color="#fde68a" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.19, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 0.36, 10]} />
            <meshStandardMaterial color="#b45309" roughness={0.65} />
          </mesh>
        </group>

        {/* Solid Wardrobe (word_ntoulapa) */}
        <InteractiveWordMesh wordId="word_ntoulapa" onWordTap={onWordTap} position={[10.0, 0, -7.05]}>
          <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 1.9, 1.2]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.94, 0]} castShadow>
            <boxGeometry args={[1.28, 0.1, 1.28]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
          {/* Twin front door panels */}
          {[-0.28, 0.28].map((dx, idx) => (
            <group key={idx} position={[dx, 0.95, 0.61]}>
              <mesh>
                <boxGeometry args={[0.5, 1.65, 0.03]} />
                <meshStandardMaterial color="#e0f2fe" roughness={0.45} />
              </mesh>
              <mesh position={[idx === 0 ? 0.16 : -0.16, 0, 0.04]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </InteractiveWordMesh>

        {/* Solid Bookshelf (word_vivlio) */}
        <InteractiveWordMesh wordId="word_vivlio" onWordTap={onWordTap} position={[11.7, 0, -7.42]}>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.55, 1.44, 0.62]} />
            <meshStandardMaterial color="#b45309" roughness={0.6} />
          </mesh>
          {/* Colorful books */}
          {[0.38, 0.8, 1.2].map((by, row) =>
            [-0.48, -0.24, 0, 0.24, 0.48].map((bx, col) => (
              <mesh key={`${row}-${col}`} position={[bx, by, 0.12]} castShadow>
                <boxGeometry args={[0.14, 0.28, 0.34]} />
                <meshStandardMaterial
                  color={['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7'][(row + col) % 5]}
                  roughness={0.55}
                />
              </mesh>
            ))
          )}
        </InteractiveWordMesh>

        {/* Hanging Moon & Stars Mobile (upgraded when prop_star_mobile is unlocked) */}
        {unlockedSet.has('prop_star_mobile') ? (
          <StarShopMobileProp onWordTap={onWordTap} />
        ) : (
          <MoonStarsMobile onWordTap={onWordTap} />
        )}
      </group>

      {/* =================================================================== */}
      {/* 4. ROOM 2: STUDY / HOME OFFICE (Γραφείο, x in [9, 18.5], z in [-2.5, 3]) */}
      {/* =================================================================== */}
      <group name="east-wing-office">
        {/* Solid Desk (word_grafeio) */}
        <InteractiveWordMesh wordId="word_grafeio" onWordTap={onWordTap} position={[16.95, 0, 0.2]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.25, 0.08, 2.05]} />
            <meshStandardMaterial color="#d97706" roughness={0.55} />
          </mesh>
          {[
            [-0.52, 0.36, -0.9],
            [0.52, 0.36, -0.9],
            [-0.52, 0.36, 0.9],
            [0.52, 0.36, 0.9],
          ].map(([lx, ly, lz], idx) => (
            <mesh key={idx} position={[lx, ly, lz]} castShadow>
              <boxGeometry args={[0.08, 0.72, 0.08]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          ))}
        </InteractiveWordMesh>

        {/* Glowing Computer Monitor & Keyboard (word_ypologistis) */}
        <InteractiveWordMesh
          wordId="word_ypologistis"
          onWordTap={onWordTap}
          position={[17.05, 0.78, 0.2]}
        >
          {/* Stand */}
          <mesh position={[0.18, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.14, 0.16, 10]} />
            <meshStandardMaterial color="#475569" roughness={0.4} />
          </mesh>
          {/* Screen frame & glowing Aegean desktop */}
          <mesh position={[0.16, 0.36, 0]} castShadow>
            <boxGeometry args={[0.07, 0.5, 0.82]} />
            <meshStandardMaterial color="#1e293b" roughness={0.35} />
          </mesh>
          <mesh position={[0.12, 0.36, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.74, 0.42]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={0.65}
              roughness={0.2}
            />
          </mesh>
          {/* Keyboard */}
          <mesh position={[-0.22, 0.02, 0]} castShadow>
            <boxGeometry args={[0.24, 0.03, 0.54]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
        </InteractiveWordMesh>

        {/* Climbable Desk Chair (y=0.48) */}
        <group
          position={[15.55, 0, 0.2]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.24, 0.44, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.08, 0.64]} />
            <meshStandardMaterial color="#0284c7" roughness={0.55} />
          </mesh>
          <mesh position={[-0.28, 0.72, 0]} castShadow>
            <boxGeometry args={[0.08, 0.48, 0.6]} />
            <meshStandardMaterial color="#0284c7" roughness={0.55} />
          </mesh>
        </group>

        {/* Solid Bookcase (word_vivlio) */}
        <InteractiveWordMesh wordId="word_vivlio" onWordTap={onWordTap} position={[15.1, 0, -1.9]}>
          <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 1.56, 0.68]} />
            <meshStandardMaterial color="#92400e" roughness={0.65} />
          </mesh>
          {[0.38, 0.82, 1.24].map((by, row) =>
            [-0.6, -0.3, 0, 0.3, 0.6].map((bx, col) => (
              <mesh key={`${row}-${col}`} position={[bx, by, 0.14]} castShadow>
                <boxGeometry args={[0.16, 0.3, 0.36]} />
                <meshStandardMaterial
                  color={['#0ea5e9', '#f97316', '#facc15', '#10b981', '#ec4899'][(row + col) % 5]}
                  roughness={0.55}
                />
              </mesh>
            ))
          )}
        </InteractiveWordMesh>

        {/* Climbable Reading Bench (y=0.44) */}
        <group
          position={[9.92, 0, 0.3]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.1, 1.75]} />
            <meshStandardMaterial color="#fde047" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.19, 0]} castShadow>
            <boxGeometry args={[0.72, 0.34, 1.65]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
        </group>

        {/* Star Shop Prop: Brass Stargazing Telescope on Tripod (prop_brass_telescope) */}
        {unlockedSet.has('prop_brass_telescope') ? (
          <InteractiveWordMesh
            wordId="word_asteri"
            onWordTap={onWordTap}
            position={[15.8, 0.0, 2.0]}
            rotation={[0, -0.7, 0]}
          >
            {/* Three wooden tripod legs */}
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
              <mesh
                key={idx}
                position={[Math.cos(ang) * 0.18, 0.46, Math.sin(ang) * 0.18]}
                rotation={[Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28]}
                castShadow
              >
                <cylinderGeometry args={[0.024, 0.03, 0.98, 8]} />
                <meshStandardMaterial color="#92400e" roughness={0.65} />
              </mesh>
            ))}
            {/* Brass mount hub */}
            <mesh position={[0, 0.94, 0]} castShadow>
              <sphereGeometry args={[0.06, 10, 10]} />
              <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.25} />
            </mesh>
            {/* Polished brass optical tube tilted toward sky */}
            <group position={[0, 1.04, 0]} rotation={[0.52, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.05, 0.82, 14]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
              </mesh>
              {/* Sky lens */}
              <mesh position={[0, 0, -0.42]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.078, 0.078, 0.04, 14]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#0ea5e9"
                  emissiveIntensity={0.45}
                  roughness={0.15}
                />
              </mesh>
              {/* Eyepiece */}
              <mesh position={[0, 0, 0.46]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.032, 0.04, 0.12, 10]} />
                <meshStandardMaterial color="#1e293b" roughness={0.35} />
              </mesh>
            </group>
          </InteractiveWordMesh>
        ) : null}
      </group>

      {/* =================================================================== */}
      {/* 5. ROOM 3: AGORA FOOD & COLOURS (Αγορά & Τέχνη, x in [9,18.5], z in [3,8]) */}
      {/* =================================================================== */}
      <group name="east-wing-agora">
        {/* Solid Striped Agora Market Stall */}
        <group position={[16.1, 0, 4.05]}>
          {/* Timber stall counter */}
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.9, 1.1]} />
            <meshStandardMaterial color="#b45309" roughness={0.65} />
          </mesh>
          {/* Awning posts */}
          {[-1.15, 1.15].map((px, idx) => (
            <mesh key={idx} position={[px, 1.15, -0.45]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 1.8, 8]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          ))}
          {/* Striped Blue & White Canopy */}
          {[-1.0, -0.6, -0.2, 0.2, 0.6, 1.0].map((ax, idx) => (
            <mesh key={idx} position={[ax, 2.02, 0.05]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[0.4, 0.08, 1.35]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#1d74d2' : '#ffffff'} roughness={0.5} />
            </mesh>
          ))}

          {/* Interactive 3D Agora Fruits & Foods */}
          <InteractiveWordMesh wordId="word_milo" onWordTap={onWordTap} position={[-0.9, 1.02, 0.15]}>
            <mesh castShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#ef4444" roughness={0.35} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_psomi" onWordTap={onWordTap} position={[-0.5, 1.0, 0.12]}>
            <mesh scale={[1.4, 0.8, 1]} castShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#d97706" roughness={0.75} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_meli" onWordTap={onWordTap} position={[-0.1, 1.04, 0.14]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.1, 0.11, 0.24, 12]} />
              <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.2} roughness={0.25} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_portokali" onWordTap={onWordTap} position={[0.3, 1.02, 0.15]}>
            <mesh castShadow>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#f97316" roughness={0.45} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_karpouzi" onWordTap={onWordTap} position={[0.7, 1.04, 0.12]}>
            <mesh scale={[1.25, 0.95, 0.95]} castShadow>
              <sphereGeometry args={[0.17, 14, 14]} />
              <meshStandardMaterial color="#16a34a" roughness={0.45} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_tyri" onWordTap={onWordTap} position={[1.05, 1.0, 0.14]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.13, 0.14, 0.14, 6]} />
              <meshStandardMaterial color="#fef08a" roughness={0.6} />
            </mesh>
          </InteractiveWordMesh>
        </group>

        {/* Art Easel with Colourful Shapes (word_kyklos, word_trigono, word_tetragono) */}
        <group position={[10.1, 0, 4.0]} rotation={[0, 0.55, 0]}>
          {/* Wooden A-frame */}
          <mesh position={[-0.28, 0.72, 0]} rotation={[0, 0, -0.15]} castShadow>
            <boxGeometry args={[0.07, 1.48, 0.07]} />
            <meshStandardMaterial color="#b45309" />
          </mesh>
          <mesh position={[0.28, 0.72, 0]} rotation={[0, 0, 0.15]} castShadow>
            <boxGeometry args={[0.07, 1.48, 0.07]} />
            <meshStandardMaterial color="#b45309" />
          </mesh>
          <mesh position={[0, 0.68, -0.25]} rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.07, 1.42, 0.07]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
          {/* Canvas board */}
          <mesh position={[0, 1.05, 0.06]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.88, 0.72, 0.05]} />
            <meshStandardMaterial color="#ffffff" roughness={0.7} />
          </mesh>
          {/* Interactive Shapes on Canvas */}
          <InteractiveWordMesh wordId="word_kyklos" onWordTap={onWordTap} position={[-0.24, 1.15, 0.1]}>
            <mesh rotation={[-0.12, 0, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.12, 0.04, 20]} />
              <meshStandardMaterial color="#ef4444" roughness={0.4} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_trigono" onWordTap={onWordTap} position={[0.22, 1.15, 0.1]}>
            <mesh rotation={[Math.PI / 2 - 0.12, 0, 0]} castShadow>
              <coneGeometry args={[0.14, 0.04, 3]} />
              <meshStandardMaterial color="#eab308" roughness={0.4} />
            </mesh>
          </InteractiveWordMesh>
          <InteractiveWordMesh wordId="word_tetragono" onWordTap={onWordTap} position={[0, 0.88, 0.12]}>
            <mesh rotation={[-0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.2, 0.2, 0.04]} />
              <meshStandardMaterial color="#3b82f6" roughness={0.4} />
            </mesh>
          </InteractiveWordMesh>
        </group>

        {/* Climbable Market Bench (y=0.45) */}
        <group
          position={[17.0, 0, 6.3]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.41, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.76, 0.08, 1.56]} />
            <meshStandardMaterial color="#d97706" roughness={0.6} />
          </mesh>
          {[-0.6, 0.6].map((bz, idx) => (
            <mesh key={idx} position={[0, 0.2, bz]} castShadow>
              <boxGeometry args={[0.64, 0.36, 0.1]} />
              <meshStandardMaterial color="#92400e" />
            </mesh>
          ))}
        </group>

        {/* Climbable Colour Stepping Cubes (y=0.35 & y=0.58) */}
        {[
          { x: 11.4, z: 5.2, h: 0.35, color: '#ef4444', wordId: 'word_kokkino' as GreekAudioId },
          { x: 12.25, z: 5.2, h: 0.58, color: '#2563eb', wordId: 'word_mple' as GreekAudioId },
          { x: 11.4, z: 6.2, h: 0.35, color: '#facc15', wordId: 'word_kitrino' as GreekAudioId },
          { x: 12.25, z: 6.2, h: 0.58, color: '#22c55e', wordId: 'word_prasino' as GreekAudioId },
        ].map((cube) => (
          <InteractiveWordMesh
            key={cube.wordId}
            wordId={cube.wordId}
            onWordTap={onWordTap}
            onAlsoWalkTo={onWalkTo}
            position={[cube.x, cube.h / 2, cube.z]}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.68, cube.h, 0.68]} />
              <meshStandardMaterial color={cube.color} roughness={0.45} />
            </mesh>
          </InteractiveWordMesh>
        ))}
      </group>

      {/* =================================================================== */}
      {/* 6. OUTDOOR 1: NORTH OLIVE & PET GARDEN (Κήπος & Ελαιώνας)           */}
      {/* =================================================================== */}
      <group name="north-olive-garden">
        {/* Garden Signpost (word_kipos) */}
        <InteractiveWordMesh wordId="word_kipos" onWordTap={onWordTap} position={[4.3, 0, -9.2]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.9, 8]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[0.75, 0.32, 0.08]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.85, 0.045]}>
            <boxGeometry args={[0.62, 0.2, 0.01]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </InteractiveWordMesh>

        {/* Gnarled Olive Tree (word_elia) */}
        <InteractiveWordMesh wordId="word_elia" onWordTap={onWordTap} position={[10.5, 0, -13.2]}>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.42, 1.8, 10]} />
            <meshStandardMaterial color="#78350f" roughness={0.85} />
          </mesh>
          <mesh position={[-0.3, 1.5, 0.15]} rotation={[0.2, 0, 0.45]} castShadow>
            <cylinderGeometry args={[0.12, 0.18, 0.9, 8]} />
            <meshStandardMaterial color="#78350f" roughness={0.85} />
          </mesh>
          {/* Silvery-sage foliage clusters */}
          {[
            [0, 2.25, 0, 1.15],
            [-0.75, 2.0, 0.35, 0.82],
            [0.75, 2.05, -0.3, 0.88],
            [0.2, 2.45, 0.5, 0.78],
          ].map(([fx, fy, fz, r], idx) => (
            <mesh key={idx} position={[fx, fy, fz]} castShadow receiveShadow>
              <dodecahedronGeometry args={[r, 1]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#65a30d' : '#84cc16'} roughness={0.75} />
            </mesh>
          ))}
        </InteractiveWordMesh>

        {/* Stone Fountain (word_nero) with Terracotta Pitcher (word_stamna) */}
        <group position={[2.5, 0, -12.8]}>
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 0.98, 0.5, 18]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
          </mesh>
          <InteractiveWordMesh wordId="word_nero" onWordTap={onWordTap} position={[0, 0.46, 0]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[0.76, 0.76, 0.12, 18]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.25} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.35, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.24, 0.65, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.2, 12, 12]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.85} roughness={0.15} />
            </mesh>
          </InteractiveWordMesh>
          {/* Terracotta Pitcher (word_stamna) */}
          <InteractiveWordMesh wordId="word_stamna" onWordTap={onWordTap} position={[0.72, 0.52, 0.42]}>
            <mesh position={[0, 0.16, 0]} castShadow>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial color="#c2410c" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.05, 0.14, 10]} />
              <meshStandardMaterial color="#c2410c" roughness={0.55} />
            </mesh>
          </InteractiveWordMesh>
        </group>

        {/* Flowerbeds (word_louloudi) */}
        {[
          [-5.2, -11.2],
          [6.5, -10.9],
        ].map(([bx, bz], bedIdx) => (
          <InteractiveWordMesh
            key={bedIdx}
            wordId="word_louloudi"
            onWordTap={onWordTap}
            position={[bx, 0, bz]}
          >
            <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.9, 0.24, 1.3]} />
              <meshStandardMaterial color="#78350f" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.25, 0]} receiveShadow>
              <boxGeometry args={[1.7, 0.05, 1.1]} />
              <meshStandardMaterial color="#15803d" roughness={0.8} />
            </mesh>
            {[-0.55, 0, 0.55].flatMap((fx, i) =>
              [-0.28, 0.28].map((fz, j) => (
                <group key={`${i}-${j}`} position={[fx, 0.36, fz]}>
                  <mesh castShadow>
                    <sphereGeometry args={[0.12, 10, 10]} />
                    <meshStandardMaterial
                      color={['#f43f5e', '#facc15', '#ec4899', '#a855f7', '#fb923c', '#38bdf8'][(i * 2 + j) % 6]}
                      roughness={0.5}
                    />
                  </mesh>
                </group>
              ))
            )}
          </InteractiveWordMesh>
        ))}

        {/* Climbable Stone Garden Bench (y=0.46) */}
        <group
          position={[-1.2, 0, -12.6]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.41, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.76, 0.1, 0.76]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
          </mesh>
          {[-0.68, 0.68].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.18, 0]} castShadow>
              <boxGeometry args={[0.24, 0.36, 0.64]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.75} />
            </mesh>
          ))}
        </group>

        {/* Climbable Picnic Table (y=0.76) & Benches (y=0.44) */}
        <group
          position={[15.2, 0, -12.4]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.76, 0.08, 0.96]} />
            <meshStandardMaterial color="#d97706" roughness={0.6} />
          </mesh>
          {[-0.65, 0.65].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.34, 0]} castShadow>
              <boxGeometry args={[0.14, 0.68, 0.72]} />
              <meshStandardMaterial color="#92400e" />
            </mesh>
          ))}
          {/* North & South picnic benches */}
          {[-0.82, 0.82].map((bz, idx) => (
            <mesh key={idx} position={[0, 0.4, bz]} castShadow receiveShadow>
              <boxGeometry args={[1.76, 0.08, 0.42]} />
              <meshStandardMaterial color="#b45309" roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* Climbable Tree-Stump Stepping Stones (y=0.30 & y=0.48) */}
        {[
          [8.2, -13.4, 0.3],
          [9.05, -14.2, 0.48],
          [7.3, -14.2, 0.3],
        ].map(([sx, sz, h], idx) => (
          <mesh
            key={idx}
            position={[sx, h / 2, sz]}
            castShadow
            receiveShadow
            onClick={handleWalkClick}
            onPointerOver={(e) => {
              e.stopPropagation();
              setPointerCursor(true);
            }}
            onPointerOut={() => setPointerCursor(false)}
          >
            <cylinderGeometry args={[0.38, 0.42, h, 14]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
        ))}

        {/* Animated Friendly Pets */}
        <AnimatedGardenPets
          onWordTap={onWordTap}
          onPlayfulAction={onPlayfulAction}
          puppyTimerRef={puppyTimerRef}
        />

        {/* Star Shop Prop: Golden Pet Treat Bowl with Kibble (prop_pet_treat_bowl) */}
        {unlockedSet.has('prop_pet_treat_bowl') ? (
          <InteractiveWordMesh
            wordId="word_skilos"
            onWordTap={onWordTap}
            onExtraClick={() => {
              puppyTimerRef.current = 1.6;
              onPlayfulAction?.('pet_puppy');
            }}
            position={[1.6, 0.0, -10.8]}
          >
            {/* Gleaming golden ceramic/metal bowl */}
            <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.18, 16]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.25} />
            </mesh>
            {/* Inner dish */}
            <mesh position={[0, 0.165, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.03, 16]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.4} />
            </mesh>
            {/* Crunchy kibble nuggets */}
            {[
              [-0.07, 0.19, 0.05],
              [0.06, 0.195, -0.04],
              [0.0, 0.2, 0.02],
              [-0.04, 0.19, -0.07],
              [0.08, 0.19, 0.06],
            ].map(([kx, ky, kz], idx) => (
              <mesh key={idx} position={[kx, ky, kz]} castShadow>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.75} />
              </mesh>
            ))}
          </InteractiveWordMesh>
        ) : null}

        {/* Star Shop Prop: Warm Golden Fairy-Lantern & Olive Garland Archway (prop_olive_garland) */}
        {unlockedSet.has('prop_olive_garland') ? (
          <InteractiveWordMesh
            wordId="word_elia"
            onWordTap={onWordTap}
            position={[6.5, 2.75, -11.4]}
          >
            {/* Twin wooden garden posts reaching down to ground */}
            {[-1.35, 1.35].map((px, idx) => (
              <mesh key={idx} position={[px, -1.35, 0]} castShadow>
                <cylinderGeometry args={[0.065, 0.075, 2.8, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.75} />
              </mesh>
            ))}
            {/* Olive-leaf curved garland arch */}
            <mesh position={[0, -0.15, 0]} castShadow>
              <torusGeometry args={[1.36, 0.075, 8, 22, Math.PI]} />
              <meshStandardMaterial color="#65a30d" roughness={0.65} />
            </mesh>
            {/* Warm glowing golden fairy lanterns along the arch */}
            {[-1.05, -0.55, 0, 0.55, 1.05].map((lx, idx) => {
              const ly = Math.sqrt(Math.max(0.05, 1.36 * 1.36 - lx * lx)) - 0.22;
              return (
                <mesh key={idx} position={[lx, ly, 0.04]} castShadow>
                  <sphereGeometry args={[0.09, 10, 10]} />
                  <meshStandardMaterial
                    color="#fef08a"
                    emissive="#f59e0b"
                    emissiveIntensity={0.95}
                    roughness={0.2}
                  />
                </mesh>
              );
            })}
          </InteractiveWordMesh>
        ) : null}
      </group>

      {/* =================================================================== */}
      {/* 7. OUTDOOR 2: SOUTH AEGEAN SANDY BEACH & COVE (Παραλία)             */}
      {/* =================================================================== */}
      <group name="south-aegean-beach">
        {/* Beach Signpost (word_paralia) */}
        <InteractiveWordMesh wordId="word_paralia" onWordTap={onWordTap} position={[0.6, 0, 9.2]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.9, 8]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[0.78, 0.32, 0.08]} />
            <meshStandardMaterial color="#0284c7" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.85, 0.045]}>
            <boxGeometry args={[0.64, 0.2, 0.01]} />
            <meshStandardMaterial color="#fef08a" />
          </mesh>
        </InteractiveWordMesh>

        {/* Coastal Tree (word_dentro, solid trunk at [-7.2, 0, 10.2]) */}
        <InteractiveWordMesh wordId="word_dentro" onWordTap={onWordTap} position={[-7.2, 0, 10.2]}>
          <mesh position={[0, 1.0, 0]} rotation={[0.08, 0, 0.06]} castShadow>
            <cylinderGeometry args={[0.16, 0.26, 2.0, 10]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} />
          </mesh>
          {[0, 1, 2, 3, 4].map((idx) => (
            <mesh
              key={idx}
              position={[Math.cos(idx * 1.25) * 0.65, 2.05, Math.sin(idx * 1.25) * 0.65]}
              rotation={[0.35, idx * 1.25, 0.35]}
              castShadow
            >
              <boxGeometry args={[1.1, 0.08, 0.38]} />
              <meshStandardMaterial color="#22c55e" roughness={0.65} />
            </mesh>
          ))}
        </InteractiveWordMesh>

        {/* Striped Beach Umbrella (word_omprela, solid pole at [3.2, 0, 10.6]) */}
        <InteractiveWordMesh wordId="word_omprela" onWordTap={onWordTap} position={[3.2, 0, 10.6]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 2.3, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.15, 0]} castShadow>
            <coneGeometry args={[1.38, 0.55, 8]} />
            <meshStandardMaterial color="#0ea5e9" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.16, 0]} rotation={[0, Math.PI / 8, 0]} castShadow>
            <coneGeometry args={[1.36, 0.56, 4]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </InteractiveWordMesh>

        {/* Climbable Sun Lounger (y=0.40) */}
        <group
          position={[4.35, 0, 10.8]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.12, 1.85]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.42, 0.1]} castShadow>
            <boxGeometry args={[0.84, 0.06, 1.65]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.54, -0.7]} rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.84, 0.08, 0.56]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.65} />
          </mesh>
        </group>

        {/* Sandcastle (word_kastro) + Golden Sand Mound (word_ammos) */}
        <group position={[-1.5, 0, 12.3]}>
          <InteractiveWordMesh wordId="word_kastro" onWordTap={onWordTap}>
            <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.1, 0.56, 1.1]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.88} />
            </mesh>
            {[
              [-0.45, 0.46, -0.45],
              [0.45, 0.46, -0.45],
              [-0.45, 0.46, 0.45],
              [0.45, 0.46, 0.45],
            ].map(([tx, ty, tz], idx) => (
              <group key={idx} position={[tx, ty, tz]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.16, 0.19, 0.44, 10]} />
                  <meshStandardMaterial color="#fbbf24" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.3, 0]} castShadow>
                  <coneGeometry args={[0.2, 0.2, 10]} />
                  <meshStandardMaterial color="#ef4444" roughness={0.6} />
                </mesh>
              </group>
            ))}
            {/* Central Keep & Red Flag */}
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 0.48, 12]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.38, 6]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0.12, 1.24, 0]}>
              <boxGeometry args={[0.24, 0.14, 0.02]} />
              <meshStandardMaterial color="#ef4444" />
            </mesh>
          </InteractiveWordMesh>

          {/* Sculpted Sand Mound & Bucket (word_ammos) */}
          <InteractiveWordMesh wordId="word_ammos" onWordTap={onWordTap} position={[0.92, 0, 0.35]}>
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <coneGeometry args={[0.38, 0.28, 14]} />
              <meshStandardMaterial color="#fcd34d" roughness={0.9} />
            </mesh>
            <mesh position={[0.22, 0.14, -0.18]} castShadow>
              <cylinderGeometry args={[0.14, 0.1, 0.24, 12]} />
              <meshStandardMaterial color="#38bdf8" roughness={0.45} />
            </mesh>
          </InteractiveWordMesh>
        </group>

        {/* Climbable Smooth Beach Rocks (y=0.38 & y=0.62) */}
        <mesh
          position={[-5.5, 0.19, 12.2]}
          scale={[1.2, 0.65, 1.1]}
          castShadow
          receiveShadow
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <dodecahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.75} />
        </mesh>
        <mesh
          position={[-4.4, 0.31, 12.5]}
          scale={[1.1, 0.9, 1.05]}
          castShadow
          receiveShadow
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <dodecahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.72} />
        </mesh>

        {/* Climbable Wooden Beach Pier (y=0.34, x in [8.6, 10.4], z in [11.0, 14.0]) */}
        <group
          position={[9.5, 0, 12.5]}
          onClick={handleWalkClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setPointerCursor(true);
          }}
          onPointerOut={() => setPointerCursor(false)}
        >
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.76, 0.08, 2.95]} />
            <meshStandardMaterial color="#b45309" roughness={0.75} />
          </mesh>
          {[
            [-0.72, 0.15, -1.2],
            [0.72, 0.15, -1.2],
            [-0.72, 0.15, 1.2],
            [0.72, 0.15, 1.2],
          ].map(([px, py, pz], idx) => (
            <mesh key={idx} position={[px, py, pz]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.34, 8]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          ))}
        </group>

        {/* Climbable Wooden Fishing Boat with 1.8s wave-rock & splash ring */}
        <AnimatedFishingBoat
          onWordTap={onWordTap}
          onWalkTo={onWalkTo}
          onPlayfulAction={onPlayfulAction}
        />

        {/* Star Shop Prop: Bright Aegean Sand Bucket & Yellow Spade (prop_sand_bucket) */}
        {unlockedSet.has('prop_sand_bucket') ? (
          <InteractiveWordMesh
            wordId="word_ammos"
            onWordTap={onWordTap}
            position={[-0.3, 0.0, 12.1]}
          >
            {/* Bright Aegean blue & coral bucket */}
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.2, 0.14, 0.36, 14]} />
              <meshStandardMaterial color="#0ea5e9" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.205, 0.025, 8, 18]} />
              <meshStandardMaterial color="#fb7185" roughness={0.4} />
            </mesh>
            {/* Yellow beach spade */}
            <group position={[0.14, 0.28, 0.04]} rotation={[0.15, 0, -0.35]}>
              <mesh position={[0, 0.14, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.022, 0.36, 8]} />
                <meshStandardMaterial color="#facc15" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.04, 0]} castShadow>
                <boxGeometry args={[0.13, 0.15, 0.025]} />
                <meshStandardMaterial color="#eab308" roughness={0.4} />
              </mesh>
            </group>
          </InteractiveWordMesh>
        ) : null}

        {/* Star Shop Prop: Swaying Aegean Diamond Kite above beach (prop_aegean_kite) */}
        {unlockedSet.has('prop_aegean_kite') ? (
          <AegeanKiteProp onWordTap={onWordTap} />
        ) : null}

        {/* Shimmering Aegean Sea + Jumping Dolphin & Fish */}
        <AnimatedAegeanSea onWordTap={onWordTap} />
      </group>
    </group>
  );
}

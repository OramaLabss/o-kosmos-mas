import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../../core/villageStarShop';
import { InteractiveWordMesh, RisingSparkleCluster } from './InteractiveWordMesh';

/**
 * Animated Garden Pets: Puppy (word_skilos), Cozy Cat (word_gata),
 * Fluffy Sheep (word_provato), and Fluttering Butterfly (word_petalouda).
 * Clicking any pet triggers a 1.6s joyful hop + wiggle/spin + rising heart-star sparkles.
 */
export function AnimatedGardenPets({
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
        -10.9 + Math.sin(angle * 2) * 0.45,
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

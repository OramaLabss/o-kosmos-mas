import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../../core/villageStarShop';
import { InteractiveWordMesh } from './InteractiveWordMesh';

function ShimmeringFish({
  bodyColor,
  emissiveColor,
  tailColor,
  onWordTap,
}: {
  bodyColor: string;
  emissiveColor: string;
  tailColor: string;
  onWordTap?: (wordId: GreekAudioId) => void;
}) {
  return (
    <InteractiveWordMesh wordId="word_psari" onWordTap={onWordTap}>
      <mesh scale={[1.4, 0.9, 0.7]} castShadow>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={emissiveColor}
          emissiveIntensity={0.25}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.09, 0.14, 4]} />
        <meshStandardMaterial color={tailColor} />
      </mesh>
    </InteractiveWordMesh>
  );
}

/**
 * Animated Shimmering Aegean Sea, Jumping Dolphin (word_delfini), and Swimming Fish (word_psari).
 */
export function AnimatedAegeanSea({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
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
      <group ref={fish1Ref} position={[3.5, 0.08, 15.1]}>
        <ShimmeringFish
          bodyColor="#fb923c"
          emissiveColor="#f97316"
          tailColor="#f97316"
          onWordTap={onWordTap}
        />
      </group>
      <group ref={fish2Ref} position={[14.5, 0.08, 15.4]}>
        <ShimmeringFish
          bodyColor="#fde047"
          emissiveColor="#eab308"
          tailColor="#facc15"
          onWordTap={onWordTap}
        />
      </group>
    </group>
  );
}

/**
 * Interactive Climbable Wooden Fishing Boat (word_karavi) with 1.8s wave-rock,
 * forward glide bob & expanding turquoise foam splash ring around the hull.
 */
export function AnimatedFishingBoat({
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
export function AegeanKiteProp({ onWordTap }: { onWordTap?: (wordId: GreekAudioId) => void }) {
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

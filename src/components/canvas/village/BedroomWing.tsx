import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../../core/villageStarShop';
import { setPointerCursor } from '../canvasCursor';
import { InteractiveWordMesh, RisingSparkleCluster } from './InteractiveWordMesh';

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

interface BedroomWingProps {
  onWalkTo: (pt: [number, number, number]) => void;
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
  hasStarMobile: boolean;
}

export function BedroomWing({
  onWalkTo,
  onWalkClick,
  onWordTap,
  onPlayfulAction,
  hasStarMobile,
}: BedroomWingProps) {
  return (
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
        onClick={onWalkClick}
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
          )),
        )}
      </InteractiveWordMesh>

      {/* Hanging Moon & Stars Mobile (upgraded when prop_star_mobile is unlocked) */}
      {hasStarMobile ? (
        <StarShopMobileProp onWordTap={onWordTap} />
      ) : (
        <MoonStarsMobile onWordTap={onWordTap} />
      )}
    </group>
  );
}

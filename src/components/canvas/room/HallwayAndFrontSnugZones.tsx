import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { setPointerCursor } from '../canvasCursor';
import { FestiveTree, InteractiveCartoonTv } from './InteractiveRoomProps';

/**
 * Zone 4 & 5: Cutaway Interior Partitions, Entrance Hallway (Stairs + WC + Front Door),
 * and Front Living Room / Snug (Beige L-Chaise Sofa, Sideboard, TV, Bay Window Tree)
 */
export function HallwayAndFrontSnugZones({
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

      {/* === ZONE 4: ENTRANCE HALLWAY, STAIRCASE & WC (x in [-9, -4.5], z in [1.8, 8.0]) === */}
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

      {/* === ZONE 5: FRONT LIVING ROOM / SNUG (x in [-4.5, 9.0], z in [1.8, 8.0]) === */}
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
          )),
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

      {/* Front Bay Window Alcove Sill + Interactive Flashing Bow-Topped Tree */}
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

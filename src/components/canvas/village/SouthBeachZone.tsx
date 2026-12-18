import type { ThreeEvent } from '@react-three/fiber';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../../core/villageStarShop';
import { setPointerCursor } from '../canvasCursor';
import { AegeanKiteProp, AnimatedAegeanSea, AnimatedFishingBoat } from './AnimatedAegeanSea';
import { InteractiveWordMesh } from './InteractiveWordMesh';

interface SouthBeachZoneProps {
  onWalkTo: (pt: [number, number, number]) => void;
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
  hasSandBucket: boolean;
  hasAegeanKite: boolean;
}

export function SouthBeachZone({
  onWalkTo,
  onWalkClick,
  onWordTap,
  onPlayfulAction,
  hasSandBucket,
  hasAegeanKite,
}: SouthBeachZoneProps) {
  return (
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
        onClick={onWalkClick}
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
        onClick={onWalkClick}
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
        onClick={onWalkClick}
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
        onClick={onWalkClick}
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
      {hasSandBucket ? (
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
      {hasAegeanKite ? <AegeanKiteProp onWordTap={onWordTap} /> : null}

      {/* Shimmering Aegean Sea + Jumping Dolphin & Fish */}
      <AnimatedAegeanSea onWordTap={onWordTap} />
    </group>
  );
}

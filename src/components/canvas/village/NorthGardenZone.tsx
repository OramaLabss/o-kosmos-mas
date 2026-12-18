import type { ThreeEvent } from '@react-three/fiber';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../../core/villageStarShop';
import { setPointerCursor } from '../canvasCursor';
import { AnimatedGardenPets } from './AnimatedGardenPets';
import { InteractiveWordMesh } from './InteractiveWordMesh';

interface NorthGardenZoneProps {
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
  puppyTimerRef: { current: number };
  hasPetTreatBowl: boolean;
  hasOliveGarland: boolean;
}

export function NorthGardenZone({
  onWalkClick,
  onWordTap,
  onPlayfulAction,
  puppyTimerRef,
  hasPetTreatBowl,
  hasOliveGarland,
}: NorthGardenZoneProps) {
  return (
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
            )),
          )}
        </InteractiveWordMesh>
      ))}

      {/* Climbable Stone Garden Bench (y=0.46) */}
      <group
        position={[-1.2, 0, -12.6]}
        onClick={onWalkClick}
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
        onClick={onWalkClick}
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
          onClick={onWalkClick}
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
      {hasPetTreatBowl ? (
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
      {hasOliveGarland ? (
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
  );
}

import type { ThreeEvent } from '@react-three/fiber';

interface VillageArchitectureProps {
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
}

export function VillageArchitecture({ onWalkClick }: VillageArchitectureProps) {
  const cutawayWallH = 1.32;
  const southWallH = 1.05;

  return (
    <>
      {/* =================================================================== */}
      {/* 1. WALKABLE FLOORS, LAWN & BEACH SAND                               */}
      {/* =================================================================== */}

      {/* East Wing Cycladic Travertine Floor (x in [9.0, 18.5], z in [-8.0, 8.0]) */}
      <mesh position={[13.75, -0.14, 0]} receiveShadow onClick={onWalkClick}>
        <boxGeometry args={[9.5, 0.28, 16.0]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.68} />
      </mesh>
      {/* East Wing room zone rugs */}
      <mesh position={[14.2, 0.012, -5.2]} receiveShadow onClick={onWalkClick}>
        <boxGeometry args={[3.4, 0.02, 2.8]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.85} />
      </mesh>
      <mesh position={[13.6, 0.012, 0.2]} receiveShadow onClick={onWalkClick}>
        <boxGeometry args={[3.2, 0.02, 2.8]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.85} />
      </mesh>
      <mesh position={[13.8, 0.012, 5.5]} receiveShadow onClick={onWalkClick}>
        <boxGeometry args={[4.2, 0.02, 3.0]} />
        <meshStandardMaterial color="#fed7aa" roughness={0.82} />
      </mesh>

      {/* North Olive & Pet Garden Sunlit Lawn (x in [-9.0, 18.5], z in [-16.5, -8.0]) */}
      <mesh position={[4.75, -0.155, -12.25]} receiveShadow onClick={onWalkClick}>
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
          onClick={onWalkClick}
        >
          <circleGeometry args={[0.62, 10]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
      ))}

      {/* South Aegean Golden Sand Beach (x in [-9.0, 18.5], z in [8.0, 14.25]) */}
      <mesh position={[4.75, -0.155, 11.125]} receiveShadow onClick={onWalkClick}>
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
    </>
  );
}

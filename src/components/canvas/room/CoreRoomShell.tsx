import type { ThreeEvent } from '@react-three/fiber';

interface CoreRoomShellProps {
  floorColor: string;
  wallColor: string;
  onFloorClick: (e: ThreeEvent<MouseEvent>) => void;
}

/**
 * Clickable 18x16 porcelain tile floor with grout lines + West & North tall outer cutaway back walls.
 */
export function CoreRoomShell({ floorColor, wallColor, onFloorClick }: CoreRoomShellProps) {
  return (
    <>
      {/* === CLICKABLE 18x16 PORCELAIN TILE FLOOR === */}
      <group>
        <mesh position={[0, -0.14, 0]} receiveShadow onClick={onFloorClick}>
          <boxGeometry args={[18, 0.28, 16]} />
          <meshStandardMaterial color={floorColor} roughness={0.62} />
        </mesh>

        {/* Large modern 2x2 porcelain tile grout lines */}
        {[-7, -5, -3, -1, 1, 3, 5, 7].map((x) => (
          <mesh key={`gx-${x}`} position={[x, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.02, 16]} />
            <meshBasicMaterial color="#64748b" transparent opacity={0.16} />
          </mesh>
        ))}
        {[-6, -4, -2, 0, 2, 4, 6].map((z) => (
          <mesh key={`gz-${z}`} position={[0, 0.003, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[18, 0.02]} />
            <meshBasicMaterial color="#64748b" transparent opacity={0.16} />
          </mesh>
        ))}
      </group>

      {/* === TWO TALL OUTER CUTAWAY BACK WALLS === */}
      {/* 1. West Tall Back Wall (x = -9.0, z in [-8.12, 8.0]) */}
      <group>
        <mesh position={[-9.0, 1.9, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 3.8, 16.12]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        <mesh position={[-9.0, 3.83, -0.06]}>
          <boxGeometry args={[0.28, 0.08, 16.16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>

      {/* 2. North Rear Garden Wall (z = -8.0, x in [-9.12, 9.0]) with cutouts for Sink Window & Bi-Fold Doors */}
      <group>
        {/* Far-left corner pier: x from -9.12 to -7.32 */}
        <mesh position={[-8.22, 1.9, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 3.8, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        {/* Below & above Kitchen Sink Window (x from -7.32 to -5.08, opening y in [1.35, 2.75]) */}
        <mesh position={[-6.2, 0.675, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[2.24, 1.35, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        <mesh position={[-6.2, 3.275, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[2.24, 1.05, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        {/* Pier between Sink Window and Patio Bi-Fold Doors: x from -5.08 to -3.8 */}
        <mesh position={[-4.44, 1.9, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[1.28, 3.8, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        {/* Header above Patio Bi-Fold Doors (x from -3.8 to 1.4, y from 3.0 to 3.8) */}
        <mesh position={[-1.2, 3.4, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.8, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        {/* Open North Garden Archway (x from 1.4 to 3.8, clearance y in [0, 1.88] under Trophy Shelf) */}
        <mesh position={[2.6, 2.84, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 1.92, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        <mesh position={[1.44, 0.94, -8.0]} castShadow>
          <boxGeometry args={[0.1, 1.88, 0.28]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
        <mesh position={[3.76, 0.94, -8.0]} castShadow>
          <boxGeometry args={[0.1, 1.88, 0.28]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
        <mesh position={[2.6, 1.86, -8.0]}>
          <boxGeometry args={[2.42, 0.09, 0.28]} />
          <meshStandardMaterial color="#1d74d2" roughness={0.45} />
        </mesh>
        {/* Right Dining & Playroom Wall: x from 3.8 to 9.0 */}
        <mesh position={[6.4, 1.9, -8.0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 3.8, 0.24]} />
          <meshStandardMaterial color={wallColor} roughness={0.8} />
        </mesh>
        {/* Top cap */}
        <mesh position={[-0.06, 3.83, -8.0]}>
          <boxGeometry args={[18.16, 0.08, 0.28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>
    </>
  );
}

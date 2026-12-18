import type { ThreeEvent } from '@react-three/fiber';
import { setPointerCursor } from '../canvasCursor';
import { FestiveTree, InteractiveCartoonTv } from './InteractiveRoomProps';

/**
 * Zone 2 & 3: Garden Dining Table, World Map Wall Art, & Family Playroom Zone
 */
export function DiningAndFamilyPlayZone({
  tvOn,
  treeLightsOn,
  onToggleTv,
  onToggleTreeLights,
  onClimbableClick,
}: {
  tvOn: boolean;
  treeLightsOn: boolean;
  onToggleTv: () => void;
  onToggleTreeLights: () => void;
  onClimbableClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  return (
    <group name="dining-and-family-playroom">
      {/* === CLIMBABLE FAMILY DINING TABLE & 6 GREY CHAIRS (x = 0.7, z = -5.1) === */}
      <group
        position={[0.7, 0, -5.1]}
        onClick={onClimbableClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Table legs */}
        {[
          [-0.6, 0.36, -1.2],
          [0.6, 0.36, -1.2],
          [-0.6, 0.36, 1.2],
          [0.6, 0.36, 1.2],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.045, 0.035, 0.72, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        ))}
        {/* Table top with crisp white tablecloth */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.08, 2.85]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
        {/* 6 Grey Upholstered Dining Chairs */}
        {[-0.95, 0, 0.95].flatMap((cz, idx) => [
          <group key={`L-${idx}`} position={[-0.95, 0, cz]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.44, 0.07, 0.44]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
            <mesh position={[-0.19, 0.72, 0]} castShadow>
              <boxGeometry args={[0.07, 0.48, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          </group>,
          <group key={`R-${idx}`} position={[0.95, 0, cz]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.44, 0.07, 0.44]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
            <mesh position={[0.19, 0.72, 0]} castShadow>
              <boxGeometry args={[0.07, 0.48, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          </group>,
        ])}
      </group>

      {/* === FRAMED WORLD MAP ABOVE STAIRCASE ON WEST WALL (clear of North Trophy Alcove) === */}
      <group position={[-8.84, 2.75, 3.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.95, 1.25, 0.06]} />
          <meshStandardMaterial color="#92400e" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[1.8, 1.1]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        {/* Stylized continents */}
        <mesh position={[-0.48, 0.12, 0.04]}>
          <boxGeometry args={[0.42, 0.48, 0.01]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
        <mesh position={[0.15, 0.16, 0.04]}>
          <boxGeometry args={[0.65, 0.44, 0.01]} />
          <meshStandardMaterial color="#b45309" />
        </mesh>
        <mesh position={[0.55, -0.26, 0.04]}>
          <boxGeometry args={[0.26, 0.2, 0.01]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
      </group>

      {/* === CUBBY BOOKCASE + SMILING YELLOW SUN CUSHION + PARTY BALLOONS (NON-CLIMBABLE) === */}
      <group position={[8.25, 0, -3.2]} onClick={onClimbableClick}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 1.1, 1.05]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        {/* Colorful storage cubbies */}
        <mesh position={[-0.04, 0.3, -0.24]}>
          <boxGeometry args={[0.5, 0.42, 0.42]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[-0.04, 0.3, 0.24]}>
          <boxGeometry args={[0.5, 0.42, 0.42]} />
          <meshStandardMaterial color="#fb7185" />
        </mesh>
        {/* Cheerful Yellow Sun Cushion on top! */}
        <mesh position={[0, 1.38, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.12, 16]} />
          <meshStandardMaterial color="#facc15" roughness={0.5} />
        </mesh>
        {/* Floating Gold & Pink Foil Balloons */}
        <mesh position={[-0.1, 2.35, 0.25]} castShadow>
          <sphereGeometry args={[0.22, 14, 14]} />
          <meshStandardMaterial color="#ec4899" metalness={0.45} roughness={0.2} />
        </mesh>
        <mesh position={[-0.05, 2.55, -0.15]} castShadow>
          <sphereGeometry args={[0.24, 14, 14]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.55} roughness={0.2} />
        </mesh>
      </group>

      {/* === PLAYROOM WALL-MOUNTED TV & LOW MEDIA WALL === */}
      <group position={[8.65, 0, -1.45]} rotation={[0, -0.45, 0]}>
        <mesh position={[0.12, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2.1, 2.3]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
        </mesh>
        <group position={[0, 1.32, 0]} rotation={[0, Math.PI, 0]}>
          <InteractiveCartoonTv width={1.85} height={1.05} tvOn={tvOn} onToggle={onToggleTv} />
        </group>
      </group>

      {/* === CLICKABLE FLASHING PLAYROOM CHRISTMAS TREE === */}
      <FestiveTree
        position={[8.05, 0, 0.35]}
        colorfulLights
        lightsOn={treeLightsOn}
        onToggle={onToggleTreeLights}
      />

      {/* === KIDS' MINI PIANO KEYBOARD DESK & LITTLE WHITE CHAIR (NON-CLIMBABLE) === */}
      <group position={[7.2, 0, 1.25]} rotation={[0, Math.PI, 0]} onClick={onClimbableClick}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.92, 0.06, 0.52]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {[-0.4, 0.4].flatMap((kx) =>
          [-0.2, 0.2].map((kz, i) => (
            <mesh key={`${kx}-${i}`} position={[kx, 0.22, kz]} castShadow>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          )),
        )}
        {/* Little pink & black toy keyboard */}
        <mesh position={[0, 0.52, -0.04]} castShadow>
          <boxGeometry args={[0.68, 0.08, 0.26]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.57, 0.03]}>
          <boxGeometry args={[0.58, 0.02, 0.1]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.64, -0.14]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.36, 0.22, 0.03]} />
          <meshStandardMaterial color="#f472b6" />
        </mesh>
        {/* Little white kid chair */}
        <mesh position={[0, 0.24, 0.42]} castShadow>
          <boxGeometry args={[0.36, 0.05, 0.36]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
}

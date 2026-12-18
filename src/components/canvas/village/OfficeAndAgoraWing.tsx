import type { ThreeEvent } from '@react-three/fiber';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { setPointerCursor } from '../canvasCursor';
import { InteractiveWordMesh } from './InteractiveWordMesh';

interface OfficeWingProps {
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  hasBrassTelescope: boolean;
}

export function OfficeWing({ onWalkClick, onWordTap, hasBrassTelescope }: OfficeWingProps) {
  return (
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
        onClick={onWalkClick}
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
          )),
        )}
      </InteractiveWordMesh>

      {/* Climbable Reading Bench (y=0.44) */}
      <group
        position={[9.92, 0, 0.3]}
        onClick={onWalkClick}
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
      {hasBrassTelescope ? (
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
  );
}

interface AgoraWingProps {
  onWalkTo: (pt: [number, number, number]) => void;
  onWalkClick: (e: ThreeEvent<MouseEvent>) => void;
  onWordTap?: (wordId: GreekAudioId) => void;
}

export function AgoraWing({ onWalkTo, onWalkClick, onWordTap }: AgoraWingProps) {
  return (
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
        onClick={onWalkClick}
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
  );
}

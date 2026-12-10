import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getPropGlbUrl } from '../../config/assets';
import { useRoomStore } from '../../store/useRoomStore';
import type { PropItem } from '../../types/room';
import { GlbAssetSlot } from './GlbAssetSlot';

function SofaMesh({ color = '#f97316' }: { color?: string }) {
  return (
    <group>
      {/* Wooden legs */}
      {[
        [-0.85, 0.08, -0.32],
        [0.85, 0.08, -0.32],
        [-0.85, 0.08, 0.32],
        [0.85, 0.08, 0.32],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.05, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
      ))}

      {/* Base frame */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.2, 0.82]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>

      {/* Seat cushions */}
      <mesh position={[-0.42, 0.4, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.18, 0.68]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0.42, 0.4, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.18, 0.68]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>

      {/* Backrest */}
      <mesh position={[0, 0.62, -0.3]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.62, 0.22]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Armrests */}
      <mesh position={[-0.88, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.44, 0.82]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0.88, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.44, 0.82]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Cheerful accent pillows */}
      <mesh position={[-0.6, 0.58, -0.06]} rotation={[0.15, 0.25, -0.2]} castShadow>
        <boxGeometry args={[0.32, 0.32, 0.14]} />
        <meshStandardMaterial color="#fde047" roughness={0.5} />
      </mesh>
      <mesh position={[0.6, 0.58, -0.06]} rotation={[0.15, -0.25, 0.2]} castShadow>
        <boxGeometry args={[0.32, 0.32, 0.14]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.5} />
      </mesh>
    </group>
  );
}

function DinosaurMesh({ color = '#10b981' }: { color?: string }) {
  return (
    <group>
      {/* Feet */}
      <mesh position={[-0.16, 0.14, 0.04]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.28, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0.16, 0.14, 0.04]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.28, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Chubby body */}
      <mesh position={[0, 0.46, 0]} scale={[0.95, 1.1, 1.0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.34, 1]} />
        <meshStandardMaterial color={color} roughness={0.5} flatShading />
      </mesh>

      {/* Cream belly patch */}
      <mesh position={[0, 0.44, 0.23]} scale={[0.65, 0.85, 0.4]}>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.6} />
      </mesh>

      {/* Tail */}
      <mesh position={[0, 0.34, -0.4]} rotation={[-1.15, 0, 0]} castShadow>
        <coneGeometry args={[0.18, 0.55, 7]} />
        <meshStandardMaterial color={color} roughness={0.5} flatShading />
      </mesh>

      {/* Head & snout */}
      <mesh position={[0, 0.84, 0.14]} castShadow>
        <boxGeometry args={[0.34, 0.3, 0.42]} />
        <meshStandardMaterial color={color} roughness={0.5} flatShading />
      </mesh>

      {/* Tiny arms */}
      <mesh position={[-0.24, 0.55, 0.2]} rotation={[0.6, 0, 0.3]} castShadow>
        <capsuleGeometry args={[0.05, 0.14, 4, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.24, 0.55, 0.2]} rotation={[0.6, 0, -0.3]} castShadow>
        <capsuleGeometry args={[0.05, 0.14, 4, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {/* Friendly eyes */}
      <mesh position={[-0.14, 0.9, 0.34]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.2} />
      </mesh>
      <mesh position={[0.14, 0.9, 0.34]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.2} />
      </mesh>

      {/* Dorsal plates */}
      {[
        [0, 1.03, 0.05, 0.1],
        [0, 0.88, -0.14, -0.4],
        [0, 0.66, -0.28, -0.8],
        [0, 0.46, -0.42, -1.0],
      ].map(([x, y, z, rotX], idx) => (
        <mesh key={idx} position={[x, y, z]} rotation={[rotX, 0, 0]} castShadow>
          <coneGeometry args={[0.07, 0.16, 4]} />
          <meshStandardMaterial color="#facc15" roughness={0.4} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function BeanbagMesh({ color = '#a855f7' }: { color?: string }) {
  return (
    <group>
      {/* Squished comfy puff */}
      <mesh position={[0, 0.28, 0]} scale={[1.05, 0.62, 1.05]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.56, 2]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>
      {/* Soft top dimple */}
      <mesh position={[0, 0.44, -0.05]} scale={[0.72, 0.42, 0.72]} castShadow>
        <sphereGeometry args={[0.42, 14, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>
      {/* Top button tuft */}
      <mesh position={[0, 0.6, -0.05]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#fde047" roughness={0.4} />
      </mesh>
    </group>
  );
}

const DISCO_COLORS = ['#ec4899', '#22d3ee', '#facc15', '#4ade80', '#a855f7', '#fb7185'];

function DiscoBallMesh({
  color = '#f8fafc',
  origin = [3.6, 3.45, -0.6],
}: {
  color?: string;
  origin?: [number, number, number];
}) {
  const discoActive = useRoomStore((s) => s.currentState.interactables.discoActive);
  const toggleInteractable = useRoomStore((s) => s.toggleInteractable);

  const ballRef = useRef<THREE.Group>(null);
  const beamsRef = useRef<THREE.Group>(null);
  const innerFloorRingRef = useRef<THREE.Group>(null);
  const outerFloorRingRef = useRef<THREE.Group>(null);
  const roamLightsRef = useRef<THREE.Group>(null);
  const light1Ref = useRef<THREE.PointLight>(null);
  const light2Ref = useRef<THREE.PointLight>(null);

  // Project floor spots relative to world center [0, 0.035, 0] so spots sweep across the entire 18x16 home
  const roomCenterOffset: [number, number, number] = [
    -origin[0],
    -origin[1] + 0.036,
    -origin[2],
  ];

  useFrame((state, delta) => {
    if (!discoActive) return;
    const t = state.clock.elapsedTime;

    if (ballRef.current) {
      ballRef.current.rotation.y += delta * 1.85;
    }
    if (beamsRef.current) {
      beamsRef.current.rotation.y += delta * 1.15;
    }
    if (innerFloorRingRef.current) {
      innerFloorRingRef.current.rotation.y -= delta * 1.3;
    }
    if (outerFloorRingRef.current) {
      outerFloorRingRef.current.rotation.y += delta * 0.95;
    }
    if (roamLightsRef.current) {
      roamLightsRef.current.rotation.y += delta * 1.1;
    }
    if (light1Ref.current) {
      light1Ref.current.color.setHSL((t * 0.24) % 1, 0.9, 0.6);
    }
    if (light2Ref.current) {
      light2Ref.current.color.setHSL((t * 0.24 + 0.5) % 1, 0.9, 0.6);
    }
  });

  return (
    <group>
      {/* Ceiling cord */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 1.0, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Clickable Faceted Mirror Sphere */}
      <group
        ref={ballRef}
        onClick={(e) => {
          e.stopPropagation();
          toggleInteractable('discoActive');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh castShadow>
          <icosahedronGeometry args={[0.44, 2]} />
          <meshStandardMaterial
            color={color}
            metalness={0.9}
            roughness={0.12}
            emissive={discoActive ? '#f5d0fe' : '#334155'}
            emissiveIntensity={discoActive ? 0.85 : 0.1}
            flatShading
          />
        </mesh>

        {/* Sparkling colored mirror facet glints on the ball */}
        {discoActive &&
          DISCO_COLORS.map((col, idx) => {
            const angle = (idx / DISCO_COLORS.length) * Math.PI * 2;
            const y = idx % 2 === 0 ? 0.14 : -0.14;
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * 0.43, y, Math.sin(angle) * 0.43]}
              >
                <octahedronGeometry args={[0.055, 0]} />
                <meshBasicMaterial color={col} />
              </mesh>
            );
          })}

        {/* Generous tap hitbox */}
        <mesh>
          <sphereGeometry args={[0.85, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* Active Disco Show: Rotating Volumetric Light Rays + Room-Wide Sweeping Floor Spots */}
      {discoActive && (
        <>
          {/* 6 Volumetric Light Beams fanning out across the room */}
          <group ref={beamsRef}>
            {DISCO_COLORS.map((beamCol, idx) => {
              const yaw = (idx / DISCO_COLORS.length) * Math.PI * 2;
              return (
                <group key={idx} rotation={[0, yaw, 0]}>
                  <mesh position={[1.95, -1.75, 0]} rotation={[0, 0, 0.82]}>
                    <coneGeometry args={[1.25, 5.4, 16, 1, true]} />
                    <meshBasicMaterial
                      color={beamCol}
                      transparent
                      opacity={0.16}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                      blending={THREE.AdditiveBlending}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* Sweeping Neon Disco Light Spots projected across the entire 18x16 floor */}
          <group position={roomCenterOffset}>
            <group ref={innerFloorRingRef}>
              {Array.from({ length: 8 }).map((_, idx) => {
                const a = (idx / 8) * Math.PI * 2;
                const r = 3.2 + (idx % 2) * 0.7;
                const spotColor = DISCO_COLORS[idx % DISCO_COLORS.length]!;
                return (
                  <mesh
                    key={`in-${idx}`}
                    position={[Math.cos(a) * r, 0, Math.sin(a) * r]}
                    rotation={[-Math.PI / 2, 0, 0]}
                  >
                    <circleGeometry args={[0.55, 20]} />
                    <meshBasicMaterial
                      color={spotColor}
                      transparent
                      opacity={0.55}
                      depthWrite={false}
                      blending={THREE.AdditiveBlending}
                    />
                  </mesh>
                );
              })}
            </group>

            <group ref={outerFloorRingRef}>
              {Array.from({ length: 12 }).map((_, idx) => {
                const a = (idx / 12) * Math.PI * 2;
                const rx = 6.6;
                const rz = 5.8;
                const spotColor = DISCO_COLORS[(idx + 2) % DISCO_COLORS.length]!;
                return (
                  <mesh
                    key={`out-${idx}`}
                    position={[Math.cos(a) * rx, 0, Math.sin(a) * rz]}
                    rotation={[-Math.PI / 2, 0, 0]}
                  >
                    <circleGeometry args={[0.68, 20]} />
                    <meshBasicMaterial
                      color={spotColor}
                      transparent
                      opacity={0.5}
                      depthWrite={false}
                      blending={THREE.AdditiveBlending}
                    />
                  </mesh>
                );
              })}
            </group>

            {/* Orbiting Colored Party Lights illuminating walls & furniture across the whole house */}
            <group ref={roamLightsRef} position={[0, 2.4, 0]}>
              <pointLight ref={light1Ref} position={[5.2, 0, 0]} intensity={4.2} distance={16} />
              <pointLight ref={light2Ref} position={[-5.2, 0, 0]} intensity={4.2} distance={16} />
            </group>
          </group>
        </>
      )}
    </group>
  );
}

function PlantMesh({ color = '#22c55e' }: { color?: string }) {
  const leaves = [
    { rot: [0.45, 0, 0.3], y: 0.68, scale: 1 },
    { rot: [-0.4, 1.1, -0.3], y: 0.72, scale: 1.05 },
    { rot: [0.35, 2.2, -0.4], y: 0.66, scale: 0.95 },
    { rot: [-0.45, 3.3, 0.35], y: 0.74, scale: 1.1 },
    { rot: [0.5, 4.4, -0.25], y: 0.64, scale: 0.9 },
    { rot: [0.15, 5.2, 0.15], y: 0.86, scale: 0.85 },
  ];

  return (
    <group>
      {/* Terracotta pot */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.19, 0.44, 12]} />
        <meshStandardMaterial color="#ea580c" roughness={0.75} />
      </mesh>
      {/* Pot rim */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.28, 0.08, 12]} />
        <meshStandardMaterial color="#c2410c" roughness={0.75} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.43, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.04, 12]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Leafy fronds */}
      {leaves.map((leaf, idx) => (
        <group key={idx} position={[0, leaf.y, 0]} rotation={leaf.rot as [number, number, number]}>
          <mesh position={[0, 0.12, 0]} scale={[0.55 * leaf.scale, 1.2 * leaf.scale, 0.18]} castShadow>
            <sphereGeometry args={[0.24, 8, 8]} />
            <meshStandardMaterial color={color} roughness={0.45} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ToyChestMesh({ color = '#ef4444' }: { color?: string }) {
  return (
    <group>
      {/* Chest box */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.5, 0.6]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      {/* Rounded wooden lid */}
      <mesh position={[0, 0.52, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.98, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.5} />
      </mesh>
      {/* Side trim bands */}
      <mesh position={[-0.36, 0.27, 0]} castShadow>
        <boxGeometry args={[0.08, 0.52, 0.63]} />
        <meshStandardMaterial color="#fde68a" roughness={0.5} />
      </mesh>
      <mesh position={[0.36, 0.27, 0]} castShadow>
        <boxGeometry args={[0.08, 0.52, 0.63]} />
        <meshStandardMaterial color="#fde68a" roughness={0.5} />
      </mesh>
      {/* Golden front clasp */}
      <mesh position={[0, 0.46, 0.31]} castShadow>
        <boxGeometry args={[0.14, 0.16, 0.05]} />
        <meshStandardMaterial color="#facc15" metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}

function PropItemRenderer({ item }: { item: PropItem }) {
  const moveCharacter = useRoomStore((s) => s.moveCharacter);

  const fallbackMesh = (
    <>
      {item.type === 'sofa' && <SofaMesh color={item.color} />}
      {item.type === 'dinosaur' && <DinosaurMesh color={item.color} />}
      {item.type === 'beanbag' && <BeanbagMesh color={item.color} />}
      {item.type === 'disco_ball' && (
        <DiscoBallMesh color={item.color} origin={item.position} />
      )}
      {item.type === 'plant' && <PlantMesh color={item.color} />}
      {item.type === 'toy_chest' && <ToyChestMesh color={item.color} />}
    </>
  );

  return (
    <group
      position={item.position}
      rotation={[0, item.rotation, 0]}
      onClick={
        item.type !== 'disco_ball'
          ? (e) => {
              e.stopPropagation();
              moveCharacter([e.point.x, 0, e.point.z]);
            }
          : undefined
      }
      onPointerOver={
        item.type === 'sofa'
          ? (e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        item.type === 'sofa'
          ? () => {
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      <GlbAssetSlot url={getPropGlbUrl(item.type)} fallback={fallbackMesh} />
    </group>
  );
}

export function PropCatalog() {
  const props = useRoomStore((s) => s.currentState.props);

  return (
    <group name="prop-catalog">
      {props.map((item) => (
        <PropItemRenderer key={item.id} item={item} />
      ))}
    </group>
  );
}

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { setPointerCursor } from '../canvasCursor';
import { ModernKitchenFridge } from './ModernKitchenFridge';
import { KitchenSinkWindowWithBlinds } from './RoomLightingAndDoors';

/**
 * Zone 1: Sleek Modern Kitchen Wall + L-Counter Sink + Center Island
 * - Double-door stainless steel fridge with water dispenser & family magnets
 * - Built-in eye-level twin black-glass wall ovens + wide white drawers
 * - Grey base cabinets + white upper cabinets + 5-burner gas hob
 * - Under-window running kitchen sink along North garden wall
 * - White-quartz & charcoal center island with 3 grey barstools & pendant lights
 */
export function ModernKitchenZone({
  blindsOpen,
  ovenOn,
  sinkRunning,
  fridgeDispensing,
  onToggleBlinds,
  onToggleOven,
  onToggleSink,
  onToggleFridge,
}: {
  blindsOpen: boolean;
  ovenOn: boolean;
  sinkRunning: boolean;
  fridgeDispensing: boolean;
  onToggleBlinds: () => void;
  onToggleOven: () => void;
  onToggleSink: () => void;
  onToggleFridge: () => void;
}) {
  const ovenGlowMat1 = useRef<THREE.MeshStandardMaterial>(null);
  const ovenGlowMat2 = useRef<THREE.MeshStandardMaterial>(null);
  const waterStreamRef = useRef<THREE.Mesh>(null);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const glow = 1.65 + Math.sin(t * 5) * 0.25;
    if (ovenGlowMat1.current && ovenOn) ovenGlowMat1.current.emissiveIntensity = glow;
    if (ovenGlowMat2.current && ovenOn) ovenGlowMat2.current.emissiveIntensity = glow;

    if (waterStreamRef.current && sinkRunning) {
      waterStreamRef.current.scale.x = 1 + Math.sin(t * 18) * 0.14;
      waterStreamRef.current.scale.z = 1 + Math.cos(t * 18) * 0.14;
    }
    if (sinkRunning) {
      bubbleRefs.current.forEach((b, idx) => {
        if (!b) return;
        const phase = (t * 1.8 + idx * 0.35) % 1;
        b.position.y = 0.92 + phase * 0.18;
        const s = Math.sin(phase * Math.PI) * 1.1;
        b.scale.setScalar(Math.max(0.1, s));
      });
    }
  });

  return (
    <group name="modern-kitchen-zone">
      {/* === 1. INTERACTIVE DOUBLE STAINLESS FRIDGE WITH POURING WATER DISPENSER === */}
      <ModernKitchenFridge
        fridgeDispensing={fridgeDispensing}
        onToggleFridge={onToggleFridge}
      />

      {/* === 2. INTERACTIVE TWIN EYE-LEVEL WALL OVENS & TALL WHITE CABINETS (x = -8.42, z = -1.9) === */}
      <group
        position={[-8.42, 0, -1.95]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOven();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Tall matte-white column housing */}
        <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 3.5, 2.35]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        {/* Lower drawer shadow lines */}
        <mesh position={[0.46, 0.52, 0]}>
          <boxGeometry args={[0.02, 0.025, 1.7]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>

        {/* Twin Eye-Level Built-In Ovens (side-by-side at y = 1.48) */}
        {[-0.44, 0.44].map((oz, idx) => (
          <group key={idx} position={[0.46, 1.48, oz]}>
            {/* Black glass bezel */}
            <mesh>
              <boxGeometry args={[0.04, 0.72, 0.82]} />
              <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.4} />
            </mesh>
            {/* Brushed steel top control bar & handle */}
            <mesh position={[0.02, 0.28, 0]}>
              <boxGeometry args={[0.03, 0.1, 0.78]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Glowing oven interior glass */}
            <mesh position={[0.025, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.66, 0.44]} />
              <meshStandardMaterial
                ref={idx === 0 ? ovenGlowMat1 : ovenGlowMat2}
                color={ovenOn ? '#ffedd5' : '#1e293b'}
                emissive={ovenOn ? '#f97316' : '#000000'}
                emissiveIntensity={ovenOn ? 1.7 : 0}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {ovenOn && (
          <pointLight position={[1.1, 1.45, 0]} color="#fb923c" intensity={3.2} distance={4.5} />
        )}
      </group>

      {/* === 3. HOB COUNTER, GREY BASE CABINETS & WHITE UPPERS (x = -8.42, z = -4.95) === */}
      <group
        position={[-8.42, 0, -4.95]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOven();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Dark grey lower cabinets */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.9, 3.65]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
        {/* White quartz countertop */}
        <mesh position={[0.02, 0.93, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 0.06, 3.68]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        {/* Dark mirror splashback */}
        <mesh position={[-0.42, 1.45, 0]}>
          <boxGeometry args={[0.04, 0.98, 3.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.12} />
        </mesh>
        {/* Sleek white upper wall cabinets */}
        <mesh position={[-0.14, 2.72, 0]} castShadow>
          <boxGeometry args={[0.62, 1.55, 3.65]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>

        {/* 5-Burner Gas Hob on quartz counter */}
        <mesh position={[0.06, 0.968, 0.35]}>
          <boxGeometry args={[0.58, 0.02, 0.92]} />
          <meshStandardMaterial color="#0f172a" roughness={0.25} />
        </mesh>
        {[
          [-0.14, -0.26],
          [0.16, -0.26],
          [0.01, 0.0],
          [-0.14, 0.26],
          [0.16, 0.26],
        ].map(([hx, hz], idx) => (
          <mesh key={idx} position={[0.06 + hx, 0.982, 0.35 + hz]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.055, 0.1, 16]} />
            <meshStandardMaterial
              color={ovenOn ? '#fb923c' : '#475569'}
              emissive={ovenOn ? '#ea580c' : '#000000'}
              emissiveIntensity={ovenOn ? 1.5 : 0}
            />
          </mesh>
        ))}
      </group>

      {/* === 4. L-CORNER UNDER-WINDOW RUNNING SINK (z = -7.42, x = -6.2) === */}
      <group
        position={[-6.2, 0, -7.42]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSink();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setPointerCursor(true);
        }}
        onPointerOut={() => setPointerCursor(false)}
      >
        {/* Kitchen Window above sink with synced animated blind */}
        <KitchenSinkWindowWithBlinds blindsOpen={blindsOpen} onToggle={onToggleBlinds} />

        {/* Grey lower L-cabinet */}
        <mesh position={[-0.35, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.3, 0.9, 0.92]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
        {/* Recessed white-quartz countertop surround */}
        <mesh position={[-1.45, 0.93, 0]} castShadow>
          <boxGeometry args={[2.1, 0.06, 0.96]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[0.42, 0.93, 0]} castShadow>
          <boxGeometry args={[0.76, 0.06, 0.96]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 0.93, -0.34]} castShadow>
          <boxGeometry args={[0.88, 0.06, 0.28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 0.93, 0.36]} castShadow>
          <boxGeometry args={[0.88, 0.06, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.25} />
        </mesh>

        {/* Sink basin interior */}
        <mesh position={[-0.18, 0.86, 0.02]}>
          <boxGeometry args={[0.86, 0.04, 0.44]} />
          <meshStandardMaterial color={sinkRunning ? '#38bdf8' : '#cbd5e1'} roughness={0.25} />
        </mesh>

        {/* Sleek modern arched mixer tap */}
        <mesh position={[-0.18, 1.1, -0.26]} castShadow>
          <cylinderGeometry args={[0.03, 0.035, 0.32, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[-0.18, 1.24, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.028, 0.26, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Animated running water & bubbles */}
        {sinkRunning && (
          <group position={[-0.18, 0, 0]}>
            <mesh ref={waterStreamRef} position={[0, 1.04, -0.02]}>
              <cylinderGeometry args={[0.028, 0.048, 0.32, 10]} />
              <meshStandardMaterial
                color="#67e8f9"
                emissive="#06b6d4"
                emissiveIntensity={0.75}
                transparent
                opacity={0.85}
              />
            </mesh>
            <mesh position={[0, 0.9, 0.02]}>
              <boxGeometry args={[0.84, 0.05, 0.42]} />
              <meshStandardMaterial
                color="#22d3ee"
                emissive="#0891b2"
                emissiveIntensity={0.5}
                transparent
                opacity={0.8}
              />
            </mesh>
            {[
              [-0.18, 0.02],
              [0.15, 0.06],
              [-0.04, 0.12],
              [0.2, -0.05],
              [-0.2, -0.06],
            ].map(([bx, bz], idx) => (
              <mesh
                key={idx}
                ref={(el) => {
                  bubbleRefs.current[idx] = el;
                }}
                position={[bx, 0.94, bz]}
              >
                <sphereGeometry args={[0.06, 10, 10]} />
                <meshStandardMaterial color="#ecfeff" emissive="#bae6fd" emissiveIntensity={0.5} />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* === 5. CENTER KITCHEN ISLAND WITH BARSTOOLS & PENDANT CHANDELIERS (NON-CLIMBABLE) === */}
      <group
        position={[-4.65, 0, -3.7]}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        {/* Dark charcoal base */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.9, 3.6]} />
          <meshStandardMaterial color="#475569" roughness={0.55} />
        </mesh>
        {/* Crisp white quartz waterfall top */}
        <mesh position={[0.08, 0.93, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.07, 3.72]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} />
        </mesh>
        {/* 3 Upholstered Grey Barstools tucked along the +X dining overhang */}
        {[-1.1, 0, 1.1].map((sz, idx) => (
          <group key={idx} position={[1.05, 0, sz]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 0.68, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.03, 14]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.69, 0]} castShadow>
              <boxGeometry args={[0.42, 0.08, 0.42]} />
              <meshStandardMaterial color="#64748b" roughness={0.6} />
            </mesh>
            <mesh position={[0.17, 0.86, 0]} castShadow>
              <boxGeometry args={[0.08, 0.28, 0.4]} />
              <meshStandardMaterial color="#64748b" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* 2 Geometric Wireframe Pendant Lights overhead */}
        {[-0.85, 0.85].map((lz, idx) => (
          <group key={idx} position={[0, 2.75, lz]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 1.1, 6]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#1e293b" wireframe />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

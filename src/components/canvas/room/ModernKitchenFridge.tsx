import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { setPointerCursor } from '../canvasCursor';

/**
 * Interactive Double-Door Stainless Steel Fridge with pouring water dispenser,
 * waterfall splash droplets, chilled floor puddle, and family magnets.
 */
export function ModernKitchenFridge({
  fridgeDispensing,
  onToggleFridge,
}: {
  fridgeDispensing: boolean;
  onToggleFridge: () => void;
}) {
  const fridgeUpperStreamRef = useRef<THREE.Mesh>(null);
  const fridgeSpillStreamRef = useRef<THREE.Mesh>(null);
  const fridgePuddleRef = useRef<THREE.Mesh>(null);
  const fridgeDropletRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    if (!fridgeDispensing) return;
    const t = state.clock.elapsedTime;

    if (fridgeUpperStreamRef.current) {
      fridgeUpperStreamRef.current.scale.x = 1 + Math.sin(t * 22) * 0.16;
      fridgeUpperStreamRef.current.scale.z = 1 + Math.cos(t * 22) * 0.16;
    }
    if (fridgeSpillStreamRef.current) {
      fridgeSpillStreamRef.current.scale.x = 1 + Math.cos(t * 20) * 0.15;
      fridgeSpillStreamRef.current.scale.z = 1 + Math.sin(t * 20) * 0.15;
    }
    if (fridgePuddleRef.current) {
      const pulse = 1 + Math.sin(t * 7) * 0.07;
      fridgePuddleRef.current.scale.set(pulse, pulse, 1);
    }
    fridgeDropletRefs.current.forEach((drop, idx) => {
      if (!drop) return;
      const phase = (t * 2.4 + idx * 0.28) % 1;
      const spreadAngle = (idx / 6) * Math.PI * 1.1 - Math.PI * 0.55;
      const radius = 0.1 + phase * 0.34;
      const baseHeight = idx % 2 === 0 ? 1.16 : 0.03;
      const jumpHeight = Math.sin(phase * Math.PI) * (idx % 2 === 0 ? 0.14 : 0.22);
      drop.position.set(
        0.62 + Math.cos(spreadAngle) * radius,
        baseHeight + jumpHeight,
        0.39 + Math.sin(spreadAngle) * radius,
      );
      drop.scale.setScalar(Math.max(0.15, Math.sin(phase * Math.PI) * 1.15));
    });
  });

  return (
    <group
      position={[-8.42, 0, 0.35]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleFridge();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerCursor(true);
      }}
      onPointerOut={() => setPointerCursor(false)}
    >
      {/* Tall white left end pantry */}
      <mesh position={[0, 1.75, 1.02]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 3.5, 0.55]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      {/* Upper white bridge cabinets above fridge */}
      <mesh position={[0, 2.95, 0]} castShadow>
        <boxGeometry args={[0.9, 1.1, 1.52]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      {/* Double-door stainless steel American fridge-freezer */}
      <mesh position={[0.05, 1.2, -0.35]} castShadow receiveShadow>
        <boxGeometry args={[0.94, 2.38, 0.72]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.68} roughness={0.28} />
      </mesh>
      <mesh position={[0.05, 1.2, 0.39]} castShadow receiveShadow>
        <boxGeometry args={[0.94, 2.38, 0.72]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.68} roughness={0.28} />
      </mesh>

      {/* 3D Framed Water & Ice Dispenser Bay on Left Fridge Door */}
      <group position={[0, 0, 0.39]}>
        {/* Dark dispenser backplate */}
        <mesh position={[0.525, 1.36, 0]}>
          <boxGeometry args={[0.02, 0.46, 0.34]} />
          <meshStandardMaterial
            color={fridgeDispensing ? '#0c4a6e' : '#1e293b'}
            emissive={fridgeDispensing ? '#0284c7' : '#000000'}
            emissiveIntensity={fridgeDispensing ? 0.55 : 0}
            roughness={0.3}
          />
        </mesh>
        {/* Top dispenser hood + LED indicator bar */}
        <mesh position={[0.56, 1.57, 0]} castShadow>
          <boxGeometry args={[0.09, 0.055, 0.34]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0.608, 1.57, 0]}>
          <boxGeometry args={[0.012, 0.025, 0.26]} />
          <meshStandardMaterial
            color={fridgeDispensing ? '#7dd3fc' : '#475569'}
            emissive={fridgeDispensing ? '#38bdf8' : '#000000'}
            emissiveIntensity={fridgeDispensing ? 1.8 : 0}
          />
        </mesh>
        {/* Side bezel walls */}
        <mesh position={[0.555, 1.36, -0.155]}>
          <boxGeometry args={[0.08, 0.46, 0.03]} />
          <meshStandardMaterial color="#334155" roughness={0.35} />
        </mesh>
        <mesh position={[0.555, 1.36, 0.155]}>
          <boxGeometry args={[0.08, 0.46, 0.03]} />
          <meshStandardMaterial color="#334155" roughness={0.35} />
        </mesh>
        {/* Bottom drip-tray shelf */}
        <mesh position={[0.575, 1.14, 0]} castShadow>
          <boxGeometry args={[0.12, 0.035, 0.34]} />
          <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.28} />
        </mesh>
        {/* Silver push paddle & water nozzle */}
        <mesh
          position={[0.545, 1.36, 0]}
          rotation={[0, 0, fridgeDispensing ? 0.18 : -0.05]}
        >
          <boxGeometry args={[0.018, 0.18, 0.11]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.585, 1.525, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.05, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.2} />
        </mesh>
      </group>

      {/* Animated Pouring Water Stream, Cascade & Floor Puddle when Active */}
      {fridgeDispensing && (
        <group>
          <mesh ref={fridgeUpperStreamRef} position={[0.585, 1.335, 0.39]}>
            <cylinderGeometry args={[0.022, 0.034, 0.35, 12]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#06b6d4"
              emissiveIntensity={0.9}
              transparent
              opacity={0.88}
            />
          </mesh>
          <mesh position={[0.585, 1.165, 0.39]}>
            <boxGeometry args={[0.11, 0.025, 0.28]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#0891b2"
              emissiveIntensity={0.7}
              transparent
              opacity={0.85}
            />
          </mesh>
          <mesh
            ref={fridgeSpillStreamRef}
            position={[0.66, 0.59, 0.39]}
            rotation={[0, 0, -0.08]}
          >
            <cylinderGeometry args={[0.024, 0.046, 1.15, 12]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#06b6d4"
              emissiveIntensity={0.85}
              transparent
              opacity={0.84}
            />
          </mesh>
          <mesh
            ref={fridgePuddleRef}
            position={[0.74, 0.016, 0.39]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[0.42, 24]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.55}
              transparent
              opacity={0.76}
              roughness={0.15}
            />
          </mesh>
          {Array.from({ length: 6 }).map((_, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                fridgeDropletRefs.current[idx] = el;
              }}
              position={[0.68, 0.2, 0.39]}
            >
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial
                color="#ecfeff"
                emissive="#38bdf8"
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
          <pointLight position={[0.95, 1.32, 0.39]} color="#38bdf8" intensity={2.2} distance={3.2} />
        </group>
      )}

      {/* Colorful family magnets: school photo, calendar grid, rainbow star wheel! */}
      <mesh position={[0.53, 1.95, 0.45]}>
        <boxGeometry args={[0.02, 0.26, 0.32]} />
        <meshStandardMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0.53, 1.92, -0.32]}>
        <boxGeometry args={[0.02, 0.36, 0.48]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <mesh position={[0.535, 1.48, -0.45]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.14, 16]} />
        <meshStandardMaterial color="#f43f5e" />
      </mesh>
      <mesh position={[0.538, 1.48, -0.45]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.08, 16]} />
        <meshStandardMaterial color="#fde047" />
      </mesh>

      {/* Generous invisible hitbox for easy kid-friendly tapping */}
      <mesh position={[0.15, 1.25, 0.02]}>
        <boxGeometry args={[1.15, 2.5, 1.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

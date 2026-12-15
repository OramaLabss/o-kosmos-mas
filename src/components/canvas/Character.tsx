import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getHatGlbUrl } from '../../config/assets';
import { playClimbHopSound } from '../../services/soundEffects';
import { useRoomStore } from '../../store/useRoomStore';
import type { HatType } from '../../types/room';
import {
  buildObstacleAwarePath,
  getClimbableSurfaceHeight,
  resolveSolidCollisions,
} from '../../utils/roomPhysics';
import { GlbAssetSlot } from './GlbAssetSlot';

const PLAY_CORNER_POS = new THREE.Vector2(3.6, -0.6);
const PLAY_CORNER_ENTER_RADIUS = 1.48;
const PLAY_CORNER_EXIT_RADIUS = 1.62;

function ProceduralHatMesh({ hat }: { hat: HatType }) {
  // 'space_helmet' slot -> Winged Hermes Explorer Cap (bronze-gold dome + crisp white wings)
  if (hat === 'space_helmet') {
    return (
      <group position={[0, -0.1, 0]}>
        {/* Rounded bronze-gold helmet dome */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <sphereGeometry args={[0.275, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color="#D97706" roughness={0.28} metalness={0.55} />
        </mesh>
        {/* Polished golden brow band */}
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.272, 0.024, 10, 24]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.22} metalness={0.65} />
        </mesh>
        {/* Top crest ridge */}
        <mesh position={[0, 0.24, -0.02]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.045, 0.08, 0.22]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.25} metalness={0.55} />
        </mesh>
        {/* Cute sculpted white wings on both sides */}
        {([-1, 1] as const).map((side) => (
          <group key={side} position={[side * 0.27, 0.04, -0.02]} rotation={[0, side * -0.25, side * -0.22]}>
            {/* Golden wing medallion */}
            <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.03, 12]} />
              <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.6} />
            </mesh>
            {/* Primary upper wing feather */}
            <mesh position={[side * 0.11, 0.09, -0.04]} rotation={[0.15, 0, side * -0.45]} castShadow>
              <boxGeometry args={[0.22, 0.075, 0.028]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.32} />
            </mesh>
            {/* Middle wing feather */}
            <mesh position={[side * 0.09, 0.025, -0.05]} rotation={[0.15, 0, side * -0.28]} castShadow>
              <boxGeometry args={[0.17, 0.06, 0.026]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
            </mesh>
            {/* Lower wing feather */}
            <mesh position={[side * 0.06, -0.03, -0.06]} rotation={[0.15, 0, side * -0.12]} castShadow>
              <boxGeometry args={[0.12, 0.048, 0.024]} />
              <meshStandardMaterial color="#E2E8F0" roughness={0.38} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  // 'wizard_hat' slot -> Golden Olive-Laurel Wreath
  if (hat === 'wizard_hat') {
    const leafAngles = [-1.2, -0.82, -0.44, -0.08, 0.08, 0.44, 0.82, 1.2];
    return (
      <group position={[0, -0.07, 0]} rotation={[-0.14, 0, 0]}>
        {/* Golden torus crown */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.265, 0.024, 12, 28]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.24} metalness={0.65} />
        </mesh>
        {/* Front golden olive-crest clasp */}
        <mesh position={[0, 0.015, 0.27]} castShadow>
          <octahedronGeometry args={[0.042, 0]} />
          <meshStandardMaterial color="#FDE047" roughness={0.2} metalness={0.6} emissive="#F59E0B" emissiveIntensity={0.2} />
        </mesh>
        {/* Sculpted olive leaves around both sides of the wreath */}
        {leafAngles.map((angle, idx) => {
          const side = angle < 0 ? -1 : 1;
          const absAngle = Math.abs(angle);
          const x = Math.sin(angle) * 0.275;
          const z = Math.cos(angle) * 0.275;
          const y = 0.025 + absAngle * 0.035;
          return (
            <group key={idx} position={[x, y, z]} rotation={[0.25, angle, side * 0.48]}>
              <mesh scale={[0.55, 1.45, 0.35]} castShadow>
                <sphereGeometry args={[0.042, 10, 8]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#166534' : '#4D7C0F'} roughness={0.42} />
              </mesh>
              {idx % 2 === 0 && (
                <mesh position={[0, -0.02, 0.015]}>
                  <sphereGeometry args={[0.018, 8, 8]} />
                  <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.5} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    );
  }

  // 'pirate_hat' slot -> Helios Sun Crown (radiant golden crown band with triangular sunbeams)
  if (hat === 'pirate_hat') {
    const beamCount = 8;
    return (
      <group position={[0, -0.06, 0]}>
        {/* Radiant golden crown band */}
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.265, 0.255, 0.085, 24, 1, true]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.22} metalness={0.65} side={THREE.DoubleSide} />
        </mesh>
        {/* Top rim */}
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.265, 0.018, 10, 24]} />
          <meshStandardMaterial color="#FDE047" roughness={0.2} metalness={0.65} />
        </mesh>
        {/* Front solar gem */}
        <mesh position={[0, 0.0, 0.272]}>
          <sphereGeometry args={[0.038, 12, 12]} />
          <meshStandardMaterial color="#F59E0B" emissive="#FBBF24" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
        {/* Triangular sunbeams radiating around the crown */}
        {Array.from({ length: beamCount }).map((_, idx) => {
          const theta = (idx / beamCount) * Math.PI * 2;
          const r = 0.265;
          const x = Math.sin(theta) * r;
          const z = Math.cos(theta) * r;
          const isMain = idx % 2 === 0;
          return (
            <group key={idx} position={[x, 0.04, z]} rotation={[0, theta, 0]}>
              <mesh position={[0, isMain ? 0.09 : 0.065, 0]} rotation={[0.28, 0, 0]} castShadow>
                <coneGeometry args={[isMain ? 0.046 : 0.036, isMain ? 0.19 : 0.14, 4]} />
                <meshStandardMaterial
                  color={isMain ? '#FDE047' : '#FBBF24'}
                  emissive="#F59E0B"
                  emissiveIntensity={0.25}
                  roughness={0.25}
                  metalness={0.45}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  // 'dino_hood' slot -> Aegean Sailor Cap (crisp white & Greek cobalt blue cap with gold anchor trim)
  return (
    <group position={[0, -0.07, 0]}>
      {/* Crisp white rounded sailor crown */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.285, 0.265, 0.12, 22]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.13, 0]} castShadow>
        <sphereGeometry args={[0.285, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.35]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
      </mesh>
      {/* Greek Aegean Cobalt blue band */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <cylinderGeometry args={[0.268, 0.268, 0.055, 22]} />
        <meshStandardMaterial color="#0B4F9C" roughness={0.35} />
      </mesh>
      {/* Aegean Cobalt sailor visor/brim */}
      <mesh position={[0, -0.015, 0.22]} rotation={[0.18, 0, 0]} scale={[1.15, 0.22, 0.85]} castShadow>
        <cylinderGeometry args={[0.23, 0.24, 0.08, 18, 1, false, -Math.PI * 0.5, Math.PI]} />
        <meshStandardMaterial color="#0B4F9C" roughness={0.3} />
      </mesh>
      {/* Gold anchor trim on the front */}
      <group position={[0, 0.065, 0.285]}>
        {/* Anchor vertical stem */}
        <mesh>
          <boxGeometry args={[0.016, 0.072, 0.016]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.6} />
        </mesh>
        {/* Anchor crossbar */}
        <mesh position={[0, 0.018, 0]}>
          <boxGeometry args={[0.048, 0.014, 0.016]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.6} />
        </mesh>
        {/* Anchor curved bottom */}
        <mesh position={[0, -0.02, 0]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.026, 0.008, 8, 12, Math.PI]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.25} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

export interface CharacterProps {
  onEnterPlayCorner?: () => void;
}

export function Character({ onEnterPlayCorner }: CharacterProps) {
  const targetPosition = useRoomStore((s) => s.currentState.character.position);
  const hat = useRoomStore((s) => s.currentState.character.hat);
  const outfitColor = useRoomStore((s) => s.currentState.character.outfitColor);
  const props = useRoomStore((s) => s.currentState.props);
  const soundMuted = useRoomStore((s) => s.soundMuted);
  const setOnPlayCorner = useRoomStore((s) => s.setOnPlayCorner);

  const rootRef = useRef<THREE.Group>(null);
  const bounceRef = useRef<THREE.Group>(null);
  const initializedRef = useRef(false);
  const wasOnRugRef = useRef(false);
  const celebrationTimeRef = useRef(0);
  const waypointsRef = useRef<Array<[number, number]>>([]);

  // Climbable sofa & table surface elevation + jump arc state
  const currentSurfaceYRef = useRef(0);
  const lastSurfaceGoalRef = useRef(0);
  const climbJumpTimerRef = useRef(0);
  const climbJumpDuration = 0.28;
  const climbJumpPeakRef = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    const startX = root ? root.position.x : targetPosition[0];
    const startZ = root ? root.position.z : targetPosition[2];
    waypointsRef.current = buildObstacleAwarePath(
      startX,
      startZ,
      targetPosition[0],
      targetPosition[2],
      props
    );
  }, [targetPosition, props]);

  useFrame((state, delta) => {
    const root = rootRef.current;
    const bounce = bounceRef.current;
    if (!root || !bounce) return;

    if (!initializedRef.current) {
      const [initX, initZ] = resolveSolidCollisions(
        targetPosition[0],
        targetPosition[2],
        props
      );
      const initY = getClimbableSurfaceHeight(initX, initZ, props);
      root.position.set(initX, initY, initZ);
      currentSurfaceYRef.current = initY;
      lastSurfaceGoalRef.current = initY;
      waypointsRef.current = [[initX, initZ]];
      initializedRef.current = true;
    }

    const dt = Math.min(delta, 0.05);
    const activeGoal = waypointsRef.current[0] ?? [targetPosition[0], targetPosition[2]];
    let dx = activeGoal[0] - root.position.x;
    let dz = activeGoal[1] - root.position.z;
    let dist = Math.hypot(dx, dz);

    // Advance seamlessly through doorway and obstacle-detour waypoints
    if (dist < 0.24 && waypointsRef.current.length > 1) {
      waypointsRef.current.shift();
      const nextGoal = waypointsRef.current[0]!;
      dx = nextGoal[0] - root.position.x;
      dz = nextGoal[1] - root.position.z;
      dist = Math.hypot(dx, dz);
    }

    const isFinalLeg = waypointsRef.current.length <= 1;

    if (dist > 0.005) {
      const maxSpeed = 5.4 * dt;
      let stepLen: number;
      if (!isFinalLeg) {
        stepLen = Math.min(dist, maxSpeed);
      } else {
        const damped = dist * Math.min(1, dt * 5.8);
        stepLen = Math.min(damped, maxSpeed);
      }

      const ratio = stepLen / dist;
      const candidateX = root.position.x + dx * ratio;
      const candidateZ = root.position.z + dz * ratio;

      // Enforce per-frame collision against all non-climbable furniture & walls
      const [safeX, safeZ] = resolveSolidCollisions(candidateX, candidateZ, props);
      const actualDx = safeX - root.position.x;
      const actualDz = safeZ - root.position.z;
      root.position.x = safeX;
      root.position.z = safeZ;

      if (Math.hypot(actualDx, actualDz) > 0.001) {
        const desiredYaw = Math.atan2(actualDx, actualDz);
        let angleDiff = desiredYaw - root.rotation.y;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        root.rotation.y += angleDiff * Math.min(1, dt * 12);
      }
    }

    // Climb / jump onto Sofas & Standalone Tables when landing on or passing over them!
    const desiredSurfaceY = getClimbableSurfaceHeight(
      root.position.x,
      root.position.z,
      props
    );
    if (Math.abs(desiredSurfaceY - lastSurfaceGoalRef.current) > 0.14) {
      const jumpingUp = desiredSurfaceY > lastSurfaceGoalRef.current;
      climbJumpTimerRef.current = climbJumpDuration;
      climbJumpPeakRef.current = jumpingUp ? 0.3 : 0.18;
      lastSurfaceGoalRef.current = desiredSurfaceY;
      playClimbHopSound(jumpingUp, soundMuted);
    }

    currentSurfaceYRef.current = THREE.MathUtils.lerp(
      currentSurfaceYRef.current,
      desiredSurfaceY,
      Math.min(1, dt * 13)
    );
    root.position.y = currentSurfaceYRef.current;

    // Play Corner rug check at [3.6, 0.02, -0.6]
    const currentXZ = new THREE.Vector2(root.position.x, root.position.z);
    const rugDist = currentXZ.distanceTo(PLAY_CORNER_POS);

    if (!wasOnRugRef.current && rugDist <= PLAY_CORNER_ENTER_RADIUS) {
      wasOnRugRef.current = true;
      celebrationTimeRef.current = 0.85;
      setOnPlayCorner(true);
      onEnterPlayCorner?.();
    } else if (wasOnRugRef.current && rugDist >= PLAY_CORNER_EXIT_RADIUS) {
      wasOnRugRef.current = false;
      setOnPlayCorner(false);
    }

    let hopY = 0;
    let tiltZ = 0;

    if (dist > 0.04 || !isFinalLeg) {
      const walkPhase = state.clock.elapsedTime * 15;
      hopY += Math.abs(Math.sin(walkPhase)) * 0.12;
      tiltZ = Math.sin(walkPhase) * 0.06;
    } else {
      hopY += Math.sin(state.clock.elapsedTime * 2.6) * 0.015;
    }

    if (climbJumpTimerRef.current > 0) {
      climbJumpTimerRef.current = Math.max(0, climbJumpTimerRef.current - dt);
      const jumpPhase = 1 - climbJumpTimerRef.current / climbJumpDuration;
      hopY += Math.sin(jumpPhase * Math.PI) * climbJumpPeakRef.current;
    }

    if (celebrationTimeRef.current > 0) {
      celebrationTimeRef.current = Math.max(0, celebrationTimeRef.current - dt);
      const progress = 1 - celebrationTimeRef.current / 0.85;
      hopY += Math.sin(progress * Math.PI * 2) * 0.24 * (1 - progress * 0.4);
    }

    bounce.position.y = Math.max(0, hopY);
    bounce.rotation.z = tiltZ;
  });

  return (
    <group ref={rootRef}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} />
      </mesh>

      <group ref={bounceRef}>
        <mesh position={[-0.12, 0.08, 0.03]} castShadow>
          <boxGeometry args={[0.13, 0.12, 0.2]} />
          <meshStandardMaterial color="#ef4444" roughness={0.5} />
        </mesh>
        <mesh position={[0.12, 0.08, 0.03]} castShadow>
          <boxGeometry args={[0.13, 0.12, 0.2]} />
          <meshStandardMaterial color="#ef4444" roughness={0.5} />
        </mesh>

        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.26, 0.56, 14]} />
          <meshStandardMaterial color={outfitColor} roughness={0.45} />
        </mesh>

        <mesh position={[-0.27, 0.44, 0]} rotation={[0, 0, 0.28]} castShadow>
          <capsuleGeometry args={[0.065, 0.22, 6, 8]} />
          <meshStandardMaterial color={outfitColor} roughness={0.45} />
        </mesh>
        <mesh position={[0.27, 0.44, 0]} rotation={[0, 0, -0.28]} castShadow>
          <capsuleGeometry args={[0.065, 0.22, 6, 8]} />
          <meshStandardMaterial color={outfitColor} roughness={0.45} />
        </mesh>

        <mesh position={[-0.33, 0.29, 0]} castShadow>
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshStandardMaterial color="#fed7aa" roughness={0.5} />
        </mesh>
        <mesh position={[0.33, 0.29, 0]} castShadow>
          <sphereGeometry args={[0.065, 10, 10]} />
          <meshStandardMaterial color="#fed7aa" roughness={0.5} />
        </mesh>

        <mesh position={[0, 0.9, 0]} castShadow>
          <sphereGeometry args={[0.26, 18, 18]} />
          <meshStandardMaterial color="#fed7aa" roughness={0.45} />
        </mesh>

        <mesh position={[-0.09, 0.93, 0.23]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.2} />
        </mesh>
        <mesh position={[0.09, 0.93, 0.23]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.2} />
        </mesh>

        <mesh position={[-0.15, 0.86, 0.2]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#fb7185" roughness={0.6} />
        </mesh>
        <mesh position={[0.15, 0.86, 0.2]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#fb7185" roughness={0.6} />
        </mesh>

        <mesh position={[0, 0.84, 0.245]} rotation={[0.2, 0, Math.PI]}>
          <torusGeometry args={[0.045, 0.012, 8, 12, Math.PI]} />
          <meshStandardMaterial color="#9f1239" />
        </mesh>

        <group position={[0, 1.1, 0]}>
          {hat && (
            <GlbAssetSlot
              url={getHatGlbUrl(hat)}
              fallback={<ProceduralHatMesh hat={hat} />}
            />
          )}
        </group>
      </group>
    </group>
  );
}

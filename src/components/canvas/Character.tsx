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
  if (hat === 'space_helmet') {
    return (
      <group position={[0, -0.18, 0]}>
        <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.28, 0.055, 10, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.37, 20, 20]} />
          <meshStandardMaterial
            color="#bae6fd"
            transparent
            opacity={0.42}
            roughness={0.08}
            metalness={0.15}
          />
        </mesh>
        <mesh position={[-0.36, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 10]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} />
        </mesh>
        <mesh position={[0.36, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 10]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.9} />
        </mesh>
      </group>
    );
  }

  if (hat === 'wizard_hat') {
    return (
      <group position={[0, 0.04, 0]}>
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.48, 0.04, 18]} />
          <meshStandardMaterial color="#4338ca" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.25, 0.27, 0.08, 16]} />
          <meshStandardMaterial color="#facc15" roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.36, -0.03]} rotation={[-0.12, 0, 0.06]} castShadow>
          <coneGeometry args={[0.25, 0.65, 14]} />
          <meshStandardMaterial color="#4f46e5" roughness={0.5} flatShading />
        </mesh>
        <mesh position={[0, 0.12, 0.24]}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.4} />
        </mesh>
      </group>
    );
  }

  if (hat === 'pirate_hat') {
    return (
      <group position={[0, 0.05, 0]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.27, 0.16, 14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.08, 0.14]} rotation={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.68, 0.22, 0.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.07, -0.14]} rotation={[-0.2, 0, 0]} castShadow>
          <boxGeometry args={[0.62, 0.2, 0.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.19, 0.16]} rotation={[0.22, 0, 0]}>
          <boxGeometry args={[0.69, 0.035, 0.07]} />
          <meshStandardMaterial color="#facc15" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.09, 0.18]}>
          <cylinderGeometry args={[0.065, 0.065, 0.03, 12]} />
          <meshStandardMaterial color="#fde047" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0.24, 0.26, 0.05]} rotation={[0.1, 0, -0.45]} castShadow>
          <coneGeometry args={[0.07, 0.3, 8]} />
          <meshStandardMaterial color="#ef4444" roughness={0.45} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[0, -0.12, 0]}>
      <mesh position={[0, 0.1, -0.03]} castShadow>
        <sphereGeometry args={[0.31, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
        <meshStandardMaterial color="#10b981" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.22, 0.18]} castShadow>
        <boxGeometry args={[0.38, 0.15, 0.26]} />
        <meshStandardMaterial color="#10b981" roughness={0.5} />
      </mesh>
      <mesh position={[-0.12, 0.32, 0.22]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.12, 0.32, 0.22]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.12, 0.33, 0.26]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.12, 0.33, 0.26]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {[
        [0, 0.42, 0.02, 0.15],
        [0, 0.38, -0.15, -0.35],
        [0, 0.26, -0.28, -0.85],
        [0, 0.1, -0.33, -1.25],
      ].map(([x, y, z, rotX], idx) => (
        <mesh key={idx} position={[x, y, z]} rotation={[rotX, 0, 0]} castShadow>
          <coneGeometry args={[0.065, 0.15, 5]} />
          <meshStandardMaterial color="#facc15" roughness={0.4} flatShading />
        </mesh>
      ))}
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

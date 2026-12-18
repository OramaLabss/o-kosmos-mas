import { useMemo } from 'react';
import { getUnlockedTrophiesForChild } from '../../core/villageTrophies';
import { usePlatformStore } from '../../store/usePlatformStore';
import { InteractiveShelfTrophy } from './trophies/InteractiveShelfTrophy';

/**
 * Cycladic whitewashed marble & Aegean-blue trimmed Trophy Shelf Alcove
 * mounted cleanly along the North back wall (`z = -7.88`, x in `[1.9, 8.3]`).
 */
export function VillageTrophyShelf() {
  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const activeChild = childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  const unlockedTrophies = useMemo(
    () => getUnlockedTrophiesForChild(activeChild),
    [activeChild],
  );

  const slotPositions = useMemo(() => {
    const count = unlockedTrophies.length;
    if (count === 0) return [];
    if (count === 1) return [0];
    const maxSpan = Math.min(5.3, (count - 1) * 0.78);
    const startX = -maxSpan / 2;
    const step = maxSpan / (count - 1);
    return unlockedTrophies.map((_, idx) => startX + idx * step);
  }, [unlockedTrophies]);

  return (
    <group name="cycladic-village-trophy-shelf" position={[5.1, 2.15, -7.62]}>
      {/* Recessed Cycladic marble alcove backplate flush with z = -7.88 North wall */}
      <mesh position={[0, 0.36, -0.22]} castShadow receiveShadow>
        <boxGeometry args={[6.56, 1.18, 0.06]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>

      {/* Aegean-blue architectural frame & Cycladic side pilasters */}
      <mesh position={[-3.22, 0.36, -0.17]} castShadow>
        <boxGeometry args={[0.16, 1.24, 0.14]} />
        <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
      </mesh>
      <mesh position={[3.22, 0.36, -0.17]} castShadow>
        <boxGeometry args={[0.16, 1.24, 0.14]} />
        <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.96, -0.16]} castShadow>
        <boxGeometry args={[6.68, 0.12, 0.16]} />
        <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
      </mesh>
      {/* Glowing Olympus Gold lintel trim */}
      <mesh position={[0, 0.89, -0.11]}>
        <boxGeometry args={[6.36, 0.035, 0.06]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.4}
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>

      {/* Horizontal whitewashed marble display shelf */}
      <mesh position={[0, 0, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.09, 0.56]} />
        <meshStandardMaterial color="#ffffff" roughness={0.28} />
      </mesh>

      {/* Glowing Olympus Gold front & side shelf trim */}
      <mesh position={[0, -0.01, 0.305]}>
        <boxGeometry args={[6.42, 0.045, 0.03]} />
        <meshStandardMaterial
          color="#fbbf24"
          emissive="#f59e0b"
          emissiveIntensity={0.48}
          metalness={0.6}
          roughness={0.22}
        />
      </mesh>

      {/* Twin Aegean-blue & marble corbel brackets underneath */}
      {[-2.2, 0, 2.2].map((bx, idx) => (
        <group key={idx} position={[bx, -0.16, -0.08]}>
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.24, 0.32]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.165]}>
            <boxGeometry args={[0.14, 0.18, 0.02]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Soft warm gallery illumination for unlocked trophies */}
      <pointLight position={[0, 0.65, 0.52]} color="#fef3c7" intensity={0.9} distance={5.5} />

      {/* Evenly spaced unlocked 3D trophies */}
      {unlockedTrophies.map((trophy, idx) => (
        <InteractiveShelfTrophy
          key={trophy.id}
          trophy={trophy}
          slotX={slotPositions[idx] ?? 0}
          index={idx}
        />
      ))}
    </group>
  );
}

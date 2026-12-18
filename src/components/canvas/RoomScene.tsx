import { useRef, useState } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { PlayfulVillageActionId } from '../../core/villageStarShop';
import { useRoomStore } from '../../store/useRoomStore';
import {
  clampWalkTargetToWalkable,
  getClimbableSurfaceHeight,
} from '../../utils/roomPhysics';
import { Character } from './Character';
import { PropCatalog } from './PropCatalog';
import { VillageExpansionWorld } from './VillageExpansionWorld';
import { VillageTrophyShelf } from './VillageTrophyShelf';
import { CoreRoomInterior } from './room/CoreRoomInterior';
import { DollhouseCameraRig } from './room/DollhouseCameraRig';
import { DynamicRoomLighting } from './room/RoomLightingAndDoors';

export interface RoomSceneProps {
  onEnterPlayCorner?: () => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  unlockedPropIds?: string[];
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
}

export function RoomScene({
  onEnterPlayCorner,
  onWordTap,
  unlockedPropIds,
  onPlayfulAction,
}: RoomSceneProps) {
  const wallColor = useRoomStore((s) => s.currentState.wallColor);
  const floorColor = useRoomStore((s) => s.currentState.floorColor);
  const rugColor = useRoomStore((s) => s.currentState.rugColor);
  const interactables = useRoomStore((s) => s.currentState.interactables);
  const props = useRoomStore((s) => s.currentState.props);
  const isOnPlayCorner = useRoomStore((s) => s.isOnPlayCorner);

  const moveCharacter = useRoomStore((s) => s.moveCharacter);
  const toggleInteractable = useRoomStore((s) => s.toggleInteractable);

  const [tapTarget, setTapTarget] = useState<[number, number, number] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleWalkTo = (pt: [number, number, number]) => {
    const clamped = clampWalkTargetToWalkable([pt[0], 0, pt[2]], props);
    const surfaceY = getClimbableSurfaceHeight(clamped[0], clamped[2], props);
    moveCharacter(clamped);
    setTapTarget([clamped[0], surfaceY + 0.028, clamped[2]]);
  };

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    handleWalkTo([e.point.x, 0, e.point.z]);
  };

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        shadows
        camera={{ position: [14.2, 14.5, 14.2], fov: 35 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[interactables.blindsOpen ? '#fef9c3' : '#e0e7ff']} />

        <DollhouseCameraRig containerRef={containerRef} />
        <DynamicRoomLighting blindsOpen={interactables.blindsOpen} />

        <CoreRoomInterior
          wallColor={wallColor}
          floorColor={floorColor}
          rugColor={rugColor}
          blindsOpen={interactables.blindsOpen}
          ovenOn={interactables.ovenOn}
          sinkRunning={interactables.sinkRunning}
          fridgeDispensing={interactables.fridgeDispensing}
          tvOn={interactables.tvOn}
          treeLightsOn={interactables.treeLightsOn}
          isOnPlayCorner={isOnPlayCorner}
          tapTarget={tapTarget}
          onFloorClick={handleFloorClick}
          onToggleBlinds={() => toggleInteractable('blindsOpen')}
          onToggleOven={() => toggleInteractable('ovenOn')}
          onToggleSink={() => toggleInteractable('sinkRunning')}
          onToggleFridge={() => toggleInteractable('fridgeDispensing')}
          onToggleTv={() => toggleInteractable('tvOn')}
          onToggleTreeLights={() => toggleInteractable('treeLightsOn')}
        />

        {/* === EXPANDED 36x33 AEGEAN VILLAGE ESTATE (EAST WING, NORTH GARDEN, SOUTH BEACH) === */}
        <VillageExpansionWorld
          onWalkTo={handleWalkTo}
          onWordTap={onWordTap}
          unlockedPropIds={unlockedPropIds}
          onPlayfulAction={onPlayfulAction}
        />

        {/* === CYCLADIC MARBLE TROPHY SHELF ALCOVE === */}
        <VillageTrophyShelf />

        {/* === CUSTOMIZABLE PROPS === */}
        <PropCatalog />

        {/* === STYLIZED CHARACTER + DOORWAY PATHFINDING === */}
        <Character onEnterPlayCorner={onEnterPlayCorner} />
      </Canvas>
    </div>
  );
}

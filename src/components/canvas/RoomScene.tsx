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
import { DollhouseCameraRig, type MultiTouchGuardState } from './room/DollhouseCameraRig';
import { MULTI_TOUCH_TAP_COOLDOWN_MS } from './room/dollhouseCameraMath';
import { DynamicRoomLighting } from './room/RoomLightingAndDoors';

export interface RoomSceneProps {
  onEnterPlayCorner?: () => void;
  onWordTap?: (wordId: GreekAudioId) => void;
  unlockedPropIds?: string[];
  onPlayfulAction?: (actionId: PlayfulVillageActionId) => void;
  onWorldInteract?: () => void;
}

export function RoomScene({
  onEnterPlayCorner,
  onWordTap,
  unlockedPropIds,
  onPlayfulAction,
  onWorldInteract,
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
  const multiTouchGuardRef = useRef<MultiTouchGuardState>({
    active: false,
    lastEndedAt: 0,
  });

  const isMultiTouchSuppressed = () =>
    multiTouchGuardRef.current.active ||
    Date.now() - multiTouchGuardRef.current.lastEndedAt < MULTI_TOUCH_TAP_COOLDOWN_MS;

  const handleWalkTo = (pt: [number, number, number]) => {
    if (isMultiTouchSuppressed()) return;
    onWorldInteract?.();
    const clamped = clampWalkTargetToWalkable([pt[0], 0, pt[2]], props);
    const surfaceY = getClimbableSurfaceHeight(clamped[0], clamped[2], props);
    moveCharacter(clamped);
    setTapTarget([clamped[0], surfaceY + 0.028, clamped[2]]);
  };

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    handleWalkTo([e.point.x, 0, e.point.z]);
  };

  const handleInteractableToggle = (key: Parameters<typeof toggleInteractable>[0]) => {
    if (isMultiTouchSuppressed()) return;
    onWorldInteract?.();
    toggleInteractable(key);
  };

  const handleWordTapWrapped = (wordId: GreekAudioId) => {
    if (isMultiTouchSuppressed()) return;
    onWorldInteract?.();
    onWordTap?.(wordId);
  };

  const handlePlayfulActionWrapped = (actionId: PlayfulVillageActionId) => {
    if (isMultiTouchSuppressed()) return;
    onWorldInteract?.();
    onPlayfulAction?.(actionId);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={() => onWorldInteract?.()}
      className="h-full w-full touch-none select-none"
    >
      <Canvas
        shadows
        camera={{ position: [14.2, 14.5, 14.2], fov: 35 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[interactables.blindsOpen ? '#fef9c3' : '#e0e7ff']} />

        <DollhouseCameraRig
          containerRef={containerRef}
          multiTouchGuardRef={multiTouchGuardRef}
          onCameraInteract={onWorldInteract}
        />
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
          onToggleBlinds={() => handleInteractableToggle('blindsOpen')}
          onToggleOven={() => handleInteractableToggle('ovenOn')}
          onToggleSink={() => handleInteractableToggle('sinkRunning')}
          onToggleFridge={() => handleInteractableToggle('fridgeDispensing')}
          onToggleTv={() => handleInteractableToggle('tvOn')}
          onToggleTreeLights={() => handleInteractableToggle('treeLightsOn')}
        />

        {/* === EXPANDED 36x33 AEGEAN VILLAGE ESTATE (EAST WING, NORTH GARDEN, SOUTH BEACH) === */}
        <VillageExpansionWorld
          onWalkTo={handleWalkTo}
          onWordTap={handleWordTapWrapped}
          unlockedPropIds={unlockedPropIds}
          onPlayfulAction={handlePlayfulActionWrapped}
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

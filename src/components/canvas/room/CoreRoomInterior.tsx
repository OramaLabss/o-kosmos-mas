import type { ThreeEvent } from '@react-three/fiber';
import { CoreRoomShell } from './CoreRoomShell';
import { DiningAndFamilyPlayZone } from './DiningAndFamilyPlayZone';
import { HallwayAndFrontSnugZones } from './HallwayAndFrontSnugZones';
import { PlayCornerRug, TapTargetRing } from './InteractiveRoomProps';
import { ModernKitchenZone } from './ModernKitchenZone';
import { GardenBifoldPatioDoors } from './RoomLightingAndDoors';

export interface CoreRoomInteriorProps {
  wallColor: string;
  floorColor: string;
  rugColor: string;
  blindsOpen: boolean;
  ovenOn: boolean;
  sinkRunning: boolean;
  fridgeDispensing: boolean;
  tvOn: boolean;
  treeLightsOn: boolean;
  isOnPlayCorner: boolean;
  tapTarget: [number, number, number] | null;
  onFloorClick: (e: ThreeEvent<MouseEvent>) => void;
  onToggleBlinds: () => void;
  onToggleOven: () => void;
  onToggleSink: () => void;
  onToggleFridge: () => void;
  onToggleTv: () => void;
  onToggleTreeLights: () => void;
}

export function CoreRoomInterior({
  wallColor,
  floorColor,
  rugColor,
  blindsOpen,
  ovenOn,
  sinkRunning,
  fridgeDispensing,
  tvOn,
  treeLightsOn,
  isOnPlayCorner,
  tapTarget,
  onFloorClick,
  onToggleBlinds,
  onToggleOven,
  onToggleSink,
  onToggleFridge,
  onToggleTv,
  onToggleTreeLights,
}: CoreRoomInteriorProps) {
  return (
    <>
      <CoreRoomShell
        floorColor={floorColor}
        wallColor={wallColor}
        onFloorClick={onFloorClick}
      />

      <GardenBifoldPatioDoors blindsOpen={blindsOpen} onToggle={onToggleBlinds} />

      <ModernKitchenZone
        blindsOpen={blindsOpen}
        ovenOn={ovenOn}
        sinkRunning={sinkRunning}
        fridgeDispensing={fridgeDispensing}
        onToggleBlinds={onToggleBlinds}
        onToggleOven={onToggleOven}
        onToggleSink={onToggleSink}
        onToggleFridge={onToggleFridge}
      />

      <DiningAndFamilyPlayZone
        tvOn={tvOn}
        treeLightsOn={treeLightsOn}
        onToggleTv={onToggleTv}
        onToggleTreeLights={onToggleTreeLights}
        onClimbableClick={onFloorClick}
      />

      <HallwayAndFrontSnugZones
        wallColor={wallColor}
        tvOn={tvOn}
        treeLightsOn={treeLightsOn}
        onToggleTv={onToggleTv}
        onToggleTreeLights={onToggleTreeLights}
        onClimbableClick={onFloorClick}
      />

      <PlayCornerRug
        rugColor={rugColor}
        isActive={isOnPlayCorner}
        onRugClick={onFloorClick}
      />

      <TapTargetRing position={tapTarget} />
    </>
  );
}

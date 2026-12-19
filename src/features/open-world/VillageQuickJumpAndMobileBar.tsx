import { VILLAGE_ZONES, type VillageZoneId } from '../../core/villageScavengerHunt';

interface VillageQuickJumpAndMobileBarProps {
  zonesOpen: boolean;
  activeZoneId: VillageZoneId;
  onJumpToZone: (zoneId: VillageZoneId, targetPos: [number, number, number]) => void;
}

export function VillageQuickJumpAndMobileBar({
  zonesOpen,
  activeZoneId,
  onJumpToZone,
}: VillageQuickJumpAndMobileBarProps) {
  if (!zonesOpen) {
    return null;
  }

  return (
    /* Desktop Quick Room / Garden Jump Bar (mobile zones live inside VillageMobileBurgerMenu) */
    <nav
      aria-label="Γρήγορη Μετάβαση • Quick Village Jump"
      className="pointer-events-none fixed bottom-5 left-5 z-20 hidden max-w-[calc(100vw-22rem)] justify-start md:flex"
    >
      <div className="myth-panel-static pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full bg-cycladic-white/95 p-1.5 shadow-lg backdrop-blur-md">
        {VILLAGE_ZONES.map((zone) => {
          const isActive = activeZoneId === zone.id;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => onJumpToZone(zone.id, zone.targetPos)}
              aria-label={`${zone.labelEl} • ${zone.labelEn}`}
              aria-pressed={isActive}
              title={`${zone.labelEl} • ${zone.labelEn}`}
              className={`myth-tactile inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-black ${
                isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
              }`}
            >
              <span aria-hidden="true">{zone.emoji}</span>
              <span>{zone.labelEl}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

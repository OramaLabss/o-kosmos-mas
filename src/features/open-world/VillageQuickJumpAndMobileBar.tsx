import { Maximize2, Trophy, X } from 'lucide-react';
import { VILLAGE_ZONES, type VillageZoneId } from '../../core/villageScavengerHunt';
import { playTactileSfx } from '../../services/mythAudio';

interface VillageQuickJumpAndMobileBarProps {
  zonesOpen: boolean;
  activeZoneId: VillageZoneId;
  unlockedTrophiesCount: number;
  totalTrophiesCount: number;
  unlockedPropsCount: number;
  totalPropsCount: number;
  onJumpToZone: (zoneId: VillageZoneId, targetPos: [number, number, number]) => void;
  onCloseZones: () => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
  onHideHud: () => void;
}

export function VillageQuickJumpAndMobileBar({
  zonesOpen,
  activeZoneId,
  unlockedTrophiesCount,
  totalTrophiesCount,
  unlockedPropsCount,
  totalPropsCount,
  onJumpToZone,
  onCloseZones,
  onOpenTrophies,
  onOpenStarShop,
  onHideHud,
}: VillageQuickJumpAndMobileBarProps) {
  return (
    <>
      {/* Mobile Compact Bottom-Left Corner Pills (Trophies + Star Shop + Hide HUD) tucked with safe-area */}
      <div className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] left-2.5 z-20 flex items-center gap-1.5 md:hidden">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onOpenTrophies();
          }}
          aria-label={`Έπαθλα • Trophies (${unlockedTrophiesCount}/${totalTrophiesCount})`}
          title="Village Trophies"
          className="myth-tactile myth-btn-gold pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-black text-aegean-navy shadow-md"
        >
          <Trophy className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          <span className="tabular-nums">
            {unlockedTrophiesCount}/{totalTrophiesCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onOpenStarShop();
          }}
          aria-label={`Κατάστημα • Shop (${unlockedPropsCount}/${totalPropsCount})`}
          title="Κατάστημα • Star Shop"
          className="myth-tactile myth-btn-cobalt pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-black shadow-md"
        >
          <span aria-hidden="true">🛍️</span>
          <span>Κατάστημα</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onHideHud();
          }}
          aria-label="Εστίαση • Hide HUD"
          title="Hide HUD"
          className="myth-tactile myth-btn-white pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full shadow-md"
        >
          <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>

      {/* 1. Quick Room / Garden Jump Bar (floating popover on mobile when toggled; docked on md+) */}
      {zonesOpen ? (
        <nav
          aria-label="Γρήγορη Μετάβαση • Quick Village Jump"
          className="pointer-events-none fixed inset-x-2.5 top-[calc(env(safe-area-inset-top)+3.35rem)] z-30 flex justify-start md:inset-x-auto md:top-auto md:bottom-[7.5rem] md:left-6 md:z-20 md:max-w-[calc(100vw-18rem)] lg:max-w-[calc(100vw-31rem)]"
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
                  className={`myth-tactile inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-black sm:min-h-[38px] sm:gap-1.5 sm:px-3 sm:text-[13px] ${
                    isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                  }`}
                >
                  <span aria-hidden="true">{zone.emoji}</span>
                  <span>{zone.labelEl}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                onCloseZones();
              }}
              aria-label="Κλείσιμο χώρων • Close Zones"
              className="myth-tactile myth-btn-white flex h-8 w-8 shrink-0 items-center justify-center rounded-full md:hidden"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        </nav>
      ) : null}
    </>
  );
}

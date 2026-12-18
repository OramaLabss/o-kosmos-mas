import { ArrowLeft, Maximize2, Minimize2, ShoppingBag, Trophy } from 'lucide-react';
import { MythAvatar, MythButton } from '../../components/ui/MythPrimitives';
import type { ChildProfile } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';

interface VillageTopBarProps {
  hudHidden: boolean;
  activeChild: ChildProfile | undefined;
  zonesOpen: boolean;
  huntExpanded: boolean;
  unlockedTrophiesCount: number;
  totalTrophiesCount: number;
  unlockedPropsCount: number;
  totalPropsCount: number;
  onNavigateHome: () => void;
  onShowHud: () => void;
  onHideHud: () => void;
  onToggleZones: () => void;
  onToggleHunt: () => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
}

export function VillageTopBar({
  hudHidden,
  activeChild,
  zonesOpen,
  huntExpanded,
  unlockedTrophiesCount,
  totalTrophiesCount,
  unlockedPropsCount,
  totalPropsCount,
  onNavigateHome,
  onShowHud,
  onHideHud,
  onToggleZones,
  onToggleHunt,
  onOpenTrophies,
  onOpenStarShop,
}: VillageTopBarProps) {
  if (hudHidden) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[max(env(safe-area-inset-left),0.65rem)] pr-[max(env(safe-area-inset-right),0.65rem)] pt-[calc(env(safe-area-inset-top)+0.65rem)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top)+1rem)]">
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigateHome();
          }}
          aria-label="Αρχική • Home"
          title="Home"
          className="myth-tactile pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border-2 border-aegean-cobalt/40 bg-cycladic-white/85 text-aegean-navy shadow-[0_3px_0_#072F63] backdrop-blur-md sm:h-10 sm:w-10"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.6} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onShowHud();
          }}
          aria-label="Εμφάνιση • Show HUD"
          title="Show HUD"
          className="myth-tactile pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-aegean-cobalt/40 bg-cycladic-white/85 px-3 py-1 text-[12.5px] font-black text-aegean-navy shadow-[0_3px_0_#072F63] backdrop-blur-md sm:min-h-[40px] sm:px-3.5 sm:text-[13px]"
        >
          <Minimize2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>Show HUD</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-start pr-[150px] pl-[max(env(safe-area-inset-left),0.5rem)] pt-[calc(env(safe-area-inset-top)+0.65rem)] sm:pr-52 sm:pl-[max(env(safe-area-inset-left),1.25rem)] sm:pt-[calc(env(safe-area-inset-top)+1rem)]">
      <div className="flex flex-nowrap items-center gap-1 sm:gap-2">
        {/* Compact Back Button */}
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigateHome();
          }}
          title="Home"
          aria-label="Αρχική • Home"
          className="myth-tactile myth-btn-white pointer-events-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-auto sm:gap-1.5 sm:px-3.5 sm:text-[14px] sm:font-black"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          <span className="hidden sm:inline">Αρχική</span>
        </button>

        {/* Compact Star Badge (full Avatar+Name on md+) */}
        {activeChild ? (
          <div
            className="myth-panel-static pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-olympus-gold-border bg-olympus-gold px-2 text-[11.5px] font-black text-aegean-navy tabular-nums sm:h-10 sm:px-2.5 sm:text-[13px] md:border-aegean-border md:bg-cycladic-white/95 md:py-1 md:pr-3 md:pl-1.5 md:text-[14.5px] md:backdrop-blur-xs"
            aria-label={`${activeChild.displayName}, ${activeChild.starBalance} αστέρια`}
          >
            <span className="hidden md:inline-flex">
              <MythAvatar
                name={activeChild.displayName}
                wearable={activeChild.wearable}
                companion={activeChild.companion}
                size="sm"
              />
            </span>
            <span className="hidden md:inline">{activeChild.displayName} •</span>
            <span>{activeChild.starBalance} ★</span>
          </div>
        ) : null}

        {/* Mobile Toggle Pill 1: Zones (🗺️ Χώροι) */}
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onToggleZones();
          }}
          aria-expanded={zonesOpen}
          aria-label="Χώροι • Zones"
          title="Χώροι • Zones"
          className={`myth-tactile pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-black sm:h-10 sm:px-3 sm:text-[12.5px] md:hidden ${
            zonesOpen ? 'myth-btn-cobalt' : 'myth-btn-white'
          }`}
        >
          <span aria-hidden="true">🗺️</span>
          <span>Χώροι</span>
        </button>

        {/* Mobile Toggle Pill 2: Scavenger Hunt (🔍 Κυνήγι) */}
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onToggleHunt();
          }}
          aria-expanded={huntExpanded}
          aria-label="Κυνήγι • Hunt"
          title="Κυνήγι Θησαυρού • Scavenger Hunt"
          className={`myth-tactile pointer-events-auto inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-black sm:h-10 sm:px-3 sm:text-[12.5px] md:hidden ${
            huntExpanded ? 'myth-btn-gold' : 'myth-btn-white'
          }`}
        >
          <span aria-hidden="true">🔍</span>
          <span>Κυνήγι</span>
        </button>

        {/* Desktop Trophies, Star Shop & Hide-HUD buttons */}
        <MythButton
          variant="gold"
          size="portal"
          icon={<Trophy className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} aria-hidden="true" />}
          onClick={onOpenTrophies}
          aria-label={`Έπαθλα • Trophies (${unlockedTrophiesCount}/${totalTrophiesCount})`}
          title="Village Trophies"
          className="pointer-events-auto hidden min-h-[42px] px-3.5 py-1.5 text-[14px] text-aegean-navy md:inline-flex"
        >
          Έπαθλα ({unlockedTrophiesCount}/{totalTrophiesCount})
        </MythButton>

        <MythButton
          variant="cobalt"
          size="portal"
          icon={
            <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} aria-hidden="true" />
          }
          onClick={onOpenStarShop}
          aria-label={`Κατάστημα • Star Shop (${unlockedPropsCount}/${totalPropsCount})`}
          title="Village Star Shop"
          className="pointer-events-auto hidden min-h-[42px] px-3.5 py-1.5 text-[14px] md:inline-flex"
        >
          Κατάστημα ({unlockedPropsCount}/{totalPropsCount})
        </MythButton>

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onHideHud();
          }}
          aria-label="Εστίαση • Hide HUD"
          title="Εστίαση • Hide HUD"
          className="myth-tactile myth-btn-white pointer-events-auto hidden min-h-[42px] items-center gap-1.5 rounded-[14px] px-3 py-1.5 text-[13px] font-extrabold md:inline-flex"
        >
          <Maximize2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span className="hidden lg:inline">Εστίαση</span>
        </button>
      </div>
    </div>
  );
}

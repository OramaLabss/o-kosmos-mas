import { ArrowLeft, Settings, ShoppingBag, Trophy } from 'lucide-react';
import { MythAvatar, MythButton } from '../../components/ui/MythPrimitives';
import type { ChildProfile } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';

interface VillageTopBarProps {
  hudHidden: boolean;
  activeChild: ChildProfile | undefined;
  unlockedTrophiesCount: number;
  totalTrophiesCount: number;
  unlockedPropsCount: number;
  totalPropsCount: number;
  onNavigateHome: () => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
  onOpenSettings: () => void;
}

/**
 * Desktop top-left HUD bar. Hidden cleanly when hudHidden is true;
 * the Show/Hide HUD button itself is fixed in one unchanging spot in VillageHudOverlay.
 */
export function VillageTopBar({
  hudHidden,
  activeChild,
  unlockedTrophiesCount,
  totalTrophiesCount,
  unlockedPropsCount,
  totalPropsCount,
  onNavigateHome,
  onOpenTrophies,
  onOpenStarShop,
  onOpenSettings,
}: VillageTopBarProps) {
  if (hudHidden) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 hidden items-center justify-start pr-20 pl-[max(env(safe-area-inset-left),1rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] md:flex">
      <div className="flex flex-nowrap items-center gap-2">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onNavigateHome();
          }}
          title="Home"
          aria-label="Αρχική • Home"
          className="myth-tactile myth-btn-white pointer-events-auto inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[14px] font-black"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          <span>Αρχική</span>
        </button>

        {/* Child Avatar + Star Badge */}
        {activeChild ? (
          <div
            className="myth-panel-static pointer-events-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-aegean-border bg-cycladic-white/95 py-1 pr-3 pl-1.5 text-[14px] font-black text-aegean-navy tabular-nums backdrop-blur-xs"
            aria-label={`${activeChild.displayName}, ${activeChild.starBalance} αστέρια`}
          >
            <MythAvatar
              name={activeChild.displayName}
              wearable={activeChild.wearable}
              companion={activeChild.companion}
              size="sm"
            />
            <span className="hidden lg:inline">{activeChild.displayName} •</span>
            <span>{activeChild.starBalance} ★</span>
          </div>
        ) : null}

        {/* Trophies, Star Shop & Settings */}
        <MythButton
          variant="gold"
          size="portal"
          icon={<Trophy className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
          onClick={onOpenTrophies}
          aria-label={`Έπαθλα • Trophies (${unlockedTrophiesCount}/${totalTrophiesCount})`}
          title="Village Trophies"
          className="pointer-events-auto inline-flex min-h-[40px] px-3 py-1.5 text-[13.5px] text-aegean-navy"
        >
          Έπαθλα ({unlockedTrophiesCount}/{totalTrophiesCount})
        </MythButton>

        <MythButton
          variant="cobalt"
          size="portal"
          icon={<ShoppingBag className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
          onClick={onOpenStarShop}
          aria-label={`Κατάστημα • Star Shop (${unlockedPropsCount}/${totalPropsCount})`}
          title="Village Star Shop"
          className="pointer-events-auto inline-flex min-h-[40px] px-3 py-1.5 text-[13.5px]"
        >
          Κατάστημα ({unlockedPropsCount}/{totalPropsCount})
        </MythButton>

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onOpenSettings();
          }}
          aria-label="Ρυθμίσεις • Village Settings"
          title="Village Settings (Character & Theme)"
          className="myth-tactile myth-btn-white pointer-events-auto inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-black text-aegean-navy"
        >
          <Settings className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>Ρυθμίσεις</span>
        </button>
      </div>
    </div>
  );
}

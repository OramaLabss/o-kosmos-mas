import {
  ArrowLeft,
  Lightbulb,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { GreekAudioEntry } from '../../core/greekAudioCatalog';
import type { ChildProfile } from '../../core/types';
import {
  VILLAGE_ZONES,
  type VillageDiscoveryItem,
  type VillageZone,
  type VillageZoneId,
} from '../../core/villageScavengerHunt';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';

interface VillageMobileBurgerMenuProps {
  menuOpen: boolean;
  activeChild: ChildProfile | undefined;
  activeZoneId: VillageZoneId;
  huntComplete: boolean;
  huntIndex: number;
  totalHuntItems: number;
  currentTarget: VillageDiscoveryItem | null;
  currentTargetEntry: GreekAudioEntry | null;
  currentTargetZone: VillageZone | null;
  hintVisible: boolean;
  unlockedTrophiesCount: number;
  totalTrophiesCount: number;
  unlockedPropsCount: number;
  totalPropsCount: number;
  onCloseMenu: () => void;
  onNavigateHome: () => void;
  onJumpToZone: (zoneId: VillageZoneId, targetPos: [number, number, number]) => void;
  onStartNewHunt: () => void;
  onToggleHint: () => void;
  onOpenTrophies: () => void;
  onOpenStarShop: () => void;
  onOpenSettings: () => void;
}

/**
 * Compact mobile slide-down menu panel positioned below the fixed top-right HUD toggle button.
 * Character wearables, decoration/theme switches, voice, camera, and audio controls live in Settings.
 */
export function VillageMobileBurgerMenu({
  menuOpen,
  activeChild,
  activeZoneId,
  huntComplete,
  huntIndex,
  totalHuntItems,
  currentTarget,
  currentTargetEntry,
  currentTargetZone,
  hintVisible,
  unlockedTrophiesCount,
  totalTrophiesCount,
  unlockedPropsCount,
  totalPropsCount,
  onCloseMenu,
  onNavigateHome,
  onJumpToZone,
  onStartNewHunt,
  onToggleHint,
  onOpenTrophies,
  onOpenStarShop,
  onOpenSettings,
}: VillageMobileBurgerMenuProps) {
  if (!menuOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <div
        aria-hidden="true"
        onPointerDown={onCloseMenu}
        className="absolute inset-0 bg-aegean-navy/20 backdrop-blur-[1px]"
      />

      <aside
        aria-label="Μενού Χωριού • Village Menu"
        className="myth-panel-static absolute top-[calc(env(safe-area-inset-top)+3.75rem)] right-[max(env(safe-area-inset-right),0.75rem)] flex max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-4.5rem)] w-[min(calc(100vw-1.5rem),320px)] flex-col gap-3 overflow-y-auto rounded-[24px] bg-cycladic-white/96 p-3.5 shadow-2xl backdrop-blur-md"
      >
        {/* Row 1: Home + Stars + Settings */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                onNavigateHome();
              }}
              className="myth-tactile myth-btn-white inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] font-black"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
              <span>Αρχική</span>
            </button>

            {activeChild ? (
              <span
                className="inline-flex h-10 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 text-[12.5px] font-black text-aegean-navy tabular-nums"
                aria-label={`${activeChild.displayName}, ${activeChild.starBalance} αστέρια`}
              >
                {activeChild.starBalance} ★
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onCloseMenu();
              onOpenSettings();
            }}
            aria-label="Ρυθμίσεις • Village Settings"
            className="myth-tactile myth-btn-white inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-black text-aegean-navy"
          >
            <Settings className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span>Ρυθμίσεις</span>
          </button>
        </div>

        {/* Row 2: Trophies & Star Shop */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onCloseMenu();
              onOpenTrophies();
            }}
            className="myth-tactile myth-btn-gold inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-[12.5px] font-black text-aegean-navy"
          >
            <Trophy className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            <span className="truncate">
              Έπαθλα ({unlockedTrophiesCount}/{totalTrophiesCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              onCloseMenu();
              onOpenStarShop();
            }}
            className="myth-tactile myth-btn-cobalt inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-[12.5px] font-black"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
            <span className="truncate">
              Κατάστημα ({unlockedPropsCount}/{totalPropsCount})
            </span>
          </button>
        </div>

        {/* Row 3: Quick Jump Zones */}
        <div>
          <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
            🗺️ Χώροι • Quick Jump
          </div>
          <div className="flex flex-wrap gap-1.5">
            {VILLAGE_ZONES.map((zone) => {
              const isActive = activeZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => {
                    onJumpToZone(zone.id, zone.targetPos);
                    onCloseMenu();
                  }}
                  aria-pressed={isActive}
                  className={`myth-tactile inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-black ${
                    isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                  }`}
                >
                  <span aria-hidden="true">{zone.emoji}</span>
                  <span>{zone.labelEl}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 4: Scavenger Hunt Card */}
        <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/80 p-2.5">
          {huntComplete ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <MythBadge tone="gold" className="px-2 py-0.5 text-[11.5px]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    {totalHuntItems}/{totalHuntItems} • Μπράβο! +3 ★
                  </span>
                </MythBadge>
              </div>
              <MythButton
                variant="olive"
                size="sm"
                icon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />}
                onClick={onStartNewHunt}
                className="min-h-[38px] w-full text-[12.5px]"
              >
                Νέα Αποστολή • New Hunt
              </MythButton>
            </div>
          ) : currentTarget && currentTargetEntry && currentTargetZone ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
                  🔍 Κυνήγι • Scavenger Hunt
                </span>
                <MythBadge tone="gold" className="px-2 py-0.5 text-[11px] tabular-nums">
                  {huntIndex + 1}/{totalHuntItems}
                </MythBadge>
              </div>
              <div className="text-[13.5px] font-black leading-snug text-aegean-navy">
                Βρες: {currentTargetEntry.el} • {currentTargetEntry.en} {currentTarget.emoji}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => playGreekAudio(currentTarget.wordId)}
                  className="myth-tactile myth-btn-cobalt inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-xl px-2 text-[12px] font-extrabold"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Άκου • Hear</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    onToggleHint();
                  }}
                  aria-expanded={hintVisible}
                  className="myth-tactile myth-btn-gold inline-flex min-h-[34px] items-center justify-center gap-1 rounded-xl px-2.5 text-[12px] font-extrabold text-aegean-navy"
                >
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Βοήθεια</span>
                </button>
              </div>
              {hintVisible ? (
                <div className="rounded-xl border border-aegean-border bg-cycladic-white px-2.5 py-1.5 text-[11.5px] leading-snug text-aegean-navy">
                  <span className="font-black">
                    {currentTargetZone.emoji} {currentTargetZone.labelEl}:
                  </span>{' '}
                  <span className="font-bold text-aegean-navy-muted">{currentTarget.hintEl}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

import { Check, Lock, Sparkles, Star, Volume2, X } from 'lucide-react';
import { MythBadge, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { ChildProfile } from '../../core/types';
import {
  VILLAGE_TROPHIES,
  isTrophyUnlockedForChild,
  type VillageTrophyDef,
} from '../../core/villageTrophies';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';

interface VillageTrophiesModalProps {
  open: boolean;
  onClose: () => void;
  activeChild: ChildProfile | undefined;
  onUnlockTrophy: (trophy: VillageTrophyDef) => void;
}

export function VillageTrophiesModal({
  open,
  onClose,
  activeChild,
  onUnlockTrophy,
}: VillageTrophiesModalProps) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="village-trophies-title"
      maxWidthClass="max-w-3xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="village-trophies-title"
              className="text-xl font-black text-aegean-navy sm:text-2xl"
            >
              Βιτρίνα Χωριού • Village Trophies
            </h2>
            {activeChild ? (
              <MythBadge tone="gold" className="tabular-nums">
                <Star className="h-4 w-4 fill-aegean-navy" strokeWidth={2.4} aria-hidden="true" />
                {activeChild.starBalance} ★
              </MythBadge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm font-bold text-aegean-navy-muted">
            Κέρδισε έπαθλα στον Χάρτη Οδύσσειας &amp; στα Μικρά Παιχνίδια, ή ξεκλείδωσέ τα με τα
            αστέρια σου (★) για να λάμψουν στη 3D βιτρίνα σου!
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onClose();
          }}
          aria-label="Κλείσιμο • Close Village Trophies"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {VILLAGE_TROPHIES.map((trophy) => {
          const unlocked = isTrophyUnlockedForChild(activeChild, trophy);
          const canAfford =
            activeChild !== undefined && activeChild.starBalance >= trophy.starCost;

          return (
            <div
              key={trophy.id}
              className={`myth-panel-static flex flex-col justify-between gap-3 rounded-[22px] p-4 ${
                unlocked ? 'bg-olive-tint/60' : 'bg-cycladic-white'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-aegean-border bg-olympus-cream">
                  <img
                    src={trophy.imageSrc}
                    alt={trophy.giftNameEn}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-[16px] font-black text-aegean-navy">
                        {trophy.giftNameEl}
                      </h3>
                      <p className="truncate text-[13px] font-extrabold text-aegean-cobalt">
                        {trophy.giftNameEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => playGreekAudio(trophy.audioId)}
                      aria-label={`Άκουσε στα Ελληνικά • Listen to ${trophy.giftNameEl}`}
                      title="Listen in Greek"
                      className="myth-tactile myth-btn-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    >
                      <Volume2
                        className="h-4 w-4 text-aegean-cobalt"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <p className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
                    {trophy.sourceLabelEl} • {trophy.sourceLabelEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end">
                {unlocked ? (
                  <MythBadge tone="olive" className="w-full justify-center py-1.5">
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    <span>✓ Στη 3D Βιτρίνα • On 3D Shelf</span>
                  </MythBadge>
                ) : canAfford ? (
                  <MythButton
                    variant="gold"
                    size="portal"
                    icon={<Sparkles className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                    onClick={() => onUnlockTrophy(trophy)}
                    className="w-full min-h-[42px] py-2 text-[14px] text-aegean-navy"
                  >
                    Ξεκλείδωσε • {trophy.starCost} ★
                  </MythButton>
                ) : (
                  <span className="myth-locked-flat inline-flex w-full items-center justify-center gap-1.5 rounded-[14px] px-3 py-2 text-[13px] font-extrabold">
                    <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                    <span>Χρειάζονται {trophy.starCost} ★ • Play Games/Map</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </MythModal>
  );
}

import { Check, Lock, MapPin, Sparkles, Star, Volume2, X } from 'lucide-react';
import { MythBadge, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { ChildProfile } from '../../core/types';
import {
  VILLAGE_STAR_PROPS,
  isVillagePropUnlocked,
  type VillageStarProp,
} from '../../core/villageStarShop';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';

interface VillageStarShopModalProps {
  open: boolean;
  onClose: () => void;
  activeChild: ChildProfile | undefined;
  onVisitStarProp: (prop: VillageStarProp) => void;
  onUnlockStarProp: (prop: VillageStarProp) => void;
}

export function VillageStarShopModal({
  open,
  onClose,
  activeChild,
  onVisitStarProp,
  onUnlockStarProp,
}: VillageStarShopModalProps) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="village-star-shop-title"
      maxWidthClass="max-w-3xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="village-star-shop-title"
              className="text-xl font-black text-aegean-navy sm:text-2xl"
            >
              🛍️ Κατάστημα Αστεριών • Star Shop
            </h2>
            {activeChild ? (
              <MythBadge tone="gold" className="tabular-nums">
                <Star className="h-4 w-4 fill-aegean-navy" strokeWidth={2.4} aria-hidden="true" />
                {activeChild.starBalance} ★
              </MythBadge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm font-bold text-aegean-navy-muted">
            Χρησιμοποίησε τα αστέρια σου (★) για να στολίσεις το 3D χωριό σου με παιχνίδια και
            μαγικά αντικείμενα!
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onClose();
          }}
          aria-label="Κλείσιμο • Close Star Shop"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {VILLAGE_STAR_PROPS.map((prop) => {
          const unlocked = isVillagePropUnlocked(activeChild, prop);
          const canAfford = activeChild !== undefined && activeChild.starBalance >= prop.starCost;

          return (
            <div
              key={prop.id}
              className={`myth-panel-static flex flex-col justify-between gap-3 rounded-[22px] p-4 ${
                unlocked ? 'bg-olive-tint/60' : 'bg-cycladic-white'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-border bg-olympus-cream text-3xl">
                  <span aria-hidden="true">{prop.emoji}</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-[16px] font-black text-aegean-navy">
                        {prop.nameEl}
                      </h3>
                      <p className="truncate text-[13px] font-extrabold text-aegean-cobalt">
                        {prop.nameEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => playGreekAudio(prop.audioId)}
                      aria-label={`Άκουσε στα Ελληνικά • Listen to ${prop.nameEl}`}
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

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <MythBadge tone="cobalt" className="px-2 py-0.5 text-[11px]">
                      {prop.zoneLabelEl} • {prop.zoneLabelEn}
                    </MythBadge>
                  </div>

                  <p className="mt-1.5 text-[12px] font-bold leading-snug text-aegean-navy-muted">
                    {prop.descriptionEl}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {unlocked ? (
                  <>
                    <MythBadge tone="olive" className="flex-1 justify-center py-1.5 text-[12px]">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                      <span>✓ Στο Χωριό • Placed</span>
                    </MythBadge>
                    <button
                      type="button"
                      onClick={() => onVisitStarProp(prop)}
                      aria-label={`Δες το ${prop.nameEl} • Visit ${prop.nameEn}`}
                      className="myth-tactile myth-btn-cobalt inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-[12.5px] font-extrabold"
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                      <span>Δες το • Visit</span>
                    </button>
                  </>
                ) : canAfford ? (
                  <MythButton
                    variant="gold"
                    size="portal"
                    icon={<Sparkles className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                    onClick={() => onUnlockStarProp(prop)}
                    className="w-full min-h-[42px] py-2 text-[14px] text-aegean-navy"
                  >
                    Αγορά • Unlock ({prop.starCost} ★)
                  </MythButton>
                ) : (
                  <span className="myth-locked-flat inline-flex w-full items-center justify-center gap-1.5 rounded-[14px] px-3 py-2 text-[13px] font-extrabold">
                    <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                    <span>Αγορά • Unlock ({prop.starCost} ★)</span>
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

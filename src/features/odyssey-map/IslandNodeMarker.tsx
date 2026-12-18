import { Calendar, Check, Lock, Star } from 'lucide-react';
import { MythAvatar } from '../../components/ui/MythPrimitives';
import type { ChildProfile } from '../../core/types';
import type { ResolvedLevelItem } from './archipelagoLayout';

interface IslandNodeMarkerProps {
  item: ResolvedLevelItem;
  isSelected: boolean;
  activeChild: ChildProfile;
  isSchoolLinked: boolean;
  onSelect: (item: ResolvedLevelItem) => void;
}

export function IslandNodeMarker({
  item,
  isSelected,
  activeChild,
  isSchoolLinked,
  onSelect,
}: IslandNodeMarkerProps) {
  const { level, state, starsEarned } = item;
  const isLocked = state === 'teacher_locked' || state === 'sequence_locked';
  const isCompleted = state === 'completed';
  const isPlayable = state === 'current' || state === 'unlocked';
  const hasGift = Boolean(level.rewardGiftLabel);
  const giftUnlocked = Boolean(
    level.rewardGiftLabel && activeChild.unlockedGifts.includes(level.rewardGiftLabel),
  );

  const medallionSize =
    state === 'current'
      ? 'h-[88px] w-[88px] md:h-[96px] md:w-[96px]'
      : 'h-[76px] w-[76px] md:h-[84px] md:w-[84px]';

  return (
    <div className="relative flex flex-col items-center">
      {/* Bilingual Milestone Village Gift badge with real illustrated treasure chest */}
      {hasGift ? (
        <div
          className={`mb-2 inline-flex max-w-[178px] items-center gap-2 rounded-2xl border-2 px-2 py-1 text-left ${
            giftUnlocked
              ? 'border-olive-green bg-olive-tint text-olive-green'
              : isLocked
                ? 'border-[#94A3B8] bg-locked-bg text-locked-text'
                : 'border-olympus-gold-border bg-olympus-cream text-aegean-navy'
          }`}
        >
          <img
            src="/images/mythiko/map_treasure_chest.webp"
            alt=""
            className={`h-8 w-8 shrink-0 rounded-lg border border-olympus-gold-border object-cover ${
              isLocked ? 'opacity-70 grayscale-[35%]' : ''
            }`}
            draggable={false}
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[11px] font-black">
              {level.rewardGiftLabelEl ?? level.rewardGiftLabel}
            </div>
            <div className="truncate text-[10px] font-bold opacity-85">
              {level.rewardGiftLabel}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-2 h-[42px]" aria-hidden="true" />
      )}

      <div className="relative flex items-center justify-center">
        {/* Gentle pulse halo only on current active island */}
        {state === 'current' ? (
          <span
            aria-hidden="true"
            className="absolute inset-[-7px] rounded-full border-[3px] border-olympus-gold bg-olympus-gold/25 motion-safe:animate-pulse"
          />
        ) : null}

        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`Επίπεδο ${level.levelIndex}: ${level.titleEl} (${level.title}), ${
            isCompleted
              ? `Completed with ${starsEarned} stars`
              : isPlayable
                ? isSchoolLinked
                  ? 'Unlocked by Teacher, Ready to Play'
                  : 'Ready to Play'
                : item.lockedReason?.en ?? 'Locked'
          }`}
          className={`relative flex flex-col items-center justify-center rounded-full font-black transition-transform ${medallionSize} ${
            isLocked
              ? 'myth-locked-flat !cursor-pointer'
              : isCompleted
                ? 'myth-tactile myth-btn-gold'
                : 'myth-tactile myth-btn-olive'
          } ${isSelected && !isLocked ? 'ring-4 ring-cycladic-white ring-offset-2 ring-offset-aegean-sky' : ''}`}
        >
          {isLocked ? (
            <>
              <div className="flex items-center gap-1 text-locked-text">
                <Lock className="h-4 w-4 stroke-[2.5]" />
                <Calendar className="h-3.5 w-3.5 stroke-[2.4]" />
              </div>
              <span className="mt-0.5 text-[18px] font-black leading-none text-locked-text tabular-nums">
                {level.levelIndex}
              </span>
            </>
          ) : (
            <>
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider opacity-90">
                Επ. / Lvl
              </span>
              <span className="text-[26px] font-black leading-none tabular-nums">
                {level.levelIndex}
              </span>
            </>
          )}

          {/* Completed Green Check Badge */}
          {isCompleted ? (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-cycladic-white bg-olive-green text-cycladic-white"
            >
              <Check className="h-4 w-4 stroke-[3]" />
            </span>
          ) : null}

          {/* Active child MythAvatar on current level */}
          {state === 'current' ? (
            <div className="absolute -left-3 -top-3">
              <MythAvatar
                name={activeChild.displayName}
                wearable={activeChild.wearable}
                companion={activeChild.companion}
                size="sm"
              />
            </div>
          ) : null}
        </button>
      </div>

      {/* Stars row for completed levels, bilingual status chip for unlocked/locked */}
      <div className="mt-2.5 flex flex-col items-center gap-1">
        {isCompleted ? (
          <div className="inline-flex items-center gap-0.5 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-0.5">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-3.5 w-3.5 ${
                  s <= starsEarned
                    ? 'fill-olympus-gold text-olympus-gold-dark'
                    : 'text-locked-text/40'
                }`}
              />
            ))}
          </div>
        ) : isPlayable ? (
          <span className="rounded-full bg-olive-green px-2.5 py-0.5 text-[11px] font-extrabold text-cycladic-white">
            {isSchoolLinked ? 'Ανοιχτό • Teacher' : 'Έτοιμο • Ready'}
          </span>
        ) : (
          <span className="rounded-full border border-[#94A3B8] bg-locked-bg px-2.5 py-0.5 text-[11px] font-extrabold text-locked-text">
            Περ. {level.termNumber} • Term {level.termNumber}
          </span>
        )}

        {/* Bilingual Island & Level Title Card (flat static label) */}
        <div
          className={`mt-1 w-[168px] rounded-2xl border-2 px-2.5 py-1.5 text-center ${
            isLocked
              ? 'border-[#94A3B8] bg-[#E2E8F0] text-locked-text'
              : 'border-aegean-border bg-cycladic-white text-aegean-navy'
          }`}
        >
          <div className="truncate text-[13px] font-black leading-tight">{level.titleEl}</div>
          <div
            className={`truncate text-[11px] font-extrabold leading-tight ${
              isLocked ? 'text-locked-text' : 'text-aegean-cobalt'
            }`}
          >
            {level.title}
          </div>
          <div
            className={`mt-0.5 truncate text-[10.5px] font-bold ${
              isLocked ? 'text-locked-text' : 'text-aegean-navy-muted'
            }`}
          >
            {level.islandNameEl} • {level.islandName}
          </div>
        </div>
      </div>
    </div>
  );
}

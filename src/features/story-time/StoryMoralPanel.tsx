import { ArrowRight, RotateCcw } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { AesopFable, ChildProfile } from '../../core/types';
import {
  StoryHighlightedText,
  type StoryHighlightedTextProps,
} from './StoryHighlightedText';

interface StoryMoralPanelProps {
  activeFable: AesopFable;
  activeChild: ChildProfile | undefined;
  guestPreview: boolean;
  navHidden: boolean;
  discoveredHotspotCount: number;
  totalHotspotWordsCount: number;
  highlightedTextProps: StoryHighlightedTextProps;
  onReplayIntro: () => void;
  onGoToWelcome: () => void;
  onNextFable: () => void;
}

export function StoryMoralPanel({
  activeFable,
  activeChild,
  guestPreview,
  navHidden,
  discoveredHotspotCount,
  totalHotspotWordsCount,
  highlightedTextProps,
  onReplayIntro,
  onGoToWelcome,
  onNextFable,
}: StoryMoralPanelProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-1.5 sm:gap-2">
      <div className="flex min-h-0 flex-1 flex-col justify-center rounded-2xl border-2 border-olympus-gold bg-[#1D356B] px-3 py-2 text-center shadow-[0_0_24px_rgba(251,191,36,0.18)] sm:px-5 sm:py-2.5">
        <div
          className={`flex shrink-0 flex-wrap items-center justify-center gap-2 ${
            navHidden
              ? 'min-[700px]:max-lg:pr-24 [@media(horizontal-viewport-segments:2)]:pr-24'
              : ''
          }`}
        >
          <span className="text-[10.5px] font-black uppercase tracking-wider text-olympus-gold sm:text-[11.5px]">
            Ηθικό Δίδαγμα • Aesop&apos;s Moral
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
            ★ Διάβασες {discoveredHotspotCount}/{totalHotspotWordsCount} λέξεις!
          </span>
        </div>
        <p className="mt-1 min-h-0 flex-1 overflow-y-auto px-1 text-[14.5px] font-black leading-snug text-[#F8FAFC] sm:text-[17.5px] lg:max-h-[110px]">
          «<StoryHighlightedText {...highlightedTextProps} />»
        </p>
        <p className="mt-0.5 shrink-0 line-clamp-1 text-[11.5px] font-bold text-moonlight-muted sm:text-[13px]">
          “{activeFable.moral}”
        </p>
        {guestPreview ? (
          <p className="mt-1 shrink-0 text-[11px] font-extrabold text-olympus-gold sm:text-[12px]">
            Create a free account to unlock all 4 fables, Greek mini-games &amp; the 3D Aegean
            Village!
          </p>
        ) : activeChild ? (
          <p className="mt-1.5 shrink-0 text-[12px] font-extrabold text-olympus-gold sm:text-[13px]">
            Καληνύχτα, {activeChild.displayName}! • Sweet dreams, {activeChild.displayName}!
          </p>
        ) : null}
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
        <MythButton
          variant="night"
          size="portal"
          icon={<RotateCcw className="h-4 w-4 text-olympus-gold" />}
          onClick={onReplayIntro}
          className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
        >
          <span className="flex flex-col items-center text-center leading-tight">
            <span className="text-[12.5px] font-black text-[#F8FAFC] sm:text-[14.5px]">
              Ξανά από την αρχή
            </span>
            <span className="text-[10px] font-bold text-moonlight-muted sm:text-[11.5px]">
              Replay
            </span>
          </span>
        </MythButton>

        {guestPreview ? (
          <MythButton
            variant="gold"
            size="portal"
            onClick={onGoToWelcome}
            className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="flex flex-col items-center text-center leading-tight">
                <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                  Εγγραφή
                </span>
                <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                  Sign Up Free
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
            </span>
          </MythButton>
        ) : (
          <MythButton
            variant="gold"
            size="portal"
            onClick={onNextFable}
            className="!min-h-[42px] w-full !px-2.5 !py-1.5 sm:!min-h-[48px] sm:!px-4"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="flex flex-col items-center text-center leading-tight">
                <span className="text-[12.5px] font-black text-aegean-navy sm:text-[14.5px]">
                  Επόμενος Μύθος
                </span>
                <span className="text-[10px] font-extrabold text-aegean-navy/90 sm:text-[11.5px]">
                  Next Fable
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-aegean-navy" />
            </span>
          </MythButton>
        )}
      </div>
    </div>
  );
}

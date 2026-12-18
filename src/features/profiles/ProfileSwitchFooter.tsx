import { Lock } from 'lucide-react';
import { GreekWordChip, MythButton } from '../../components/ui/MythPrimitives';

interface ProfileSwitchFooterProps {
  showWordStrip: boolean;
  onParentCornerClick: () => void;
}

export function ProfileSwitchFooter({
  showWordStrip,
  onParentCornerClick,
}: ProfileSwitchFooterProps) {
  return (
    <footer className="relative shrink-0 z-30 w-full border-t-2 border-aegean-border/60 bg-cycladic-white/90 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-8">
      <div
        className={`mx-auto flex w-full max-w-[1344px] flex-col items-center gap-3 lg:flex-row ${
          showWordStrip ? 'justify-between' : 'justify-center'
        }`}
      >
        {/* Interactive Greek Word Chips — only shown on the kid profile picker, not during first-time parent setup */}
        {showWordStrip ? (
          <div
            aria-label="Greek words to listen"
            className="myth-panel-static flex flex-wrap items-center justify-center gap-2 rounded-full bg-cycladic-white/95 px-4 py-2 backdrop-blur-xs"
          >
            <span className="px-1 text-[12.5px] font-black text-aegean-cobalt">
              Πάτα &amp; Άκου:
            </span>
            <GreekWordChip audioId="word_ilios" showPhonetic />
            <GreekWordChip audioId="word_thalassa" showPhonetic />
            <GreekWordChip audioId="word_spiti" showPhonetic />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <MythButton
            variant="navy"
            size="kid"
            icon={<Lock className="h-5 w-5 stroke-[2.5]" />}
            onClick={onParentCornerClick}
          >
            Parent Corner (Γονείς)
          </MythButton>
        </div>
      </div>
    </footer>
  );
}

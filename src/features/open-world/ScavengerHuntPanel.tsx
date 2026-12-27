import { ChevronDown, Compass, Lightbulb, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import type { GreekAudioEntry } from '../../core/greekAudioCatalog';
import type { VillageDiscoveryItem, VillageZone } from '../../core/villageScavengerHunt';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';

interface ScavengerHuntPanelProps {
  huntExpanded: boolean;
  huntComplete: boolean;
  huntIndex: number;
  totalHuntItems: number;
  currentTarget: VillageDiscoveryItem | null;
  currentTargetEntry: GreekAudioEntry | null;
  currentTargetZone: VillageZone | null;
  hintVisible: boolean;
  childDisplayName: string | undefined;
  onExpand: () => void;
  onMinimize: () => void;
  onStartNewHunt: () => void;
  onToggleHint: () => void;
}

export function ScavengerHuntPanel({
  huntExpanded,
  huntComplete,
  huntIndex,
  totalHuntItems,
  currentTarget,
  currentTargetEntry,
  currentTargetZone,
  hintVisible,
  childDisplayName,
  onExpand,
  onMinimize,
  onStartNewHunt,
  onToggleHint,
}: ScavengerHuntPanelProps) {
  return (
    <aside
      aria-label="Κυνήγι Θησαυρού • Greek Scavenger Hunt"
      className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+5rem)] right-6 z-30 hidden flex-col items-end md:flex"
    >
      {!huntExpanded ? (
        <button
          type="button"
          onClick={() => {
            playTactileSfx('pop');
            onExpand();
          }}
          aria-label="Άνοιγμα Κυνηγιού Θησαυρού • Open Greek Scavenger Hunt"
          className="myth-tactile myth-btn-gold pointer-events-auto hidden min-h-[42px] items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-black text-aegean-navy md:inline-flex"
        >
          <Compass className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
          {huntComplete ? (
            <span>Μπράβο! +3 ★</span>
          ) : currentTarget && currentTargetEntry ? (
            <span>
              {currentTarget.emoji} {currentTargetEntry.el} • {huntIndex + 1}/{totalHuntItems}
            </span>
          ) : (
            <span>Αποστολή • Hunt</span>
          )}
        </button>
      ) : (
        <div className="myth-panel-static pointer-events-auto w-[min(calc(100vw-1.25rem),284px)] rounded-[20px] bg-cycladic-white/95 p-2.5 shadow-xl backdrop-blur-md sm:w-[296px] sm:rounded-[22px] sm:p-3">
          {huntComplete ? (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <MythBadge tone="gold" className="px-2.5 py-0.5 text-[12px]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    {totalHuntItems}/{totalHuntItems} • Ολοκληρώθηκε!
                  </span>
                </MythBadge>
                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    onMinimize();
                  }}
                  aria-label="Ελαχιστοποίηση αποστολής • Minimize Hunt"
                  className="myth-tactile myth-btn-white flex h-8 w-8 items-center justify-center rounded-full"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>

              <div
                role="status"
                className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold px-3 py-2 text-center text-[14px] font-black text-aegean-navy"
              >
                Μπράβο, {childDisplayName?.trim() || 'Εξερευνητή'}! +3 ★
              </div>

              <MythButton
                variant="olive"
                size="sm"
                icon={<RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                onClick={onStartNewHunt}
                className="w-full min-h-[40px]"
              >
                Νέα Αποστολή • New Hunt
              </MythButton>
            </div>
          ) : currentTarget && currentTargetEntry && currentTargetZone ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <MythBadge tone="gold" className="px-2.5 py-0.5 text-[12px] tabular-nums">
                    {huntIndex + 1}/{totalHuntItems}
                  </MythBadge>
                  <span className="text-[12px] font-extrabold text-aegean-navy-muted">
                    Κυνήγι • Hunt
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    onMinimize();
                  }}
                  aria-label="Ελαχιστοποίηση αποστολής • Minimize Hunt"
                  title="Minimize"
                  className="myth-tactile myth-btn-white flex h-8 w-8 items-center justify-center rounded-full"
                >
                  <ChevronDown className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>

              <div className="text-[14.5px] font-black leading-snug text-aegean-navy">
                Βρες: {currentTargetEntry.el} • Find: {currentTargetEntry.en} {currentTarget.emoji}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => playGreekAudio(currentTarget.wordId)}
                  aria-label={`Άκουσε στα Ελληνικά: ${currentTargetEntry.el} • Hear Greek`}
                  className="myth-tactile myth-btn-cobalt inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] px-2.5 py-1.5 text-[12.5px] font-extrabold"
                >
                  <Volume2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Άκου • Hear</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playTactileSfx('pop');
                    onToggleHint();
                  }}
                  aria-expanded={hintVisible}
                  aria-label="Βοήθεια • Hint"
                  className="myth-tactile myth-btn-gold inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[12px] px-3 py-1.5 text-[12.5px] font-extrabold text-aegean-navy"
                >
                  <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Βοήθεια</span>
                </button>
              </div>

              {hintVisible ? (
                <div className="rounded-xl border border-aegean-border bg-aegean-mist px-2.5 py-2 text-[12px] leading-snug text-aegean-navy">
                  <div className="font-black">
                    {currentTargetZone.emoji} {currentTargetZone.labelEl} • {currentTargetZone.labelEn}
                  </div>
                  <div className="mt-0.5 font-bold text-aegean-navy-muted">
                    {currentTarget.hintEl} • {currentTarget.hintEn}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </aside>
  );
}

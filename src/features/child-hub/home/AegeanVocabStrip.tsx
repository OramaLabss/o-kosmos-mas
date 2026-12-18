import { GreekWordChip } from '../../../components/ui/MythPrimitives';

export function AegeanVocabStrip() {
  return (
    <section
      aria-label="Aegean Greek vocabulary hotspots"
      className="myth-panel-static mx-auto flex w-full max-w-[900px] items-center gap-2 overflow-x-auto rounded-2xl bg-cycladic-white/95 px-3 py-1.5 backdrop-blur-xs sm:flex-wrap sm:justify-between sm:px-4 sm:py-2"
    >
      <span className="shrink-0 text-[12px] font-black text-aegean-cobalt sm:text-[13px]">
        Λέξεις:
        <span className="hidden sm:inline"> • Tap to hear Greek</span>
      </span>
      <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:justify-center sm:gap-2">
        <GreekWordChip audioId="word_elia" showPhonetic />
        <GreekWordChip audioId="word_karavi" showPhonetic />
        <GreekWordChip audioId="word_ilios" showPhonetic />
        <GreekWordChip audioId="word_thalassa" showPhonetic />
      </div>
    </section>
  );
}

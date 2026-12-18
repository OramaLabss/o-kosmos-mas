import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { BilingualLabel, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { AesopFable } from '../../core/types';

interface FableLibraryCardProps {
  fable: AesopFable;
  isSelected: boolean;
  isCompleted: boolean;
  discoveredWords: GreekAudioId[];
  variant: 'desktop' | 'modal';
  onSelect: (fable: AesopFable) => void;
}

function FableLibraryCard({
  fable,
  isSelected,
  isCompleted,
  discoveredWords,
  variant,
  onSelect,
}: FableLibraryCardProps) {
  const fableDiscovered = new Set(discoveredWords);
  const fableDiscoveredCount = (fable.hotspots ?? []).filter((h) =>
    fableDiscovered.has(h.wordId),
  ).length;
  const fableTotalHotspots = (fable.hotspots ?? []).length;

  const isDesktop = variant === 'desktop';

  return (
    <button
      type="button"
      onClick={() => onSelect(fable)}
      className={
        isDesktop
          ? `myth-tactile group relative h-full min-h-0 overflow-hidden rounded-[16px] border-2 text-left shadow-[0_4px_0_#081229] active:translate-y-[2px] active:shadow-[0_2px_0_#081229] ${
              isSelected
                ? 'border-olympus-gold bg-[#1D356B]'
                : 'border-[#2A4684] bg-[#0D1B3E] hover:border-[#3B60A8]'
            }`
          : `myth-tactile relative h-28 overflow-hidden rounded-[18px] border-2 text-left shadow-[0_5px_0_#081229] ${
              isSelected ? 'border-olympus-gold' : 'border-[#2A4684]'
            }`
      }
    >
      <img
        src={fable.imageSrc}
        alt={isDesktop ? `${fable.titleEl} (${fable.title})` : fable.titleEl}
        loading="lazy"
        decoding="async"
        className={
          isDesktop
            ? 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
            : 'h-full w-full object-cover'
        }
        draggable={false}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#081229]/95 via-[#081229]/55 to-[#081229]/15"
      />
      <div
        className={`absolute top-2 flex items-center gap-1.5 ${
          isDesktop ? 'left-2' : 'left-2.5'
        }`}
      >
        {isCompleted ? (
          <span
            aria-label="Completed in this session"
            className="inline-flex items-center gap-1 rounded-full border border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy shadow-xs"
          >
            <Check className="h-3 w-3 stroke-[3]" />
            <span>★</span>
          </span>
        ) : null}
        {fableTotalHotspots > 0 && fableDiscoveredCount > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#3B60A8] bg-[#0D1B3E]/90 px-2 py-0.5 text-[10.5px] font-black text-[#FDE68A] tabular-nums">
            <Sparkles className="h-2.5 w-2.5 text-olympus-gold" />
            {fableDiscoveredCount}/{fableTotalHotspots}
          </span>
        ) : null}
      </div>
      <span
        className={`absolute top-2 rounded-full bg-[#0D1B3E]/90 px-2 py-0.5 text-[11px] font-extrabold text-[#F8FAFC] tabular-nums ${
          isDesktop ? 'right-2 border border-[#3B60A8]' : 'right-2.5'
        }`}
      >
        {fable.durationLabel}
      </span>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5">
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-black text-[#F8FAFC]">{fable.titleEl}</div>
          <div className="truncate text-[11.5px] font-bold text-moonlight-muted">
            {fable.title}
          </div>
        </div>
        {isSelected ? (
          <span className="shrink-0 rounded-full bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
            Επιλεγμένο
          </span>
        ) : null}
      </div>
    </button>
  );
}

interface StoryLibraryDesktopShelfProps {
  fables: AesopFable[];
  activeFableId: string;
  completedStoriesInSession: Set<string>;
  discoveredWordsByFable: Record<string, GreekAudioId[]>;
  guestPreview: boolean;
  onSelectFable: (fable: AesopFable) => void;
  onGoToWelcome: () => void;
}

export function StoryLibraryDesktopShelf({
  fables,
  activeFableId,
  completedStoriesInSession,
  discoveredWordsByFable,
  guestPreview,
  onSelectFable,
  onGoToWelcome,
}: StoryLibraryDesktopShelfProps) {
  return (
    <aside
      aria-label="More Aesop's Fables"
      className="hidden h-full min-h-0 flex-col rounded-[26px] border-2 border-[#2A4684] bg-[#14254E] p-3.5 xl:col-span-4 xl:flex"
    >
      <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
        <BilingualLabel
          el="Περισσότεροι Μύθοι"
          en="More Aesop's Fables"
          primary="el"
          dark
          primaryClassName="text-[17px]"
          secondaryClassName="text-[11.5px]"
        />
        <span className="rounded-full border border-[#3B60A8] bg-[#0D1B3E] px-2.5 py-0.5 text-[11px] font-extrabold text-moonlight-muted">
          {guestPreview ? 'Free Preview (1/4)' : `${fables.length} Ιστορίες`}
        </span>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-4 gap-2.5">
        {fables.map((fable) => (
          <FableLibraryCard
            key={fable.id}
            fable={fable}
            isSelected={fable.id === activeFableId}
            isCompleted={completedStoriesInSession.has(fable.id)}
            discoveredWords={discoveredWordsByFable[fable.id] ?? []}
            variant="desktop"
            onSelect={onSelectFable}
          />
        ))}

        {guestPreview ? (
          <div className="row-span-3 flex flex-col justify-between rounded-[18px] border-2 border-olympus-gold-border/70 bg-[#0D1B3E] p-4 text-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-olympus-gold-border bg-olympus-gold px-3 py-0.5 text-[11px] font-black text-aegean-navy">
                <Sparkles className="h-3 w-3" />
                <span>Full Library • Πλήρης Πρόσβαση</span>
              </span>
              <h3 className="text-[16px] font-black text-[#F8FAFC]">
                Ξεκλείδωσε Όλους τους Μύθους
              </h3>
              <p className="text-[12.5px] font-bold leading-relaxed text-moonlight-muted">
                Create a free Parent or Teacher account to unlock all 4 interactive Aesop&apos;s
                Fables, Greek mini-games, the Odyssey Map, and the 3D Aegean Village!
              </p>
            </div>
            <MythButton
              variant="gold"
              size="portal"
              onClick={onGoToWelcome}
              icon={<ArrowRight className="h-4 w-4 text-aegean-navy" />}
              className="w-full"
            >
              Εγγραφή • Sign Up Free
            </MythButton>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

interface StoryLibraryModalProps {
  open: boolean;
  fables: AesopFable[];
  activeFableId: string;
  completedStoriesInSession: Set<string>;
  discoveredWordsByFable: Record<string, GreekAudioId[]>;
  onClose: () => void;
  onSelectFable: (fable: AesopFable) => void;
}

export function StoryLibraryModal({
  open,
  fables,
  activeFableId,
  completedStoriesInSession,
  discoveredWordsByFable,
  onClose,
  onSelectFable,
}: StoryLibraryModalProps) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="fable-picker-title"
      maxWidthClass="max-w-lg"
      panelClassName="!border-[#2A4684] !bg-[#14254E] !text-[#F8FAFC]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <BilingualLabel
          el="Περισσότεροι Μύθοι"
          en="Choose an Aesop's Fable"
          primary="el"
          dark
          primaryClassName="text-[20px]"
          secondaryClassName="text-[12.5px]"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close fable picker"
          className="myth-tactile myth-btn-night flex h-10 w-10 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fables.map((fable) => (
          <FableLibraryCard
            key={fable.id}
            fable={fable}
            isSelected={fable.id === activeFableId}
            isCompleted={completedStoriesInSession.has(fable.id)}
            discoveredWords={discoveredWordsByFable[fable.id] ?? []}
            variant="modal"
            onSelect={onSelectFable}
          />
        ))}
      </div>
    </MythModal>
  );
}

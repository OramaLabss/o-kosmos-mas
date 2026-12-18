import { BilingualLabel, GreekWordChip, MythButton } from '../../components/ui/MythPrimitives';
import type { IslandQuestDef } from '../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import type { ResolvedLevelItem } from './archipelagoLayout';
import { IslandNodeMarker } from './IslandNodeMarker';

interface MobileIslandClimbProps {
  resolvedLevels: ResolvedLevelItem[];
  selectedLevelId: string | undefined;
  activeChild: ChildProfile;
  isSchoolLinked: boolean;
  onSelectNode: (item: ResolvedLevelItem) => void;
}

export function MobileIslandClimb({
  resolvedLevels,
  selectedLevelId,
  activeChild,
  isSchoolLinked,
  onSelectNode,
}: MobileIslandClimbProps) {
  return (
    <section aria-label="Mobile Island Climb" className="flex flex-col gap-3.5 md:hidden">
      {([1, 2, 3] as const).map((term) => {
        const termLevels = resolvedLevels.filter((r) => r.level.termNumber === term);
        const termEl =
          term === 1
            ? 'Περίοδος 1 • Λιμάνι Αιγαίου'
            : term === 2
              ? 'Περίοδος 2 • Νησιά Αιγαίου'
              : 'Περίοδος 3 • Όλυμπος';
        const termEn =
          term === 1
            ? 'Term 1 • Aegean Harbor'
            : term === 2
              ? 'Term 2 • Aegean Isles'
              : 'Term 3 • Mount Olympus';

        return (
          <div key={term} className="flex flex-col gap-3">
            <div className="myth-panel-static mx-auto rounded-full px-3.5 py-1 text-center">
              <BilingualLabel
                el={termEl}
                en={termEn}
                primary="el"
                primaryClassName="text-xs"
                secondaryClassName="text-[10.5px]"
              />
            </div>
            <div className="relative flex flex-col items-center gap-4">
              {termLevels.map((item, idx) => {
                const horizontalShift = idx % 2 === 0 ? '-translate-x-5' : 'translate-x-5';
                return (
                  <div key={item.level.id} className={`relative z-10 ${horizontalShift}`}>
                    <IslandNodeMarker
                      item={item}
                      isSelected={selectedLevelId === item.level.id}
                      activeChild={activeChild}
                      isSchoolLinked={isSchoolLinked}
                      onSelect={onSelectNode}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}

interface MobileIslandActionBarProps {
  selectedItem: ResolvedLevelItem;
  selectedQuest: IslandQuestDef | null;
  isSchoolLinked: boolean;
  isSelectedLocked: boolean;
  onOpenChallenge: (level: CurriculumLevel) => void;
}

export function MobileIslandActionBar({
  selectedItem,
  selectedQuest,
  isSchoolLinked,
  isSelectedLocked,
  onOpenChallenge,
}: MobileIslandActionBarProps) {
  return (
    <div className="relative z-30 shrink-0 border-t-2 border-aegean-border bg-cycladic-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xs md:hidden">
      <div className="mx-auto flex max-w-md flex-col gap-1.5">
        {selectedQuest ? (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {selectedQuest.wordIds.slice(0, 6).map((wordId) => (
              <GreekWordChip
                key={wordId}
                audioId={wordId}
                className="shrink-0 !px-2 !py-0.5 !text-[11.5px]"
              />
            ))}
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-olympus-gold px-2 py-0.5 text-[10.5px] font-black text-aegean-navy">
                {selectedQuest?.emoji ? `${selectedQuest.emoji} ` : ''}Επ.{' '}
                {selectedItem.level.levelIndex}
              </span>
              <span
                className={`truncate text-[11px] font-extrabold ${
                  isSelectedLocked ? 'text-locked-text' : 'text-olive-green'
                }`}
              >
                {isSelectedLocked
                  ? 'Κλειδωμένο'
                  : selectedItem.state === 'completed'
                    ? 'Ξανά • Replay'
                    : isSchoolLinked
                      ? 'Ανοιχτό'
                      : 'Έτοιμο • Ready'}
              </span>
            </div>
            <div className="mt-0.5 truncate text-[15px] font-black leading-tight text-aegean-navy">
              {selectedItem.level.titleEl}
            </div>
            <div className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
              {selectedItem.level.title}
            </div>
          </div>

          <MythButton
            variant="olive"
            size="portal"
            disabled={isSelectedLocked}
            onClick={() => onOpenChallenge(selectedItem.level)}
            className="shrink-0 !min-h-[44px] !px-4 !text-[14px]"
          >
            {isSelectedLocked ? 'Locked' : 'Πάμε! • PLAY'}
          </MythButton>
        </div>
      </div>
    </div>
  );
}

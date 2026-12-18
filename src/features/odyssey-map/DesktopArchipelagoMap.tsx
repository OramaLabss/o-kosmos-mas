import { Lock, Play } from 'lucide-react';
import {
  BilingualLabel,
  GreekWordChip,
  MythAvatar,
  MythButton,
} from '../../components/ui/MythPrimitives';
import type { IslandQuestDef } from '../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../core/types';
import {
  ARCHIPELAGO_NODE_LAYOUT,
  getCalloutLeftPct,
  type ResolvedLevelItem,
} from './archipelagoLayout';
import { ArchipelagoSvgMap } from './ArchipelagoSvgMap';
import { IslandNodeMarker } from './IslandNodeMarker';

interface DesktopArchipelagoMapProps {
  resolvedLevels: ResolvedLevelItem[];
  selectedItem: ResolvedLevelItem | undefined;
  selectedQuest: IslandQuestDef | null;
  activeChild: ChildProfile;
  isSchoolLinked: boolean;
  isSelectedLocked: boolean;
  hasLockedTerm3: boolean;
  onSelectNode: (item: ResolvedLevelItem) => void;
  onOpenChallenge: (level: CurriculumLevel) => void;
}

export function DesktopArchipelagoMap({
  resolvedLevels,
  selectedItem,
  selectedQuest,
  activeChild,
  isSchoolLinked,
  isSelectedLocked,
  hasLockedTerm3,
  onSelectNode,
  onOpenChallenge,
}: DesktopArchipelagoMapProps) {
  const calloutLeftPct = getCalloutLeftPct(selectedItem?.level.termNumber);

  return (
    <section aria-label="Aegean Islands Path" className="hidden md:block">
      {/* Bilingual Term Progress Headers */}
      <div className="mb-4 grid grid-cols-3 gap-4 px-2">
        <div className="myth-panel-static flex items-center justify-between rounded-2xl px-4 py-2.5">
          <BilingualLabel
            el="Περίοδος 1 • Λιμάνι"
            en="Term 1 • Harbor"
            primary="el"
            primaryClassName="text-sm"
            secondaryClassName="text-[11.5px]"
          />
          <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 1–3</span>
        </div>
        <div className="myth-panel-static flex items-center justify-between rounded-2xl px-4 py-2.5">
          <BilingualLabel
            el="Περίοδος 2 • Νησιά Αιγαίου"
            en="Term 2 • Aegean Isles"
            primary="el"
            primaryClassName="text-sm"
            secondaryClassName="text-[11.5px]"
          />
          <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 4–6</span>
        </div>
        <div className="myth-panel-static flex items-center justify-between rounded-2xl border-olympus-gold-border bg-olympus-cream px-4 py-2.5">
          <BilingualLabel
            el="Περίοδος 3 • Όλυμπος"
            en="Term 3 • Mount Olympus"
            primary="el"
            primaryClassName="text-sm"
            secondaryClassName="text-[11.5px]"
          />
          <span className="text-xs font-extrabold text-aegean-navy-muted">Επ. 7–8</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div
          className="relative mx-auto h-[660px] min-w-[1080px] overflow-hidden rounded-[30px] border-[3px] border-cycladic-white/90 shadow-[0_14px_34px_rgba(7,47,99,0.22)]"
          style={{
            background:
              'linear-gradient(180deg, #E2F4FF 0%, #BAE4FD 15%, #78C7F0 25%, #4BAFE3 62%, #2B8CC8 100%)',
          }}
        >
          <ArchipelagoSvgMap />

          {/* Term 3 Teacher-Locked Floating Pill above Mount Olympus */}
          {hasLockedTerm3 ? (
            <div className="pointer-events-none absolute right-6 top-5 z-20 inline-flex items-center gap-2 rounded-full border-2 border-[#94A3B8] bg-cycladic-white/95 px-3.5 py-1.5 text-xs font-extrabold text-locked-text">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>Περ. 3 • Unlocks in Term 3 • Teacher Controlled</span>
            </div>
          ) : null}

          {/* Active Level Callout Card (Crisp White, Cobalt Border & Solid Bottom Shadow) */}
          {selectedItem ? (
            <div
              className="absolute top-4 z-30 w-[396px] -translate-x-1/2 transition-all duration-200"
              style={{ left: `${calloutLeftPct}%` }}
            >
              <div className="relative rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-3.5 shadow-[0_6px_0_#072F63]">
                <div className="flex items-start gap-3">
                  <MythAvatar
                    name={activeChild.displayName}
                    wearable={activeChild.wearable}
                    companion={activeChild.companion}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-olympus-gold px-2.5 py-0.5 text-[11px] font-black text-aegean-navy">
                        {selectedQuest?.emoji ? `${selectedQuest.emoji} ` : ''}Επ.{' '}
                        {selectedItem.level.levelIndex} • Lvl {selectedItem.level.levelIndex}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isSelectedLocked
                            ? 'bg-locked-bg text-locked-text'
                            : 'bg-olive-tint text-olive-green'
                        }`}
                      >
                        {isSelectedLocked
                          ? 'Κλειδωμένο • Locked'
                          : selectedItem.state === 'completed'
                            ? 'Ολοκληρώθηκε • Done'
                            : isSchoolLinked
                              ? 'Unlocked by Teacher'
                              : 'Έτοιμο • Ready'}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate text-[18px] font-black leading-tight text-aegean-navy">
                      {selectedItem.level.titleEl}
                    </h2>
                    <p className="truncate text-[12.5px] font-extrabold text-aegean-cobalt">
                      {selectedItem.level.levelIndex}. {selectedItem.level.title}
                    </p>
                  </div>
                </div>

                {/* Tappable Greek Curriculum Vocabulary Chips for this Island */}
                {selectedQuest ? (
                  <div className="mt-2.5 rounded-2xl border border-aegean-border bg-aegean-mist/75 p-2">
                    <div className="mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
                      Λέξεις Νησιού • Tap to Hear Greek
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedQuest.wordIds.slice(0, 6).map((wordId) => (
                        <GreekWordChip
                          key={wordId}
                          audioId={wordId}
                          className="!px-2.5 !py-1 !text-[12px]"
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-2.5 flex items-center justify-between gap-2.5">
                  <div className="min-w-0 text-[11px] font-bold text-aegean-navy-muted">
                    <div className="truncate">{selectedItem.level.islandNameEl}</div>
                    <div className="truncate">{selectedItem.level.skillTopic}</div>
                  </div>
                  <MythButton
                    variant="olive"
                    size="portal"
                    disabled={isSelectedLocked}
                    icon={
                      isSelectedLocked ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )
                    }
                    onClick={() => onOpenChallenge(selectedItem.level)}
                    className="shrink-0 !px-5"
                  >
                    {isSelectedLocked ? <span>Κλειδωμένο</span> : <span>PLAY • Πάμε!</span>}
                  </MythButton>
                </div>

                {/* Speech Pointer Triangle */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-aegean-cobalt bg-cycladic-white"
                />
              </div>
            </div>
          ) : null}

          {/* Positioned Island Level Medallions (Levels 1-8) */}
          {resolvedLevels.map((item) => {
            const pos = ARCHIPELAGO_NODE_LAYOUT[item.level.id] ?? { leftPct: 50, topPx: 300 };
            return (
              <div
                key={item.level.id}
                style={{ left: `${pos.leftPct}%`, top: `${pos.topPx}px` }}
                className="absolute z-20 -translate-x-1/2"
              >
                <IslandNodeMarker
                  item={item}
                  isSelected={selectedItem?.level.id === item.level.id}
                  activeChild={activeChild}
                  isSchoolLinked={isSchoolLinked}
                  onSelect={onSelectNode}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

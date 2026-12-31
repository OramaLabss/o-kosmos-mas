import { useState } from 'react';
import { Calendar, Check, Lock, Play, Sparkles } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import {
  getGreekLetterById,
  getOrderedAlphabetCurriculum,
  type GreekLetterCurriculum,
} from '../../core/greekAlphabetCurriculum';
import { isReleaseCurrentlyActive, type DueAssignment } from '../../core/levelRelease';
import { playTactileSfx } from '../../services/mythAudio';
import type { ClassLevelRelease } from '../../core/types';
import { formatShortDateEl, formatShortDateEn } from '../../utils/dateFormatting';
import { DigraphsExplorerPanel } from './DigraphsExplorerPanel';

interface AlphabetOverviewGridProps {
  isSchoolLinked: boolean;
  pinnedDueLetters: DueAssignment[];
  nextFamilyLetter: GreekLetterCurriculum;
  completedLevelIds: Set<string>;
  releases: Record<string, ClassLevelRelease> | undefined;
  dueMap: Map<string, DueAssignment>;
  onSelectLetter: (letterId: string) => void;
}

export function AlphabetOverviewGrid({
  isSchoolLinked,
  pinnedDueLetters,
  nextFamilyLetter,
  completedLevelIds,
  releases,
  dueMap,
  onSelectLetter,
}: AlphabetOverviewGridProps) {
  const [activeTab, setActiveTab] = useState<'letters' | 'digraphs'>('letters');
  const orderedLetters = getOrderedAlphabetCurriculum({ isSchoolLinked, releases });
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3.5 pb-6">
      {/* Pinned "Εργασία Εβδομάδας • Due Next" card */}
      {isSchoolLinked ? (
        <section className="rounded-[24px] border-[3px] border-olympus-gold-border bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/55 p-4 shadow-[0_6px_0_#D97706]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-aegean-navy px-2.5 py-0.5 text-[11px] font-black text-olympus-gold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Εργασία Εβδομάδας • Due Next</span>
              </div>
              <h1 className="mt-1.5 text-[18px] font-black text-aegean-navy sm:text-[20px]">
                {pinnedDueLetters.length > 0
                  ? pinnedDueLetters.every((d) => d.isCompleted)
                    ? 'Μπράβο! Ολοκλήρωσες τα γράμματα της εβδομάδας!'
                    : 'Τα γράμματα που έχεις αυτή την εβδομάδα!'
                  : 'Περιμένουμε τα επόμενα γράμματα από τον δάσκαλο!'}
              </h1>
            </div>
            {pinnedDueLetters[0]?.dueAt ? (
              <MythBadge tone="cobalt" className="text-[11.5px]">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  Μέχρι {formatShortDateEl(pinnedDueLetters[0].dueAt)} • Due{' '}
                  {formatShortDateEn(pinnedDueLetters[0].dueAt)}
                </span>
              </MythBadge>
            ) : null}
          </div>

          {pinnedDueLetters.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {pinnedDueLetters.map((item) => {
                  const curr = getGreekLetterById(item.level.id);
                  if (!curr) return null;
                  return (
                    <button
                      key={curr.id}
                      type="button"
                      onClick={() => {
                        playTactileSfx('pop');
                        onSelectLetter(curr.id);
                      }}
                      className={`myth-tactile flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left ${
                        item.isCompleted
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-aegean-cobalt bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
                      }`}
                    >
                      <span className="text-[22px] font-black leading-none">
                        {curr.upper} {curr.lower}
                      </span>
                      <span className="text-[12px] font-extrabold text-aegean-navy-muted">
                        {curr.nameEl}
                      </span>
                      {item.isCompleted ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <MythButton
                variant="cobalt"
                size="portal"
                icon={<Play className="h-4 w-4 fill-current" />}
                onClick={() => {
                  const target =
                    pinnedDueLetters.find((d) => !d.isCompleted) ?? pinnedDueLetters[0];
                  if (target) {
                    onSelectLetter(target.level.id);
                  }
                }}
              >
                Πάμε! • Start
              </MythButton>
            </div>
          ) : (
            <p className="mt-2 text-[13px] font-bold text-aegean-navy-muted">
              Ask your teacher to release this week’s letters in the Teacher Portal.
            </p>
          )}
        </section>
      ) : (
        /* Family Self-Paced Mode pinned card */
        <section className="rounded-[24px] border-[3px] border-olympus-gold-border bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A]/55 p-4 shadow-[0_6px_0_#D97706]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-cycladic-white text-[26px] font-black text-aegean-navy shadow-sm">
                {nextFamilyLetter.upper}
                {nextFamilyLetter.lower}
              </div>
              <div>
                <div className="inline-flex items-center gap-1 rounded-full bg-aegean-navy px-2.5 py-0.5 text-[11px] font-black text-olympus-gold">
                  <Sparkles className="h-3 w-3" />
                  <span>Εργασία Εβδομάδας • Due Next</span>
                </div>
                <h1 className="mt-1 text-[17px] font-black text-aegean-navy sm:text-[19px]">
                  {nextFamilyLetter.nameEl} • {nextFamilyLetter.nameEn}
                </h1>
                <p className="text-[12px] font-bold text-aegean-navy-muted">
                  {completedLevelIds.size}/24 γράμματα • Family Self-Paced Mode
                </p>
              </div>
            </div>
            <MythButton
              variant="cobalt"
              size="portal"
              icon={<Play className="h-4 w-4 fill-current" />}
              onClick={() => onSelectLetter(nextFamilyLetter.id)}
            >
              Πάμε! • Start
            </MythButton>
          </div>
        </section>
      )}

      {/* Section switcher: 24 Letters vs Δίψηφα (Letter Teams) */}
      <div className="flex items-center gap-2" role="tablist" aria-label="Alphabet sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'letters'}
          onClick={() => {
            playTactileSfx('pop');
            setActiveTab('letters');
          }}
          className={`myth-tactile flex-1 rounded-2xl border-2 px-3 py-2 text-[13px] font-black transition-colors sm:text-[14px] ${
            activeTab === 'letters'
              ? 'border-aegean-cobalt bg-aegean-cobalt text-white shadow-[0_3px_0_#1E40AF]'
              : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
          }`}
        >
          Αλφάβητο • 24 Letters
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'digraphs'}
          onClick={() => {
            playTactileSfx('pop');
            setActiveTab('digraphs');
          }}
          className={`myth-tactile flex-1 rounded-2xl border-2 px-3 py-2 text-[13px] font-black transition-colors sm:text-[14px] ${
            activeTab === 'digraphs'
              ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_3px_0_#B45309]'
              : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
          }`}
        >
          Δίψηφα • Letter Teams
        </button>
      </div>

      {activeTab === 'digraphs' ? (
        <DigraphsExplorerPanel />
      ) : (
      /* 24 Greek Letters Responsive Grid */
      <section>
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h2 className="text-[14px] font-black text-aegean-navy">
            {isSchoolLinked
              ? 'Τα Γράμματα της Τάξης • Class Letter Order'
              : 'Όλα τα 24 Γράμματα • Phonics Teaching Order'}
          </h2>
          <span className="text-[12px] font-extrabold text-aegean-navy-muted">
            {orderedLetters.filter((l) => completedLevelIds.has(l.id)).length}/24 ✓
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
          {orderedLetters.map((letter, idx) => {
            const isCompleted = completedLevelIds.has(letter.id);
            const release = releases?.[letter.id];
            const dueInfo = dueMap.get(letter.id);

            let isUnlocked: boolean;
            let isLatestDue = false;
            let scheduledDateEl: string | null = null;

            if (isSchoolLinked) {
              isUnlocked = isReleaseCurrentlyActive(release);
              isLatestDue = Boolean(dueInfo?.isLatestRelease && !isCompleted);
              if (!isUnlocked && release?.status === 'scheduled' && release.releaseAt) {
                scheduledDateEl = formatShortDateEl(release.releaseAt) || null;
              }
            } else {
              const prevDone =
                idx === 0 || completedLevelIds.has(orderedLetters[idx - 1].id);
              isUnlocked = isCompleted || prevDone;
              isLatestDue = !isCompleted && prevDone;
            }

            return (
              <button
                key={letter.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  if (!isUnlocked) {
                    playTactileSfx('lock');
                    return;
                  }
                  playTactileSfx('pop');
                  onSelectLetter(letter.id);
                }}
                aria-label={`${letter.upper} ${letter.lower} ${letter.nameEn}${
                  isCompleted ? ' completed' : isUnlocked ? ' unlocked' : ' locked'
                }`}
                className={`relative flex min-h-[86px] flex-col items-center justify-center rounded-[18px] border-2 px-1.5 py-2 text-center transition-transform ${
                  !isUnlocked
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 text-slate-400'
                    : isLatestDue
                      ? 'myth-tactile border-olympus-gold-border bg-olympus-cream text-aegean-navy shadow-[0_4px_0_#D97706] ring-2 ring-olympus-gold/70'
                      : isCompleted
                        ? 'myth-tactile border-emerald-400 bg-emerald-50/90 text-aegean-navy shadow-[0_4px_0_#10B981]'
                        : 'myth-tactile border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE]'
                }`}
              >
                {/* Top badge */}
                {isCompleted ? (
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow-sm">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                ) : isLatestDue ? (
                  <span className="absolute -top-2 rounded-full border border-olympus-gold-border bg-olympus-gold px-1.5 py-0.5 text-[9.5px] font-black leading-none text-aegean-navy shadow-sm">
                    Νέο • Due
                  </span>
                ) : !isUnlocked ? (
                  <span className="absolute right-1.5 top-1.5 text-slate-400">
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                ) : null}

                <span className="text-[22px] font-black leading-none tracking-tight sm:text-[24px]">
                  {letter.upper} {letter.lower}
                  {letter.finalLower ? ` ${letter.finalLower}` : ''}
                </span>
                <span className="mt-1 truncate text-[11px] font-extrabold opacity-80">
                  {letter.nameEl}
                </span>

                {!isUnlocked && scheduledDateEl ? (
                  <span className="mt-0.5 text-[9.5px] font-extrabold text-aegean-cobalt/80">
                    Ανοίγει {scheduledDateEl}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}

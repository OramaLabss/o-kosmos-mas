import { useMemo, useState } from 'react';
import { Calendar, Check, Lock, Sparkles, Unlock } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import {
  ALL_RELEASEABLE_LEVELS,
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
  isReleaseCurrentlyActive,
} from '../../core/levelRelease';
import type {
  Classroom,
  ClassroomStudentSummary,
  CurriculumLevel,
  HomeworkCategory,
} from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { AlphabetPairScheduler } from './AlphabetPairScheduler';
import { ClassAvatarsPanel } from './ClassAvatarsPanel';
import { RelockLevelModal } from './RelockLevelModal';
import {
  RELEASE_CATEGORIES,
  dateInputToDueIso,
  dateInputToReleaseIso,
  formatScheduledBadgeDate,
  getIsoDateOffset,
  getLevelShortBadge,
  toDateInputValue,
  type TeacherTab,
  type TermFilter,
} from './teacherPortalUtils';

interface ReleasesTabProps {
  classroom: Classroom;
  onSelectTab: (tab: TeacherTab) => void;
  onAwardLaurel: (student: ClassroomStudentSummary) => void;
  onOpenStoryModal: () => void;
}

export function ReleasesTab({
  classroom,
  onSelectTab,
  onAwardLaurel,
  onOpenStoryModal,
}: ReleasesTabProps) {
  const scheduleLevelRelease = usePlatformStore((s) => s.scheduleLevelRelease);
  const unlockLevel = usePlatformStore((s) => s.unlockLevel);
  const removeLevelRelease = usePlatformStore((s) => s.removeLevelRelease);

  const [selectedCategory, setSelectedCategory] = useState<HomeworkCategory>('alphabet');
  const [selectedTerm, setSelectedTerm] = useState<TermFilter>(classroom.activeTerm);
  const [draftDates, setDraftDates] = useState<
    Record<string, { releaseDate?: string; dueDate?: string }>
  >({});
  const [confirmRelockLevelId, setConfirmRelockLevelId] = useState<string | null>(null);

  const filteredLevels = useMemo(() => {
    if (selectedCategory === 'alphabet') return ALPHABET_LEVELS;
    if (selectedCategory === 'words') return WORDS_LEVELS;
    if (selectedCategory === 'spelling') return SPELLING_LEVELS;
    if (selectedCategory === 'middle_school') return MIDDLE_SCHOOL_LEVELS;
    if (selectedCategory === 'gcse') return GCSE_LEVELS;
    if (selectedTerm === 'all') return CURRICULUM_LEVELS;
    return CURRICULUM_LEVELS.filter((lvl) => lvl.termNumber === selectedTerm);
  }, [selectedCategory, selectedTerm]);

  const relockTargetLevel = useMemo(
    () => ALL_RELEASEABLE_LEVELS.find((l) => l.id === confirmRelockLevelId) ?? null,
    [confirmRelockLevelId],
  );

  const clearDraftForLevel = (levelId: string) => {
    setDraftDates((prev) => {
      if (!prev[levelId]) return prev;
      const next = { ...prev };
      delete next[levelId];
      return next;
    });
  };

  const handleSaveLevelDates = (
    level: CurriculumLevel,
    releaseDateStr: string,
    dueDateStr: string,
  ) => {
    const releaseIso = dateInputToReleaseIso(releaseDateStr || getIsoDateOffset(0));
    const dueIso = dateInputToDueIso(dueDateStr);
    scheduleLevelRelease(level.id, releaseIso, dueIso);
    clearDraftForLevel(level.id);
    playTactileSfx('sparkle');
    const opensNow = new Date(releaseIso) <= new Date();
    showToast({
      message: opensNow ? `${level.titleEl} • Open!` : `${level.titleEl} • Scheduled!`,
      subMessage: dueIso
        ? `${opensNow ? 'Available now' : `Opens ${formatScheduledBadgeDate(releaseIso)}`} • Due ${formatScheduledBadgeDate(dueIso)}`
        : opensNow
          ? 'Available now for all linked students.'
          : `Opens ${formatScheduledBadgeDate(releaseIso)}.`,
      tone: 'olive',
    });
  };

  const handleQuickOpenNow = (level: CurriculumLevel, dueDateStr: string) => {
    const dueIso = dateInputToDueIso(dueDateStr);
    unlockLevel(level.id, dueIso);
    clearDraftForLevel(level.id);
    playTactileSfx('sparkle');
    showToast({
      message: `${level.titleEl} unlocked!`,
      subMessage: `Now open for ${classroom.totalStudents} students and stays open for revision.`,
      tone: 'olive',
    });
  };

  const handleRemoveRelease = (level: CurriculumLevel, completedCount: number) => {
    if (completedCount > 0) {
      setConfirmRelockLevelId(level.id);
      return;
    }
    removeLevelRelease(level.id);
    clearDraftForLevel(level.id);
    showToast({
      message: `${level.titleEl} locked`,
      subMessage: 'Release record removed. Existing student stars remain preserved.',
      tone: 'cobalt',
    });
  };

  const handleConfirmRelock = () => {
    if (!confirmRelockLevelId) return;
    const lvl = ALL_RELEASEABLE_LEVELS.find((l) => l.id === confirmRelockLevelId);
    removeLevelRelease(confirmRelockLevelId);
    clearDraftForLevel(confirmRelockLevelId);
    setConfirmRelockLevelId(null);
    showToast({
      message: `${lvl?.titleEl ?? 'Level'} locked`,
      subMessage: 'Release record removed. Existing student stars remain preserved.',
      tone: 'cobalt',
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-labelledby="level-release-heading" className="order-1 lg:col-span-7">
          <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2
                  id="level-release-heading"
                  className="text-[19px] sm:text-[21px] font-black text-aegean-navy"
                >
                  Πλάνο Μαθημάτων • Lesson Release &amp; Due Dates
                </h2>
                <p className="text-sm font-bold text-aegean-navy-muted">
                  Schedule Alphabet pairs, Odyssey islands, Words, Spelling, Middle School Y3–6,
                  and GCSE Greek homework.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-olympus-gold-border/60 bg-olympus-cream px-4 py-3 text-xs sm:text-sm font-extrabold text-aegean-navy">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-olympus-gold-dark" />
              <span>
                Games unlock automatically on their Release Date and stay open for revision. Only
                removing the release record locks a game again.
              </span>
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Filter homework releases by category"
            >
              {RELEASE_CATEGORIES.map((cat) => (
                <MythButton
                  key={cat.id}
                  variant={selectedCategory === cat.id ? 'cobalt' : 'white'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.labelEl} • {cat.labelEn} ({cat.count})
                </MythButton>
              ))}
            </div>

            {selectedCategory === 'alphabet' ? (
              <AlphabetPairScheduler classroom={classroom} />
            ) : null}

            {selectedCategory === 'odyssey' ? (
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="Filter levels by term"
              >
                {([1, 2, 3, 'all'] as const).map((term) => (
                  <MythButton
                    key={String(term)}
                    variant={selectedTerm === term ? 'gold' : 'white'}
                    size="sm"
                    onClick={() => setSelectedTerm(term)}
                  >
                    {term === 'all' ? 'All Terms' : `Term ${term}`}
                  </MythButton>
                ))}
              </div>
            ) : null}

            <div className="flex flex-col gap-3">
              {filteredLevels.map((level) => {
                const release = classroom.releases[level.id];
                const hasRelease = Boolean(release && release.status !== 'locked');
                const isOpen = isReleaseCurrentlyActive(release);
                const completedCount = release?.completedCount ?? 0;

                const draft = draftDates[level.id];
                const releaseDateVal =
                  draft?.releaseDate ?? toDateInputValue(release?.releaseAt, 0);
                const dueDateVal =
                  draft?.dueDate ??
                  (hasRelease ? toDateInputValue(release?.dueAt) : toDateInputValue(null, 7));

                return (
                  <div
                    key={level.id}
                    className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-3.5 sm:p-4"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-lg bg-aegean-navy px-1.5 text-xs font-black text-cycladic-white tabular-nums">
                          {getLevelShortBadge(level)}
                        </span>
                        <h3 className="text-[15px] sm:text-[16px] font-black text-aegean-navy">
                          {level.titleEl}{' '}
                          <span className="font-extrabold text-aegean-cobalt">• {level.title}</span>
                        </h3>
                        {!hasRelease ? (
                          <MythBadge tone="locked">
                            <Lock className="h-3 w-3" /> Κλειδωμένο • Locked
                          </MythBadge>
                        ) : isOpen ? (
                          <MythBadge tone="olive">
                            <Unlock className="h-3 w-3" /> Διαθέσιμο • Open
                          </MythBadge>
                        ) : (
                          <MythBadge tone="gold">
                            <Calendar className="h-3 w-3" /> Ανοίγει{' '}
                            {formatScheduledBadgeDate(release?.releaseAt)} • Opens{' '}
                            {formatScheduledBadgeDate(release?.releaseAt)}
                          </MythBadge>
                        )}
                        {hasRelease && release?.dueAt ? (
                          <MythBadge tone="cobalt">
                            Προθεσμία {formatScheduledBadgeDate(release.dueAt)} • Due{' '}
                            {formatScheduledBadgeDate(release.dueAt)}
                          </MythBadge>
                        ) : null}
                      </div>
                      <p className="text-xs sm:text-[13px] font-bold text-aegean-navy-muted">
                        {level.skillTopicEl} • {level.skillTopic} •{' '}
                        <span className="tabular-nums text-aegean-navy">
                          {completedCount}/{classroom.totalStudents} completed
                        </span>
                      </p>
                    </div>

                    <div className="grid grid-cols-2 items-end gap-2.5 border-t border-aegean-border/60 pt-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                      <label className="flex flex-col gap-1 text-[11px] font-black text-aegean-navy-muted">
                        <span className="flex min-h-[16px] items-center">Release Date</span>
                        <input
                          type="date"
                          value={releaseDateVal}
                          onChange={(e) =>
                            setDraftDates((prev) => ({
                              ...prev,
                              [level.id]: { ...prev[level.id], releaseDate: e.target.value },
                            }))
                          }
                          aria-label={`Release date for ${level.title}`}
                          className="h-10 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-2.5 text-xs font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-1 text-[11px] font-black text-aegean-navy-muted">
                        <span className="flex min-h-[16px] items-center">Due Date</span>
                        <input
                          type="date"
                          value={dueDateVal}
                          onChange={(e) =>
                            setDraftDates((prev) => ({
                              ...prev,
                              [level.id]: { ...prev[level.id], dueDate: e.target.value },
                            }))
                          }
                          aria-label={`Due date for ${level.title}`}
                          className="h-10 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-2.5 text-xs font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        />
                      </label>

                      <div className="col-span-2 flex flex-wrap items-center justify-end gap-1.5 lg:col-span-1">
                        <MythButton
                          variant="cobalt"
                          size="sm"
                          icon={<Check className="h-3.5 w-3.5" />}
                          onClick={() => handleSaveLevelDates(level, releaseDateVal, dueDateVal)}
                        >
                          Αποθήκευση • Set Dates
                        </MythButton>

                        {!isOpen ? (
                          <MythButton
                            variant="olive"
                            size="sm"
                            icon={<Unlock className="h-3.5 w-3.5" />}
                            onClick={() => handleQuickOpenNow(level, dueDateVal)}
                          >
                            Open Now
                          </MythButton>
                        ) : null}

                        {hasRelease ? (
                          <MythButton
                            variant="white"
                            size="sm"
                            icon={<Lock className="h-3.5 w-3.5" />}
                            onClick={() => handleRemoveRelease(level, completedCount)}
                          >
                            Αφαίρεση (Κλείδωμα) • Remove Release
                          </MythButton>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </MythCard>
        </section>

        <ClassAvatarsPanel
          classroom={classroom}
          onSelectTab={onSelectTab}
          onAwardLaurel={onAwardLaurel}
          onOpenStoryModal={onOpenStoryModal}
        />
      </div>

      <RelockLevelModal
        level={relockTargetLevel}
        completedCount={
          relockTargetLevel ? (classroom.releases[relockTargetLevel.id]?.completedCount ?? 0) : 0
        }
        onClose={() => setConfirmRelockLevelId(null)}
        onConfirm={handleConfirmRelock}
      />
    </>
  );
}

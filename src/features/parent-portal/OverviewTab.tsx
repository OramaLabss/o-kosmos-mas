import { useMemo } from 'react';
import { Award, Compass, Plus, School } from 'lucide-react';
import { WordMasteryPanel } from '../../components/ui/WordMasteryPanel';
import {
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import { WEEKLY_PRACTICE_WORDS } from '../../core/greekAudioCatalog';
import { CURRICULUM_LEVELS, getNextScheduledRelease } from '../../core/levelRelease';
import type { WordMasterySummary } from '../../core/wordMasteryInsights';
import type {
  ChildProfile,
  ClassStoryPost,
  Classroom,
  FamilySettings,
  LaurelPointEvent,
  LaurelSkill,
  WeeklyQuest,
} from '../../core/types';
import {
  WEARABLE_EL,
  getChildCurrentLevel,
  type ParentTab,
} from './parentPortalConstants';
import { CompassBadgeIcon } from './ParentWidgets';
import { OverviewBottomPanels } from './OverviewBottomPanels';

export interface OverviewTabProps {
  hasLinkedSchool: boolean;
  classroom: Classroom | null;
  weeklyQuests: WeeklyQuest[];
  childrenList: ChildProfile[];
  activeChild: ChildProfile | null;
  activeChildWordMastery: WordMasterySummary;
  loadingWordMastery: boolean;
  family: FamilySettings;
  pendingInviteCode: string | null;
  laurelEvents: LaurelPointEvent[];
  classStoryPosts: ClassStoryPost[];
  onSelectChild: (childId: string) => void;
  onSelectTab: (next: ParentTab) => void;
  onOpenAddModal: () => void;
  onUpdateFamilySettings: (patch: Partial<FamilySettings>) => void;
}

export function OverviewTab({
  hasLinkedSchool,
  classroom,
  weeklyQuests,
  childrenList,
  activeChild,
  activeChildWordMastery,
  loadingWordMastery,
  family,
  pendingInviteCode,
  laurelEvents,
  classStoryPosts,
  onSelectChild,
  onSelectTab,
  onOpenAddModal,
  onUpdateFamilySettings,
}: OverviewTabProps) {
  const nextScheduled = useMemo(
    () => (classroom ? getNextScheduledRelease(classroom.releases) : null),
    [classroom],
  );

  const skillSummary = useMemo(() => {
    const totals: Record<LaurelSkill, number> = {
      Perseverance: 0,
      Curiosity: 0,
      Kindness: 0,
      Teamwork: 0,
    };
    for (const evt of laurelEvents) {
      totals[evt.skillName] = (totals[evt.skillName] ?? 0) + evt.points;
    }
    return (Object.entries(totals) as [LaurelSkill, number][]).filter(([, count]) => count > 0);
  }, [laurelEvents]);

  const latestPost = classStoryPosts[0] ?? null;

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {hasLinkedSchool && weeklyQuests.length > 0 ? (
        <section aria-labelledby="parent-weekly-quest-heading">
          <MythCard
            interactive={false}
            className="border-olympus-gold-border bg-olympus-cream p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                  <Compass className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h2
                    id="parent-weekly-quest-heading"
                    className="text-[18px] sm:text-[20px] font-black text-aegean-navy"
                  >
                    {classroom ? `${classroom.schoolName} Weekly Quest` : "This Week's Class Quest"}{' '}
                    • Αποστολή Εβδομάδας
                  </h2>
                  <p className="text-xs font-bold text-aegean-navy-muted">
                    Pinned by {classroom?.teacherDisplayName ?? 'your teacher'} for{' '}
                    {classroom?.className ?? 'class'}
                  </p>
                </div>
              </div>
              <MythBadge tone="gold" className="tabular-nums">
                {weeklyQuests.length} Active {weeklyQuests.length === 1 ? 'Quest' : 'Quests'}
              </MythBadge>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {weeklyQuests.map((quest) => {
                const typeLabel =
                  quest.questType === 'story'
                    ? "Aesop's Fable"
                    : quest.questType === 'mini_game'
                      ? 'Greek Mini-Game'
                      : 'Odyssey Island';
                return (
                  <div
                    key={quest.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-olympus-gold-border/70 bg-cycladic-white p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <MythBadge tone="cobalt">{typeLabel}</MythBadge>
                        <span className="text-xs font-extrabold text-aegean-navy-muted tabular-nums">
                          Due {quest.endsOn}
                        </span>
                      </div>
                      <p className="mt-2 text-[16px] font-black text-aegean-navy">
                        {quest.titleEn}{' '}
                        <span className="text-sm font-extrabold text-aegean-cobalt">
                          • {quest.titleEl}
                        </span>
                      </p>
                      {quest.teacherNote ? (
                        <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                          Teacher note: “{quest.teacherNote}”
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </MythCard>
        </section>
      ) : null}

      <section aria-labelledby="children-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="children-heading" className="text-[19px] sm:text-[21px] font-black text-aegean-navy">
            Your Children
          </h2>
          <span className="text-sm font-bold text-aegean-navy-muted tabular-nums">
            {childrenList.length} {childrenList.length === 1 ? 'profile' : 'profiles'}
          </span>
        </div>

        {childrenList.length === 0 ? (
          <MythCard interactive={false} className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-lg font-black text-aegean-navy">No explorer profiles yet</p>
            <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
              Create your first child profile to unlock the Aegean Odyssey islands, Mythiko Village,
              and bilingual stories.
            </p>
            <MythButton
              variant="cobalt"
              size="portal"
              icon={<Plus className="h-4 w-4" />}
              onClick={onOpenAddModal}
            >
              Add Your First Child
            </MythButton>
          </MythCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {childrenList.map((child) => {
              const isLinked = Boolean(child.classroomId);
              const pct =
                CURRICULUM_LEVELS.length > 0
                  ? Math.min(
                      100,
                      Math.round((child.completedLevelIds.length / CURRICULUM_LEVELS.length) * 100),
                    )
                  : 0;
              const currentLevel = getChildCurrentLevel(child.completedLevelIds);
              return (
                <MythCard
                  key={child.id}
                  interactive
                  onClick={() => {
                    onSelectChild(child.id);
                    onSelectTab('children');
                  }}
                  ariaLabel={`View ${child.displayName}'s profile and progress`}
                  className="flex flex-col gap-4 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <MythAvatar
                        name={child.displayName}
                        wearable={child.wearable}
                        companion={child.companion}
                        size="md"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xl font-black text-aegean-navy">
                            {child.displayName}
                          </h3>
                          <span className="text-sm font-extrabold text-aegean-navy-muted">
                            Age {child.age}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                          {getWearableLabel(child.wearable)} ({WEARABLE_EL[child.wearable]}) •{' '}
                          {getCompanionLabel(child.companion)} (
                          {getCompanionLabelEl(child.companion)})
                        </p>
                      </div>
                    </div>

                    <MythBadge tone="gold" className="shrink-0 tabular-nums">
                      <Award className="h-3.5 w-3.5" strokeWidth={2.6} />
                      {child.laurelPoints} Laurel Pts
                    </MythBadge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isLinked ? (
                      <MythBadge tone="olive">
                        <School className="h-3.5 w-3.5" strokeWidth={2.5} />
                        {classroom
                          ? `Linked: ${classroom.schoolName} (${classroom.teacherDisplayName})`
                          : 'School Classroom Linked'}
                      </MythBadge>
                    ) : (
                      <MythBadge tone="cobalt">
                        <CompassBadgeIcon />
                        Family Self-Paced Mode
                      </MythBadge>
                    )}
                  </div>

                  <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs sm:text-sm font-extrabold text-aegean-navy">
                      <span>
                        Level {currentLevel.levelIndex} of {CURRICULUM_LEVELS.length} •{' '}
                        {currentLevel.title}{' '}
                        <span className="text-aegean-cobalt">({currentLevel.titleEl})</span>
                      </span>
                      <span className="tabular-nums text-aegean-cobalt">
                        {child.starBalance} ★ • {child.dailyMinutesToday}m today
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                      {child.completedLevelIds.length}/{CURRICULUM_LEVELS.length} Islands Completed
                      • {currentLevel.skillTopic} ({currentLevel.skillTopicEl})
                    </p>
                    <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-aegean-border bg-cycladic-white">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isLinked ? 'bg-olive-green' : 'bg-aegean-cobalt'
                        }`}
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                </MythCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Greek Word-Mastery Insights Panel */}
      {activeChild ? (
        <section aria-label="Greek Word Mastery Insights">
          <WordMasteryPanel
            summary={activeChildWordMastery}
            subjectName={activeChild.displayName}
            loading={loadingWordMastery}
            headerRight={
              childrenList.length > 1 ? (
                <select
                  aria-label="Choose child for word mastery insights"
                  value={activeChild.id}
                  onChange={(e) => onSelectChild(e.target.value)}
                  className="min-h-[36px] rounded-[12px] border-2 border-aegean-border bg-aegean-mist px-3 py-1 text-xs sm:text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                >
                  {childrenList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName}
                    </option>
                  ))}
                </select>
              ) : undefined
            }
          />
        </section>
      ) : null}

      {/* Bilingual Greek Vocabulary Practice Panel (Flat Static) */}
      <section aria-labelledby="weekly-greek-words-heading">
        <MythCard interactive={false} className="p-5 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="weekly-greek-words-heading"
                className="text-[19px] sm:text-[21px] font-black text-aegean-navy"
              >
                Greek Words Practiced This Week (Tap to Hear &amp; Practice Together)
              </h2>
              <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                Tap any word to hear the native Greek pronunciation alongside its English meaning
                and phonetic guide.
              </p>
            </div>
            <MythBadge tone="cobalt" className="w-fit shrink-0">
              {WEEKLY_PRACTICE_WORDS.length} Words
            </MythBadge>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {WEEKLY_PRACTICE_WORDS.map((wordId) => (
              <GreekWordChip key={wordId} audioId={wordId} showPhonetic />
            ))}
          </div>
        </MythCard>
      </section>

      {/* Bottom 2-column FLAT static panels */}
      <OverviewBottomPanels
        classroom={classroom}
        family={family}
        pendingInviteCode={pendingInviteCode}
        nextScheduled={nextScheduled}
        skillSummary={skillSummary}
        latestPost={latestPost}
        onSelectTab={onSelectTab}
        onUpdateFamilySettings={onUpdateFamilySettings}
      />
    </div>
  );
}

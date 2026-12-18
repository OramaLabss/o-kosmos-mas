import { Calendar, CheckCircle2, Link2, School } from 'lucide-react';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythToggle,
} from '../../components/ui/MythPrimitives';
import type {
  ClassLevelRelease,
  ClassStoryPost,
  Classroom,
  CurriculumLevel,
  FamilySettings,
  LaurelSkill,
} from '../../core/types';
import { formatScheduledDate } from '../../utils/dateFormatting';
import { formatTime12h, type ParentTab } from './parentPortalConstants';
import { BalanceBar } from './ParentWidgets';

export interface OverviewBottomPanelsProps {
  classroom: Classroom | null;
  family: FamilySettings;
  pendingInviteCode: string | null;
  nextScheduled: { level: CurriculumLevel; release: ClassLevelRelease } | null;
  skillSummary: [LaurelSkill, number][];
  latestPost: ClassStoryPost | null;
  onSelectTab: (next: ParentTab) => void;
  onUpdateFamilySettings: (patch: Partial<FamilySettings>) => void;
}

export function OverviewBottomPanels({
  classroom,
  family,
  pendingInviteCode,
  nextScheduled,
  skillSummary,
  latestPost,
  onSelectTab,
  onUpdateFamilySettings,
}: OverviewBottomPanelsProps) {
  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Panel 1: Class Story & School Release */}
      <MythCard interactive={false} className="flex flex-col justify-between gap-4 p-5 sm:p-6">
        {classroom ? (
          <>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[19px] sm:text-[21px] font-black text-aegean-navy">
                    Updates from {classroom.schoolName}
                  </h2>
                  <p className="text-sm font-bold text-aegean-navy-muted">
                    {classroom.schoolName} • {classroom.className} ({classroom.teacherDisplayName})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('school')}
                  className="myth-tactile myth-btn-gold inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black tabular-nums"
                >
                  Code: {classroom.classCode}
                </button>
              </div>

              {/* Green Status & Next Scheduled Unlock */}
              <div className="rounded-2xl border-2 border-olive-green/35 bg-olive-tint p-3.5">
                <div className="flex items-center gap-2 text-sm font-black text-olive-green">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.6} />
                  <span>
                    Teacher-Controlled Level Release Active (Term {classroom.activeTerm})
                  </span>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-aegean-navy">
                  <Calendar className="h-4 w-4 shrink-0 text-olive-green" />
                  {nextScheduled ? (
                    <span>
                      Next Unlock: Level {nextScheduled.level.levelIndex} (
                      {nextScheduled.level.title} • {nextScheduled.level.titleEl}) —{' '}
                      {formatScheduledDate(nextScheduled.release.releaseAt)}
                    </span>
                  ) : (
                    <span>All scheduled Term {classroom.activeTerm} islands are unlocked!</span>
                  )}
                </p>
              </div>

              {/* Positive skill badge strip */}
              <div>
                <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                  Recent Positive Laurel Points
                </p>
                <div className="flex flex-wrap gap-2">
                  {skillSummary.length > 0 ? (
                    skillSummary.map(([skill, pts]) => (
                      <MythBadge key={skill} tone="olive" className="tabular-nums">
                        +{pts} {skill}
                      </MythBadge>
                    ))
                  ) : (
                    <span className="text-xs font-bold text-aegean-navy-muted">
                      No Laurel Points awarded yet.
                    </span>
                  )}
                </div>
              </div>

              {/* Latest Class Story Quote Card */}
              {latestPost ? (
                <div className="rounded-2xl border-2 border-olympus-gold-border/60 bg-olympus-cream p-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-black text-aegean-navy-muted">
                    <span className="text-aegean-navy">
                      {latestPost.authorName} • {latestPost.schoolName}
                    </span>
                    <span>{latestPost.createdAtLabel}</span>
                  </div>
                  <p className="mt-1.5 text-[15px] font-bold leading-snug text-aegean-navy">
                    “{latestPost.message}”
                  </p>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <MythButton variant="white" size="sm" onClick={() => onSelectTab('story')}>
                Open Full Class Story
              </MythButton>
              <MythButton variant="white" size="sm" onClick={() => onSelectTab('school')}>
                Manage School Sync
              </MythButton>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <School className="h-5 w-5 text-aegean-cobalt" />
                <h2 className="text-[19px] sm:text-[21px] font-black text-aegean-navy">
                  Family Self-Paced Mode
                </h2>
              </div>
              <p className="text-sm font-bold text-aegean-navy-muted">
                Your family is exploring Mythiko Chorio at your own pace. If your child attends a
                participating Greek school, enter their teacher&apos;s Class Code or Invite Code to
                sync Term unlocks and Class Story updates.
              </p>
              {pendingInviteCode ? (
                <div className="rounded-2xl border-2 border-olive-green/40 bg-olive-tint p-3.5 text-sm font-extrabold text-olive-green">
                  Invite code ready to link: <span className="font-black">{pendingInviteCode}</span>
                </div>
              ) : null}
            </div>
            <div className="pt-1">
              <MythButton
                variant="cobalt"
                size="sm"
                icon={<Link2 className="h-4 w-4" />}
                onClick={() => onSelectTab('school')}
              >
                Connect a School Code
              </MythButton>
            </div>
          </>
        )}
      </MythCard>

      {/* Panel 2: Weekly Balance & Controls */}
      <MythCard interactive={false} className="flex flex-col justify-between gap-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="text-[19px] sm:text-[21px] font-black text-aegean-navy">
              Weekly Balance &amp; Controls
            </h2>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Healthy mix across guided Odyssey quests, creative village play, and calm fables.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <BalanceBar
              label="Odyssey Learning Levels"
              percent={65}
              barClass="bg-aegean-cobalt"
            />
            <BalanceBar
              label="Open-World Mythiko Village"
              percent={42}
              barClass="bg-olive-green"
            />
            <BalanceBar
              label="Aesop's Bedtime Stories"
              percent={28}
              barClass="bg-olympus-gold"
            />
          </div>

          <div className="mt-1 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-4 py-3">
              <div>
                <p className="text-[15px] font-extrabold text-aegean-navy tabular-nums">
                  Daily Screen Limit: {family.dailyLimitMinutes} min
                </p>
                <p className="text-xs font-bold text-aegean-navy-muted">
                  {family.dailyLimitEnabled
                    ? 'Gentle wind-down reminder enabled'
                    : 'Limit paused by parent'}
                </p>
              </div>
              <MythToggle
                checked={family.dailyLimitEnabled}
                onChange={(next) => onUpdateFamilySettings({ dailyLimitEnabled: next })}
                label={`Toggle Daily Screen Limit (${family.dailyLimitMinutes} min)`}
                tone="cobalt"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-4 py-3">
              <div>
                <p className="text-[15px] font-extrabold text-aegean-navy tabular-nums">
                  Bedtime Story Mode: {formatTime12h(family.bedtimeStoryTime)}
                </p>
                <p className="text-xs font-bold text-aegean-navy-muted">
                  {family.bedtimeModeEnabled
                    ? 'Switches to calm Odyssey Midnight fables'
                    : 'Automatic bedtime dimming off'}
                </p>
              </div>
              <MythToggle
                checked={family.bedtimeModeEnabled}
                onChange={(next) => onUpdateFamilySettings({ bedtimeModeEnabled: next })}
                label={`Toggle Bedtime Story Mode (${formatTime12h(family.bedtimeStoryTime)})`}
                tone="olive"
              />
            </div>
          </div>
        </div>

        <div className="pt-1">
          <MythButton variant="white" size="sm" onClick={() => onSelectTab('bedtime')}>
            Adjust Limits &amp; Bedtime Schedule
          </MythButton>
        </div>
      </MythCard>
    </section>
  );
}

import { useState } from 'react';
import { Link2, Plus, Unlink } from 'lucide-react';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import {
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type { ChildProfile, Classroom } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { formatScheduledDate } from '../../utils/dateFormatting';
import { WEARABLE_EL, getChildCurrentLevel } from './parentPortalConstants';

export interface SchoolSyncTabProps {
  hasLinkedSchool: boolean;
  classroom: Classroom | null;
  childrenList: ChildProfile[];
  pendingInviteCode: string | null;
  onOpenAddModal: () => void;
  onRequestUnlink: (childId: string) => void;
}

export function SchoolSyncTab({
  hasLinkedSchool,
  classroom,
  childrenList,
  pendingInviteCode,
  onOpenAddModal,
  onRequestUnlink,
}: SchoolSyncTabProps) {
  const linkChildToClassCode = usePlatformStore((s) => s.linkChildToClassCode);

  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [linkingChildId, setLinkingChildId] = useState<string | null>(null);

  const handleLinkChild = async (childId: string) => {
    if (linkingChildId) return;
    const raw = (codeInputs[childId] ?? pendingInviteCode ?? '').trim().toUpperCase();
    if (!raw) {
      showToast({
        message: 'Class or invite code required',
        subMessage: 'Enter a teacher Class Code (MYT-XXXX) or Invite Code (INV-XXXXX).',
        tone: 'danger',
      });
      return;
    }

    setLinkingChildId(childId);
    try {
      const res = await linkChildToClassCode(childId, raw);
      if (res.ok) {
        const latestClassroom = usePlatformStore.getState().classroom;
        showToast({
          message: `Linked to ${latestClassroom?.schoolName ?? 'School'}!`,
          subMessage: latestClassroom
            ? `${latestClassroom.teacherDisplayName} • ${latestClassroom.className} (${latestClassroom.classCode})`
            : `Linked using code ${raw}.`,
          tone: 'olive',
        });
        setCodeInputs((prev) => ({ ...prev, [childId]: '' }));
      } else {
        showToast({
          message: 'Could not match class or invite code',
          subMessage: res.error ?? 'Check the code with your teacher and try again.',
          tone: 'danger',
        });
      }
    } catch (err) {
      showToast({
        message: 'Could not match class or invite code',
        subMessage:
          err instanceof Error && err.message
            ? err.message
            : 'Check your connection and try again.',
        tone: 'danger',
      });
    } finally {
      setLinkingChildId(null);
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <MythCard interactive={false} className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3.5">
            {hasLinkedSchool && classroom ? (
              <SchoolLogoAvatar
                schoolName={classroom.schoolName}
                logoUrl={classroom.schoolLogoUrl}
                size="sm"
              />
            ) : null}
            <div className="min-w-0">
              <h2 className="text-[20px] font-black text-aegean-navy">
                {hasLinkedSchool && classroom
                  ? `${classroom.schoolName} • School Class Sync`
                  : 'School Class Sync & Release Mode'}
              </h2>
              <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                Link a child with their teacher&apos;s Class Code or Invite Code (e.g. MYT-4821 or
                INV-9K2P) to follow Term pacing, or keep them in Family Self-Paced Mode.
              </p>
            </div>
          </div>
          {pendingInviteCode ? (
            <MythBadge tone="olive">Pending Invite: {pendingInviteCode}</MythBadge>
          ) : null}
        </div>
      </MythCard>

      {childrenList.length === 0 ? (
        <MythCard interactive={false} className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-lg font-black text-aegean-navy">Add a child profile first</p>
          <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
            Create an explorer profile, then connect them to a school classroom using your
            teacher&apos;s Class Code or Invite Code.
          </p>
          <MythButton
            variant="cobalt"
            size="portal"
            icon={<Plus className="h-4 w-4" />}
            onClick={onOpenAddModal}
          >
            Add Child Profile
          </MythButton>
        </MythCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {childrenList.map((child) => {
            const isLinked = Boolean(child.classroomId);
            const currentLevel = getChildCurrentLevel(child.completedLevelIds);
            const inputVal = codeInputs[child.id] ?? pendingInviteCode ?? '';
            const isLinkingThis = linkingChildId === child.id;

            return (
              <MythCard
                interactive={false}
                key={child.id}
                className="flex flex-col justify-between gap-4 p-5 sm:p-6"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3.5">
                    <MythAvatar
                      name={child.displayName}
                      wearable={child.wearable}
                      companion={child.companion}
                      size="md"
                    />
                    <div>
                      <h3 className="text-xl font-black text-aegean-navy">
                        {child.displayName} (Age {child.age})
                      </h3>
                      <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                        {getWearableLabel(child.wearable)} ({WEARABLE_EL[child.wearable]}) •{' '}
                        {getCompanionLabel(child.companion)} (
                        {getCompanionLabelEl(child.companion)})
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                        Level {currentLevel.levelIndex}: {currentLevel.title} ({currentLevel.titleEl}
                        )
                      </p>
                      <div className="mt-1.5">
                        {isLinked ? (
                          <MythBadge tone="olive">
                            {classroom
                              ? `Linked: ${classroom.schoolName} • ${classroom.className}`
                              : 'School Classroom Linked'}
                          </MythBadge>
                        ) : (
                          <MythBadge tone="cobalt">Family Self-Paced Mode</MythBadge>
                        )}
                      </div>
                    </div>
                  </div>

                  {isLinked ? (
                    <div className="rounded-2xl border-2 border-olive-green/35 bg-olive-tint p-4">
                      {classroom ? (
                        <>
                          <p className="text-sm font-black text-olive-green">
                            Teacher: {classroom.teacherDisplayName} • Class Code:{' '}
                            {classroom.classCode}
                          </p>
                          <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                            {child.displayName}’s Odyssey Map follows Term {classroom.activeTerm}{' '}
                            releases and receives Class Story Laurel Points.
                          </p>
                        </>
                      ) : (
                        <p className="text-sm font-black text-olive-green">
                          Connected to your school classroom. Term releases and Class Story updates
                          sync automatically.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-4">
                      <p className="text-sm font-extrabold text-aegean-navy">
                        Family Self-Paced Mode
                      </p>
                      <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                        Islands unlock sequentially as {child.displayName} completes each quest.
                        Enter a teacher&apos;s Class Code (<span className="font-black">MYT-XXXX</span>
                        ) or Invite Code (<span className="font-black">INV-XXXXX</span>) below to
                        sync with school.
                      </p>
                    </div>
                  )}
                </div>

                {isLinked ? (
                  <div>
                    <MythButton
                      variant="white"
                      size="portal"
                      icon={<Unlink className="h-4 w-4" />}
                      onClick={() => onRequestUnlink(child.id)}
                    >
                      Unlink to Family Mode
                    </MythButton>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleLinkChild(child.id);
                    }}
                    className="flex flex-col gap-2.5 sm:flex-row sm:items-end"
                  >
                    <div className="flex-1">
                      <label
                        htmlFor={`code-${child.id}`}
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Class Code or Invite Code
                      </label>
                      <input
                        id={`code-${child.id}`}
                        type="text"
                        value={inputVal}
                        onChange={(e) =>
                          setCodeInputs((prev) => ({
                            ...prev,
                            [child.id]: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="e.g. MYT-4821 or INV-9K2P"
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-black uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                    <MythButton
                      type="submit"
                      variant="cobalt"
                      size="portal"
                      disabled={isLinkingThis}
                      icon={<Link2 className="h-4 w-4" />}
                    >
                      {isLinkingThis ? 'Linking...' : 'Link Class'}
                    </MythButton>
                  </form>
                )}
              </MythCard>
            );
          })}
        </div>
      )}

      {/* Live Teacher Release Schedule Preview for Parents */}
      {hasLinkedSchool && classroom ? (
        <MythCard interactive={false} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <SchoolLogoAvatar
                schoolName={classroom.schoolName}
                logoUrl={classroom.schoolLogoUrl}
                size="sm"
              />
              <div className="min-w-0">
                <h3 className="text-lg font-black text-aegean-navy">
                  {classroom.schoolName} • {classroom.className} Term Release Schedule
                </h3>
                <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                  Live pacing controlled by {classroom.teacherDisplayName} (Class Code:{' '}
                  {classroom.classCode})
                </p>
              </div>
            </div>
            <MythBadge tone="olive">Term {classroom.activeTerm}</MythBadge>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CURRICULUM_LEVELS.map((level) => {
              const rel = classroom.releases[level.id];
              const status = rel?.status ?? 'locked';
              return (
                <div
                  key={level.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/50 p-3.5"
                >
                  <div>
                    <span className="text-xs font-black text-aegean-navy-muted">
                      Term {level.termNumber} • Level {level.levelIndex}
                    </span>
                    <p className="text-[15px] font-black text-aegean-navy">{level.title}</p>
                    <p className="text-xs font-extrabold text-aegean-cobalt">{level.titleEl}</p>
                    <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                      {level.skillTopic} • {level.skillTopicEl}
                    </p>
                  </div>
                  <div>
                    {status === 'unlocked' ? (
                      <MythBadge tone="olive">Unlocked</MythBadge>
                    ) : status === 'scheduled' ? (
                      <MythBadge tone="gold">
                        Scheduled: {formatScheduledDate(rel?.releaseAt ?? null)}
                      </MythBadge>
                    ) : (
                      <MythBadge tone="locked">Locked • Term {level.termNumber}</MythBadge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </MythCard>
      ) : null}
    </section>
  );
}

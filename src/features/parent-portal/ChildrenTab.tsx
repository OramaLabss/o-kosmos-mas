import { Star } from 'lucide-react';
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
import {
  WEARABLE_EL,
  getChildCurrentLevel,
  type ParentTab,
} from './parentPortalConstants';
import { AddChildFormFields, type AddChildFormFieldsProps } from './AddChildFormFields';

export interface ChildrenTabProps {
  childrenList: ChildProfile[];
  activeChildId: string | null;
  classroom: Classroom | null;
  onPlayAsChild: (childId: string) => void;
  onSelectTab: (next: ParentTab) => void;
  addChildForm: Omit<AddChildFormFieldsProps, 'onCancel'>;
}

export function ChildrenTab({
  childrenList,
  activeChildId,
  classroom,
  onPlayAsChild,
  onSelectTab,
  addChildForm,
}: ChildrenTabProps) {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-7">
        <h2 className="text-[20px] font-black text-aegean-navy">
          Child Profiles ({childrenList.length})
        </h2>

        {childrenList.length === 0 ? (
          <MythCard interactive={false} className="p-8 text-center">
            <p className="text-lg font-black text-aegean-navy">No child profiles yet</p>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Use the form on the right to create your first explorer profile.
            </p>
          </MythCard>
        ) : (
          childrenList.map((child) => {
            const isActive = child.id === activeChildId;
            const isLinked = Boolean(child.classroomId);
            const currentLevel = getChildCurrentLevel(child.completedLevelIds);
            return (
              <MythCard
                interactive={false}
                key={child.id}
                className={`p-5 ${isActive ? 'border-aegean-cobalt' : ''}`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <MythAvatar
                      name={child.displayName}
                      wearable={child.wearable}
                      companion={child.companion}
                      size="lg"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-black text-aegean-navy">
                          {child.displayName}
                        </h3>
                        <span className="text-sm font-extrabold text-aegean-navy-muted">
                          Age {child.age}
                        </span>
                        {isActive ? <MythBadge tone="gold">Active</MythBadge> : null}
                      </div>
                      <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                        {getWearableLabel(child.wearable)} ({WEARABLE_EL[child.wearable]}) •
                        Companion: {getCompanionLabel(child.companion)} (
                        {getCompanionLabelEl(child.companion)})
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                        Current Island: Level {currentLevel.levelIndex} • {currentLevel.title} (
                        {currentLevel.titleEl})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {isLinked ? (
                          <MythBadge tone="olive">
                            {classroom
                              ? `${classroom.schoolName} • ${classroom.classCode}`
                              : 'School Classroom Linked'}
                          </MythBadge>
                        ) : (
                          <MythBadge tone="cobalt">Family Self-Paced Mode</MythBadge>
                        )}
                        <MythBadge tone="gold" className="tabular-nums">
                          <Star className="h-3.5 w-3.5" /> {child.starBalance} ★ •{' '}
                          {child.laurelPoints} Laurel Pts
                        </MythBadge>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 sm:grid-cols-3">
                  <div>
                    <p className="text-xs font-extrabold text-aegean-navy-muted">
                      Islands Completed
                    </p>
                    <p className="text-base font-black text-aegean-navy tabular-nums">
                      {child.completedLevelIds.length} / {CURRICULUM_LEVELS.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-aegean-navy-muted">
                      Screen Time Today
                    </p>
                    <p className="text-base font-black text-aegean-navy tabular-nums">
                      {child.dailyMinutesToday} min
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-xs font-extrabold text-aegean-navy-muted">Village Gifts</p>
                    <p className="text-base font-black text-aegean-navy tabular-nums">
                      {child.unlockedGifts.length} earned
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <MythButton
                    variant="olive"
                    size="sm"
                    onClick={() => onPlayAsChild(child.id)}
                  >
                    Play as {child.displayName}
                  </MythButton>
                  <MythButton variant="white" size="sm" onClick={() => onSelectTab('school')}>
                    {isLinked ? 'Manage School Link' : 'Link Class Code'}
                  </MythButton>
                </div>
              </MythCard>
            );
          })
        )}
      </div>

      {/* Inline Add Child Form */}
      <div className="lg:col-span-5">
        <MythCard interactive={false} className="p-5 sm:p-6">
          <h2 className="text-[20px] font-black text-aegean-navy">Add a Child Profile</h2>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Choose a mythic Greek wearable and companion. Enter a school Class Code or Invite Code
            now or later.
          </p>

          <AddChildFormFields {...addChildForm} />
        </MythCard>
      </div>
    </section>
  );
}

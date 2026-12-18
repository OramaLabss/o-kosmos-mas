import { LegalFooter } from '../../components/ui/LegalFooter';
import { SchoolCoBrandBanner } from '../../components/ui/SchoolBrandBadge';
import { MythBadge } from '../../components/ui/MythPrimitives';
import type { WordMasterySummary } from '../../core/wordMasteryInsights';
import type {
  ChildProfile,
  ClassStoryPost,
  Classroom,
  FamilySettings,
  LaurelPointEvent,
  WeeklyQuest,
} from '../../core/types';
import type { AddChildFormFieldsProps } from './AddChildFormFields';
import type { ParentTab } from './parentPortalConstants';
import { OverviewTab } from './OverviewTab';
import { ClassStoryTab } from './ClassStoryTab';
import { ChildrenTab } from './ChildrenTab';
import { SchoolSyncTab } from './SchoolSyncTab';
import { BedtimeTab } from './BedtimeTab';

export interface ParentTabContentProps {
  activeTab: ParentTab;
  hasLinkedSchool: boolean;
  classroom: Classroom | null;
  weeklyQuests: WeeklyQuest[];
  childrenList: ChildProfile[];
  activeChildId: string | null;
  activeChild: ChildProfile | null;
  activeChildWordMastery: WordMasterySummary;
  loadingWordMastery: boolean;
  family: FamilySettings;
  parentPinSet: boolean | null;
  pendingInviteCode: string | null;
  laurelEvents: LaurelPointEvent[];
  classStoryPosts: ClassStoryPost[];
  addChildForm: Omit<AddChildFormFieldsProps, 'onCancel'>;
  onSelectChild: (childId: string) => void;
  onSelectTab: (next: ParentTab) => void;
  onOpenAddModal: () => void;
  onPlayAsChild: (childId: string) => void;
  onRequestUnlink: (childId: string) => void;
  onUpdateFamilySettings: (patch: Partial<FamilySettings>) => void;
  onSetParentPin: (
    newPin: string,
    currentPin?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function ParentTabContent({
  activeTab,
  hasLinkedSchool,
  classroom,
  weeklyQuests,
  childrenList,
  activeChildId,
  activeChild,
  activeChildWordMastery,
  loadingWordMastery,
  family,
  parentPinSet,
  pendingInviteCode,
  laurelEvents,
  classStoryPosts,
  addChildForm,
  onSelectChild,
  onSelectTab,
  onOpenAddModal,
  onPlayAsChild,
  onRequestUnlink,
  onUpdateFamilySettings,
  onSetParentPin,
}: ParentTabContentProps) {
  return (
    <main className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1280px] px-3 py-3 sm:px-6 sm:py-5 md:py-7 lg:px-8">
        {hasLinkedSchool && classroom ? (
          <div className="mb-4 sm:mb-6">
            <SchoolCoBrandBanner
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
              eyebrow="Connected School • Συνδεδεμένο Σχολείο"
              subtitle={`${classroom.className} • ${classroom.teacherDisplayName}`}
              rightSlot={
                <MythBadge tone="gold" className="px-3.5 py-1.5 text-[13px] font-black tabular-nums">
                  Term {classroom.activeTerm} • {classroom.classCode}
                </MythBadge>
              }
            />
          </div>
        ) : null}

        {activeTab === 'overview' ? (
          <OverviewTab
            hasLinkedSchool={hasLinkedSchool}
            classroom={classroom}
            weeklyQuests={weeklyQuests}
            childrenList={childrenList}
            activeChild={activeChild}
            activeChildWordMastery={activeChildWordMastery}
            loadingWordMastery={loadingWordMastery}
            family={family}
            pendingInviteCode={pendingInviteCode}
            laurelEvents={laurelEvents}
            classStoryPosts={classStoryPosts}
            onSelectChild={onSelectChild}
            onSelectTab={onSelectTab}
            onOpenAddModal={onOpenAddModal}
            onUpdateFamilySettings={onUpdateFamilySettings}
          />
        ) : null}

        {activeTab === 'story' ? (
          <ClassStoryTab
            hasLinkedSchool={hasLinkedSchool}
            classroom={classroom}
            classStoryPosts={classStoryPosts}
            laurelEvents={laurelEvents}
            onSelectTab={onSelectTab}
          />
        ) : null}

        {activeTab === 'children' ? (
          <ChildrenTab
            childrenList={childrenList}
            activeChildId={activeChildId}
            classroom={classroom}
            onPlayAsChild={onPlayAsChild}
            onSelectTab={onSelectTab}
            addChildForm={addChildForm}
          />
        ) : null}

        {activeTab === 'school' ? (
          <SchoolSyncTab
            hasLinkedSchool={hasLinkedSchool}
            classroom={classroom}
            childrenList={childrenList}
            pendingInviteCode={pendingInviteCode}
            onOpenAddModal={onOpenAddModal}
            onRequestUnlink={onRequestUnlink}
          />
        ) : null}

        {activeTab === 'bedtime' ? (
          <BedtimeTab
            family={family}
            parentPinSet={parentPinSet}
            onUpdateFamilySettings={onUpdateFamilySettings}
            onSetParentPin={onSetParentPin}
          />
        ) : null}

        <LegalFooter className="mt-8" />
      </div>
    </main>
  );
}

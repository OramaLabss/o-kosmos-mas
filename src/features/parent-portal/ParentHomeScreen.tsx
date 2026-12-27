import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { buildWordMasterySummary } from '../../core/wordMasteryInsights';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import {
  fetchChildLearningEvents,
  type ChildLearningEventRecord,
} from '../../services/analyticsTracker';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { VALID_TABS, type ParentTab } from './parentPortalConstants';
import { ParentHeader, ParentMobileNav, ParentSidebar } from './ParentNavigation';
import { ParentTabContent } from './ParentTabContent';
import { AddChildModal, ConfirmUnlinkModal } from './ParentModals';

export function ParentHomeScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const family = usePlatformStore((s) => s.family);
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const parentPinSet = usePlatformStore((s) => s.parentPinSet);
  const hasLinkedSchool = Boolean(classroom && children.some((c) => Boolean(c.classroomId)));
  const pendingInviteCode = usePlatformStore((s) => s.pendingInviteCode);
  const laurelEvents = usePlatformStore((s) => s.laurelEvents);
  const classStoryPosts = usePlatformStore((s) => s.classStoryPosts);
  const selectChild = usePlatformStore((s) => s.selectChild);
  const addChild = usePlatformStore((s) => s.addChild);
  const unlinkChildFromClass = usePlatformStore((s) => s.unlinkChildFromClass);
  const updateFamilySettings = usePlatformStore((s) => s.updateFamilySettings);
  const setParentPin = usePlatformStore((s) => s.setParentPin);
  const lockParentGate = usePlatformStore((s) => s.lockParentGate);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);

  const paramTab = searchParams.get('tab') as ParentTab | null;
  const [localTab, setLocalTab] = useState<ParentTab>(
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : 'overview',
  );

  const activeTab: ParentTab =
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : localTab;

  const setTab = (next: ParentTab) => {
    setLocalTab(next);
    setSearchParams(next === 'overview' ? {} : { tab: next }, { replace: true });
  };

  useEffect(() => {
    document.documentElement.dataset.surface = 'parent';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);

  // Add Child Modal / Form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState(6);
  const [childWearable, setChildWearable] = useState<GreekWearable>('laurel_wreath');
  const [childCompanion, setChildCompanion] = useState<MythicCompanion>('athena_owl');
  const [childClassCodeDraft, setChildClassCodeDraft] = useState<string | null>(null);
  const [addingChild, setAddingChild] = useState(false);

  const childClassCode = childClassCodeDraft ?? pendingInviteCode ?? '';

  // Unlink & Sign out state
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Greek Word-Mastery learning events
  const [fetchedWordMastery, setFetchedWordMastery] = useState<{
    key: string;
    records: ChildLearningEventRecord[];
  }>({ key: '', records: [] });

  const childIdsKey = useMemo(() => children.map((c) => c.id).join(','), [children]);

  useEffect(() => {
    if (!childIdsKey) return;
    let cancelled = false;
    const ids = childIdsKey.split(',');
    void fetchChildLearningEvents(ids)
      .then((records) => {
        if (!cancelled) {
          setFetchedWordMastery({ key: childIdsKey, records });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedWordMastery({ key: childIdsKey, records: [] });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [childIdsKey]);

  const learningEvents = useMemo(
    () => (childIdsKey && fetchedWordMastery.key === childIdsKey ? fetchedWordMastery.records : []),
    [childIdsKey, fetchedWordMastery],
  );
  const loadingWordMastery = Boolean(childIdsKey) && fetchedWordMastery.key !== childIdsKey;

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId) ?? children[0] ?? null,
    [children, activeChildId],
  );

  const activeChildWordMastery = useMemo(
    () => buildWordMasterySummary(learningEvents, activeChild?.id),
    [learningEvents, activeChild],
  );

  const unlinkTargetChild = useMemo(
    () => children.find((c) => c.id === confirmUnlinkId) ?? null,
    [children, confirmUnlinkId],
  );

  const handleSwitchToKidMode = () => {
    lockParentGate();
    navigate('/profiles');
  };

  const handlePlayAsChild = (childId: string) => {
    selectChild(childId);
    lockParentGate();
    navigate('/kid/home');
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAndReset();
      navigate('/welcome', { replace: true });
    } catch (err) {
      showToast({
        message: 'Could not sign out',
        subMessage: err instanceof Error && err.message ? err.message : 'Please try again.',
        tone: 'danger',
      });
    } finally {
      setSigningOut(false);
    }
  };

  const handleAddChildSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (addingChild) return;
    const submittedCode = childClassCode.trim().toUpperCase();
    setAddingChild(true);
    try {
      const result = await addChild({
        displayName: childName,
        age: childAge,
        wearable: childWearable,
        companion: childCompanion,
        classCode: submittedCode,
      });

      if (!result.ok) {
        showToast({
          message: 'Could not add child',
          subMessage: result.error ?? 'Please enter your child’s first name.',
          tone: 'danger',
        });
        return;
      }

      const clean = childName.trim();
      setChildName('');
      setChildClassCodeDraft(null);
      setShowAddModal(false);

      if (result.linkedToClass) {
        const latestClassroom = usePlatformStore.getState().classroom;
        showToast({
          message: 'Child added & linked!',
          subMessage: latestClassroom
            ? `${clean} joined ${latestClassroom.schoolName} (${latestClassroom.className}).`
            : `${clean} joined your school classroom.`,
          tone: 'olive',
        });
      } else if (submittedCode) {
        showToast({
          message: `${clean} added in Family Self-Paced Mode`,
          subMessage:
            result.error ??
            `Code "${submittedCode}" could not be matched — check it and link anytime in School Sync.`,
          tone: 'gold',
        });
      } else {
        showToast({
          message: 'Child added!',
          subMessage: `${clean} was added in Family Self-Paced Mode.`,
          tone: 'olive',
        });
      }
      setTab('children');
    } catch (err) {
      showToast({
        message: 'Could not add child',
        subMessage: err instanceof Error && err.message ? err.message : 'Please try again.',
        tone: 'danger',
      });
    } finally {
      setAddingChild(false);
    }
  };

  const handleConfirmUnlink = (childId: string) => {
    unlinkChildFromClass(childId);
    setConfirmUnlinkId(null);
    showToast({
      message: 'Switched to Family Self-Paced Mode',
      subMessage: 'All earned stars and Laurel Points are kept safe.',
      tone: 'cobalt',
    });
  };

  const addChildForm = {
    childName,
    setChildName,
    childAge,
    setChildAge,
    childWearable,
    setChildWearable,
    childCompanion,
    setChildCompanion,
    childClassCode,
    setChildClassCode: (v: string) => setChildClassCodeDraft(v),
    pendingInviteCode,
    submitting: addingChild,
    onSubmit: (e: FormEvent) => void handleAddChildSubmit(e),
  };

  return (
    <div className="h-dvh overflow-hidden bg-aegean-mist text-aegean-navy flex flex-col md:flex-row">
      <ParentSidebar
        activeTab={activeTab}
        storyPostCount={classStoryPosts.length}
        onSelectTab={setTab}
        onSwitchToKidMode={handleSwitchToKidMode}
      />

      <div className="flex-1 min-w-0 min-h-0 md:h-full flex flex-col overflow-hidden">
        <ParentHeader
          parentName={family.parentName}
          classroom={classroom}
          signingOut={signingOut}
          onSwitchToKidMode={handleSwitchToKidMode}
          onSignOut={() => void handleSignOut()}
          onOpenAddModal={() => setShowAddModal(true)}
        />

        <ParentTabContent
          activeTab={activeTab}
          hasLinkedSchool={hasLinkedSchool}
          classroom={classroom}
          weeklyQuests={weeklyQuests}
          childrenList={children}
          activeChildId={activeChildId}
          activeChild={activeChild}
          activeChildWordMastery={activeChildWordMastery}
          loadingWordMastery={loadingWordMastery}
          family={family}
          parentPinSet={parentPinSet}
          pendingInviteCode={pendingInviteCode}
          laurelEvents={laurelEvents}
          classStoryPosts={classStoryPosts}
          addChildForm={addChildForm}
          onSelectChild={selectChild}
          onSelectTab={setTab}
          onOpenAddModal={() => setShowAddModal(true)}
          onPlayAsChild={handlePlayAsChild}
          onRequestUnlink={setConfirmUnlinkId}
          onUpdateFamilySettings={updateFamilySettings}
          onSetParentPin={setParentPin}
        />
      </div>

      <ParentMobileNav
        activeTab={activeTab}
        storyPostCount={classStoryPosts.length}
        onSelectTab={setTab}
      />

      <AddChildModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        addChildForm={addChildForm}
      />

      <ConfirmUnlinkModal
        unlinkTargetChild={unlinkTargetChild}
        classroom={classroom}
        onClose={() => setConfirmUnlinkId(null)}
        onConfirmUnlink={handleConfirmUnlink}
      />
    </div>
  );
}

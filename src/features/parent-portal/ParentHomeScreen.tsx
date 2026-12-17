import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Home,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Moon,
  Plus,
  School,
  Sparkles,
  Star,
  Unlink,
  Users,
  X,
} from 'lucide-react';
import { CloudAccountGdprPanel } from '../../components/ui/CloudAccountGdprPanel';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { SchoolCoBrandBanner, SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import { WordMasteryPanel } from '../../components/ui/WordMasteryPanel';
import {
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
  MythModal,
  MythToggle,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import { WEEKLY_PRACTICE_WORDS } from '../../core/greekAudioCatalog';
import { CURRICULUM_LEVELS, getNextScheduledRelease } from '../../core/levelRelease';
import { buildWordMasterySummary } from '../../core/wordMasteryInsights';
import type { CurriculumLevel, GreekWearable, LaurelSkill, MythicCompanion } from '../../core/types';
import {
  fetchChildLearningEvents,
  type ChildLearningEventRecord,
} from '../../services/analyticsTracker';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type ParentTab = 'overview' | 'story' | 'children' | 'school' | 'bedtime';

const VALID_TABS: ParentTab[] = ['overview', 'story', 'children', 'school', 'bedtime'];

const WEARABLE_OPTIONS: { id: GreekWearable; label: string; labelEl: string; emoji: string }[] = [
  { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
  { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  { id: 'sun_crown', label: 'Helios Crown', labelEl: 'Στέμμα Ήλιου', emoji: '☀️' },
  { id: 'aegean_cap', label: 'Aegean Sailor', labelEl: 'Ναύτης Αιγαίου', emoji: '⛵' },
];

const WEARABLE_EL: Record<GreekWearable, string> = {
  laurel_wreath: 'Δάφνινο Στεφάνι',
  hermes_cap: 'Καπέλο Ερμή',
  sun_crown: 'Στέμμα Ήλιου',
  aegean_cap: 'Ναύτης Αιγαίου',
};

const COMPANION_OPTIONS: { id: MythicCompanion; label: string; labelEl: string; emoji: string }[] = [
  { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
  { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  { id: 'aegean_dolphin', label: 'Aegean Dolphin', labelEl: 'Δελφίνι', emoji: '🐬' },
  { id: 'golden_griffin', label: 'Golden Owl', labelEl: 'Κουκουβάγια', emoji: '🦅' },
];

function getChildCurrentLevel(completedLevelIds: string[]): CurriculumLevel {
  return (
    CURRICULUM_LEVELS.find((lvl) => !completedLevelIds.includes(lvl.id)) ??
    CURRICULUM_LEVELS[CURRICULUM_LEVELS.length - 1]
  );
}

const DAILY_LIMIT_PRESETS = [15, 30, 45, 60, 90];
const BEDTIME_PRESETS = ['19:00', '19:30', '20:00', '20:30'];

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatScheduledDate(iso: string | null): string {
  if (!iso) return 'Upcoming';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Upcoming';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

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
  const linkChildToClassCode = usePlatformStore((s) => s.linkChildToClassCode);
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
  const [childClassCode, setChildClassCode] = useState(pendingInviteCode ?? '');
  const [childCodeTouched, setChildCodeTouched] = useState(false);
  const [addingChild, setAddingChild] = useState(false);

  useEffect(() => {
    if (!childCodeTouched && pendingInviteCode) {
      setChildClassCode(pendingInviteCode);
    }
  }, [pendingInviteCode, childCodeTouched]);

  // School Sync state per child
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [linkingChildId, setLinkingChildId] = useState<string | null>(null);
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Class Story filter
  const [storyFilter, setStoryFilter] = useState<'all' | 'posts' | 'laurels'>('all');

  // Greek Word-Mastery learning events
  const [learningEvents, setLearningEvents] = useState<ChildLearningEventRecord[]>([]);
  const [loadingWordMastery, setLoadingWordMastery] = useState(false);

  const childIdsKey = useMemo(() => children.map((c) => c.id).join(','), [children]);

  useEffect(() => {
    const ids = childIdsKey ? childIdsKey.split(',') : [];
    if (ids.length === 0) {
      setLearningEvents([]);
      return;
    }
    let cancelled = false;
    setLoadingWordMastery(true);
    void fetchChildLearningEvents(ids)
      .then((records) => {
        if (!cancelled) setLearningEvents(records);
      })
      .finally(() => {
        if (!cancelled) setLoadingWordMastery(false);
      });
    return () => {
      cancelled = true;
    };
  }, [childIdsKey]);

  const activeChild = useMemo(
    () => children.find((c) => c.id === activeChildId) ?? children[0] ?? null,
    [children, activeChildId],
  );

  const activeChildWordMastery = useMemo(
    () => buildWordMasterySummary(learningEvents, activeChild?.id),
    [learningEvents, activeChild],
  );

  // Parent Gate PIN form state
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);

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
  const unlinkTargetChild = useMemo(
    () => children.find((c) => c.id === confirmUnlinkId) ?? null,
    [children, confirmUnlinkId],
  );

  const handleSwitchToKidMode = () => {
    lockParentGate();
    navigate('/profiles');
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutAndReset();
      navigate('/welcome', { replace: true });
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
      setChildClassCode('');
      setChildCodeTouched(false);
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
    } finally {
      setAddingChild(false);
    }
  };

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
    } finally {
      setLinkingChildId(null);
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

  const handleSaveParentPinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingPin) return;

    if (parentPinSet === true && !/^\d{4}$/.test(currentPinInput)) {
      showToast({
        message: 'Current PIN required',
        subMessage: 'Enter your current 4-digit Parent Gate PIN.',
        tone: 'danger',
      });
      return;
    }

    if (!/^\d{4}$/.test(newPinInput)) {
      showToast({
        message: '4-digit PIN required',
        subMessage: 'Your new Parent Gate PIN must be exactly 4 digits.',
        tone: 'danger',
      });
      return;
    }

    if (newPinInput !== confirmPinInput) {
      showToast({
        message: 'PINs do not match',
        subMessage: 'Please enter the same 4-digit PIN in both fields.',
        tone: 'danger',
      });
      return;
    }

    setSavingPin(true);
    try {
      const res = await setParentPin(
        newPinInput,
        parentPinSet ? currentPinInput : undefined,
      );
      if (!res.ok) {
        showToast({
          message: 'Could not update Parent Gate PIN',
          subMessage: res.error ?? 'Please check your current PIN and try again.',
          tone: 'danger',
        });
        return;
      }
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      showToast({
        message: 'Parent Gate PIN saved!',
        subMessage: 'Your 4-digit Parent Hub lock is active and stored securely.',
        tone: 'olive',
      });
    } finally {
      setSavingPin(false);
    }
  };

  const navItems: {
    id: ParentTab;
    label: string;
    mobileLabel: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: Home },
    {
      id: 'story',
      label: 'Class Story',
      mobileLabel: 'Story',
      icon: BookOpen,
      badge: classStoryPosts.length,
    },
    { id: 'children', label: 'Children', mobileLabel: 'Children', icon: Users },
    { id: 'school', label: 'School Sync', mobileLabel: 'School', icon: School },
    { id: 'bedtime', label: 'Bedtime & Limits', mobileLabel: 'Bedtime', icon: Moon },
  ];

  return (
    <div className="h-dvh overflow-hidden bg-aegean-mist text-aegean-navy flex flex-col md:flex-row">
      {/* Desktop / Tablet Left Sidebar (248px, pinned permanently) */}
      <aside className="hidden md:flex md:w-[248px] md:h-full md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto bg-cycladic-white border-r-[2.5px] border-aegean-border p-5">
        <div className="flex flex-col gap-6">
          <div>
            <MythCrest primary="en" clickable />
            <p className="mt-1.5 pl-1 text-xs font-black tracking-[0.14em] text-aegean-cobalt uppercase">
              PARENT HUB • ΓΩΝΙΑ ΓΟΝΕΩΝ
            </p>
          </div>

          <nav aria-label="Parent Hub navigation" className="flex flex-col gap-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`myth-tactile flex min-h-[46px] w-full items-center justify-between rounded-[14px] px-3.5 py-2.5 text-[15px] font-extrabold ${
                    isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="inline-flex min-w-[24px] items-center justify-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-xs font-black text-aegean-navy tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist p-3">
            <p className="text-xs font-extrabold text-aegean-navy">Parent Gate Active</p>
            <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
              Returning to Kid Mode re-locks Parent Hub with your PIN.
            </p>
          </div>
          <MythButton
            variant="gold"
            size="portal"
            className="w-full"
            icon={<Sparkles className="h-4 w-4" />}
            onClick={handleSwitchToKidMode}
          >
            Switch to Kid Mode
          </MythButton>
        </div>
      </aside>

      {/* Right Column: Pinned Header + Scrollable Workspace */}
      <div className="flex-1 min-w-0 min-h-0 md:h-full flex flex-col overflow-hidden">
        {/* Pinned Top Header */}
        <header className="shrink-0 z-30 md:z-20 border-b-[2.5px] border-aegean-border bg-cycladic-white">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2.5 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4 md:py-4 lg:px-8">
            {/* Compact Top Bar (< md, when left sidebar is hidden) */}
            <div className="flex items-center justify-between gap-3 md:hidden">
              <div className="flex min-w-0 items-center gap-2.5">
                <MythCrest primary="en" clickable />
                <MythBadge tone="cobalt" className="hidden sm:inline-flex shrink-0 whitespace-nowrap">
                  PARENT HUB
                </MythBadge>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <MythButton
                  variant="gold"
                  size="sm"
                  className="min-h-[36px] whitespace-nowrap px-3 py-1.5 text-xs sm:text-[13px]"
                  icon={<Sparkles className="h-3.5 w-3.5" />}
                  onClick={handleSwitchToKidMode}
                >
                  Kid Mode
                </MythButton>
                <MythButton
                  variant="white"
                  size="sm"
                  disabled={signingOut}
                  aria-label="Sign Out"
                  className="min-h-[36px] whitespace-nowrap px-2.5 py-1.5 text-xs sm:px-3 sm:text-[13px]"
                  icon={<LogOut className="h-3.5 w-3.5" strokeWidth={2.5} />}
                  onClick={() => void handleSignOut()}
                >
                  <span className="hidden sm:inline">{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
                  <span className="sr-only sm:hidden">Sign Out</span>
                </MythButton>
              </div>
            </div>

            {/* Greeting + Primary Action Row */}
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 border-t border-aegean-border/50 pt-2.5 md:border-t-0 md:pt-0">
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[19px] sm:text-[24px] lg:text-[28px] font-black tracking-tight text-aegean-navy leading-tight">
                  Good Evening, {family.parentName}
                </h1>
                <p className="mt-0.5 hidden sm:block text-[13.5px] font-bold text-aegean-navy-muted">
                  {classroom
                    ? `Celebrate Odyssey milestones, school updates from ${classroom.teacherDisplayName}, and calm bedtime balance.`
                    : 'Celebrate Odyssey milestones, bilingual Greek practice, and calm bedtime balance.'}
                </p>
              </div>

              <MythButton
                variant="cobalt"
                size="sm"
                className="shrink-0 min-h-[38px] whitespace-nowrap px-3.5 py-1.5 text-xs sm:min-h-[42px] sm:px-4 sm:text-[14px] md:hidden"
                icon={<Plus className="h-4 w-4" strokeWidth={2.8} />}
                onClick={() => setShowAddModal(true)}
              >
                Add Child
              </MythButton>
            </div>

            {/* Desktop/Tablet-with-sidebar Action Controls (md+) */}
            <div className="hidden md:flex shrink-0 items-center gap-2.5">
              <MythButton
                variant="cobalt"
                size="portal"
                className="whitespace-nowrap"
                icon={<Plus className="h-4 w-4" strokeWidth={2.8} />}
                onClick={() => setShowAddModal(true)}
              >
                Add Child
              </MythButton>
              <MythButton
                variant="white"
                size="portal"
                className="whitespace-nowrap"
                disabled={signingOut}
                icon={<LogOut className="h-4 w-4" strokeWidth={2.5} />}
                onClick={() => void handleSignOut()}
              >
                {signingOut ? 'Signing Out...' : 'Sign Out'}
              </MythButton>
            </div>
          </div>
        </header>

        {/* Scrollable Inner Workspace */}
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

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' ? (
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
                            {classroom ? `${classroom.schoolName} Weekly Quest` : "This Week's Class Quest"} • Αποστολή Εβδομάδας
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
                    {children.length} {children.length === 1 ? 'profile' : 'profiles'}
                  </span>
                </div>

                {children.length === 0 ? (
                  <MythCard interactive={false} className="flex flex-col items-center gap-3 p-8 text-center">
                    <p className="text-lg font-black text-aegean-navy">
                      No explorer profiles yet
                    </p>
                    <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
                      Create your first child profile to unlock the Aegean Odyssey islands, Mythiko Village, and bilingual stories.
                    </p>
                    <MythButton
                      variant="cobalt"
                      size="portal"
                      icon={<Plus className="h-4 w-4" />}
                      onClick={() => setShowAddModal(true)}
                    >
                      Add Your First Child
                    </MythButton>
                  </MythCard>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {children.map((child) => {
                      const isLinked = Boolean(child.classroomId);
                      const pct = Math.round(
                        (child.completedLevelIds.length / CURRICULUM_LEVELS.length) * 100,
                      );
                      const currentLevel = getChildCurrentLevel(child.completedLevelIds);
                      return (
                        <MythCard
                          key={child.id}
                          interactive
                          onClick={() => {
                            selectChild(child.id);
                            setTab('children');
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
                                  {getCompanionLabel(child.companion)} ({getCompanionLabelEl(child.companion)})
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
                              {child.completedLevelIds.length}/{CURRICULUM_LEVELS.length} Islands Completed •{' '}
                              {currentLevel.skillTopic} ({currentLevel.skillTopicEl})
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
                      children.length > 1 ? (
                        <select
                          aria-label="Choose child for word mastery insights"
                          value={activeChild.id}
                          onChange={(e) => selectChild(e.target.value)}
                          className="min-h-[36px] rounded-[12px] border-2 border-aegean-border bg-aegean-mist px-3 py-1 text-xs sm:text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        >
                          {children.map((c) => (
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
                        Tap any word to hear the native Greek pronunciation alongside its English meaning and phonetic guide.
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
                            onClick={() => setTab('school')}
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
                                Next Unlock: Level {nextScheduled.level.levelIndex} ({nextScheduled.level.title} •{' '}
                                {nextScheduled.level.titleEl}) —{' '}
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
                        <MythButton variant="white" size="sm" onClick={() => setTab('story')}>
                          Open Full Class Story
                        </MythButton>
                        <MythButton variant="white" size="sm" onClick={() => setTab('school')}>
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
                          Your family is exploring Mythiko Chorio at your own pace. If your child attends a participating Greek school, enter their teacher&apos;s Class Code or Invite Code to sync Term unlocks and Class Story updates.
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
                          onClick={() => setTab('school')}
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
                          onChange={(next) => updateFamilySettings({ dailyLimitEnabled: next })}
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
                          onChange={(next) => updateFamilySettings({ bedtimeModeEnabled: next })}
                          label={`Toggle Bedtime Story Mode (${formatTime12h(family.bedtimeStoryTime)})`}
                          tone="olive"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    <MythButton variant="white" size="sm" onClick={() => setTab('bedtime')}>
                      Adjust Limits &amp; Bedtime Schedule
                    </MythButton>
                  </div>
                </MythCard>
              </section>
            </div>
          ) : null}

          {/* TAB 2: CLASS STORY */}
          {activeTab === 'story' ? (
            <section className="flex flex-col gap-5">
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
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
                        ? `Updates from ${classroom.schoolName} • Class Story`
                        : 'Class Story & Laurel Celebrations'}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      {hasLinkedSchool && classroom
                        ? `Warm classroom updates and positive Laurel Points from ${classroom.teacherDisplayName} at ${classroom.schoolName}.`
                        : 'Connect a child to their Greek school classroom to receive teacher updates and Laurel Points.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'All Updates' },
                      { id: 'posts', label: 'Teacher Story' },
                      { id: 'laurels', label: 'Laurel Badges' },
                    ] as const
                  ).map((f) => (
                    <MythButton
                      key={f.id}
                      variant={storyFilter === f.id ? 'cobalt' : 'white'}
                      size="sm"
                      onClick={() => setStoryFilter(f.id)}
                    >
                      {f.label}
                    </MythButton>
                  ))}
                </div>
              </MythCard>

              {classStoryPosts.length === 0 && laurelEvents.length === 0 ? (
                <MythCard interactive={false} className="p-8 text-center">
                  <p className="text-lg font-black text-aegean-navy">No Class Story updates yet</p>
                  <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                    {classroom
                      ? `Updates posted by ${classroom.teacherDisplayName} at ${classroom.schoolName} will appear here.`
                      : 'Enter your teacher’s Class Code or Invite Code in School Sync to receive classroom updates and Laurel Points.'}
                  </p>
                  <div className="mt-4">
                    <MythButton variant="cobalt" onClick={() => setTab('school')}>
                      Go to School Sync
                    </MythButton>
                  </div>
                </MythCard>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {storyFilter !== 'laurels' ? (
                    <div className={`flex flex-col gap-3.5 ${storyFilter === 'all' ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
                      <h3 className="text-base font-black uppercase tracking-wider text-aegean-navy-muted">
                        Class Story Feed ({classStoryPosts.length})
                      </h3>
                      {classStoryPosts.map((post) => (
                        <MythCard interactive={false} key={post.id} className="p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aegean-cobalt text-cycladic-white font-black text-sm">
                                {post.authorName.slice(0, 2).toUpperCase()}
                              </span>
                              <div>
                                <p className="text-[15px] font-black text-aegean-navy">
                                  {post.authorName} • {post.schoolName}
                                </p>
                                <p className="text-xs font-bold text-aegean-navy-muted">
                                  {post.createdAtLabel}
                                </p>
                              </div>
                            </div>
                            {post.childName ? (
                              <MythBadge tone="gold">{post.childName}</MythBadge>
                            ) : (
                              <MythBadge tone="cobalt">Whole Class</MythBadge>
                            )}
                          </div>
                          <p className="mt-3 rounded-2xl border border-olympus-gold-border/40 bg-olympus-cream p-3.5 text-[15px] font-bold leading-relaxed text-aegean-navy">
                            {post.message}
                          </p>
                        </MythCard>
                      ))}
                    </div>
                  ) : null}

                  {storyFilter !== 'posts' ? (
                    <div className={`flex flex-col gap-3.5 ${storyFilter === 'all' ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
                      <h3 className="text-base font-black uppercase tracking-wider text-aegean-navy-muted">
                        Laurel Point Awards ({laurelEvents.length})
                      </h3>
                      {laurelEvents.map((evt) => (
                        <MythCard interactive={false} key={evt.id} className="p-4">
                          <div className="flex items-center justify-between gap-2">
                            <MythBadge tone="olive" className="tabular-nums">
                              <Award className="h-3.5 w-3.5" />+{evt.points} {evt.skillName}
                            </MythBadge>
                            <span className="text-xs font-bold text-aegean-navy-muted">
                              {evt.createdAtLabel}
                            </span>
                          </div>
                          <p className="mt-2.5 text-[15px] font-black text-aegean-navy">
                            {evt.childName}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                            {evt.note}
                          </p>
                        </MythCard>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </section>
          ) : null}

          {/* TAB 3: CHILDREN */}
          {activeTab === 'children' ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-7">
                <h2 className="text-[20px] font-black text-aegean-navy">
                  Child Profiles ({children.length})
                </h2>

                {children.length === 0 ? (
                  <MythCard interactive={false} className="p-8 text-center">
                    <p className="text-lg font-black text-aegean-navy">No child profiles yet</p>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Use the form on the right to create your first explorer profile.
                    </p>
                  </MythCard>
                ) : (
                  children.map((child) => {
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
                                {getWearableLabel(child.wearable)} ({WEARABLE_EL[child.wearable]}) • Companion:{' '}
                                {getCompanionLabel(child.companion)} ({getCompanionLabelEl(child.companion)})
                              </p>
                              <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                                Current Island: Level {currentLevel.levelIndex} • {currentLevel.title} ({currentLevel.titleEl})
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
                                  <Star className="h-3.5 w-3.5" /> {child.starBalance} ★ • {child.laurelPoints} Laurel Pts
                                </MythBadge>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 sm:grid-cols-3">
                          <div>
                            <p className="text-xs font-extrabold text-aegean-navy-muted">Islands Completed</p>
                            <p className="text-base font-black text-aegean-navy tabular-nums">
                              {child.completedLevelIds.length} / {CURRICULUM_LEVELS.length}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-aegean-navy-muted">Screen Time Today</p>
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
                            onClick={() => {
                              selectChild(child.id);
                              lockParentGate();
                              navigate('/kid/home');
                            }}
                          >
                            Play as {child.displayName}
                          </MythButton>
                          <MythButton
                            variant="white"
                            size="sm"
                            onClick={() => setTab('school')}
                          >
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
                    Choose a mythic Greek wearable and companion. Enter a school Class Code or Invite Code now or later.
                  </p>

                  <AddChildFormFields
                    childName={childName}
                    setChildName={setChildName}
                    childAge={childAge}
                    setChildAge={setChildAge}
                    childWearable={childWearable}
                    setChildWearable={setChildWearable}
                    childCompanion={childCompanion}
                    setChildCompanion={setChildCompanion}
                    childClassCode={childClassCode}
                    setChildClassCode={(v) => {
                      setChildCodeTouched(true);
                      setChildClassCode(v);
                    }}
                    pendingInviteCode={pendingInviteCode}
                    submitting={addingChild}
                    onSubmit={(e) => void handleAddChildSubmit(e)}
                  />
                </MythCard>
              </div>
            </section>
          ) : null}

          {/* TAB 4: SCHOOL SYNC */}
          {activeTab === 'school' ? (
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
                        Link a child with their teacher&apos;s Class Code or Invite Code (e.g. MYT-4821 or INV-9K2P) to follow Term pacing, or keep them in Family Self-Paced Mode.
                      </p>
                    </div>
                  </div>
                  {pendingInviteCode ? (
                    <MythBadge tone="olive">Pending Invite: {pendingInviteCode}</MythBadge>
                  ) : null}
                </div>
              </MythCard>

              {children.length === 0 ? (
                <MythCard interactive={false} className="flex flex-col items-center gap-3 p-8 text-center">
                  <p className="text-lg font-black text-aegean-navy">
                    Add a child profile first
                  </p>
                  <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
                    Create an explorer profile, then connect them to a school classroom using your teacher&apos;s Class Code or Invite Code.
                  </p>
                  <MythButton
                    variant="cobalt"
                    size="portal"
                    icon={<Plus className="h-4 w-4" />}
                    onClick={() => setShowAddModal(true)}
                  >
                    Add Child Profile
                  </MythButton>
                </MythCard>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {children.map((child) => {
                    const isLinked = Boolean(child.classroomId);
                    const currentLevel = getChildCurrentLevel(child.completedLevelIds);
                    const inputVal = codeInputs[child.id] ?? pendingInviteCode ?? '';
                    const isLinkingThis = linkingChildId === child.id;

                    return (
                      <MythCard interactive={false} key={child.id} className="flex flex-col justify-between gap-4 p-5 sm:p-6">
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
                                {getCompanionLabel(child.companion)} ({getCompanionLabelEl(child.companion)})
                              </p>
                              <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                                Level {currentLevel.levelIndex}: {currentLevel.title} ({currentLevel.titleEl})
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
                                    Teacher: {classroom.teacherDisplayName} • Class Code: {classroom.classCode}
                                  </p>
                                  <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                                    {child.displayName}’s Odyssey Map follows Term {classroom.activeTerm} releases and receives Class Story Laurel Points.
                                  </p>
                                </>
                              ) : (
                                <p className="text-sm font-black text-olive-green">
                                  Connected to your school classroom. Term releases and Class Story updates sync automatically.
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-4">
                              <p className="text-sm font-extrabold text-aegean-navy">
                                Family Self-Paced Mode
                              </p>
                              <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                                Islands unlock sequentially as {child.displayName} completes each quest. Enter a teacher&apos;s Class Code (<span className="font-black">MYT-XXXX</span>) or Invite Code (<span className="font-black">INV-XXXXX</span>) below to sync with school.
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
                              onClick={() => setConfirmUnlinkId(child.id)}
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
                          Live pacing controlled by {classroom.teacherDisplayName} (Class Code: {classroom.classCode})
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
                            <p className="text-[15px] font-black text-aegean-navy">
                              {level.title}
                            </p>
                            <p className="text-xs font-extrabold text-aegean-cobalt">
                              {level.titleEl}
                            </p>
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
          ) : null}

          {/* TAB 5: BEDTIME & LIMITS */}
          {activeTab === 'bedtime' ? (
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
                      <Clock className="h-5 w-5 text-aegean-cobalt" />
                      Daily Screen Limit
                    </h2>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Set a healthy daily goal for Odyssey quests and Mythiko Village play.
                    </p>
                  </div>
                  <MythToggle
                    checked={family.dailyLimitEnabled}
                    onChange={(next) => updateFamilySettings({ dailyLimitEnabled: next })}
                    label="Enable Daily Screen Limit"
                    tone="cobalt"
                  />
                </div>

                <div>
                  <p className="mb-2.5 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Select Daily Limit (Currently {family.dailyLimitMinutes} min)
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {DAILY_LIMIT_PRESETS.map((mins) => (
                      <MythButton
                        key={mins}
                        variant={family.dailyLimitMinutes === mins ? 'cobalt' : 'white'}
                        size="sm"
                        onClick={() => updateFamilySettings({ dailyLimitMinutes: mins })}
                      >
                        {mins} min
                      </MythButton>
                    ))}
                  </div>
                </div>
              </MythCard>

              <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
                      <Moon className="h-5 w-5 text-aegean-cobalt" />
                      Bedtime Story Mode
                    </h2>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Gently highlights calm Aesop’s Fables in Odyssey Midnight mode at bedtime.
                    </p>
                  </div>
                  <MythToggle
                    checked={family.bedtimeModeEnabled}
                    onChange={(next) => updateFamilySettings({ bedtimeModeEnabled: next })}
                    label="Enable Bedtime Story Mode"
                    tone="olive"
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="bedtime-time-input"
                      className="text-sm font-extrabold text-aegean-navy"
                    >
                      Bedtime Hour:
                    </label>
                    <input
                      id="bedtime-time-input"
                      type="time"
                      value={family.bedtimeStoryTime}
                      onChange={(e) =>
                        updateFamilySettings({ bedtimeStoryTime: e.target.value || '19:30' })
                      }
                      className="min-h-[44px] rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-black text-aegean-navy tabular-nums focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BEDTIME_PRESETS.map((t) => (
                      <MythButton
                        key={t}
                        variant={family.bedtimeStoryTime === t ? 'gold' : 'white'}
                        size="sm"
                        onClick={() => updateFamilySettings({ bedtimeStoryTime: t })}
                      >
                        {formatTime12h(t)}
                      </MythButton>
                    ))}
                  </div>
                </div>
              </MythCard>

              <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
                      <KeyRound className="h-5 w-5 text-aegean-cobalt" />
                      Parent Gate PIN • Κωδικός Γονέα
                    </h2>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Protect Parent Hub controls and school settings with a 4-digit numeric PIN.
                    </p>
                  </div>
                  <MythBadge tone={parentPinSet ? 'olive' : 'gold'}>
                    <Lock className="h-3.5 w-3.5" />
                    {parentPinSet ? 'PIN Active ✓' : 'Not Set Yet'}
                  </MythBadge>
                </div>

                <form
                  onSubmit={(e) => void handleSaveParentPinSubmit(e)}
                  className={`grid grid-cols-1 gap-3.5 sm:items-end ${
                    parentPinSet === true ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                  }`}
                >
                  {parentPinSet === true ? (
                    <div className="flex flex-col">
                      <label
                        htmlFor="parent-current-pin"
                        className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Current 4-Digit PIN
                      </label>
                      <input
                        id="parent-current-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={currentPinInput}
                        onChange={(e) =>
                          setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        placeholder="••••"
                        className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-col">
                    <label
                      htmlFor="parent-new-pin"
                      className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      New 4-Digit PIN
                    </label>
                    <input
                      id="parent-new-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={newPinInput}
                      onChange={(e) =>
                        setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="••••"
                      className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label
                      htmlFor="parent-confirm-pin"
                      className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Confirm New 4-Digit PIN
                    </label>
                    <input
                      id="parent-confirm-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={confirmPinInput}
                      onChange={(e) =>
                        setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder="••••"
                      className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div className={`${parentPinSet === true ? 'sm:col-span-3' : 'sm:col-span-2'} flex justify-end`}>
                    <MythButton
                      type="submit"
                      variant="cobalt"
                      size="portal"
                      disabled={savingPin}
                      icon={<Lock className="h-4 w-4" />}
                    >
                      {savingPin
                        ? 'Saving PIN...'
                        : parentPinSet
                          ? 'Update Parent PIN'
                          : 'Set Parent PIN'}
                    </MythButton>
                  </div>
                </form>
              </MythCard>

              <div className="lg:col-span-2">
                <CloudAccountGdprPanel role="parent" />
              </div>
            </section>
          ) : null}
          <LegalFooter className="mt-8" />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< md, pinned at bottom) */}
      <nav
        aria-label="Parent Hub mobile navigation"
        className="shrink-0 z-30 flex items-center justify-around gap-1 border-t-[2.5px] border-aegean-border bg-cycladic-white px-1.5 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`myth-tactile relative flex min-h-[42px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[11px] px-1 py-0.5 text-[10px] font-black ${
                isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span>{item.mobileLabel}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1 right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-olympus-gold-border bg-olympus-gold px-1 text-[10px] font-black text-aegean-navy tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Add Child Modal */}
      <MythModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        ariaLabelledBy="add-child-modal-title"
        maxWidthClass="max-w-lg"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="add-child-modal-title" className="text-xl font-black text-aegean-navy">
              Add a Child Profile
            </h2>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Pick a Greek wearable, mythic companion, and optional school Class or Invite Code.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(false)}
            aria-label="Close add child modal"
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <AddChildFormFields
          childName={childName}
          setChildName={setChildName}
          childAge={childAge}
          setChildAge={setChildAge}
          childWearable={childWearable}
          setChildWearable={setChildWearable}
          childCompanion={childCompanion}
          setChildCompanion={setChildCompanion}
          childClassCode={childClassCode}
          setChildClassCode={(v) => {
            setChildCodeTouched(true);
            setChildClassCode(v);
          }}
          pendingInviteCode={pendingInviteCode}
          submitting={addingChild}
          onSubmit={(e) => void handleAddChildSubmit(e)}
          onCancel={() => setShowAddModal(false)}
        />
      </MythModal>

      {/* Confirm Unlink Child Modal */}
      <MythModal
        open={Boolean(unlinkTargetChild)}
        onClose={() => setConfirmUnlinkId(null)}
        ariaLabelledBy="confirm-unlink-title"
        maxWidthClass="max-w-md"
      >
        {unlinkTargetChild ? (
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-danger border-2 border-danger/30">
                  <Unlink className="h-5 w-5" />
                </span>
                <h2 id="confirm-unlink-title" className="text-xl font-black text-aegean-navy">
                  Unlink {unlinkTargetChild.displayName}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfirmUnlinkId(null)}
                aria-label="Close unlink confirmation"
                className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm font-bold leading-relaxed text-aegean-navy-muted">
              Switch {unlinkTargetChild.displayName} from{' '}
              {classroom?.schoolName ?? 'their school classroom'} to Family Self-Paced Mode? All earned stars and Laurel Points remain safely saved.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <MythButton variant="white" size="portal" onClick={() => setConfirmUnlinkId(null)}>
                Cancel
              </MythButton>
              <MythButton
                variant="danger"
                size="portal"
                icon={<Unlink className="h-4 w-4" />}
                onClick={() => handleConfirmUnlink(unlinkTargetChild.id)}
              >
                Confirm Unlink
              </MythButton>
            </div>
          </div>
        ) : null}
      </MythModal>
    </div>
  );
}

function CompassBadgeIcon() {
  return <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />;
}

function BalanceBar({
  label,
  percent,
  barClass,
}: {
  label: string;
  percent: number;
  barClass: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm font-extrabold text-aegean-navy">
        <span>{label}</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-aegean-border bg-aegean-mist">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function AddChildFormFields({
  childName,
  setChildName,
  childAge,
  setChildAge,
  childWearable,
  setChildWearable,
  childCompanion,
  setChildCompanion,
  childClassCode,
  setChildClassCode,
  pendingInviteCode,
  submitting,
  onSubmit,
  onCancel,
}: {
  childName: string;
  setChildName: (v: string) => void;
  childAge: number;
  setChildAge: (v: number) => void;
  childWearable: GreekWearable;
  setChildWearable: (v: GreekWearable) => void;
  childCompanion: MythicCompanion;
  setChildCompanion: (v: MythicCompanion) => void;
  childClassCode: string;
  setChildClassCode: (v: string) => void;
  pendingInviteCode: string | null;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel?: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
        <div className="flex flex-col sm:col-span-2">
          <label htmlFor="add-child-name" className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Child Name
          </label>
          <input
            id="add-child-name"
            type="text"
            required
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            placeholder="e.g. Sophia"
            className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
        <div className="flex flex-col">
          <label htmlFor="add-child-age" className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Age (4–12)
          </label>
          <select
            id="add-child-age"
            value={childAge}
            onChange={(e) => setChildAge(Number(e.target.value))}
            className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 text-[15px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((age) => (
              <option key={age} value={age}>
                {age} years
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Greek Wearable
        </span>
        <div className="grid grid-cols-2 gap-2">
          {WEARABLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChildWearable(opt.id)}
              className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                childWearable === opt.id ? 'myth-btn-cobalt' : 'myth-btn-white'
              }`}
            >
              <span aria-hidden="true">{opt.emoji}</span>
              <span className="flex flex-col text-left leading-tight">
                <span>{opt.label}</span>
                <span className="text-[11px] opacity-85">{opt.labelEl}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Mythic Companion
        </span>
        <div className="grid grid-cols-2 gap-2">
          {COMPANION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChildCompanion(opt.id)}
              className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                childCompanion === opt.id ? 'myth-btn-gold' : 'myth-btn-white'
              }`}
            >
              <span aria-hidden="true">{opt.emoji}</span>
              <span className="flex flex-col text-left leading-tight">
                <span>{opt.label}</span>
                <span className="text-[11px] opacity-85">{opt.labelEl}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label
            htmlFor="add-child-code"
            className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Class or Invite Code (Optional)
          </label>
          {pendingInviteCode ? (
            <button
              type="button"
              onClick={() => setChildClassCode(pendingInviteCode)}
              className="text-xs font-black text-aegean-cobalt underline"
            >
              Use {pendingInviteCode}
            </button>
          ) : null}
        </div>
        <input
          id="add-child-code"
          type="text"
          value={childClassCode}
          onChange={(e) => setChildClassCode(e.target.value.toUpperCase())}
          placeholder="e.g. MYT-4821 or INV-9K2P"
          className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2.5 pt-1">
        {onCancel ? (
          <MythButton variant="white" size="portal" onClick={onCancel}>
            Cancel
          </MythButton>
        ) : null}
        <MythButton
          type="submit"
          variant="olive"
          size="portal"
          disabled={submitting}
          icon={<Plus className="h-4 w-4" />}
        >
          {submitting ? 'Creating Profile...' : 'Create Child Profile'}
        </MythButton>
      </div>
    </form>
  );
}

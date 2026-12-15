import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Compass,
  Copy,
  GraduationCap,
  Lock,
  MessageSquarePlus,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Star,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { CloudAccountGdprPanel } from '../../components/ui/CloudAccountGdprPanel';
import { OnboardingWizardModal } from '../../components/ui/OnboardingWizardModal';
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
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type { ClassroomStudentSummary, LaurelSkill } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';
import {
  fetchClassroomAnalytics,
  type ClassroomAnalyticsBundle,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type TeacherTab = 'releases' | 'class' | 'story' | 'codes' | 'curriculum';
type TermFilter = 1 | 2 | 3 | 'all';

const VALID_TABS: TeacherTab[] = ['releases', 'class', 'story', 'codes', 'curriculum'];

const LAUREL_SKILLS: { id: LaurelSkill; description: string }[] = [
  { id: 'Perseverance', description: 'Kept trying on tricky puzzles' },
  { id: 'Curiosity', description: 'Asked thoughtful questions' },
  { id: 'Kindness', description: 'Helped a classmate kindly' },
  { id: 'Teamwork', description: 'Collaborated warmly in group play' },
];

const TERM_VOCABULARY: {
  term: 1 | 2 | 3;
  title: string;
  titleEl: string;
  wordIds: GreekAudioId[];
}[] = [
  {
    term: 1,
    title: 'Term 1: Foundations & Aegean Harbor',
    titleEl: 'Α΄ Τρίμηνο • Βασικές Λέξεις',
    wordIds: ['word_elia', 'word_delfini', 'word_thalassa', 'word_karavi'],
  },
  {
    term: 2,
    title: 'Term 2: Patterns, Shapes & Mythic Friends',
    titleEl: 'Β΄ Τρίμηνο • Μοτίβα & Μύθοι',
    wordIds: ['word_amforeas', 'word_koukouvagia', 'word_pigasos', 'word_stefani'],
  },
  {
    term: 3,
    title: 'Term 3: Olympus Measures & Odyssey Stories',
    titleEl: 'Γ΄ Τρίμηνο • Ολυμπιακές Ιστορίες',
    wordIds: ['word_ilios', 'word_feggari', 'word_asteri', 'word_spiti'],
  },
];

function formatScheduledBadgeDate(iso: string | null): string {
  if (!iso) return 'Mon Oct 14';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Mon Oct 14';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function TeacherPortalScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const authUser = usePlatformStore((s) => s.authUser);
  const classroom = usePlatformStore((s) => s.classroom);
  const children = usePlatformStore((s) => s.children);
  const classStoryPosts = usePlatformStore((s) => s.classStoryPosts);
  const laurelEvents = usePlatformStore((s) => s.laurelEvents);
  const setClassReleaseStatus = usePlatformStore((s) => s.setClassReleaseStatus);
  const awardLaurelPoints = usePlatformStore((s) => s.awardLaurelPoints);
  const postClassStory = usePlatformStore((s) => s.postClassStory);

  const paramTab = searchParams.get('tab') as TeacherTab | null;
  const [localTab, setLocalTab] = useState<TeacherTab>(
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : 'releases',
  );

  const activeTab: TeacherTab =
    paramTab && VALID_TABS.includes(paramTab) ? paramTab : localTab;

  const setTab = (next: TeacherTab) => {
    setLocalTab(next);
    setSearchParams(next === 'releases' ? {} : { tab: next }, { replace: true });
  };

  useEffect(() => {
    document.documentElement.dataset.surface = 'teacher';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);

  const [selectedTerm, setSelectedTerm] = useState<TermFilter>(classroom.activeTerm);
  const [copiedCode, setCopiedCode] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  // Live Classroom Analytics state
  const [analytics, setAnalytics] = useState<ClassroomAnalyticsBundle | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [insightsStudentId, setInsightsStudentId] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (showFeedback = false) => {
      setLoadingAnalytics(true);
      try {
        const bundle = await fetchClassroomAnalytics({
          classroomId: classroom.id,
          students: classroom.students,
          localChildren: children,
        });
        setAnalytics(bundle);
        if (showFeedback) {
          showToast({
            message: 'Classroom Insights Refreshed',
            subMessage:
              bundle.source === 'cloud'
                ? 'Synced live from EU Cloud (Paris).'
                : 'Updated from local student progress.',
            tone: 'olive',
          });
        }
      } finally {
        setLoadingAnalytics(false);
      }
    },
    [classroom.id, classroom.students, children],
  );

  useEffect(() => {
    let cancelled = false;
    setLoadingAnalytics(true);
    void fetchClassroomAnalytics({
      classroomId: classroom.id,
      students: classroom.students,
      localChildren: children,
    })
      .then((bundle) => {
        if (!cancelled) setAnalytics(bundle);
      })
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [classroom.id, classroom.students, children]);

  const analyticsByStudentId = useMemo(
    () => new Map((analytics?.students ?? []).map((s) => [s.studentId, s])),
    [analytics],
  );

  const insightsStudent = useMemo(
    () => classroom.students.find((s) => s.id === insightsStudentId) ?? null,
    [classroom.students, insightsStudentId],
  );
  const insightsSummary = insightsStudent
    ? (analyticsByStudentId.get(insightsStudent.id) ?? null)
    : null;

  // Confirm re-locking an already-completed level
  const [confirmRelockLevelId, setConfirmRelockLevelId] = useState<string | null>(null);

  // Award Laurel Points modal state
  const [awardStudent, setAwardStudent] = useState<ClassroomStudentSummary | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<LaurelSkill>('Perseverance');
  const [awardNote, setAwardNote] = useState('');

  // Class Story composer modal state
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyDraft, setStoryDraft] = useState('');

  const handleCopyClassCode = async () => {
    try {
      await navigator.clipboard.writeText(classroom.classCode);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; still confirm demo copy
    }
    setCopiedCode(true);
    showToast({
      message: `Copied ${classroom.classCode}!`,
      subMessage: 'Parents can enter this code in Parent Hub → School Sync.',
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const filteredLevels = useMemo(() => {
    if (selectedTerm === 'all') return CURRICULUM_LEVELS;
    return CURRICULUM_LEVELS.filter((lvl) => lvl.termNumber === selectedTerm);
  }, [selectedTerm]);

  const relockTargetLevel = useMemo(
    () => CURRICULUM_LEVELS.find((l) => l.id === confirmRelockLevelId) ?? null,
    [confirmRelockLevelId],
  );

  const handleToggleRelease = (levelId: string, nextUnlocked: boolean, completedCount: number) => {
    if (nextUnlocked) {
      setConfirmRelockLevelId(null);
      setClassReleaseStatus(levelId, 'unlocked');
      const lvl = CURRICULUM_LEVELS.find((l) => l.id === levelId);
      showToast({
        message: 'Level unlocked!',
        subMessage: `Level ${lvl?.levelIndex ?? ''}: ${lvl?.title ?? ''} is now live for ${classroom.totalStudents} students.`,
        tone: 'olive',
      });
      return;
    }

    if (completedCount > 0) {
      setConfirmRelockLevelId(levelId);
      return;
    }

    setClassReleaseStatus(levelId, 'locked');
    const lvl = CURRICULUM_LEVELS.find((l) => l.id === levelId);
    showToast({
      message: `Level ${lvl?.levelIndex ?? ''} set to Locked`,
      subMessage: 'Existing student stars remain preserved.',
      tone: 'cobalt',
    });
  };

  const handleConfirmRelock = () => {
    if (!confirmRelockLevelId) return;
    const lvl = CURRICULUM_LEVELS.find((l) => l.id === confirmRelockLevelId);
    setClassReleaseStatus(confirmRelockLevelId, 'locked');
    setConfirmRelockLevelId(null);
    showToast({
      message: `Level ${lvl?.levelIndex ?? ''} set to Locked`,
      subMessage: 'Existing student stars remain preserved.',
      tone: 'cobalt',
    });
  };

  const handleAwardSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!awardStudent) return;
    awardLaurelPoints(awardStudent.id, selectedSkill, 1, awardNote);
    showToast({
      message: 'Laurel Point awarded!',
      subMessage: `+1 ${selectedSkill} to ${awardStudent.displayName} • Shared to Class Story.`,
      tone: 'gold',
    });
    setAwardStudent(null);
    setAwardNote('');
    setSelectedSkill('Perseverance');
  };

  const handlePostStorySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!storyDraft.trim()) return;
    postClassStory(storyDraft);
    showToast({
      message: 'Class Story posted!',
      subMessage: `Shared with ${classroom.connectedFamilies} connected families.`,
      tone: 'olive',
    });
    setStoryDraft('');
    setShowStoryModal(false);
  };

  const navItems: {
    id: TeacherTab;
    label: string;
    mobileLabel: string;
    icon: typeof Calendar;
    badge?: number;
  }[] = [
    { id: 'releases', label: 'Level Release', mobileLabel: 'Releases', icon: Calendar },
    {
      id: 'class',
      label: `My Class (${classroom.totalStudents})`,
      mobileLabel: 'Class',
      icon: Users,
    },
    {
      id: 'story',
      label: 'Class Story',
      mobileLabel: 'Story',
      icon: BookOpen,
      badge: classStoryPosts.length,
    },
    { id: 'codes', label: 'Parent Codes', mobileLabel: 'Codes', icon: QrCode },
    { id: 'curriculum', label: 'Curriculum', mobileLabel: 'Units', icon: GraduationCap },
  ];

  const isSplitWorkspace = activeTab === 'releases';

  return (
    <div className="h-dvh overflow-hidden bg-aegean-mist text-aegean-navy flex flex-col md:flex-row">
      {/* Deep Aegean Navy Left Sidebar (md+, pinned permanently) */}
      <aside className="hidden md:flex md:w-[248px] md:h-full md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto bg-aegean-navy text-cycladic-white p-5">
        <div className="flex flex-col gap-6">
          <div>
            <MythCrest dark primary="en" clickable />
            <p className="mt-1.5 pl-1 text-xs font-black tracking-[0.14em] text-olympus-gold uppercase">
              TEACHER PORTAL
            </p>
          </div>

          <nav aria-label="Teacher Portal navigation" className="flex flex-col gap-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`myth-tactile flex min-h-[46px] w-full items-center justify-between rounded-[14px] px-3.5 py-2.5 text-[15px] font-extrabold ${
                    isActive ? 'myth-btn-gold' : 'myth-btn-navy'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-black tabular-nums ${
                        isActive
                          ? 'bg-aegean-navy text-cycladic-white'
                          : 'bg-olympus-gold text-aegean-navy'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          {/* Flat static Controlled Pacing tip card */}
          <div className="rounded-2xl border-2 border-[#2A4E7E] bg-[#13325B] p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-black text-olympus-gold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              Controlled Pacing
            </p>
            <p className="mt-1 text-xs font-bold leading-relaxed text-moonlight-muted">
              Unlocking or scheduling an Odyssey island immediately syncs to every linked student’s map and Parent Hub.
            </p>
          </div>

          <MythButton
            variant="white"
            size="portal"
            className="w-full"
            icon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/profiles')}
          >
            Back to App
          </MythButton>
        </div>
      </aside>

      {/* Right Column: Pinned Top Header + Scrollable Inner Workspace */}
      <div className="flex-1 min-w-0 min-h-0 md:h-full flex flex-col overflow-hidden">
        {/* Pinned Top Header Bar */}
        <header className="shrink-0 z-30 md:z-20 border-b-[2.5px] border-aegean-border bg-cycladic-white">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between md:py-4 lg:px-8">
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2 md:hidden">
                <div className="flex items-center gap-2">
                  <MythCrest primary="en" clickable />
                  <MythBadge tone="gold">TEACHER PORTAL</MythBadge>
                </div>
                <MythButton
                  variant="white"
                  size="sm"
                  icon={<ArrowLeft className="h-3.5 w-3.5" />}
                  onClick={() => navigate('/profiles')}
                >
                  App
                </MythButton>
              </div>
              <h1 className="text-[19px] sm:text-[24px] lg:text-[27px] font-black tracking-tight text-aegean-navy leading-tight">
                {classroom.className} • {classroom.teacherDisplayName} • {classroom.schoolName}
              </h1>
              <p className="mt-0.5 text-xs sm:text-[14.5px] font-bold text-aegean-navy-muted tabular-nums">
                {classroom.totalStudents} students linked • {classroom.connectedFamilies} families connected • Term {classroom.activeTerm}
              </p>
            </div>

            {/* Shadowed Olympus Gold Class Code Bar + Guided Setup Wizard */}
            <div className="flex flex-wrap items-center gap-2.5">
              {!authUser ? (
                <MythButton
                  variant="cobalt"
                  size="sm"
                  className="sm:min-h-[44px] sm:px-4"
                  icon={<Compass className="h-4 w-4" />}
                  onClick={() => setWizardOpen(true)}
                >
                  Guided Setup Wizard
                </MythButton>
              ) : null}
              <div className="inline-flex items-center gap-3 rounded-[16px] border-[2.5px] border-olympus-gold-border bg-olympus-gold px-3.5 py-1.5 sm:py-2 text-aegean-navy shadow-[0_4px_0_#B45309]">
                <span className="text-xs sm:text-[15px] font-black tracking-wide tabular-nums">
                  Class Code: {classroom.classCode}
                </span>
                <MythButton
                  variant="cobalt"
                  size="sm"
                  icon={copiedCode ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                  onClick={() => void handleCopyClassCode()}
                >
                  {copiedCode ? 'Copied!' : 'Share'}
                </MythButton>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Inner Content Workspace */}
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-6 md:py-7 lg:px-8">

          {/* MAIN WORKSPACE: 2-Column on lg: for Level Release / My Class */}
          {isSplitWorkspace ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Column A: Odyssey Level Release Schedule */}
              <section
                aria-labelledby="level-release-heading"
                className="order-1 lg:col-span-7"
              >
                <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2
                        id="level-release-heading"
                        className="text-[19px] sm:text-[21px] font-black text-aegean-navy"
                      >
                        Odyssey Level Release Schedule
                      </h2>
                      <p className="text-sm font-bold text-aegean-navy-muted">
                        Gate future curriculum islands by term or unlock instantly.
                      </p>
                    </div>
                  </div>

                  {/* Presenter Reminder Banner */}
                  <div className="flex items-start gap-2.5 rounded-2xl border-2 border-olympus-gold-border/60 bg-olympus-cream px-4 py-3 text-sm font-extrabold text-aegean-navy">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-olympus-gold-dark" />
                    <span>
                      Unlocking Level 6 here immediately updates Elena’s Odyssey Map & Maria’s Parent Hub!
                    </span>
                  </div>

                  {/* Term Tabs */}
                  <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter levels by term">
                    {([1, 2, 3, 'all'] as const).map((term) => {
                      const isSelected = selectedTerm === term;
                      return (
                        <MythButton
                          key={String(term)}
                          variant={isSelected ? 'cobalt' : 'white'}
                          size="sm"
                          onClick={() => setSelectedTerm(term)}
                        >
                          {term === 'all' ? 'All Terms' : `Term ${term}`}
                        </MythButton>
                      );
                    })}
                  </div>

                  {/* Level Rows */}
                  <div className="flex flex-col gap-3">
                    {filteredLevels.map((level) => {
                      const release = classroom.releases[level.id] ?? {
                        levelId: level.id,
                        status: 'locked' as const,
                        releaseAt: null,
                        completedCount: 0,
                        playingCount: 0,
                      };
                      const isUnlocked = release.status === 'unlocked';
                      const isScheduled = release.status === 'scheduled';

                      return (
                        <div
                          key={level.id}
                          className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-aegean-navy text-xs font-black text-cycladic-white tabular-nums">
                                  {level.levelIndex}
                                </span>
                                <h3 className="text-[16px] font-black text-aegean-navy">
                                  Level {level.levelIndex}: {level.title}{' '}
                                  <span className="text-aegean-cobalt">• {level.titleEl}</span>
                                </h3>
                                {isUnlocked ? (
                                  <MythBadge tone="olive">
                                    <Unlock className="h-3 w-3" /> Unlocked
                                  </MythBadge>
                                ) : isScheduled ? (
                                  <MythBadge tone="gold">
                                    <Calendar className="h-3 w-3" /> Scheduled:{' '}
                                    {formatScheduledBadgeDate(release.releaseAt)}
                                  </MythBadge>
                                ) : (
                                  <MythBadge tone="locked">
                                    <Lock className="h-3 w-3" /> Locked for Term {level.termNumber}
                                  </MythBadge>
                                )}
                              </div>
                              <p className="mt-1 text-xs sm:text-sm font-bold text-aegean-navy-muted">
                                {level.skillTopic} • {level.skillTopicEl} • {level.islandName} •{' '}
                                <span className="tabular-nums text-aegean-navy">
                                  {release.completedCount}/{classroom.totalStudents} completed
                                </span>
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                              {!isUnlocked ? (
                                <MythButton
                                  variant="olive"
                                  size="sm"
                                  icon={<Unlock className="h-3.5 w-3.5" />}
                                  onClick={() => {
                                    playTactileSfx('sparkle');
                                    handleToggleRelease(level.id, true, release.completedCount);
                                  }}
                                >
                                  Unlock Now
                                </MythButton>
                              ) : null}

                              <MythToggle
                                checked={isUnlocked}
                                onChange={(next) =>
                                  handleToggleRelease(level.id, next, release.completedCount)
                                }
                                label={`Toggle release for Level ${level.levelIndex} ${level.title}`}
                                tone="olive"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </MythCard>
              </section>

              {/* Column B: Class Avatars & Laurel Points */}
              <section
                aria-labelledby="class-avatars-heading"
                className="order-2 lg:col-span-5"
              >
                <MythCard interactive={false} className="flex flex-col justify-between gap-4 p-5 sm:p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2
                          id="class-avatars-heading"
                          className="text-[19px] sm:text-[21px] font-black text-aegean-navy"
                        >
                          Class Avatars & Laurel Points
                        </h2>
                        <p className="text-sm font-bold text-aegean-navy-muted">
                          Tap any student tile to award positive Laurel Points.
                        </p>
                      </div>
                      <MythBadge tone="olive" className="tabular-nums">
                        {classroom.totalStudents} Students
                      </MythBadge>
                    </div>

                    {/* ClassDojo-style 2x2 clickable student tile grid */}
                    <div className="mt-4 grid grid-cols-2 gap-3.5">
                      {classroom.students.map((student) => (
                        <MythCard
                          key={student.id}
                          interactive
                          onClick={() => {
                            setAwardStudent(student);
                            setSelectedSkill('Perseverance');
                            setAwardNote('');
                          }}
                          ariaLabel={`Award Laurel Points to ${student.displayName}`}
                          className="relative flex flex-col items-center gap-2.5 p-4 text-center"
                        >
                          <div className="flex w-full items-center justify-end">
                            <MythBadge tone="olive" className="tabular-nums">
                              <Award className="h-3 w-3" />
                              {student.laurelPoints}
                            </MythBadge>
                          </div>

                          <MythAvatar
                            name={student.displayName}
                            wearable={student.wearable}
                            companion={student.companion}
                            size="md"
                            preferCompanionArt={student.displayName !== 'Elena'}
                          />

                          <div>
                            <p className="text-base font-black text-aegean-navy">
                              {student.displayName}
                            </p>
                            <p className="text-xs font-bold text-aegean-navy-muted">
                              {student.statusLabel}
                            </p>
                            <p className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
                              {getCompanionLabelEl(student.companion)}
                            </p>
                          </div>
                        </MythCard>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <MythButton
                      variant="cobalt"
                      size="portal"
                      className="w-full"
                      icon={<MessageSquarePlus className="h-4 w-4" />}
                      onClick={() => setShowStoryModal(true)}
                    >
                      Post Update to Class Story
                    </MythButton>
                  </div>
                </MythCard>
              </section>
            </div>
          ) : null}

          {/* MY CLASS TAB: Live Classroom Analytics + Student Roster */}
          {activeTab === 'class' ? (
            <div className="flex flex-col gap-6">
              {/* Class Learning Insights Panel */}
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] sm:text-[22px] font-black text-aegean-navy">
                      Class Learning Insights
                    </h2>
                    <p className="text-sm font-bold text-aegean-navy-muted">
                      Αναλυτικά Τάξης • Live game accuracy, Odyssey islands, and Aesop fables across your class.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <MythBadge tone={analytics?.source === 'cloud' ? 'olive' : 'cobalt'}>
                      {analytics?.source === 'cloud'
                        ? 'EU Cloud Live'
                        : 'Interactive Demo + Live Local Progress'}
                    </MythBadge>
                    <MythButton
                      variant="white"
                      size="sm"
                      disabled={loadingAnalytics}
                      icon={
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${loadingAnalytics ? 'animate-spin' : ''}`}
                        />
                      }
                      onClick={() => void loadAnalytics(true)}
                    >
                      Refresh
                    </MythButton>
                  </div>
                </div>

                {/* 4 KPI Stat Cards */}
                <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                  <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Avg Game Accuracy
                    </p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-black text-aegean-cobalt">
                      {analytics ? `${analytics.avgAccuracyPct}%` : '—'}
                    </p>
                  </div>

                  <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Odyssey Levels Done
                    </p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-black text-olive-green">
                      {analytics ? analytics.totalLevelsCompleted : '—'}
                    </p>
                  </div>

                  <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Greek Mini-Games Played
                    </p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-black text-aegean-navy">
                      {analytics ? analytics.totalGamesPlayed : '—'}
                    </p>
                  </div>

                  <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Aesop Fables Finished
                    </p>
                    <p className="mt-1.5 text-2xl sm:text-3xl font-black text-terracotta-deep">
                      {analytics ? analytics.totalStoriesCompleted : '—'}
                    </p>
                  </div>
                </div>
              </MythCard>

              {/* Student Roster with Laurel & Insights Actions */}
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy">
                      Students &amp; Progress ({classroom.students.length})
                    </h2>
                    <p className="text-sm font-bold text-aegean-navy-muted">
                      Μαθητές Τάξης • Award positive Laurel Points or open individual learning insights.
                    </p>
                  </div>
                  <MythButton
                    variant="cobalt"
                    size="portal"
                    icon={<MessageSquarePlus className="h-4 w-4" />}
                    onClick={() => setShowStoryModal(true)}
                  >
                    Post Update to Class Story
                  </MythButton>
                </div>

                {classroom.students.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-6 text-center">
                    <p className="text-base font-black text-aegean-navy">
                      No students linked yet
                    </p>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Share your class code{' '}
                      <strong className="text-aegean-navy">{classroom.classCode}</strong> with
                      families so student progress appears here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {classroom.students.map((student) => {
                      const summary = analyticsByStudentId.get(student.id);
                      return (
                        <div
                          key={student.id}
                          className="flex flex-col justify-between gap-3.5 rounded-[20px] border-2 border-aegean-border bg-aegean-mist/45 p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <MythAvatar
                                name={student.displayName}
                                wearable={student.wearable}
                                companion={student.companion}
                                size="md"
                                preferCompanionArt={student.displayName !== 'Elena'}
                              />
                              <div>
                                <p className="text-[17px] font-black text-aegean-navy">
                                  {student.displayName}
                                </p>
                                <p className="text-xs font-bold text-aegean-navy-muted">
                                  {student.statusLabel}
                                </p>
                                <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                                  {getCompanionLabelEl(student.companion)} •{' '}
                                  {getCompanionLabel(student.companion)}
                                </p>
                              </div>
                            </div>

                            <MythBadge tone="olive" className="shrink-0 tabular-nums">
                              <Award className="h-3.5 w-3.5" />
                              {student.laurelPoints}
                            </MythBadge>
                          </div>

                          <div className="rounded-xl border border-aegean-border bg-cycladic-white px-3 py-2 text-xs font-extrabold text-aegean-navy tabular-nums">
                            {summary ? (
                              <>
                                {summary.levelsCompleted} Levels • {summary.avgAccuracyPct}% Acc •{' '}
                                {summary.storiesCompleted} Stories •{' '}
                                {summary.souvenirLabels.length} Trophies
                              </>
                            ) : (
                              'Loading student insights...'
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <MythButton
                              variant="gold"
                              size="sm"
                              icon={<Award className="h-4 w-4" />}
                              onClick={() => {
                                setAwardStudent(student);
                                setSelectedSkill('Perseverance');
                                setAwardNote('');
                              }}
                            >
                              Award Laurel (+1 ★)
                            </MythButton>
                            <MythButton
                              variant="white"
                              size="sm"
                              icon={<BarChart3 className="h-4 w-4" />}
                              onClick={() => setInsightsStudentId(student.id)}
                            >
                              Insights
                            </MythButton>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </MythCard>
            </div>
          ) : null}

          {/* CLASS STORY TAB */}
          {activeTab === 'story' ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <MythCard interactive={false} className="p-5 sm:p-6">
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Post Update to Class Story
                  </h2>
                  <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                    Share positive classroom milestones with all {classroom.connectedFamilies} connected families.
                  </p>
                  <form onSubmit={handlePostStorySubmit} className="mt-4 flex flex-col gap-3">
                    <label
                      htmlFor="teacher-story-textarea"
                      className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Class Announcement
                    </label>
                    <textarea
                      id="teacher-story-textarea"
                      rows={4}
                      value={storyDraft}
                      onChange={(e) => setStoryDraft(e.target.value)}
                      placeholder="e.g. Year 2 explorers unlocked Isle of Fractions today! Ask your child about halves & quarters."
                      className="w-full rounded-2xl border-2 border-aegean-border bg-cycladic-white p-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                    <MythButton
                      type="submit"
                      variant="cobalt"
                      size="portal"
                      icon={<Send className="h-4 w-4" />}
                    >
                      Post to Class Story
                    </MythButton>
                  </form>
                </MythCard>
              </div>

              <div className="flex flex-col gap-3.5 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Recent Class Story ({classStoryPosts.length})
                  </h2>
                  <MythBadge tone="olive" className="tabular-nums">
                    {laurelEvents.length} Laurel Events
                  </MythBadge>
                </div>

                {classStoryPosts.map((post) => (
                  <MythCard interactive={false} key={post.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-black text-aegean-navy">
                        {post.authorName} • {post.schoolName}
                      </span>
                      <div className="flex items-center gap-2">
                        {post.childName ? <MythBadge tone="gold">{post.childName}</MythBadge> : null}
                        <span className="text-xs font-bold text-aegean-navy-muted">
                          {post.createdAtLabel}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 rounded-2xl border border-olympus-gold-border/40 bg-olympus-cream p-3.5 text-[15px] font-bold text-aegean-navy">
                      {post.message}
                    </p>
                  </MythCard>
                ))}
              </div>
            </section>
          ) : null}

          {/* PARENT CODES TAB */}
          {activeTab === 'codes' ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
                <h2 className="text-[20px] font-black text-aegean-navy">
                  Invite Families with Class Code
                </h2>
                <p className="text-sm font-bold text-aegean-navy-muted">
                  Parents enter this code in Parent Hub → School Sync to follow your Term release schedule and receive Laurel Point stories.
                </p>

                <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-6 text-center">
                  <span className="text-xs font-black uppercase tracking-widest text-aegean-navy-muted">
                    {classroom.schoolName} • {classroom.className}
                  </span>
                  <div className="text-3xl sm:text-4xl font-black tracking-[0.14em] text-aegean-navy tabular-nums">
                    {classroom.classCode}
                  </div>
                  <MythButton
                    variant="cobalt"
                    size="portal"
                    icon={copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    onClick={() => void handleCopyClassCode()}
                  >
                    {copiedCode ? `Copied ${classroom.classCode}!` : `Copy ${classroom.classCode}`}
                  </MythButton>
                </div>

                <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-4 text-sm font-bold text-aegean-navy">
                  <p className="font-black">3-Step Parent Instructions:</p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-aegean-navy-muted">
                    <li>Open Mythiko Chorio and tap Parent Corner.</li>
                    <li>Select School Sync (or Add Child).</li>
                    <li>Enter code <strong className="text-aegean-navy">{classroom.classCode}</strong>.</li>
                  </ol>
                </div>
              </MythCard>

              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Connected Families
                  </h2>
                  <MythBadge tone="olive" className="tabular-nums">
                    {classroom.connectedFamilies}/{classroom.totalStudents} Connected
                  </MythBadge>
                </div>

                <div className="flex flex-col gap-3">
                  {children.map((child) => {
                    const isLinked = child.classroomId === classroom.id;
                    return (
                      <div
                        key={child.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/50 p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <MythAvatar
                            name={child.displayName}
                            wearable={child.wearable}
                            companion={child.companion}
                            size="sm"
                          />
                          <div>
                            <p className="text-[15px] font-black text-aegean-navy">
                              {child.displayName} (Age {child.age})
                            </p>
                            <p className="text-xs font-bold text-aegean-navy-muted">
                              {getWearableLabel(child.wearable)} • {getCompanionLabel(child.companion)}
                            </p>
                          </div>
                        </div>
                        {isLinked ? (
                          <MythBadge tone="olive">Linked ({classroom.classCode})</MythBadge>
                        ) : (
                          <MythBadge tone="locked">Family Self-Paced</MythBadge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </MythCard>

              <CloudAccountGdprPanel role="teacher" />
            </section>
          ) : null}

          {/* CURRICULUM TAB */}
          {activeTab === 'curriculum' ? (
            <section className="flex flex-col gap-5">
              <MythCard interactive={false} className="p-5 sm:p-6">
                <h2 className="text-[20px] font-black text-aegean-navy">
                  Odyssey Curriculum Map ({CURRICULUM_LEVELS.length} Islands)
                </h2>
                <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                  Full Term 1–3 progression, bilingual Greek vocabulary previews, Village Gift milestones, and live release status.
                </p>
              </MythCard>

              {/* Clickable Greek Vocabulary Previews by Term (Flat Static Panel) */}
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div>
                  <h3 className="text-lg font-black text-aegean-navy">
                    Greek Vocabulary Taught by Term (Tap to Hear)
                  </h3>
                  <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                    Preview the native Greek audio words introduced to students during each term.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {TERM_VOCABULARY.map((group) => (
                    <div
                      key={group.term}
                      className="flex flex-col gap-2.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-4"
                    >
                      <div>
                        <p className="text-sm font-black text-aegean-navy">{group.title}</p>
                        <p className="text-xs font-extrabold text-aegean-cobalt">{group.titleEl}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {group.wordIds.map((wordId) => (
                          <GreekWordChip key={wordId} audioId={wordId} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </MythCard>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {CURRICULUM_LEVELS.map((level) => {
                  const rel = classroom.releases[level.id];
                  const status = rel?.status ?? 'locked';
                  return (
                    <MythCard interactive={false} key={level.id} className="flex flex-col justify-between gap-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-xs font-black uppercase tracking-wider text-aegean-cobalt">
                            Term {level.termNumber} • Level {level.levelIndex}
                          </span>
                          <h3 className="mt-0.5 text-lg font-black text-aegean-navy">
                            {level.title}{' '}
                            <span className="text-sm font-extrabold text-aegean-cobalt">
                              • {level.titleEl}
                            </span>
                          </h3>
                          <p className="text-sm font-bold text-aegean-navy-muted">
                            {level.skillTopic} • {level.skillTopicEl} • {level.islandName}
                          </p>
                        </div>

                        {status === 'unlocked' ? (
                          <MythBadge tone="olive">Unlocked</MythBadge>
                        ) : status === 'scheduled' ? (
                          <MythBadge tone="gold">
                            Scheduled: {formatScheduledBadgeDate(rel?.releaseAt ?? null)}
                          </MythBadge>
                        ) : (
                          <MythBadge tone="locked">Term {level.termNumber}</MythBadge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-3.5 py-2.5 text-xs font-extrabold">
                        <span className="text-aegean-navy-muted tabular-nums">
                          Completed: {rel?.completedCount ?? 0}/{classroom.totalStudents} students
                        </span>
                        {level.rewardGiftLabel ? (
                          <span className="text-aegean-cobalt">
                            Gift: {level.rewardGiftLabel}
                            {level.rewardGiftLabelEl ? ` (${level.rewardGiftLabelEl})` : ''}
                          </span>
                        ) : null}
                      </div>
                    </MythCard>
                  );
                })}
              </div>
            </section>
          ) : null}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< md, pinned at bottom) */}
      <nav
        aria-label="Teacher Portal mobile navigation"
        className="shrink-0 z-30 flex items-center justify-around gap-1.5 border-t-2 border-[#2A4E7E] bg-aegean-navy px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`myth-tactile relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1 text-[11px] font-black ${
                isActive ? 'myth-btn-gold' : 'myth-btn-navy'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Award Laurel Points Modal */}
      <MythModal
        open={Boolean(awardStudent)}
        onClose={() => setAwardStudent(null)}
        ariaLabelledBy="award-laurel-title"
        maxWidthClass="max-w-md"
      >
        {awardStudent ? (
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MythAvatar
                  name={awardStudent.displayName}
                  wearable={awardStudent.wearable}
                  companion={awardStudent.companion}
                  size="sm"
                  preferCompanionArt={awardStudent.displayName !== 'Elena'}
                />
                <div>
                  <h2 id="award-laurel-title" className="text-lg font-black text-aegean-navy">
                    Award Laurel Point to {awardStudent.displayName}
                  </h2>
                  <p className="text-xs font-bold text-aegean-navy-muted tabular-nums">
                    Current total: {awardStudent.laurelPoints} Laurel Points
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAwardStudent(null)}
                aria-label="Close award modal"
                className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAwardSubmit} className="mt-4 flex flex-col gap-4">
              <div>
                <span className="mb-2 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                  Choose Positive Skill
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {LAUREL_SKILLS.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => setSelectedSkill(skill.id)}
                      className={`myth-tactile flex flex-col items-start rounded-[14px] p-3 text-left ${
                        selectedSkill === skill.id ? 'myth-btn-gold' : 'myth-btn-white'
                      }`}
                    >
                      <span className="text-sm font-black">{skill.id}</span>
                      <span className="mt-0.5 text-[11px] font-bold opacity-90">
                        {skill.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="laurel-note-input"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  Short Note for Parent Hub (Optional)
                </label>
                <input
                  id="laurel-note-input"
                  type="text"
                  value={awardNote}
                  onChange={(e) => setAwardNote(e.target.value)}
                  placeholder={`e.g. Wonderful ${selectedSkill.toLowerCase()} today!`}
                  className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2.5">
                <MythButton variant="white" size="portal" onClick={() => setAwardStudent(null)}>
                  Cancel
                </MythButton>
                <MythButton
                  type="submit"
                  variant="olive"
                  size="portal"
                  icon={<Award className="h-4 w-4" />}
                >
                  Award +1 Laurel Point
                </MythButton>
              </div>
            </form>
          </div>
        ) : null}
      </MythModal>

      {/* Quick Class Story Composer Modal */}
      <MythModal
        open={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        ariaLabelledBy="post-story-modal-title"
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="post-story-modal-title" className="text-xl font-black text-aegean-navy">
            Post Update to Class Story
          </h2>
          <button
            type="button"
            onClick={() => setShowStoryModal(false)}
            aria-label="Close story composer"
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handlePostStorySubmit} className="mt-4 flex flex-col gap-4">
          <div>
            <label
              htmlFor="modal-story-textarea"
              className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Message to {classroom.connectedFamilies} Connected Families
            </label>
            <textarea
              id="modal-story-textarea"
              rows={4}
              required
              value={storyDraft}
              onChange={(e) => setStoryDraft(e.target.value)}
              placeholder="Share an update about today's Odyssey adventures or upcoming Term 2 releases..."
              className="w-full rounded-2xl border-2 border-aegean-border bg-cycladic-white p-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5">
            <MythButton variant="white" size="portal" onClick={() => setShowStoryModal(false)}>
              Cancel
            </MythButton>
            <MythButton
              type="submit"
              variant="cobalt"
              size="portal"
              icon={<Send className="h-4 w-4" />}
            >
              Share with Families
            </MythButton>
          </div>
        </form>
      </MythModal>

      {/* Re-lock Level Confirmation Modal */}
      <MythModal
        open={Boolean(relockTargetLevel)}
        onClose={() => setConfirmRelockLevelId(null)}
        ariaLabelledBy="relock-level-modal-title"
        maxWidthClass="max-w-md"
      >
        {relockTargetLevel ? (
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-cream text-olympus-gold-dark">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="relock-level-modal-title" className="text-lg font-black text-aegean-navy">
                    Re-lock Level {relockTargetLevel.levelIndex}?
                  </h2>
                  <p className="text-xs font-bold text-aegean-cobalt">
                    {relockTargetLevel.title} • {relockTargetLevel.titleEl}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmRelockLevelId(null)}
                aria-label="Close re-lock confirmation"
                className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm font-bold leading-relaxed text-aegean-navy-muted">
              <strong className="text-aegean-navy tabular-nums">
                {classroom.releases[relockTargetLevel.id]?.completedCount ?? 0} students
              </strong>{' '}
              have already completed this island. Re-locking hides it from the active map without erasing any earned stars.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <MythButton variant="white" size="portal" onClick={() => setConfirmRelockLevelId(null)}>
                Keep Open
              </MythButton>
              <MythButton
                variant="danger"
                size="portal"
                icon={<Lock className="h-4 w-4" />}
                onClick={handleConfirmRelock}
              >
                Re-lock Level
              </MythButton>
            </div>
          </div>
        ) : null}
      </MythModal>
      <OnboardingWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        initialRole="teacher"
      />

      {/* Student Insights Modal */}
      <MythModal
        open={Boolean(insightsStudent)}
        onClose={() => setInsightsStudentId(null)}
        ariaLabelledBy="student-insights-title"
        maxWidthClass="max-w-lg"
      >
        {insightsStudent ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <MythAvatar
                  name={insightsStudent.displayName}
                  wearable={insightsStudent.wearable}
                  companion={insightsStudent.companion}
                  size="md"
                  preferCompanionArt={insightsStudent.displayName !== 'Elena'}
                />
                <div>
                  <h2 id="student-insights-title" className="text-xl font-black text-aegean-navy">
                    {insightsStudent.displayName} • Learning Insights
                  </h2>
                  <p className="text-xs font-bold text-aegean-navy-muted">
                    {insightsStudent.statusLabel} • {getCompanionLabelEl(insightsStudent.companion)}{' '}
                    • {getWearableLabel(insightsStudent.wearable)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInsightsStudentId(null)}
                aria-label="Close student insights"
                className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {insightsSummary ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="myth-panel-static rounded-2xl p-3.5 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Levels Completed
                    </p>
                    <p className="mt-1 text-2xl font-black text-olive-green">
                      {insightsSummary.levelsCompleted}
                    </p>
                  </div>
                  <div className="myth-panel-static rounded-2xl p-3.5 tabular-nums">
                    <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Star Balance
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-2xl font-black text-aegean-navy">
                      <Star className="h-5 w-5 fill-olympus-gold text-olympus-gold-dark" />
                      {insightsSummary.totalStars} ★
                    </p>
                  </div>
                </div>

                {/* Mini-Games & Visual Accuracy Bar */}
                <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-black text-aegean-navy tabular-nums">
                    <span>Mini-Games Played: {insightsSummary.gamesPlayed}</span>
                    <span className="text-aegean-cobalt">
                      Best Score: {insightsSummary.bestScore}%
                    </span>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-aegean-navy-muted tabular-nums">
                      <span>Average Accuracy</span>
                      <span className="text-aegean-navy">{insightsSummary.avgAccuracyPct}%</span>
                    </div>
                    <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-aegean-border bg-cycladic-white">
                      <div
                        className="h-full rounded-full bg-olive-green transition-all"
                        style={{
                          width: `${Math.max(0, Math.min(100, insightsSummary.avgAccuracyPct))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-xs font-bold text-aegean-navy-muted">
                    Favorite Greek Mini-Game:{' '}
                    <span className="font-black text-aegean-navy">
                      {insightsSummary.favoriteGame}
                    </span>
                  </div>
                </div>

                {/* Aesop Fables & Last Active */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-aegean-border bg-cycladic-white px-4 py-3 text-sm font-bold text-aegean-navy tabular-nums">
                  <span>
                    Aesop&apos;s Fables Completed:{' '}
                    <strong className="font-black text-aegean-cobalt">
                      {insightsSummary.storiesCompleted}
                    </strong>
                  </span>
                  <span className="text-xs font-extrabold text-aegean-navy-muted">
                    Last Active: {insightsSummary.lastActiveLabel}
                  </span>
                </div>

                {/* Village Souvenirs */}
                <div className="space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                    Earned Village Souvenirs ({insightsSummary.souvenirLabels.length})
                  </p>
                  {insightsSummary.souvenirLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {insightsSummary.souvenirLabels.map((label) => (
                        <MythBadge key={label} tone="gold">
                          <Trophy className="h-3.5 w-3.5" />
                          {label}
                        </MythBadge>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/40 px-4 py-3 text-xs font-bold text-aegean-navy-muted">
                      No Village Souvenirs earned yet — encourage {insightsStudent.displayName} to
                      explore the Odyssey Islands!
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm font-bold text-aegean-navy-muted">
                Loading analytics for {insightsStudent.displayName}...
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 pt-1">
              <MythButton variant="white" size="portal" onClick={() => setInsightsStudentId(null)}>
                Close
              </MythButton>
              <MythButton
                variant="gold"
                size="portal"
                icon={<Award className="h-4 w-4" />}
                onClick={() => {
                  const target = insightsStudent;
                  setInsightsStudentId(null);
                  setAwardStudent(target);
                  setSelectedSkill('Perseverance');
                  setAwardNote('');
                }}
              >
                Award Laurel Points (+1 ★)
              </MythButton>
            </div>
          </div>
        ) : null}
      </MythModal>
    </div>
  );
}

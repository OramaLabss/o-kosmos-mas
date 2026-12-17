import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  GraduationCap,
  ImagePlus,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  MessageSquarePlus,
  Pencil,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CloudAccountGdprPanel } from '../../components/ui/CloudAccountGdprPanel';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { PrintableInviteSheetModal } from '../../components/ui/PrintableInviteSheetModal';
import {
  SchoolBrandPill,
  SchoolCoBrandBanner,
  SchoolLogoAvatar,
} from '../../components/ui/SchoolBrandBadge';
import { HomeworkMatrixPanel } from '../../components/ui/HomeworkMatrixPanel';
import { WordMasteryPanel } from '../../components/ui/WordMasteryPanel';
import {
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
  MythModal,
  getCompanionLabel,
  getCompanionLabelEl,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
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
import {
  buildTermProgressCsv,
  downloadTermProgressCsv,
  openPrintableTermReport,
} from '../../core/termReportExport';
import { buildWordMasterySummary } from '../../core/wordMasteryInsights';
import type { ChildLevelProgressRecord } from '../../core/homeworkMatrix';
import type {
  ClassroomStudentSummary,
  CurriculumLevel,
  HomeworkCategory,
  LaurelSkill,
  SchoolStaffMember,
  WeeklyQuestType,
} from '../../core/types';
import {
  fetchSchoolStaff,
  updateSchoolMemberStatus,
} from '../../services/accountServices';
import {
  fetchChildLearningEvents,
  type ChildLearningEventRecord,
} from '../../services/analyticsTracker';
import { playTactileSfx } from '../../services/mythAudio';
import {
  fetchClassroomAnalytics,
  fetchClassroomHomeworkProgress,
  type ClassroomAnalyticsBundle,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

type TeacherTab = 'releases' | 'class' | 'quests' | 'story' | 'codes' | 'staff' | 'curriculum';
type TermFilter = 1 | 2 | 3 | 'all';

const VALID_TABS: TeacherTab[] = [
  'releases',
  'class',
  'quests',
  'story',
  'codes',
  'staff',
  'curriculum',
];

const MINI_GAME_QUEST_OPTIONS: {
  id: string;
  titleEl: string;
  titleEn: string;
}[] = [
  { id: 'listen_match', titleEl: 'Ακούω & Βρίσκω', titleEn: 'Listen & Match' },
  { id: 'letter_builder', titleEl: 'Φτιάξε τη Λέξη', titleEn: 'Letter Builder' },
  { id: 'agora_memory', titleEl: 'Μνήμη της Αγοράς', titleEn: 'Agora Memory' },
];

const RELEASE_CATEGORIES: {
  id: HomeworkCategory;
  labelEl: string;
  labelEn: string;
  count: number;
}[] = [
  { id: 'alphabet', labelEl: 'Αλφάβητο', labelEn: 'Alphabet', count: ALPHABET_LEVELS.length },
  { id: 'odyssey', labelEl: 'Οδύσσεια', labelEn: 'Odyssey', count: CURRICULUM_LEVELS.length },
  { id: 'words', labelEl: 'Λέξεις', labelEn: 'Words', count: WORDS_LEVELS.length },
  { id: 'spelling', labelEl: 'Ορθογραφία', labelEn: 'Spelling', count: SPELLING_LEVELS.length },
  {
    id: 'middle_school',
    labelEl: 'Δ–ΣΤ Δημοτικού',
    labelEn: 'Middle School Y3–6',
    count: MIDDLE_SCHOOL_LEVELS.length,
  },
  { id: 'gcse', labelEl: 'GCSE', labelEn: 'Edexcel Greek', count: GCSE_LEVELS.length },
];

function getIsoDateOffset(daysFromToday = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function toDateInputValue(iso: string | null | undefined, fallbackOffsetDays?: number): string {
  if (iso) {
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${d.getFullYear()}-${mm}-${dd}`;
    }
  }
  return fallbackOffsetDays !== undefined ? getIsoDateOffset(fallbackOffsetDays) : '';
}

function dateInputToReleaseIso(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date().toISOString();
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

function dateInputToDueIso(dateStr: string): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 0).toISOString();
}

function getLevelShortBadge(level: CurriculumLevel): string {
  if (level.category === 'alphabet') {
    return level.skillTopicEl.split('•')[1]?.trim() ?? String(level.levelIndex - 100);
  }
  if (level.category === 'words') {
    return `W${level.levelIndex - 200}`;
  }
  if (level.category === 'spelling') {
    return `S${level.levelIndex - 300}`;
  }
  if (level.category === 'middle_school') {
    return `M${level.levelIndex - 400}`;
  }
  if (level.category === 'gcse') {
    return `G${level.levelIndex - 500}`;
  }
  return String(level.levelIndex);
}
const ALLOWED_SCHOOL_LOGO_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SCHOOL_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

function validateSchoolLogoFile(file: File): string | null {
  if (!ALLOWED_SCHOOL_LOGO_TYPES.has(file.type)) {
    return 'Please choose a PNG, JPG, or WebP image.';
  }
  if (file.size > MAX_SCHOOL_LOGO_BYTES) {
    return 'School logo must be 2 MB or smaller.';
  }
  return null;
}

const COUNTRY_OPTIONS: { code: string; label: string }[] = [
  { code: 'GB', label: 'GB — United Kingdom' },
  { code: 'GR', label: 'GR — Greece (Ελλάδα)' },
  { code: 'CY', label: 'CY — Cyprus (Κύπρος)' },
  { code: 'DE', label: 'DE — Germany' },
  { code: 'US', label: 'US — United States' },
  { code: 'AU', label: 'AU — Australia' },
  { code: 'FR', label: 'FR — France' },
  { code: 'Other', label: 'Other' },
];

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

function formatScheduledBadgeDate(iso: string | null | undefined): string {
  if (!iso) return 'Upcoming';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Upcoming';
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

function formatExpiryLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function TeacherPortalScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const school = usePlatformStore((s) => s.school);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const pendingSchoolRequest = usePlatformStore((s) => s.pendingSchoolRequest);
  const classrooms = usePlatformStore((s) => s.classrooms);
  const classroom = usePlatformStore((s) => s.classroom);
  const parentInvites = usePlatformStore((s) => s.parentInvites);
  const authUser = usePlatformStore((s) => s.authUser);
  const accountDisplayName = usePlatformStore((s) => s.accountDisplayName);
  const cloudSyncing = usePlatformStore((s) => s.cloudSyncing);
  const children = usePlatformStore((s) => s.children);
  const classStoryPosts = usePlatformStore((s) => s.classStoryPosts);
  const laurelEvents = usePlatformStore((s) => s.laurelEvents);
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const cloudFables = usePlatformStore((s) => s.cloudFables);

  const updateSchoolBranding = usePlatformStore((s) => s.updateSchoolBranding);
  const joinSchoolByCode = usePlatformStore((s) => s.joinSchoolByCode);
  const requestSchoolOnboarding = usePlatformStore((s) => s.requestSchoolOnboarding);
  const resolveSchoolAccess = usePlatformStore((s) => s.resolveSchoolAccess);
  const createTeacherClassroom = usePlatformStore((s) => s.createTeacherClassroom);
  const selectClassroom = usePlatformStore((s) => s.selectClassroom);
  const createParentInvite = usePlatformStore((s) => s.createParentInvite);
  const createWeeklyQuest = usePlatformStore((s) => s.createWeeklyQuest);
  const deleteWeeklyQuest = usePlatformStore((s) => s.deleteWeeklyQuest);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);
  const scheduleLevelRelease = usePlatformStore((s) => s.scheduleLevelRelease);
  const scheduleBatchLevelRelease = usePlatformStore((s) => s.scheduleBatchLevelRelease);
  const unlockLevel = usePlatformStore((s) => s.unlockLevel);
  const removeLevelRelease = usePlatformStore((s) => s.removeLevelRelease);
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

  // State A: School onboarding request & join form state
  const [schoolNameInput, setSchoolNameInput] = useState('');
  const [countryCodeInput, setCountryCodeInput] = useState('GB');
  const [requestedDomainInput, setRequestedDomainInput] = useState('');
  const [estimatedTeachersInput, setEstimatedTeachersInput] = useState('3');
  const [estimatedStudentsInput, setEstimatedStudentsInput] = useState('45');
  const [requestNotesInput, setRequestNotesInput] = useState('');
  const [creatingSchool, setCreatingSchool] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);

  const [joinSchoolCodeInput, setJoinSchoolCodeInput] = useState('');
  const [joiningSchool, setJoiningSchool] = useState(false);

  // School Branding Modal state (school_admin only)
  const [showSchoolBrandingModal, setShowSchoolBrandingModal] = useState(false);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editLogoPreview, setEditLogoPreview] = useState<string | null>(null);
  const [editClearLogo, setEditClearLogo] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const editLogoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editLogoFile) {
      setEditLogoPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(editLogoFile);
    setEditLogoPreview(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [editLogoFile]);

  // State B & New Class modal: Classroom creation state
  const [classNameInput, setClassNameInput] = useState('');
  const [teacherDisplayInput, setTeacherDisplayInput] = useState(accountDisplayName || '');
  const [teacherDisplayTouched, setTeacherDisplayTouched] = useState(false);
  const [creatingClass, setCreatingClass] = useState(false);
  const [showNewClassModal, setShowNewClassModal] = useState(false);

  useEffect(() => {
    if (!teacherDisplayTouched && accountDisplayName) {
      setTeacherDisplayInput(accountDisplayName);
    }
  }, [accountDisplayName, teacherDisplayTouched]);

  // State C: Active workspace UI state
  const [selectedCategory, setSelectedCategory] = useState<HomeworkCategory>('alphabet');
  const [selectedTerm, setSelectedTerm] = useState<TermFilter>(classroom?.activeTerm ?? 1);
  const [pairLetterA, setPairLetterA] = useState<string>(ALPHABET_LEVELS[0].id);
  const [pairLetterB, setPairLetterB] = useState<string>(ALPHABET_LEVELS[1].id);
  const [pairReleaseDate, setPairReleaseDate] = useState<string>(() => getIsoDateOffset(0));
  const [pairDueDate, setPairDueDate] = useState<string>(() => getIsoDateOffset(7));
  const [draftDates, setDraftDates] = useState<
    Record<string, { releaseDate?: string; dueDate?: string }>
  >({});
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [copiedSchoolCode, setCopiedSchoolCode] = useState(false);
  const [copiedPersonalInviteId, setCopiedPersonalInviteId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Tracked Parent Invite form state
  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [inviteChildHintInput, setInviteChildHintInput] = useState('');
  const [creatingInvite, setCreatingInvite] = useState(false);

  // Live Classroom Analytics state
  const [analytics, setAnalytics] = useState<ClassroomAnalyticsBundle | null>(null);
  const [homeworkProgress, setHomeworkProgress] = useState<ChildLevelProgressRecord[]>([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [insightsStudentId, setInsightsStudentId] = useState<string | null>(null);

  // Confirm re-locking an already-completed level
  const [confirmRelockLevelId, setConfirmRelockLevelId] = useState<string | null>(null);

  // Award Laurel Points modal state
  const [awardStudent, setAwardStudent] = useState<ClassroomStudentSummary | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<LaurelSkill>('Perseverance');
  const [awardNote, setAwardNote] = useState('');

  // Class Story composer modal state
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyDraft, setStoryDraft] = useState('');

  // Printable QR Flyer modal target
  const [qrFlyerTarget, setQrFlyerTarget] = useState<{
    inviteCode: string;
    inviteUrl: string;
    childHintName?: string | null;
  } | null>(null);

  // Weekly Quests form state
  const [questType, setQuestType] = useState<WeeklyQuestType>('story');
  const [questTargetId, setQuestTargetId] = useState<string>(
    () => cloudFables[0]?.id ?? 'tortoise-and-hare',
  );
  const [questNote, setQuestNote] = useState('');
  const [questEndsOn, setQuestEndsOn] = useState(() => getIsoDateOffset(6));
  const [savingQuest, setSavingQuest] = useState(false);
  const [deletingQuestId, setDeletingQuestId] = useState<string | null>(null);

  // School Staff management state
  const [staffMembers, setStaffMembers] = useState<SchoolStaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [updatingStaffUserId, setUpdatingStaffUserId] = useState<string | null>(null);

  useEffect(() => {
    if (classroom) {
      setSelectedTerm(classroom.activeTerm);
      setInsightsStudentId(null);
      setConfirmRelockLevelId(null);
      setAwardStudent(null);
    }
  }, [classroom?.id, classroom?.activeTerm]);

  const activeClassroomId = classroom?.id ?? null;
  const activeStudents = useMemo(() => classroom?.students ?? [], [classroom]);
  const activeSchoolId = school?.id ?? null;

  const loadStaff = useCallback(
    async (showFeedback = false) => {
      if (!activeSchoolId) return;
      setLoadingStaff(true);
      setStaffError(null);
      try {
        const res = await fetchSchoolStaff(activeSchoolId);
        if (!res.ok) {
          setStaffError(res.error ?? 'Could not load school staff.');
          return;
        }
        setStaffMembers(res.staff);
        if (showFeedback) {
          showToast({
            message: 'School staff refreshed',
            subMessage: `${res.staff.length} ${res.staff.length === 1 ? 'member' : 'members'} loaded.`,
            tone: 'olive',
          });
        }
      } finally {
        setLoadingStaff(false);
      }
    },
    [activeSchoolId],
  );

  useEffect(() => {
    if (activeTab === 'staff' && activeSchoolId) {
      void loadStaff(false);
    }
  }, [activeTab, activeSchoolId, loadStaff]);

  const questTargetOptions = useMemo(() => {
    if (questType === 'story') {
      return cloudFables.map((f) => ({
        id: f.id,
        titleEl: f.titleEl,
        titleEn: f.title,
        label: `${f.title} • ${f.titleEl}`,
      }));
    }
    if (questType === 'mini_game') {
      return MINI_GAME_QUEST_OPTIONS.map((g) => ({
        id: g.id,
        titleEl: g.titleEl,
        titleEn: g.titleEn,
        label: `${g.titleEn} • ${g.titleEl}`,
      }));
    }
    return CURRICULUM_LEVELS.map((lvl) => ({
      id: lvl.id,
      titleEl: lvl.titleEl,
      titleEn: lvl.title,
      label: `Level ${lvl.levelIndex}: ${lvl.title} • ${lvl.titleEl}`,
    }));
  }, [questType, cloudFables]);

  useEffect(() => {
    if (
      questTargetOptions.length > 0 &&
      !questTargetOptions.some((opt) => opt.id === questTargetId)
    ) {
      setQuestTargetId(questTargetOptions[0].id);
    }
  }, [questTargetOptions, questTargetId]);

  const [learningEvents, setLearningEvents] = useState<ChildLearningEventRecord[]>([]);
  const [loadingWordMastery, setLoadingWordMastery] = useState(false);
  const [wordMasteryFilterId, setWordMasteryFilterId] = useState<string>('all');

  const activeStudentIdsKey = useMemo(
    () => activeStudents.map((s) => s.id).join(','),
    [activeStudents],
  );

  useEffect(() => {
    if (
      wordMasteryFilterId !== 'all' &&
      !activeStudents.some((s) => s.id === wordMasteryFilterId)
    ) {
      setWordMasteryFilterId('all');
    }
  }, [activeStudents, wordMasteryFilterId]);

  useEffect(() => {
    const ids = activeStudentIdsKey ? activeStudentIdsKey.split(',') : [];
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
  }, [activeStudentIdsKey]);

  const wordMasteryStudent = useMemo(
    () =>
      wordMasteryFilterId === 'all'
        ? null
        : (activeStudents.find((s) => s.id === wordMasteryFilterId) ?? null),
    [activeStudents, wordMasteryFilterId],
  );

  const teacherWordMasterySummary = useMemo(
    () =>
      buildWordMasterySummary(
        learningEvents,
        wordMasteryStudent ? wordMasteryStudent.id : undefined,
      ),
    [learningEvents, wordMasteryStudent],
  );

  const loadAnalytics = useCallback(
    async (showFeedback = false) => {
      if (!activeClassroomId) return;
      setLoadingAnalytics(true);
      setLoadingWordMastery(true);
      try {
        const studentIds = activeStudents.map((s) => s.id);
        const [bundle, events, hwProgress] = await Promise.all([
          fetchClassroomAnalytics({
            classroomId: activeClassroomId,
            students: activeStudents,
            localChildren: children,
          }),
          studentIds.length > 0 ? fetchChildLearningEvents(studentIds) : Promise.resolve([]),
          fetchClassroomHomeworkProgress(activeClassroomId),
        ]);
        setAnalytics(bundle);
        setLearningEvents(events);
        setHomeworkProgress(hwProgress);
        if (showFeedback) {
          showToast({
            message: 'Classroom Insights Refreshed',
            subMessage:
              bundle.source === 'cloud'
                ? 'Synced live with your classroom.'
                : 'Updated from local student progress.',
            tone: 'olive',
          });
        }
      } finally {
        setLoadingAnalytics(false);
        setLoadingWordMastery(false);
      }
    },
    [activeClassroomId, activeStudents, children],
  );

  useEffect(() => {
    if (!activeClassroomId) {
      setAnalytics(null);
      setHomeworkProgress([]);
      return;
    }
    let cancelled = false;
    setLoadingAnalytics(true);
    void Promise.all([
      fetchClassroomAnalytics({
        classroomId: activeClassroomId,
        students: activeStudents,
        localChildren: children,
      }),
      fetchClassroomHomeworkProgress(activeClassroomId),
    ])
      .then(([bundle, hwProgress]) => {
        if (!cancelled) {
          setAnalytics(bundle);
          setHomeworkProgress(hwProgress);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeClassroomId, activeStudents, children]);

  const effectiveHomeworkProgress = useMemo<ChildLevelProgressRecord[]>(() => {
    if (homeworkProgress.length > 0) return homeworkProgress;
    if (analytics?.source !== 'local') return [];
    const localRecords: ChildLevelProgressRecord[] = [];
    for (const student of activeStudents) {
      const childKey = student.linkedChildId ?? student.id;
      const localChild = children.find((c) => c.id === childKey);
      if (!localChild) continue;
      for (const levelId of localChild.completedLevelIds) {
        localRecords.push({
          childId: childKey,
          levelId,
          completed: true,
          starsEarned: localChild.levelStars[levelId] ?? 3,
          bestScore: null,
          completedAt: null,
        });
      }
    }
    return localRecords;
  }, [homeworkProgress, analytics?.source, activeStudents, children]);

  const analyticsByStudentId = useMemo(
    () => new Map((analytics?.students ?? []).map((s) => [s.studentId, s])),
    [analytics],
  );

  const insightsStudent = useMemo(
    () => activeStudents.find((s) => s.id === insightsStudentId) ?? null,
    [activeStudents, insightsStudentId],
  );
  const insightsSummary = insightsStudent
    ? (analyticsByStudentId.get(insightsStudent.id) ?? null)
    : null;

  const suggestedLetterPair = useMemo(() => {
    const releases = classroom?.releases ?? {};
    const unreleased = ALPHABET_LEVELS.filter((lvl) => {
      const rel = releases[lvl.id];
      return !rel || rel.status === 'locked';
    });
    const first = unreleased[0]?.id ?? ALPHABET_LEVELS[0].id;
    const second =
      unreleased[1]?.id ??
      ALPHABET_LEVELS.find((lvl) => lvl.id !== first)?.id ??
      ALPHABET_LEVELS[1].id;
    return [first, second] as const;
  }, [classroom?.releases]);

  useEffect(() => {
    setPairLetterA(suggestedLetterPair[0]);
    setPairLetterB(suggestedLetterPair[1]);
  }, [suggestedLetterPair]);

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

  const classInvites = useMemo(() => {
    if (!classroom) return [];
    return parentInvites.filter((inv) => inv.classroomId === classroom.id);
  }, [parentInvites, classroom]);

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

  const handleCopyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopySchoolJoinCode = async () => {
    if (!school) return;
    await handleCopyText(school.teacherJoinCode);
    setCopiedSchoolCode(true);
    showToast({
      message: `Copied ${school.teacherJoinCode}!`,
      subMessage: `Share this join code with colleagues at ${school.name}.`,
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedSchoolCode(false), 2200);
  };

  const openSchoolBrandingModal = () => {
    if (!school || school.role !== 'school_admin') return;
    setEditSchoolName(school.name);
    setEditLogoFile(null);
    setEditClearLogo(false);
    if (editLogoInputRef.current) {
      editLogoInputRef.current.value = '';
    }
    setShowSchoolBrandingModal(true);
  };

  const handleEditLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const validationError = validateSchoolLogoFile(file);
    if (validationError) {
      showToast({
        message: 'Invalid school logo',
        subMessage: validationError,
        tone: 'danger',
      });
      e.target.value = '';
      return;
    }
    setEditLogoFile(file);
    setEditClearLogo(false);
  };

  const handleRemoveEditLogo = () => {
    setEditLogoFile(null);
    setEditClearLogo(true);
    if (editLogoInputRef.current) {
      editLogoInputRef.current.value = '';
    }
  };

  const handleSaveSchoolBranding = async (e: FormEvent) => {
    e.preventDefault();
    if (!school) return;
    const trimmedName = editSchoolName.trim();
    if (!trimmedName) {
      showToast({
        message: 'School name required',
        subMessage: 'Please enter your Greek school or academy name.',
        tone: 'danger',
      });
      return;
    }
    setSavingBranding(true);
    try {
      const res = await updateSchoolBranding({
        schoolName: trimmedName,
        logoFile: editLogoFile,
        clearLogo: editClearLogo,
      });
      if (!res.ok) {
        showToast({
          message: 'Could not update school branding',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      showToast({
        message: 'School branding updated!',
        subMessage: `${res.school?.name ?? trimmedName} is now live across your classrooms & parent invites.`,
        tone: 'olive',
      });
      setEditLogoFile(null);
      setEditClearLogo(false);
      setShowSchoolBrandingModal(false);
    } finally {
      setSavingBranding(false);
    }
  };

  const handleRequestOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = schoolNameInput.trim();
    if (!trimmed) {
      showToast({
        message: 'School name required',
        subMessage: 'Please enter your Greek school or academy name.',
        tone: 'danger',
      });
      return;
    }
    const parsedTeachers = Number.parseInt(estimatedTeachersInput, 10);
    const parsedStudents = Number.parseInt(estimatedStudentsInput, 10);
    setCreatingSchool(true);
    try {
      const res = await requestSchoolOnboarding({
        schoolName: trimmed,
        countryCode: countryCodeInput,
        requestedDomain: requestedDomainInput.trim() || null,
        estimatedTeachers: Number.isNaN(parsedTeachers) ? null : parsedTeachers,
        estimatedStudents: Number.isNaN(parsedStudents) ? null : parsedStudents,
        notes: requestNotesInput.trim() || null,
      });
      if (!res.ok) {
        showToast({
          message: 'Could not submit request',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setSchoolNameInput('');
      setRequestedDomainInput('');
      setRequestNotesInput('');
      showToast({
        message: 'Onboarding request submitted!',
        subMessage: 'The Mythiko Chorio team will review and activate your school shortly.',
        tone: 'olive',
      });
    } finally {
      setCreatingSchool(false);
    }
  };

  const handleCheckAccessStatus = async () => {
    setCheckingAccess(true);
    try {
      const res = await resolveSchoolAccess();
      if (!res.ok) {
        showToast({
          message: 'Could not check access status',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      if (res.matched && res.school) {
        showToast({
          message: `Welcome to ${res.school.name}!`,
          subMessage: 'Your school access is active.',
          tone: 'olive',
        });
      } else {
        showToast({
          message: 'Still pending activation',
          subMessage: 'Your email/domain is not linked to an active school yet.',
          tone: 'cobalt',
        });
      }
    } finally {
      setCheckingAccess(false);
    }
  };

  const handleJoinSchoolSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = joinSchoolCodeInput.trim().toUpperCase();
    if (!code) {
      showToast({
        message: 'Teacher join code required',
        subMessage: 'Enter a school code such as SCH-XXXXX.',
        tone: 'danger',
      });
      return;
    }
    setJoiningSchool(true);
    try {
      const res = await joinSchoolByCode(code);
      if (!res.ok || !res.school) {
        showToast({
          message: 'Could not join school',
          subMessage: res.error ?? `No school found for code "${code}".`,
          tone: 'danger',
        });
        return;
      }
      setJoinSchoolCodeInput('');
      showToast({
        message: `Joined ${res.school.name}!`,
        subMessage: 'Now create or select a classroom to invite families.',
        tone: 'olive',
      });
    } finally {
      setJoiningSchool(false);
    }
  };

  const handleCreateClassroomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!school) return;
    const cleanClass = classNameInput.trim();
    if (!cleanClass) {
      showToast({
        message: 'Class name required',
        subMessage: 'Enter a class name such as "Year 2 – Olive Owls".',
        tone: 'danger',
      });
      return;
    }
    setCreatingClass(true);
    try {
      const res = await createTeacherClassroom({
        schoolName: school.name,
        className: cleanClass,
        teacherDisplayName: teacherDisplayInput.trim() || accountDisplayName || 'Teacher',
      });
      if (!res.ok) {
        showToast({
          message: 'Could not create classroom',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setClassNameInput('');
      setShowNewClassModal(false);
      showToast({
        message: `${cleanClass} created!`,
        subMessage: res.classCode
          ? `Class Invite Code: ${res.classCode}`
          : 'Your classroom is ready.',
        tone: 'olive',
      });
    } finally {
      setCreatingClass(false);
    }
  };

  const hasEditableSchoolLogo = Boolean(editLogoFile || (!editClearLogo && school?.logoUrl));

  const schoolBrandingModal = school ? (
    <MythModal
      open={showSchoolBrandingModal && school.role === 'school_admin'}
      onClose={() => {
        if (!savingBranding) setShowSchoolBrandingModal(false);
      }}
      ariaLabelledBy="school-branding-modal-title"
      maxWidthClass="max-w-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="school-branding-modal-title" className="text-xl font-black text-aegean-navy">
            Edit School Branding
          </h2>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Partner School crest &amp; name shown alongside Mythiko Chorio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!savingBranding) setShowSchoolBrandingModal(false);
          }}
          aria-label="Close school branding modal"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form
        onSubmit={(e) => void handleSaveSchoolBranding(e)}
        className="mt-4 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-3.5">
          <SchoolLogoAvatar
            schoolName={editSchoolName || school.name}
            logoUrl={editLogoPreview ?? (editClearLogo ? null : school.logoUrl)}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <input
              ref={editLogoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleEditLogoFileChange}
              className="hidden"
              aria-label="Upload new school logo"
            />
            <div className="flex flex-wrap items-center gap-2">
              <MythButton
                variant="white"
                size="sm"
                icon={<ImagePlus className="h-4 w-4" />}
                onClick={() => editLogoInputRef.current?.click()}
              >
                Upload New Logo
              </MythButton>
              {hasEditableSchoolLogo ? (
                <MythButton
                  variant="white"
                  size="sm"
                  icon={<Trash2 className="h-4 w-4" />}
                  onClick={handleRemoveEditLogo}
                >
                  Remove Logo
                </MythButton>
              ) : null}
            </div>
            <p className="mt-1.5 text-[11.5px] font-bold text-aegean-navy-muted">
              {editLogoFile ? editLogoFile.name : 'PNG, JPG, or WebP • Max 2 MB'}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-school-name"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            School Name
          </label>
          <input
            id="edit-school-name"
            type="text"
            required
            value={editSchoolName}
            onChange={(e) => setEditSchoolName(e.target.value)}
            placeholder="e.g. St. Sophia Greek School"
            className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <MythButton
            variant="white"
            size="portal"
            disabled={savingBranding}
            onClick={() => setShowSchoolBrandingModal(false)}
          >
            Cancel
          </MythButton>
          <MythButton
            type="submit"
            variant="cobalt"
            size="portal"
            disabled={savingBranding}
            icon={<Check className="h-4 w-4" />}
          >
            {savingBranding ? 'Saving...' : 'Save Branding'}
          </MythButton>
        </div>
      </form>
    </MythModal>
  ) : null;

  // =========================================================================
  // STATE A: NO SCHOOL YET (!school)
  // =========================================================================
  if (!school) {
    return (
      <div className="flex min-h-dvh flex-col bg-aegean-mist text-aegean-navy">
        <header className="border-b-[2.5px] border-aegean-border bg-cycladic-white">
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <MythCrest primary="en" clickable />
              <MythBadge tone="gold">TEACHER PORTAL</MythBadge>
              {cloudSyncing ? <MythBadge tone="cobalt">Syncing...</MythBadge> : null}
            </div>
            <div className="flex items-center gap-3">
              {isPlatformAdmin ? (
                <MythButton
                  variant="gold"
                  size="sm"
                  icon={<ShieldCheck className="h-4 w-4" />}
                  onClick={() => navigate('/admin')}
                >
                  Platform Admin
                </MythButton>
              ) : null}
              {authUser?.email ? (
                <span className="hidden text-xs font-extrabold text-aegean-navy-muted sm:inline">
                  {authUser.email}
                </span>
              ) : null}
              <MythButton
                variant="white"
                size="sm"
                disabled={signingOut}
                icon={<LogOut className="h-4 w-4" />}
                onClick={() => void handleSignOut()}
              >
                {signingOut ? 'Signing Out...' : 'Sign Out'}
              </MythButton>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-7 text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-aegean-cobalt">
              Approved School Access
            </p>
            <h1 className="mt-1.5 text-[26px] font-black tracking-tight text-aegean-navy sm:text-[34px]">
              Connect to Your School • Σύνδεση Σχολείου
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-sm font-bold text-aegean-navy-muted sm:text-[15.5px]">
              Teachers with an approved school email domain are linked automatically. If your school uses personal emails or isn&apos;t activated yet, enter a Teacher Join Code or request school onboarding below.
            </p>
            <div className="mt-3 flex justify-center">
              <MythButton
                variant="white"
                size="sm"
                disabled={checkingAccess}
                icon={<RefreshCw className={`h-3.5 w-3.5 ${checkingAccess ? 'animate-spin' : ''}`} />}
                onClick={() => void handleCheckAccessStatus()}
              >
                {checkingAccess ? 'Checking Status...' : 'Refresh Approval Status'}
              </MythButton>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Card 1: Join an Approved School with Teacher Join Code */}
            <MythCard interactive={false} className="flex flex-col justify-between gap-5 p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt">
                    <KeyRound className="h-5 w-5" strokeWidth={2.5} />
                  </span>
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy">
                      Join an Approved School
                    </h2>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      Have a Teacher Join Code from your school coordinator?
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => void handleJoinSchoolSubmit(e)}
                  className="mt-5 flex flex-col gap-4"
                >
                  <div>
                    <label
                      htmlFor="join-school-code"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Teacher Join Code
                    </label>
                    <input
                      id="join-school-code"
                      type="text"
                      required
                      value={joinSchoolCodeInput}
                      onChange={(e) => setJoinSchoolCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. SCH-7K9P2"
                      className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-black uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 text-xs font-bold text-aegean-navy-muted">
                    If you signed up with an email whose domain isn&apos;t configured for your school, ask the person who set up your school for its <span className="font-black text-aegean-navy">SCH-XXXXX</span> Teacher Join Code.
                  </div>

                  <MythButton
                    type="submit"
                    variant="olive"
                    size="portal"
                    disabled={joiningSchool}
                    icon={<Link2 className="h-4 w-4" />}
                    className="mt-1 w-full"
                  >
                    {joiningSchool ? 'Joining School...' : 'Join School'}
                  </MythButton>
                </form>
              </div>
            </MythCard>

            {/* Card 2: Request New School Onboarding (Platform Admin Approval) */}
            <MythCard interactive={false} className="flex flex-col justify-between gap-5 p-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                    <Building2 className="h-5 w-5" strokeWidth={2.5} />
                  </span>
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy">
                      Request School Onboarding
                    </h2>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      Schools are reviewed &amp; activated by the Mythiko Chorio team
                    </p>
                  </div>
                </div>

                {pendingSchoolRequest?.status === 'pending' ? (
                  <div className="mt-5 flex flex-col gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-aegean-navy">
                        {pendingSchoolRequest.schoolName}
                      </span>
                      <MythBadge tone="gold">Pending Review</MythBadge>
                    </div>
                    <p className="text-xs font-bold leading-relaxed text-aegean-navy-muted">
                      Your onboarding request has been received! Once our team approves your school, clicking{' '}
                      <strong className="text-aegean-navy">Refresh Approval Status</strong> will link your account automatically.
                    </p>
                    {pendingSchoolRequest.requestedDomain ? (
                      <p className="text-xs font-extrabold text-aegean-cobalt">
                        Requested domain: @{pendingSchoolRequest.requestedDomain}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleRequestOnboardingSubmit(e)}
                    className="mt-4 flex flex-col gap-3"
                  >
                    <div>
                      <label
                        htmlFor="register-school-name"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        School Name
                      </label>
                      <input
                        id="register-school-name"
                        type="text"
                        required
                        value={schoolNameInput}
                        onChange={(e) => setSchoolNameInput(e.target.value)}
                        placeholder="e.g. St. Sophia Greek School"
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[14.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="register-school-country"
                          className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                        >
                          Country
                        </label>
                        <select
                          id="register-school-country"
                          value={countryCodeInput}
                          onChange={(e) => setCountryCodeInput(e.target.value)}
                          className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        >
                          {COUNTRY_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="register-school-domain"
                          className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                        >
                          School Email Domain (Optional)
                        </label>
                        <input
                          id="register-school-domain"
                          type="text"
                          value={requestedDomainInput}
                          onChange={(e) => setRequestedDomainInput(e.target.value)}
                          placeholder="e.g. stsophia.org.uk"
                          className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="register-est-teachers"
                          className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                        >
                          Est. Teachers
                        </label>
                        <input
                          id="register-est-teachers"
                          type="number"
                          min={1}
                          max={500}
                          value={estimatedTeachersInput}
                          onChange={(e) => setEstimatedTeachersInput(e.target.value)}
                          className="min-h-[42px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="register-est-students"
                          className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                        >
                          Est. Students
                        </label>
                        <input
                          id="register-est-students"
                          type="number"
                          min={1}
                          max={5000}
                          value={estimatedStudentsInput}
                          onChange={(e) => setEstimatedStudentsInput(e.target.value)}
                          className="min-h-[42px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="register-school-notes"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Teacher Emails / Notes (Optional)
                      </label>
                      <textarea
                        id="register-school-notes"
                        rows={2}
                        value={requestNotesInput}
                        onChange={(e) => setRequestNotesInput(e.target.value)}
                        placeholder="No custom domain? List your teachers' emails here for setup."
                        className="w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[13.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <MythButton
                      type="submit"
                      variant="cobalt"
                      size="portal"
                      disabled={creatingSchool}
                      icon={<Send className="h-4 w-4" />}
                      className="mt-1 w-full"
                    >
                      {creatingSchool ? 'Submitting Request...' : 'Request School Onboarding'}
                    </MythButton>
                  </form>
                )}
              </div>
            </MythCard>
          </div>
          <LegalFooter className="mt-8" />
        </main>
      </div>
    );
  }

  // =========================================================================
  // STATE B: HAS SCHOOL, NO CLASSES YET (school && !classroom)
  // =========================================================================
  if (!classroom) {
    return (
      <div className="flex min-h-dvh flex-col bg-aegean-mist text-aegean-navy">
        <header className="border-b-[2.5px] border-aegean-border bg-cycladic-white">
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <MythCrest primary="en" clickable />
              <MythBadge tone="gold">TEACHER PORTAL</MythBadge>
            </div>
            <div className="flex items-center gap-3">
              {authUser?.email ? (
                <span className="hidden text-xs font-extrabold text-aegean-navy-muted sm:inline">
                  {authUser.email}
                </span>
              ) : null}
              <MythButton
                variant="white"
                size="sm"
                disabled={signingOut}
                icon={<LogOut className="h-4 w-4" />}
                onClick={() => void handleSignOut()}
              >
                {signingOut ? 'Signing Out...' : 'Sign Out'}
              </MythButton>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center gap-5 px-4 py-8 sm:px-6">
          <SchoolCoBrandBanner
            schoolName={school.name}
            logoUrl={school.logoUrl}
            eyebrow="Registered School • Σχολείο"
            subtitle={`Teacher Join Code: ${school.teacherJoinCode}`}
            rightSlot={
              <>
                <MythButton
                  variant="white"
                  size="sm"
                  icon={copiedSchoolCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  onClick={() => void handleCopySchoolJoinCode()}
                >
                  {copiedSchoolCode ? 'Copied' : 'Copy Code'}
                </MythButton>
                {school.accessStatus === 'paused' ? (
              <div className="rounded-xl border border-danger/50 bg-danger/20 px-2.5 py-2 text-[11px] font-extrabold text-[#FECACA]">
                School workspace paused — contact Mythiko Chorio admin to resume new links.
              </div>
            ) : null}

            {isPlatformAdmin ? (
              <MythButton
                variant="gold"
                size="sm"
                className="w-full"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={() => navigate('/admin')}
              >
                Platform Admin
              </MythButton>
            ) : null}

            {school.role === 'school_admin' ? (
                  <MythButton
                    variant="gold"
                    size="sm"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={openSchoolBrandingModal}
                  >
                    Edit Logo
                  </MythButton>
                ) : null}
              </>
            }
          />

          <MythCard interactive={false} className="flex flex-col gap-5 p-6 sm:p-8">
            <div>
              <h1 className="text-[24px] font-black tracking-tight text-aegean-navy sm:text-[28px]">
                Create Your First Classroom
              </h1>
              <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                Δημιουργία Τάξης • Set up your class to unlock Odyssey level pacing and invite families.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleCreateClassroomSubmit(e)}
              className="flex flex-col gap-4"
            >
              <div>
                <label
                  htmlFor="first-class-name"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  Class Name
                </label>
                <input
                  id="first-class-name"
                  type="text"
                  required
                  value={classNameInput}
                  onChange={(e) => setClassNameInput(e.target.value)}
                  placeholder="e.g. Year 2 – Olive Owls"
                  className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="first-teacher-display"
                  className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                >
                  Teacher Display Name (Shown to Parents)
                </label>
                <input
                  id="first-teacher-display"
                  type="text"
                  required
                  value={teacherDisplayInput}
                  onChange={(e) => {
                    setTeacherDisplayTouched(true);
                    setTeacherDisplayInput(e.target.value);
                  }}
                  placeholder="e.g. Ms. Georgiou"
                  className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                />
              </div>

              <MythButton
                type="submit"
                variant="cobalt"
                size="portal"
                disabled={creatingClass}
                icon={<Plus className="h-4 w-4" />}
                className="mt-1 w-full"
              >
                {creatingClass ? 'Creating Classroom...' : 'Create Classroom'}
              </MythButton>
            </form>
          </MythCard>
          <LegalFooter className="mt-8" />
        </main>
        {schoolBrandingModal}
      </div>
    );
  }

  // =========================================================================
  // STATE C: ACTIVE SCHOOL & CLASS (school && classroom)
  // =========================================================================
  const shareableClassUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${classroom.classCode}`
      : `/invite/${classroom.classCode}`;

  const handleCopyClassCode = async () => {
    await handleCopyText(classroom.classCode);
    setCopiedCode(true);
    showToast({
      message: `Copied ${classroom.classCode}!`,
      subMessage: 'Parents can enter this code in Parent Corner → School Sync.',
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleCopyClassInviteLink = async () => {
    await handleCopyText(shareableClassUrl);
    setCopiedInviteLink(true);
    showToast({
      message: 'Class Invite Link Copied!',
      subMessage: shareableClassUrl,
      tone: 'olive',
    });
    window.setTimeout(() => setCopiedInviteLink(false), 2200);
  };

  const handleCreateTrackedInvite = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingInvite(true);
    try {
      const res = await createParentInvite({
        invitedEmail: inviteEmailInput.trim() || undefined,
        childHintName: inviteChildHintInput.trim() || undefined,
      });
      if (!res.ok || !res.invite) {
        showToast({
          message: 'Could not create invite',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setInviteEmailInput('');
      setInviteChildHintInput('');
      showToast({
        message: `Invite ${res.invite.inviteCode} created!`,
        subMessage: res.invite.childHintName
          ? `Ready for ${res.invite.childHintName}'s family.`
          : 'Copy the tracked invite link below to share with parents.',
        tone: 'olive',
      });
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyPersonalInvite = async (inviteId: string, inviteCode: string) => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/invite/${inviteCode}`
        : `/invite/${inviteCode}`;
    await handleCopyText(url);
    setCopiedPersonalInviteId(inviteId);
    showToast({
      message: `Copied invite link (${inviteCode})!`,
      subMessage: url,
      tone: 'olive',
    });
    window.setTimeout(() => {
      setCopiedPersonalInviteId((prev) => (prev === inviteId ? null : prev));
    }, 2200);
  };

  const handleScheduleLetterPair = (e: FormEvent) => {
    e.preventDefault();
    const ids = Array.from(new Set([pairLetterA, pairLetterB].filter(Boolean)));
    if (ids.length === 0) return;

    const releaseIso = dateInputToReleaseIso(pairReleaseDate || getIsoDateOffset(0));
    const dueIso = dateInputToDueIso(pairDueDate);
    scheduleBatchLevelRelease(ids, releaseIso, dueIso);
    playTactileSfx('sparkle');

    const letterLabels = ids
      .map((id) => {
        const lvl = ALPHABET_LEVELS.find((l) => l.id === id);
        return lvl ? getLevelShortBadge(lvl) : id;
      })
      .join(' & ');
    const opensNow = new Date(releaseIso) <= new Date();

    showToast({
      message: `${letterLabels} ${opensNow ? 'opened for class!' : 'scheduled!'}`,
      subMessage: dueIso
        ? `${opensNow ? 'Open now' : `Opens ${formatScheduledBadgeDate(releaseIso)}`} • Due ${formatScheduledBadgeDate(dueIso)}`
        : opensNow
          ? 'Open now and stays available for revision.'
          : `Opens ${formatScheduledBadgeDate(releaseIso)}.`,
      tone: 'olive',
    });
  };

  const handleSaveLevelDates = (level: CurriculumLevel, releaseDateStr: string, dueDateStr: string) => {
    const releaseIso = dateInputToReleaseIso(releaseDateStr || getIsoDateOffset(0));
    const dueIso = dateInputToDueIso(dueDateStr);
    scheduleLevelRelease(level.id, releaseIso, dueIso);
    setDraftDates((prev) => {
      if (!prev[level.id]) return prev;
      const next = { ...prev };
      delete next[level.id];
      return next;
    });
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
    setDraftDates((prev) => {
      if (!prev[level.id]) return prev;
      const next = { ...prev };
      delete next[level.id];
      return next;
    });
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
    setDraftDates((prev) => {
      if (!prev[level.id]) return prev;
      const next = { ...prev };
      delete next[level.id];
      return next;
    });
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
    setConfirmRelockLevelId(null);
    showToast({
      message: `${lvl?.titleEl ?? 'Level'} locked`,
      subMessage: 'Release record removed. Existing student stars remain preserved.',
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

  const handleCreateQuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingQuest) return;
    const selected =
      questTargetOptions.find((opt) => opt.id === questTargetId) ?? questTargetOptions[0];
    if (!selected) return;

    setSavingQuest(true);
    try {
      const res = await createWeeklyQuest({
        questType,
        targetId: selected.id,
        titleEl: selected.titleEl,
        titleEn: selected.titleEn,
        teacherNote: questNote.trim() || undefined,
        startsOn: getIsoDateOffset(0),
        endsOn: questEndsOn || getIsoDateOffset(6),
      });
      if (!res.ok) {
        showToast({
          message: 'Could not pin Weekly Quest',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setQuestNote('');
      showToast({
        message: 'Weekly Quest pinned!',
        subMessage: `${selected.titleEn} (${selected.titleEl}) is live for ${classroom.className}.`,
        tone: 'olive',
      });
    } finally {
      setSavingQuest(false);
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    if (deletingQuestId) return;
    setDeletingQuestId(questId);
    try {
      const ok = await deleteWeeklyQuest(questId);
      if (ok) {
        showToast({
          message: 'Weekly Quest removed',
          subMessage: 'Students and parents will no longer see this quest.',
          tone: 'cobalt',
        });
      } else {
        showToast({
          message: 'Could not remove quest',
          subMessage: 'Please try again.',
          tone: 'danger',
        });
      }
    } finally {
      setDeletingQuestId(null);
    }
  };

  const handleToggleStaffStatus = async (member: SchoolStaffMember) => {
    if (updatingStaffUserId || member.isSelf) return;
    const nextStatus = member.status === 'active' ? 'revoked' : 'active';
    setUpdatingStaffUserId(member.userId);
    try {
      const res = await updateSchoolMemberStatus(school.id, member.userId, nextStatus);
      if (!res.ok) {
        showToast({
          message: 'Could not update staff access',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      showToast({
        message:
          nextStatus === 'revoked'
            ? `Revoked access for ${member.displayName}`
            : `Restored access for ${member.displayName}`,
        subMessage:
          nextStatus === 'revoked'
            ? 'They can no longer access school classrooms.'
            : 'They can now access school classrooms again.',
        tone: nextStatus === 'revoked' ? 'gold' : 'olive',
      });
      await loadStaff(false);
    } finally {
      setUpdatingStaffUserId(null);
    }
  };

  const handleExportCsv = () => {
    if (!analytics) return;
    const csv = buildTermProgressCsv({
      schoolName: school.name,
      className: classroom.className,
      teacherDisplayName: classroom.teacherDisplayName,
      activeTerm: classroom.activeTerm,
      students: analytics.students,
    });
    const safeSlug = classroom.className
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const filename = `${safeSlug || 'classroom'}-term-${classroom.activeTerm}-progress.csv`;
    downloadTermProgressCsv(filename, csv);
    showToast({
      message: 'Term Progress CSV exported!',
      subMessage: filename,
      tone: 'olive',
    });
  };

  const handlePrintTermReport = () => {
    if (!analytics) return;
    openPrintableTermReport({
      schoolName: school.name,
      schoolLogoUrl: school.logoUrl,
      className: classroom.className,
      teacherDisplayName: classroom.teacherDisplayName,
      activeTerm: classroom.activeTerm,
      analytics,
    });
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
      id: 'quests',
      label: 'Weekly Quests',
      mobileLabel: 'Quests',
      icon: Compass,
      badge: weeklyQuests.length,
    },
    {
      id: 'story',
      label: 'Class Story',
      mobileLabel: 'Story',
      icon: BookOpen,
      badge: classStoryPosts.length,
    },
    { id: 'codes', label: 'Parent Codes', mobileLabel: 'Codes', icon: QrCode },
    { id: 'staff', label: 'School Staff', mobileLabel: 'Staff', icon: ShieldCheck },
    { id: 'curriculum', label: 'Curriculum', mobileLabel: 'Units', icon: GraduationCap },
  ];

  const isSplitWorkspace = activeTab === 'releases';

  return (
    <div className="h-dvh overflow-hidden bg-aegean-mist text-aegean-navy flex flex-col md:flex-row">
      {/* Deep Aegean Navy Left Sidebar (md+, pinned permanently) */}
      <aside className="hidden md:flex md:w-[264px] md:h-full md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto bg-aegean-navy text-cycladic-white p-5">
        <div className="flex flex-col gap-5">
          <div>
            <MythCrest dark primary="en" clickable />
            <p className="mt-1.5 pl-1 text-xs font-black tracking-[0.14em] text-olympus-gold uppercase">
              TEACHER PORTAL
            </p>
          </div>

          {/* School Badge & Multi-Class Switcher */}
          <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#2A4E7E] bg-[#13325B] p-3.5">
            <div className="flex items-center gap-3">
              <SchoolLogoAvatar schoolName={school.name} logoUrl={school.logoUrl} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-black uppercase tracking-wider text-olympus-gold">
                  {school.role === 'school_admin' ? 'School Admin' : 'Teacher'} • {school.countryCode}
                </p>
                <p className="truncate text-sm font-black text-cycladic-white">{school.name}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2A4E7E] bg-[#0B2545]/75 px-2.5 py-1.5">
              <span className="text-[11px] font-bold text-moonlight-muted">Join Code</span>
              <button
                type="button"
                onClick={() => void handleCopySchoolJoinCode()}
                title="Copy teacher join code for colleagues"
                className="myth-tactile shrink-0 rounded-lg border border-[#3B60A8] bg-[#1E3F6E] px-2 py-0.5 text-[11px] font-black text-olympus-gold tabular-nums hover:bg-[#274F88]"
              >
                {copiedSchoolCode ? 'Copied!' : school.teacherJoinCode}
              </button>
            </div>

            {school.accessStatus === 'paused' ? (
              <div className="rounded-xl border border-danger/50 bg-danger/20 px-2.5 py-2 text-[11px] font-extrabold text-[#FECACA]">
                School workspace paused — contact Mythiko Chorio admin to resume new links.
              </div>
            ) : null}

            {isPlatformAdmin ? (
              <MythButton
                variant="gold"
                size="sm"
                className="w-full"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={() => navigate('/admin')}
              >
                Platform Admin
              </MythButton>
            ) : null}

            {school.role === 'school_admin' ? (
              <MythButton
                variant="white"
                size="sm"
                className="w-full"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={openSchoolBrandingModal}
              >
                Edit Logo &amp; School
              </MythButton>
            ) : null}

            <div>
              <label
                htmlFor="sidebar-class-switcher"
                className="mb-1 block text-[10.5px] font-black uppercase tracking-wider text-moonlight-muted"
              >
                Active Classroom
              </label>
              <select
                id="sidebar-class-switcher"
                value={classroom.id}
                onChange={(e) => void selectClassroom(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border-2 border-[#3B60A8] bg-[#0B2545] px-2.5 py-1.5 text-xs font-extrabold text-cycladic-white focus:border-olympus-gold focus:outline-none"
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.className} ({c.totalStudents} students)
                  </option>
                ))}
              </select>
            </div>

            <MythButton
              variant="gold"
              size="sm"
              className="w-full"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => setShowNewClassModal(true)}
            >
              + New Class
            </MythButton>
          </div>

          <nav aria-label="Teacher Portal navigation" className="flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`myth-tactile flex min-h-[44px] w-full items-center justify-between rounded-[14px] px-3.5 py-2 text-[14.5px] font-extrabold ${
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

        <div className="mt-5 flex flex-col gap-3">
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
            disabled={signingOut}
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => void handleSignOut()}
          >
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </MythButton>
        </div>
      </aside>

      {/* Right Column: Pinned Top Header + Scrollable Inner Workspace */}
      <div className="flex-1 min-w-0 min-h-0 md:h-full flex flex-col overflow-hidden">
        {/* Pinned Top Header Bar */}
        <header className="shrink-0 z-30 md:z-20 border-b-[2.5px] border-aegean-border bg-cycladic-white">
          <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-1.5 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:flex-row lg:items-center lg:justify-between md:py-4 lg:px-8">
            <div className="min-w-0">
              {/* Mobile Top Bar (< md) */}
              <div className="mb-1.5 flex items-center justify-between gap-1.5 md:hidden">
                <div className="flex min-w-0 items-center gap-1.5">
                  <MythCrest primary="en" clickable />
                  <MythBadge tone="gold" className="hidden sm:inline-flex">
                    TEACHER
                  </MythBadge>
                  <div className="hidden sm:block">
                    <SchoolBrandPill schoolName={school.name} logoUrl={school.logoUrl} />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <MythButton
                    variant="gold"
                    size="sm"
                    className="min-h-[34px] px-2.5 py-1 text-xs"
                    icon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => setShowNewClassModal(true)}
                  >
                    New Class
                  </MythButton>
                  <MythButton
                    variant="white"
                    size="sm"
                    disabled={signingOut}
                    aria-label="Sign Out"
                    className="min-h-[34px] px-2.5 py-1 text-xs"
                    icon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={() => void handleSignOut()}
                  >
                    <span className="hidden sm:inline">Sign Out</span>
                  </MythButton>
                </div>
              </div>

              {/* Mobile Compact Class Switcher + Class Code (< md) */}
              <div className="flex items-center gap-1.5 md:hidden">
                <select
                  aria-label="Switch classroom"
                  value={classroom.id}
                  onChange={(e) => void selectClassroom(e.target.value)}
                  className="min-h-[34px] min-w-0 flex-1 rounded-xl border-2 border-aegean-border bg-aegean-mist px-2.5 py-1 text-xs font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                >
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.className} ({c.totalStudents})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handleCopyClassCode()}
                  className="myth-tactile myth-btn-gold inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-black tabular-nums sm:hidden"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                  <span>{copiedCode ? 'Copied!' : classroom.classCode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySchoolJoinCode()}
                  className="hidden sm:inline-flex min-h-[34px] shrink-0 items-center rounded-lg border border-olympus-gold-border bg-olympus-cream px-2 py-0.5 text-[11px] font-black text-aegean-navy tabular-nums"
                >
                  {copiedSchoolCode ? 'Copied!' : school.teacherJoinCode}
                </button>
              </div>

              <h1 className="hidden sm:block text-[20px] sm:text-[24px] lg:text-[27px] font-black tracking-tight text-aegean-navy leading-tight">
                {classroom.className} • {classroom.teacherDisplayName} • {classroom.schoolName}
              </h1>
              <p className="mt-0.5 hidden sm:block text-xs sm:text-[14.5px] font-bold text-aegean-navy-muted tabular-nums">
                {classroom.totalStudents} students linked • {classroom.connectedFamilies} families connected • Term {classroom.activeTerm}
                {cloudSyncing ? ' • Syncing...' : ''}
              </p>
            </div>

            {/* Shadowed Olympus Gold Class Code Bar (sm+) */}
            <div className="hidden sm:flex flex-wrap items-center gap-2.5">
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
          <div className="mx-auto w-full max-w-[1280px] px-3 py-3 sm:px-6 sm:py-5 md:py-7 lg:px-8">
            <SchoolCoBrandBanner
              schoolName={school.name}
              logoUrl={school.logoUrl}
              eyebrow="Partner School • Σχολείο"
              subtitle={`${classroom.className} • ${classroom.teacherDisplayName} • Class Code: ${classroom.classCode}`}
              className="mb-4 sm:mb-6"
              rightSlot={
                <>
                  {school.accessStatus === 'paused' ? (
              <div className="rounded-xl border border-danger/50 bg-danger/20 px-2.5 py-2 text-[11px] font-extrabold text-[#FECACA]">
                School workspace paused — contact Mythiko Chorio admin to resume new links.
              </div>
            ) : null}

            {isPlatformAdmin ? (
              <MythButton
                variant="gold"
                size="sm"
                className="w-full"
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={() => navigate('/admin')}
              >
                Platform Admin
              </MythButton>
            ) : null}

            {school.role === 'school_admin' ? (
                    <MythButton
                      variant="white"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={openSchoolBrandingModal}
                    >
                      Edit School Logo
                    </MythButton>
                  ) : null}
                  <MythButton
                    variant="cobalt"
                    size="sm"
                    icon={copiedInviteLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                    onClick={() => void handleCopyClassInviteLink()}
                  >
                    {copiedInviteLink ? 'Invite Link Copied!' : 'Share Invite Link'}
                  </MythButton>
                </>
              }
            />

          {/* MAIN WORKSPACE: 2-Column on lg: for Level Release */}
          {isSplitWorkspace ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Column A: Lesson Release & Due-Date Scheduler */}
              <section
                aria-labelledby="level-release-heading"
                className="order-1 lg:col-span-7"
              >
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
                        Schedule Alphabet pairs, Odyssey islands, Words, Spelling, Middle School Y3–6, and GCSE Greek homework.
                      </p>
                    </div>
                  </div>

                  {/* Helper Note Banner */}
                  <div className="flex items-start gap-2.5 rounded-2xl border-2 border-olympus-gold-border/60 bg-olympus-cream px-4 py-3 text-xs sm:text-sm font-extrabold text-aegean-navy">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-olympus-gold-dark" />
                    <span>
                      Games unlock automatically on their Release Date and stay open for revision. Only removing the release record locks a game again.
                    </span>
                  </div>

                  {/* 4 Category Filter Pills */}
                  <div
                    className="flex flex-wrap gap-2"
                    role="tablist"
                    aria-label="Filter homework releases by category"
                  >
                    {RELEASE_CATEGORIES.map((cat) => {
                      const isSelected = selectedCategory === cat.id;
                      return (
                        <MythButton
                          key={cat.id}
                          variant={isSelected ? 'cobalt' : 'white'}
                          size="sm"
                          onClick={() => setSelectedCategory(cat.id)}
                        >
                          {cat.labelEl} • {cat.labelEn} ({cat.count})
                        </MythButton>
                      );
                    })}
                  </div>

                  {/* Alphabet Quick-Scheduler: Plan 2-Letter Lesson */}
                  {selectedCategory === 'alphabet' ? (
                    <form
                      onSubmit={handleScheduleLetterPair}
                      className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-cobalt/40 bg-aegean-sky-soft/45 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-[15.5px] sm:text-[17px] font-black text-aegean-navy">
                            Πλάνο Εβδομάδας: 2 Γράμματα • Plan 2-Letter Lesson
                          </h3>
                          <p className="text-xs font-bold text-aegean-navy-muted">
                            Auto-suggests your next 2 unreleased letters. Set today&apos;s lesson release &amp; next week&apos;s due date.
                          </p>
                        </div>
                        <MythBadge tone="cobalt">2-Letter Batch</MythBadge>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                        <div className="flex flex-col">
                          <label
                            htmlFor="pair-letter-a"
                            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
                          >
                            Γράμμα 1 • Letter 1
                          </label>
                          <select
                            id="pair-letter-a"
                            value={pairLetterA}
                            onChange={(e) => setPairLetterA(e.target.value)}
                            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                          >
                            {ALPHABET_LEVELS.map((lvl) => {
                              const rel = classroom.releases[lvl.id];
                              const statusTag =
                                rel && rel.status !== 'locked'
                                  ? isReleaseCurrentlyActive(rel)
                                    ? ' (Open)'
                                    : ' (Scheduled)'
                                  : '';
                              return (
                                <option key={lvl.id} value={lvl.id}>
                                  {lvl.titleEl} • {lvl.title.split('•')[1]?.trim() ?? ''}
                                  {statusTag}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div className="flex flex-col">
                          <label
                            htmlFor="pair-letter-b"
                            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
                          >
                            Γράμμα 2 • Letter 2
                          </label>
                          <select
                            id="pair-letter-b"
                            value={pairLetterB}
                            onChange={(e) => setPairLetterB(e.target.value)}
                            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                          >
                            {ALPHABET_LEVELS.map((lvl) => {
                              const rel = classroom.releases[lvl.id];
                              const statusTag =
                                rel && rel.status !== 'locked'
                                  ? isReleaseCurrentlyActive(rel)
                                    ? ' (Open)'
                                    : ' (Scheduled)'
                                  : '';
                              return (
                                <option key={lvl.id} value={lvl.id}>
                                  {lvl.titleEl} • {lvl.title.split('•')[1]?.trim() ?? ''}
                                  {statusTag}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div className="flex flex-col">
                          <label
                            htmlFor="pair-release-date"
                            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
                          >
                            Ημερομηνία Ανοίγματος • Release Date
                          </label>
                          <input
                            id="pair-release-date"
                            type="date"
                            required
                            value={pairReleaseDate}
                            onChange={(e) => setPairReleaseDate(e.target.value)}
                            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-col">
                          <label
                            htmlFor="pair-due-date"
                            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
                          >
                            Προθεσμία • Due Date
                          </label>
                          <input
                            id="pair-due-date"
                            type="date"
                            value={pairDueDate}
                            onChange={(e) => setPairDueDate(e.target.value)}
                            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
                        <MythButton
                          type="submit"
                          variant="gold"
                          size="portal"
                          icon={<Calendar className="h-4 w-4" />}
                        >
                          Προγραμματισμός 2 Γραμμάτων • Schedule Pair
                        </MythButton>
                      </div>
                    </form>
                  ) : null}

                  {/* Term Filter Pills (for Odyssey category) */}
                  {selectedCategory === 'odyssey' ? (
                    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter levels by term">
                      {([1, 2, 3, 'all'] as const).map((term) => {
                        const isSelected = selectedTerm === term;
                        return (
                          <MythButton
                            key={String(term)}
                            variant={isSelected ? 'gold' : 'white'}
                            size="sm"
                            onClick={() => setSelectedTerm(term)}
                          >
                            {term === 'all' ? 'All Terms' : `Term ${term}`}
                          </MythButton>
                        );
                      })}
                    </div>
                  ) : null}

                  {/* Level / Letter Release Cards */}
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
                        (hasRelease
                          ? toDateInputValue(release?.dueAt)
                          : toDateInputValue(null, 7));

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
                                <span className="text-aegean-cobalt font-extrabold">
                                  • {level.title}
                                </span>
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

                          {/* Inline Release Date & Due Date Controls (CSS Grid for consistent alignment) */}
                          <div className="grid grid-cols-2 items-end gap-2.5 border-t border-aegean-border/60 pt-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                            <label className="flex flex-col gap-1 text-[11px] font-black text-aegean-navy-muted">
                              <span className="flex min-h-[16px] items-center">Release Date</span>
                              <input
                                type="date"
                                value={releaseDateVal}
                                onChange={(e) =>
                                  setDraftDates((prev) => ({
                                    ...prev,
                                    [level.id]: {
                                      ...prev[level.id],
                                      releaseDate: e.target.value,
                                    },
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
                                    [level.id]: {
                                      ...prev[level.id],
                                      dueDate: e.target.value,
                                    },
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
                                onClick={() =>
                                  handleSaveLevelDates(level, releaseDateVal, dueDateVal)
                                }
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
                          Class Avatars &amp; Laurel Points
                        </h2>
                        <p className="text-sm font-bold text-aegean-navy-muted">
                          Tap any student tile to award positive Laurel Points.
                        </p>
                      </div>
                      <MythBadge tone="olive" className="tabular-nums">
                        {classroom.totalStudents} Students
                      </MythBadge>
                    </div>

                    {classroom.students.length === 0 ? (
                      <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-6 text-center">
                        <p className="text-base font-black text-aegean-navy">
                          No explorers connected yet
                        </p>
                        <p className="text-sm font-bold text-aegean-navy-muted">
                          Share your Class Invite Link in the Parent Codes tab so families can join {classroom.className}.
                        </p>
                        <MythButton
                          variant="cobalt"
                          size="sm"
                          icon={<QrCode className="h-4 w-4" />}
                          onClick={() => setTab('codes')}
                        >
                          Open Parent Codes
                        </MythButton>
                      </div>
                    ) : (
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
                    )}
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
                        ? 'Synced Live'
                        : 'Local Classroom Progress'}
                    </MythBadge>
                    <MythButton
                      variant="white"
                      size="sm"
                      disabled={!analytics || loadingAnalytics}
                      icon={<Download className="h-3.5 w-3.5" />}
                      onClick={handleExportCsv}
                    >
                      Export CSV
                    </MythButton>
                    <MythButton
                      variant="gold"
                      size="sm"
                      disabled={!analytics || loadingAnalytics}
                      icon={<Printer className="h-3.5 w-3.5" />}
                      onClick={handlePrintTermReport}
                    >
                      Print Report
                    </MythButton>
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

              {/* Homework Completion Matrix & GCSE Grade-Band Tracker */}
              <HomeworkMatrixPanel
                students={classroom.students}
                releases={classroom.releases}
                progressRecords={effectiveHomeworkProgress}
                learningEvents={learningEvents}
                loading={loadingAnalytics}
                onOpenReleases={() => setTab('releases')}
              />

              {/* Greek Word-Mastery Insights (All Class or Per-Student) */}
              <WordMasteryPanel
                summary={teacherWordMasterySummary}
                subjectName={
                  wordMasteryStudent
                    ? wordMasteryStudent.displayName
                    : `All Class (${classroom.students.length})`
                }
                subtitle="Λεξιλόγιο Τάξης • Track Greek words heard in the 3D Village, Stories, and Mini-Games across your class or per student."
                loading={loadingWordMastery}
                headerRight={
                  <select
                    aria-label="Filter Greek word mastery by student"
                    value={wordMasteryFilterId}
                    onChange={(e) => setWordMasteryFilterId(e.target.value)}
                    className="min-h-[36px] rounded-[12px] border-2 border-aegean-border bg-aegean-mist px-3 py-1 text-xs sm:text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                  >
                    <option value="all">All Class ({classroom.students.length})</option>
                    {classroom.students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.displayName}
                      </option>
                    ))}
                  </select>
                }
              />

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
                  <div className="flex flex-col items-center gap-3.5 rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-8 text-center">
                    <p className="text-lg font-black text-aegean-navy">
                      No explorers connected yet — share your Class Invite Link in the Parent Codes tab to invite families!
                    </p>
                    <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
                      Once a parent links their explorer using <strong className="text-aegean-navy">{classroom.classCode}</strong> or a personal invite link, their progress appears here automatically.
                    </p>
                    <MythButton
                      variant="cobalt"
                      size="portal"
                      icon={<QrCode className="h-4 w-4" />}
                      onClick={() => setTab('codes')}
                    >
                      Go to Parent Codes
                    </MythButton>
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

          {/* WEEKLY QUESTS TAB */}
          {activeTab === 'quests' ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <MythCard interactive={false} className="p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                      <Compass className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[20px] font-black text-aegean-navy">
                        This Week&apos;s Quest • Αποστολή Εβδομάδας
                      </h2>
                      <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                        Pin a featured Aesop&apos;s Fable, Greek Mini-Game, or Odyssey Island to Kid Home and Parent Hub.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => void handleCreateQuestSubmit(e)}
                    className="mt-4 flex flex-col gap-3.5"
                  >
                    <div>
                      <label
                        htmlFor="quest-type-select"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Quest Type
                      </label>
                      <select
                        id="quest-type-select"
                        value={questType}
                        onChange={(e) => setQuestType(e.target.value as WeeklyQuestType)}
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      >
                        <option value="story">Aesop&apos;s Fable (Παραμύθι Αισώπου)</option>
                        <option value="mini_game">Greek Mini-Game (Μικρό Παιχνίδι)</option>
                        <option value="odyssey_level">Odyssey Island (Νησί Οδύσσειας)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="quest-target-select"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Select Activity
                      </label>
                      <select
                        id="quest-target-select"
                        value={questTargetId}
                        onChange={(e) => setQuestTargetId(e.target.value)}
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      >
                        {questTargetOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="quest-teacher-note"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Teacher Note (Optional)
                      </label>
                      <input
                        id="quest-teacher-note"
                        type="text"
                        value={questNote}
                        onChange={(e) => setQuestNote(e.target.value)}
                        placeholder="e.g. Read together before bedtime!"
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="quest-end-date"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        End Date
                      </label>
                      <input
                        id="quest-end-date"
                        type="date"
                        required
                        value={questEndsOn}
                        onChange={(e) => setQuestEndsOn(e.target.value)}
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy tabular-nums focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <MythButton
                      type="submit"
                      variant="gold"
                      size="portal"
                      disabled={savingQuest}
                      icon={<Sparkles className="h-4 w-4" />}
                      className="mt-1 w-full"
                    >
                      {savingQuest ? 'Pinning Quest...' : 'Pin Weekly Quest'}
                    </MythButton>
                  </form>
                </MythCard>
              </div>

              <div className="flex flex-col gap-3.5 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Active Weekly Quests ({weeklyQuests.length})
                  </h2>
                  <MythBadge tone="gold" className="tabular-nums">
                    {classroom.className}
                  </MythBadge>
                </div>

                {weeklyQuests.length === 0 ? (
                  <MythCard interactive={false} className="p-6 text-center">
                    <p className="text-base font-black text-aegean-navy">
                      No active weekly quests pinned
                    </p>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Use the form on the left to highlight this week&apos;s fable, mini-game, or Odyssey island.
                    </p>
                  </MythCard>
                ) : (
                  weeklyQuests.map((q) => {
                    const typeLabel =
                      q.questType === 'story'
                        ? "Aesop's Fable"
                        : q.questType === 'mini_game'
                          ? 'Greek Mini-Game'
                          : 'Odyssey Island';
                    return (
                      <MythCard
                        interactive={false}
                        key={q.id}
                        className="flex flex-col justify-between gap-3 border-olympus-gold-border bg-olympus-cream p-5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <MythBadge tone="cobalt">{typeLabel}</MythBadge>
                            <span className="text-xs font-extrabold text-aegean-navy-muted tabular-nums">
                              {q.startsOn} → {q.endsOn}
                            </span>
                          </div>
                          <p className="mt-2 text-[17px] font-black text-aegean-navy">
                            {q.titleEl}{' '}
                            <span className="text-sm font-extrabold text-aegean-cobalt">
                              • {q.titleEn}
                            </span>
                          </p>
                          {q.teacherNote ? (
                            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                              “{q.teacherNote}”
                            </p>
                          ) : null}
                        </div>

                        <MythButton
                          variant="white"
                          size="sm"
                          disabled={deletingQuestId === q.id}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => void handleDeleteQuest(q.id)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          {deletingQuestId === q.id ? 'Removing...' : 'Remove'}
                        </MythButton>
                      </MythCard>
                    );
                  })
                )}
              </div>
            </section>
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
                      placeholder={`e.g. ${classroom.className} explorers unlocked a new Odyssey island today!`}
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

                {classStoryPosts.length === 0 ? (
                  <MythCard interactive={false} className="p-6 text-center">
                    <p className="text-base font-black text-aegean-navy">No Class Story posts yet</p>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Post an announcement on the left or award a Laurel Point to celebrate your class.
                    </p>
                  </MythCard>
                ) : (
                  classStoryPosts.map((post) => (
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
                  ))
                )}
              </div>
            </section>
          ) : null}

          {/* PARENT CODES TAB */}
          {activeTab === 'codes' ? (
            <section className="flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* 1. Reusable Class Invite Link & Code */}
                <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy">
                      Reusable Class Invite Link &amp; Code
                    </h2>
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      Share this link or code with all families in {classroom.className}. Parents can join during sign-up or inside Parent Corner → School Sync.
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-5 text-center">
                    <span className="text-xs font-black uppercase tracking-widest text-aegean-navy-muted">
                      {classroom.schoolName} • {classroom.className}
                    </span>
                    <div className="text-3xl sm:text-4xl font-black tracking-[0.14em] text-aegean-navy tabular-nums">
                      {classroom.classCode}
                    </div>
                    <div className="w-full break-all rounded-xl border border-olympus-gold-border/60 bg-cycladic-white px-3 py-2 text-xs font-bold text-aegean-cobalt">
                      {shareableClassUrl}
                    </div>
                    <div className="flex w-full flex-wrap justify-center gap-2.5">
                      <MythButton
                        variant="cobalt"
                        size="portal"
                        icon={copiedInviteLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                        onClick={() => void handleCopyClassInviteLink()}
                      >
                        {copiedInviteLink ? 'Link Copied!' : 'Copy Invite Link'}
                      </MythButton>
                      <MythButton
                        variant="white"
                        size="portal"
                        icon={copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        onClick={() => void handleCopyClassCode()}
                      >
                        {copiedCode ? `Copied ${classroom.classCode}` : `Copy ${classroom.classCode}`}
                      </MythButton>
                      <MythButton
                        variant="gold"
                        size="portal"
                        icon={<Printer className="h-4 w-4" />}
                        onClick={() =>
                          setQrFlyerTarget({
                            inviteCode: classroom.classCode,
                            inviteUrl: shareableClassUrl,
                            childHintName: null,
                          })
                        }
                      >
                        Print QR Flyer
                      </MythButton>
                    </div>
                  </div>
                </MythCard>

                {/* 2. Send / Create Tracked Parent Invite */}
                <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt">
                      <UserPlus className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[20px] font-black text-aegean-navy">
                        Create Tracked Parent Invite
                      </h2>
                      <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                        Generate a unique <strong className="text-aegean-navy">INV-XXXXX</strong> invite link so you can see when each family joins.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => void handleCreateTrackedInvite(e)}
                    className="flex flex-col gap-3.5"
                  >
                    <div>
                      <label
                        htmlFor="invite-child-hint"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Child Name Hint (Optional)
                      </label>
                      <input
                        id="invite-child-hint"
                        type="text"
                        value={inviteChildHintInput}
                        onChange={(e) => setInviteChildHintInput(e.target.value)}
                        placeholder="e.g. Sophia M."
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="invite-parent-email"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Parent Email (Optional)
                      </label>
                      <input
                        id="invite-parent-email"
                        type="email"
                        value={inviteEmailInput}
                        onChange={(e) => setInviteEmailInput(e.target.value)}
                        placeholder="e.g. parent@example.com"
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>

                    <MythButton
                      type="submit"
                      variant="olive"
                      size="portal"
                      disabled={creatingInvite}
                      icon={<Mail className="h-4 w-4" />}
                      className="w-full"
                    >
                      {creatingInvite ? 'Creating Invite Link...' : 'Create Tracked Parent Invite'}
                    </MythButton>
                  </form>
                </MythCard>
              </div>

              {/* 3. Active Invites Table/List */}
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[20px] font-black text-aegean-navy">
                      Active Tracked Invites ({classInvites.length})
                    </h2>
                    <p className="text-sm font-bold text-aegean-navy-muted">
                      Copy any personal <span className="font-black text-aegean-navy">/invite/INV-XXXXX</span> link and track redemption live.
                    </p>
                  </div>
                  <MythBadge tone="olive" className="tabular-nums">
                    {classInvites.filter((i) => Boolean(i.redeemedAt)).length} Joined •{' '}
                    {classInvites.filter((i) => !i.redeemedAt).length} Pending
                  </MythBadge>
                </div>

                {classInvites.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-6 text-center">
                    <p className="text-sm font-black text-aegean-navy">
                      No personal tracked invites created yet
                    </p>
                    <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
                      Use &ldquo;Create Tracked Parent Invite&rdquo; above to generate individual invite links for families.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {classInvites.map((inv) => {
                      const isRedeemed = Boolean(inv.redeemedAt);
                      const isCopied = copiedPersonalInviteId === inv.id;
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-black tracking-wider text-aegean-navy tabular-nums">
                                {inv.inviteCode}
                              </span>
                              {isRedeemed ? (
                                <MythBadge tone="olive">Joined ✓</MythBadge>
                              ) : (
                                <MythBadge tone="gold">Pending</MythBadge>
                              )}
                              {inv.childHintName ? (
                                <span className="text-sm font-extrabold text-aegean-cobalt">
                                  • {inv.childHintName}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 truncate text-xs font-bold text-aegean-navy-muted">
                              {inv.invitedEmail ? `${inv.invitedEmail} • ` : ''}
                              /invite/{inv.inviteCode}
                              {inv.expiresAt ? ` • Expires ${formatExpiryLabel(inv.expiresAt)}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap shrink-0 items-center gap-2">
                            <MythButton
                              variant="white"
                              size="sm"
                              icon={isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              onClick={() => void handleCopyPersonalInvite(inv.id, inv.inviteCode)}
                            >
                              {isCopied ? 'Copied!' : 'Copy /invite Link'}
                            </MythButton>
                            <MythButton
                              variant="gold"
                              size="sm"
                              icon={<Printer className="h-3.5 w-3.5" />}
                              onClick={() => {
                                const inviteUrl =
                                  typeof window !== 'undefined'
                                    ? `${window.location.origin}/invite/${inv.inviteCode}`
                                    : `/invite/${inv.inviteCode}`;
                                setQrFlyerTarget({
                                  inviteCode: inv.inviteCode,
                                  inviteUrl,
                                  childHintName: inv.childHintName ?? null,
                                });
                              }}
                            >
                              Print QR Flyer
                            </MythButton>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </MythCard>

              {/* Connected Families Snapshot */}
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Connected Families in {classroom.className}
                  </h2>
                  <MythBadge tone="olive" className="tabular-nums">
                    {classroom.connectedFamilies} Families • {classroom.totalStudents} Students
                  </MythBadge>
                </div>

                {classroom.students.length === 0 ? (
                  <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-5 text-center text-sm font-bold text-aegean-navy-muted">
                    No families linked to {classroom.className} yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {classroom.students.map((student) => (
                      <div
                        key={student.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/50 p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <MythAvatar
                            name={student.displayName}
                            wearable={student.wearable}
                            companion={student.companion}
                            size="sm"
                          />
                          <div>
                            <p className="text-[15px] font-black text-aegean-navy">
                              {student.displayName}
                            </p>
                            <p className="text-xs font-bold text-aegean-navy-muted">
                              {getWearableLabel(student.wearable)} • {getCompanionLabel(student.companion)}
                            </p>
                          </div>
                        </div>
                        <MythBadge tone="olive">Linked ({classroom.classCode})</MythBadge>
                      </div>
                    ))}
                  </div>
                )}
              </MythCard>

              <CloudAccountGdprPanel role="teacher" />
            </section>
          ) : null}

          {/* SCHOOL STAFF TAB */}
          {activeTab === 'staff' ? (
            <section className="flex flex-col gap-6">
              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    School Staff &amp; Colleague Invites
                  </h2>
                  <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                    Share your School Join Code with fellow teachers at {school.name} so they can create their own classrooms.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2.5 rounded-[16px] border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2">
                    <span className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                      Join Code
                    </span>
                    <span className="font-mono text-base font-black text-aegean-navy tabular-nums">
                      {school.teacherJoinCode}
                    </span>
                    <MythButton
                      variant="cobalt"
                      size="sm"
                      icon={copiedSchoolCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      onClick={() => void handleCopySchoolJoinCode()}
                    >
                      {copiedSchoolCode ? 'Copied!' : 'Copy'}
                    </MythButton>
                  </div>
                  <MythButton
                    variant="white"
                    size="sm"
                    disabled={loadingStaff}
                    icon={
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingStaff ? 'animate-spin' : ''}`}
                      />
                    }
                    onClick={() => void loadStaff(true)}
                  >
                    Refresh
                  </MythButton>
                </div>
              </MythCard>

              <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-black text-aegean-navy">
                    Educator Team ({staffMembers.length})
                  </h3>
                  <MythBadge tone={school.role === 'school_admin' ? 'gold' : 'cobalt'}>
                    Your Role: {school.role === 'school_admin' ? 'School Admin' : 'Teacher'}
                  </MythBadge>
                </div>

                {loadingStaff && staffMembers.length === 0 ? (
                  <p className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/40 p-6 text-center text-sm font-bold text-aegean-navy-muted">
                    Loading school staff...
                  </p>
                ) : staffError ? (
                  <div className="rounded-2xl border-2 border-danger/30 bg-red-50 p-5 text-sm font-bold text-danger">
                    {staffError}
                  </div>
                ) : staffMembers.length === 0 ? (
                  <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/40 p-6 text-center text-sm font-bold text-aegean-navy-muted">
                    No staff members found for {school.name}.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {staffMembers.map((member) => {
                      const isRevoked = member.status === 'revoked';
                      const isUpdating = updatingStaffUserId === member.userId;
                      return (
                        <div
                          key={member.userId}
                          className="flex flex-col justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-black text-aegean-navy">
                                {member.displayName}
                              </span>
                              {member.isSelf ? (
                                <MythBadge tone="cobalt">You</MythBadge>
                              ) : null}
                              <MythBadge tone={member.role === 'school_admin' ? 'gold' : 'cobalt'}>
                                {member.role === 'school_admin' ? 'School Admin' : 'Teacher'}
                              </MythBadge>
                              <MythBadge tone={isRevoked ? 'locked' : 'olive'}>
                                {isRevoked ? 'Revoked' : 'Active'}
                              </MythBadge>
                            </div>
                            <p className="mt-1 text-xs font-bold text-aegean-navy-muted tabular-nums">
                              {member.classCount} {member.classCount === 1 ? 'Class' : 'Classes'} •{' '}
                              {member.studentCount}{' '}
                              {member.studentCount === 1 ? 'Student' : 'Students'}
                            </p>
                          </div>

                          {school.role === 'school_admin' && !member.isSelf ? (
                            <MythButton
                              variant={isRevoked ? 'olive' : 'danger'}
                              size="sm"
                              disabled={isUpdating}
                              icon={
                                isRevoked ? (
                                  <RotateCcw className="h-3.5 w-3.5" />
                                ) : (
                                  <ShieldOff className="h-3.5 w-3.5" />
                                )
                              }
                              onClick={() => void handleToggleStaffStatus(member)}
                              className="shrink-0 self-start sm:self-center"
                            >
                              {isUpdating
                                ? 'Updating...'
                                : isRevoked
                                  ? 'Restore Access'
                                  : 'Revoke Access'}
                            </MythButton>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              </MythCard>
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
          <LegalFooter className="mt-8" />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (< md, pinned at bottom) */}
      <nav
        aria-label="Teacher Portal mobile navigation"
        className="shrink-0 z-30 flex items-center gap-1 overflow-x-auto border-t-2 border-[#2A4E7E] bg-aegean-navy px-1.5 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`myth-tactile relative flex min-h-[42px] min-w-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[11px] px-1 py-0.5 text-[10px] font-black ${
                isActive ? 'myth-btn-gold' : 'myth-btn-navy'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
              <span className="truncate">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Create New Class Modal */}
      <MythModal
        open={showNewClassModal}
        onClose={() => setShowNewClassModal(false)}
        ariaLabelledBy="new-class-modal-title"
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="new-class-modal-title" className="text-xl font-black text-aegean-navy">
              Create New Classroom
            </h2>
            <p className="text-xs font-bold text-aegean-navy-muted">
              Under {school.name} ({school.countryCode})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewClassModal(false)}
            aria-label="Close new class modal"
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleCreateClassroomSubmit(e)}
          className="mt-4 flex flex-col gap-4"
        >
          <div>
            <label
              htmlFor="modal-class-name"
              className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Class Name
            </label>
            <input
              id="modal-class-name"
              type="text"
              required
              value={classNameInput}
              onChange={(e) => setClassNameInput(e.target.value)}
              placeholder="e.g. Year 3 – Aegean Dolphins"
              className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="modal-teacher-display"
              className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Teacher Display Name
            </label>
            <input
              id="modal-teacher-display"
              type="text"
              required
              value={teacherDisplayInput}
              onChange={(e) => {
                setTeacherDisplayTouched(true);
                setTeacherDisplayInput(e.target.value);
              }}
              placeholder="e.g. Ms. Georgiou"
              className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <MythButton
              variant="white"
              size="portal"
              onClick={() => setShowNewClassModal(false)}
            >
              Cancel
            </MythButton>
            <MythButton
              type="submit"
              variant="cobalt"
              size="portal"
              disabled={creatingClass}
              icon={<Plus className="h-4 w-4" />}
            >
              {creatingClass ? 'Creating...' : 'Create Classroom'}
            </MythButton>
          </div>
        </form>
      </MythModal>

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
              placeholder="Share an update about today's Odyssey adventures or upcoming Term releases..."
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
                    Remove Release for {relockTargetLevel.titleEl}?
                  </h2>
                  <p className="text-xs font-bold text-aegean-cobalt">
                    {relockTargetLevel.title} • {relockTargetLevel.skillTopicEl}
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
      {schoolBrandingModal}
      <PrintableInviteSheetModal
        open={Boolean(qrFlyerTarget)}
        onClose={() => setQrFlyerTarget(null)}
        schoolName={school.name}
        schoolLogoUrl={school.logoUrl}
        className={classroom.className}
        teacherDisplayName={classroom.teacherDisplayName}
        inviteCode={qrFlyerTarget?.inviteCode ?? classroom.classCode}
        inviteUrl={qrFlyerTarget?.inviteUrl ?? shareableClassUrl}
        childHintName={qrFlyerTarget?.childHintName ?? null}
      />
    </div>
  );
}

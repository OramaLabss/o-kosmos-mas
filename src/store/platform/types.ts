import type {
  AccountRole,
  AesopFable,
  ChildProfile,
  Classroom,
  ClassStoryPost,
  CurriculumLevel,
  FamilySettings,
  GreekWearable,
  LaurelPointEvent,
  LaurelSkill,
  MiniGameResult,
  MythicCompanion,
  ParentInviteSummary,
  ReleaseStatus,
  SchoolOnboardingRequest,
  SchoolSummary,
  VocabularyWord,
  WeeklyQuest,
  WeeklyQuestType,
} from '../../core/types';
import type { ParentPinResult } from '../../services/accountServices';
import { setAudioMuted } from '../../services/mythAudio';
import type { AuthSessionSummary } from '../../services/platformSupabase';

const LEGACY_DEMO_STORAGE_KEY = 'mythiko-chorio-platform-v1';
const PREFS_STORAGE_KEY = 'mythiko-chorio-prefs-v2';
const PENDING_INVITE_SESSION_KEY = 'mythiko-pending-invite-v1';

export const DEFAULT_FAMILY_SETTINGS: FamilySettings = {
  parentName: 'Parent',
  parentPin: '1234',
  dailyLimitMinutes: 45,
  dailyLimitEnabled: true,
  bedtimeStoryTime: '19:30',
  bedtimeModeEnabled: true,
};

function loadInitialSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // Purge legacy unauthenticated demo cache so visitors never see stale seed data
    window.localStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { soundMuted?: boolean };
    return Boolean(parsed.soundMuted);
  } catch {
    return false;
  }
}

export const INITIAL_SOUND_MUTED = loadInitialSoundMuted();
setAudioMuted(INITIAL_SOUND_MUTED);

export function saveSoundMuted(soundMuted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ soundMuted }));
  } catch {
    // Ignore private mode storage limits
  }
}

export function loadInitialPendingInvite(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(PENDING_INVITE_SESSION_KEY);
    return val ? val.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export function savePendingInvite(code: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (code && code.trim()) {
      window.sessionStorage.setItem(PENDING_INVITE_SESSION_KEY, code.trim().toUpperCase());
    } else {
      window.sessionStorage.removeItem(PENDING_INVITE_SESSION_KEY);
    }
  } catch {
    // Ignore storage limits
  }
}

export interface AccountDataSlice {
  family: FamilySettings;
  children: ChildProfile[];
  activeChildId: string;
  school: SchoolSummary | null;
  classrooms: Classroom[];
  classroom: Classroom | null;
  parentInvites: ParentInviteSummary[];
  laurelEvents: LaurelPointEvent[];
  classStoryPosts: ClassStoryPost[];
  accountRole: AccountRole | null;
  isPlatformAdmin: boolean;
  accountDisplayName: string;
  pendingSchoolRequest: SchoolOnboardingRequest | null;
  cloudFamilyId: string | null;
  teacherOwnsCloudClassroom: boolean;
  parentGateUnlocked: boolean;
  /** null = unknown/not loaded, false = parent must create a PIN, true = PIN exists server-side */
  parentPinSet: boolean | null;
  weeklyQuests: WeeklyQuest[];
}

export const EMPTY_ACCOUNT_STATE: AccountDataSlice = {
  family: { ...DEFAULT_FAMILY_SETTINGS },
  children: [],
  activeChildId: '',
  school: null,
  classrooms: [],
  classroom: null,
  parentInvites: [],
  laurelEvents: [],
  classStoryPosts: [],
  accountRole: null,
  isPlatformAdmin: false,
  accountDisplayName: '',
  pendingSchoolRequest: null,
  cloudFamilyId: null,
  teacherOwnsCloudClassroom: false,
  parentGateUnlocked: false,
  parentPinSet: null,
  weeklyQuests: [],
};

export interface PlatformStoreState extends AccountDataSlice {
  soundMuted: boolean;
  authInitialized: boolean;
  authUser: AuthSessionSummary | null;
  pendingInviteCode: string | null;
  cloudCatalogReady: boolean;
  cloudSyncing: boolean;
  cloudLevels: CurriculumLevel[];
  cloudFables: AesopFable[];
  cloudVocabularyWords: VocabularyWord[];
  cloudWordCount: number;

  hydratePublicCatalog: () => Promise<void>;
  setAuthInitialized: (ready: boolean) => void;
  setPendingInviteCode: (code: string | null) => void;
  setAuthSession: (user: AuthSessionSummary | null) => Promise<void>;
  refreshCloudState: () => Promise<void>;
  signOutAndReset: () => Promise<void>;

  createSchool: (input: {
    schoolName: string;
    countryCode?: string;
    logoFile?: File | null;
  }) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>;
  updateSchoolBranding: (input: {
    schoolName?: string;
    logoFile?: File | null;
    clearLogo?: boolean;
  }) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>;
  joinSchoolByCode: (
    joinCode: string,
  ) => Promise<{ ok: boolean; school?: SchoolSummary; error?: string }>;
  requestSchoolOnboarding: (input: {
    schoolName: string;
    countryCode?: string;
    requestedDomain?: string | null;
    estimatedTeachers?: number | null;
    estimatedStudents?: number | null;
    notes?: string | null;
  }) => Promise<{ ok: boolean; request?: SchoolOnboardingRequest; error?: string }>;
  resolveSchoolAccess: () => Promise<{
    ok: boolean;
    matched: boolean;
    autoLinked?: boolean;
    school?: SchoolSummary | null;
    error?: string;
  }>;
  createTeacherClassroom: (input: {
    schoolName: string;
    className: string;
    teacherDisplayName: string;
  }) => Promise<{ ok: boolean; classCode?: string; error?: string }>;
  selectClassroom: (classroomId: string) => Promise<void>;
  createParentInvite: (input?: {
    invitedEmail?: string;
    childHintName?: string;
  }) => Promise<{ ok: boolean; invite?: ParentInviteSummary; error?: string }>;

  selectChild: (childId: string) => void;
  addChild: (input: {
    displayName: string;
    age: number;
    wearable: GreekWearable;
    companion: MythicCompanion;
    classCode?: string;
  }) => Promise<{ ok: boolean; linkedToClass: boolean; error?: string }>;
  linkChildToClassCode: (
    childId: string,
    rawCode: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  unlinkChildFromClass: (childId: string) => void;
  completeLevel: (childId: string, levelId: string, stars?: number) => void;
  recordMiniGameResult: (childId: string, result: MiniGameResult) => void;
  awardStoryCompletion: (childId: string, storyId: string, stars?: number) => void;
  unlockTrophyWithStars: (childId: string, trophyId: string) => { ok: boolean; error?: string };
  unlockVillagePropWithStars: (childId: string, propId: string) => { ok: boolean; error?: string };
  setClassReleaseStatus: (
    levelId: string,
    status: ReleaseStatus,
    releaseAt?: string | null,
    dueAt?: string | null,
  ) => void;
  unlockLevel: (levelId: string, dueAtIso?: string | null) => void;
  scheduleLevelRelease: (levelId: string, releaseAtIso: string, dueAtIso?: string | null) => void;
  scheduleBatchLevelRelease: (
    levelIds: string[],
    releaseAtIso: string,
    dueAtIso?: string | null,
  ) => void;
  lockLevel: (levelId: string) => void;
  removeLevelRelease: (levelId: string) => void;
  awardLaurelPoints: (
    studentId: string,
    skillName: LaurelSkill,
    points?: number,
    note?: string,
  ) => void;
  postClassStory: (message: string) => void;
  updateFamilySettings: (patch: Partial<FamilySettings>) => void;
  toggleSoundMuted: () => void;
  unlockParentGate: () => void;
  lockParentGate: () => void;
  resetAccountState: () => void;

  refreshParentPinStatus: () => Promise<void>;
  /** Server-verified PIN check. Unlocks the Parent Gate on success. */
  verifyParentPin: (pin: string) => Promise<ParentPinResult>;
  /** Create (first time) or change (requires currentPin) the Parent PIN. */
  setParentPin: (newPin: string, currentPin?: string) => Promise<ParentPinResult>;

  refreshWeeklyQuests: () => Promise<void>;
  createWeeklyQuest: (input: {
    questType: WeeklyQuestType;
    targetId: string;
    titleEl: string;
    titleEn: string;
    teacherNote?: string;
    startsOn?: string;
    endsOn?: string;
  }) => Promise<{ ok: boolean; quest?: WeeklyQuest; error?: string }>;
  deleteWeeklyQuest: (questId: string) => Promise<boolean>;
}

export type PlatformSliceCreator<T> = (
  set: (
    partial:
      | PlatformStoreState
      | Partial<PlatformStoreState>
      | ((state: PlatformStoreState) => PlatformStoreState | Partial<PlatformStoreState>),
  ) => void,
  get: () => PlatformStoreState,
) => T;

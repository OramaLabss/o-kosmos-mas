import { create } from 'zustand';
import { AESOP_FABLES, CURRICULUM_LEVELS } from '../core/levelRelease';
import { DEFAULT_VOCABULARY_WORDS } from '../core/miniGamesEngine';
import { VILLAGE_TROPHIES, isTrophyUnlockedForChild } from '../core/villageTrophies';
import { VILLAGE_STAR_PROPS, isVillagePropUnlocked } from '../core/villageStarShop';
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
} from '../core/types';
import {
  createCloudChildProfile,
  createCloudParentInvite,
  createCloudSchool,
  createCloudTeacherClassroom,
  deleteClassLevelRelease,
  fetchSharedCatalog,
  hydrateCloudAccountState,
  isUuid,
  joinCloudSchoolByCode,
  linkCloudChildByClassCode,
  persistCloudLevelCompletion,
  persistCloudMiniGameScore,
  postCloudClassStory,
  recordCloudLaurelAward,
  signOutAccount,
  unlinkCloudChildFromClass,
  updateCloudFamilySettings,
  updateCloudSchoolBranding,
  uploadSchoolLogoFile,
  upsertClassLevelRelease,
  type AuthSessionSummary,
} from '../services/platformSupabase';
import {
  resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest,
} from '../services/platformAdmin';
import {
  checkParentPin,
  createCloudWeeklyQuest,
  deleteCloudWeeklyQuest,
  fetchActiveWeeklyQuests,
  fetchParentPinStatus,
  saveParentPin,
  type ParentPinResult,
} from '../services/accountServices';

const LEGACY_DEMO_STORAGE_KEY = 'mythiko-chorio-platform-v1';
const PREFS_STORAGE_KEY = 'mythiko-chorio-prefs-v2';
const PENDING_INVITE_SESSION_KEY = 'mythiko-pending-invite-v1';

const DEFAULT_FAMILY_SETTINGS: FamilySettings = {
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

function saveSoundMuted(soundMuted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ soundMuted }));
  } catch {
    // Ignore private mode storage limits
  }
}

function loadInitialPendingInvite(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(PENDING_INVITE_SESSION_KEY);
    return val ? val.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

function savePendingInvite(code: string | null): void {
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

export const usePlatformStore = create<PlatformStoreState>((set, get) => ({
  ...EMPTY_ACCOUNT_STATE,
  soundMuted: loadInitialSoundMuted(),
  authInitialized: false,
  authUser: null,
  pendingInviteCode: loadInitialPendingInvite(),
  cloudCatalogReady: false,
  cloudSyncing: false,
  cloudLevels: CURRICULUM_LEVELS,
  cloudFables: AESOP_FABLES,
  cloudVocabularyWords: DEFAULT_VOCABULARY_WORDS,
  cloudWordCount: DEFAULT_VOCABULARY_WORDS.length,

  hydratePublicCatalog: async () => {
    const bundle = await fetchSharedCatalog('ages_4_7');
    if (!bundle) return;
    set({
      cloudCatalogReady: true,
      cloudLevels: bundle.levels.length > 0 ? bundle.levels : CURRICULUM_LEVELS,
      cloudFables: bundle.fables.length > 0 ? bundle.fables : AESOP_FABLES,
      cloudVocabularyWords:
        bundle.vocabularyWords.length > 0 ? bundle.vocabularyWords : DEFAULT_VOCABULARY_WORDS,
      cloudWordCount:
        bundle.wordCount > 0 ? bundle.wordCount : DEFAULT_VOCABULARY_WORDS.length,
    });
  },

  setAuthInitialized: (ready) => set({ authInitialized: ready }),

  setPendingInviteCode: (code) => {
    const normalized = code && code.trim() ? code.trim().toUpperCase() : null;
    savePendingInvite(normalized);
    set({ pendingInviteCode: normalized });
  },

  refreshCloudState: async () => {
    const user = get().authUser;
    if (!user) return;
    const preferredClassroomId = get().classroom?.id ?? null;
    set({ cloudSyncing: true });
    try {
      const snap = await hydrateCloudAccountState(user.userId, preferredClassroomId);
      if (!snap) return;

      // Preserve any pending invite from sessionStorage or verified auth metadata (until parent links a child)
      const nextPendingInvite =
        get().pendingInviteCode ??
        (snap.accountRole === 'parent' && snap.children.length === 0 ? snap.pendingInviteCode : null);
      if (nextPendingInvite && nextPendingInvite !== get().pendingInviteCode) {
        savePendingInvite(nextPendingInvite);
      }

      set((s) => ({
        accountRole: snap.accountRole,
        isPlatformAdmin: snap.isPlatformAdmin,
        accountDisplayName: snap.displayName,
        pendingInviteCode: nextPendingInvite,
        pendingSchoolRequest: snap.pendingSchoolRequest,
        cloudFamilyId: snap.familyId,
        teacherOwnsCloudClassroom: snap.teacherOwnsClassroom,
        family: snap.familyPatch ? { ...DEFAULT_FAMILY_SETTINGS, ...snap.familyPatch } : s.family,
        children: snap.children,
        activeChildId:
          snap.children.length > 0
            ? snap.children.some((c) => c.id === s.activeChildId)
              ? s.activeChildId
              : snap.children[0].id
            : '',
        school: snap.school,
        classrooms: snap.classrooms,
        classroom: snap.classroom,
        parentInvites: snap.parentInvites,
        laurelEvents: snap.laurelEvents,
        classStoryPosts: snap.classStoryPosts,
      }));

      await Promise.all([
        get().refreshWeeklyQuests(),
        snap.accountRole === 'parent' ? get().refreshParentPinStatus() : Promise.resolve(),
      ]);
    } finally {
      set({ cloudSyncing: false });
    }
  },

  setAuthSession: async (user) => {
    if (!user) {
      set({
        ...EMPTY_ACCOUNT_STATE,
        authUser: null,
        authInitialized: true,
        cloudSyncing: false,
      });
      return;
    }
    set({ authUser: user });
    await get().refreshCloudState();
    set({ authInitialized: true });
  },

  signOutAndReset: async () => {
    await signOutAccount();
    savePendingInvite(null);
    set({
      ...EMPTY_ACCOUNT_STATE,
      authUser: null,
      pendingInviteCode: null,
      authInitialized: true,
      cloudSyncing: false,
    });
  },

  createSchool: async ({ schoolName, countryCode, logoFile }) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }

    let logoUrl: string | null = null;
    if (logoFile) {
      const uploaded = await uploadSchoolLogoFile(user.userId, logoFile);
      if (!uploaded.ok || !uploaded.publicUrl) {
        return { ok: false, error: uploaded.error ?? 'Could not upload school logo.' };
      }
      logoUrl = uploaded.publicUrl;
    }

    const res = await createCloudSchool({ schoolName, countryCode, logoUrl });
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }
    set({ school: res.school });
    return { ok: true, school: res.school };
  },

  updateSchoolBranding: async ({ schoolName, logoFile, clearLogo }) => {
    const { authUser, school } = get();
    if (!authUser || !school) {
      return { ok: false, error: 'Active school required.' };
    }

    let logoUrl: string | null | undefined;
    if (logoFile) {
      const uploaded = await uploadSchoolLogoFile(authUser.userId, logoFile);
      if (!uploaded.ok || !uploaded.publicUrl) {
        return { ok: false, error: uploaded.error ?? 'Could not upload school logo.' };
      }
      logoUrl = uploaded.publicUrl;
    }

    const res = await updateCloudSchoolBranding({
      schoolId: school.id,
      schoolName,
      logoUrl,
      clearLogo,
    });
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }

    const updated = res.school;
    set((s) => ({
      school: updated,
      classroom: s.classroom
        ? {
            ...s.classroom,
            schoolName: updated.name,
            schoolLogoUrl: updated.logoUrl ?? null,
          }
        : null,
      classrooms: s.classrooms.map((c) => ({
        ...c,
        schoolName: updated.name,
        schoolLogoUrl: updated.logoUrl ?? null,
      })),
    }));

    return { ok: true, school: updated };
  },

  joinSchoolByCode: async (joinCode) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await joinCloudSchoolByCode(joinCode);
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }
    set({ school: res.school, pendingSchoolRequest: null });
    return { ok: true, school: res.school };
  },

  requestSchoolOnboarding: async (input) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await submitSchoolOnboardingRequest(input);
    if (!res.ok || !res.request) {
      return { ok: false, error: res.error };
    }
    set({ pendingSchoolRequest: res.request });
    return { ok: true, request: res.request };
  },

  resolveSchoolAccess: async () => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, matched: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await resolveTeacherSchoolAccess();
    if (!res.ok) {
      return { ok: false, matched: false, error: res.error };
    }
    if (res.matched && res.school) {
      set({ school: res.school, pendingSchoolRequest: null });
      await get().refreshCloudState();
      return { ok: true, matched: true, autoLinked: res.autoLinked, school: res.school };
    }
    set({ pendingSchoolRequest: res.pendingRequest ?? null });
    return { ok: true, matched: false };
  },

  createTeacherClassroom: async ({ schoolName, className, teacherDisplayName }) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const activeSchool = get().school;
    const res = await createCloudTeacherClassroom({
      teacherUserId: user.userId,
      schoolId: activeSchool?.id ?? null,
      schoolName: activeSchool?.name || schoolName,
      schoolLogoUrl: activeSchool?.logoUrl ?? null,
      className,
      teacherDisplayName: teacherDisplayName || get().accountDisplayName || 'Teacher',
    });
    if (!res.ok || !res.classroom) {
      return { ok: false, error: res.error };
    }
    const created = res.classroom;
    set((s) => ({
      classroom: created,
      classrooms: [created, ...s.classrooms.filter((c) => c.id !== created.id)],
      parentInvites: [],
      laurelEvents: [],
      classStoryPosts: [],
      teacherOwnsCloudClassroom: true,
    }));
    return { ok: true, classCode: created.classCode };
  },

  selectClassroom: async (classroomId) => {
    const target = get().classrooms.find((c) => c.id === classroomId);
    if (!target) return;
    set({ classroom: target });
    if (get().authUser) {
      await get().refreshCloudState();
    }
  },

  createParentInvite: async (input) => {
    const { authUser, classroom, school } = get();
    if (!authUser || !classroom) {
      return { ok: false, error: 'Create or select a classroom first.' };
    }
    const res = await createCloudParentInvite({
      classroomId: classroom.id,
      schoolId: classroom.schoolId ?? school?.id ?? null,
      createdByUserId: authUser.userId,
      invitedEmail: input?.invitedEmail,
      childHintName: input?.childHintName,
    });
    if (!res.ok || !res.invite) {
      return { ok: false, error: res.error };
    }
    set((s) => ({
      parentInvites: [res.invite!, ...s.parentInvites],
    }));
    return { ok: true, invite: res.invite };
  },

  selectChild: (childId) => {
    set({ activeChildId: childId });
  },

  addChild: async ({ displayName, age, wearable, companion, classCode }) => {
    const cleanName = displayName.trim();
    if (!cleanName) {
      return { ok: false, linkedToClass: false, error: 'Please enter a name for your explorer.' };
    }
    const normalizedCode = (classCode ?? '').trim().toUpperCase();
    const { cloudFamilyId, classroom } = get();

    // Cloud-backed parent account path (production)
    if (cloudFamilyId) {
      const cloudChildId = await createCloudChildProfile({
        familyId: cloudFamilyId,
        displayName: cleanName,
        age,
        wearable,
        companion,
      });
      if (!cloudChildId) {
        return {
          ok: false,
          linkedToClass: false,
          error: "We couldn't save your child's profile right now. Please try again in a moment.",
        };
      }

      const newChild: ChildProfile = {
        id: cloudChildId,
        displayName: cleanName,
        age,
        classroomId: null,
        wearable,
        companion,
        starBalance: 0,
        laurelPoints: 0,
        dailyMinutesToday: 0,
        completedLevelIds: [],
        levelStars: {},
        unlockedGifts: [],
      };

      set((state) => ({
        children: [...state.children, newChild],
        activeChildId: cloudChildId,
      }));

      let linkedToClass = false;
      let linkError: string | undefined;
      if (normalizedCode) {
        const linkRes = await linkCloudChildByClassCode(cloudChildId, normalizedCode);
        if (linkRes.ok) {
          linkedToClass = true;
          savePendingInvite(null);
          set({ pendingInviteCode: null });
          await get().refreshCloudState();
        } else {
          linkError = linkRes.error;
        }
      }

      return { ok: true, linkedToClass, error: linkError };
    }

    // Local / unit-test in-memory path (no seed data)
    const matchesLocalClass =
      Boolean(normalizedCode) &&
      Boolean(classroom) &&
      normalizedCode === classroom!.classCode.toUpperCase();

    const tempId = `child-${Date.now()}`;
    const newChild: ChildProfile = {
      id: tempId,
      displayName: cleanName,
      age,
      classroomId: matchesLocalClass && classroom ? classroom.id : null,
      wearable,
      companion,
      starBalance: 0,
      laurelPoints: 0,
      dailyMinutesToday: 0,
      completedLevelIds: [],
      levelStars: {},
      unlockedGifts: [],
    };

    set((state) => ({
      children: [...state.children, newChild],
      activeChildId: newChild.id,
    }));

    return { ok: true, linkedToClass: matchesLocalClass };
  },

  linkChildToClassCode: async (childId, rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, error: 'Please enter a class code or invite code.' };

    const { classroom, authUser } = get();

    // Production cloud linking: validates against BOTH parent_invites.invite_code AND classrooms.class_code
    if (authUser && isUuid(childId)) {
      const res = await linkCloudChildByClassCode(childId, code);
      if (!res.ok) {
        return { ok: false, error: res.error ?? `Code "${code}" not found.` };
      }
      savePendingInvite(null);
      set({ pendingInviteCode: null });
      await get().refreshCloudState();
      return { ok: true };
    }

    // Local / unit-test fallback
    if (!classroom || code !== classroom.classCode.toUpperCase()) {
      return { ok: false, error: `Class code "${code}" not found.` };
    }
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId ? { ...c, classroomId: classroom.id } : c,
      ),
    }));
    return { ok: true };
  },

  unlinkChildFromClass: (childId) => {
    set((state) => ({
      children: state.children.map((c) => (c.id === childId ? { ...c, classroomId: null } : c)),
    }));

    if (get().authUser && isUuid(childId)) {
      void unlinkCloudChildFromClass(childId, get().cloudFamilyId).then(() => {
        void get().refreshCloudState();
      });
    }
  },

  completeLevel: (childId, levelId, stars = 3) => {
    const levels = get().cloudLevels.length > 0 ? get().cloudLevels : CURRICULUM_LEVELS;
    const level = levels.find((l) => l.id === levelId);
    let updatedBalance = 0;

    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        const alreadyDone = c.completedLevelIds.includes(levelId);
        const prevStars = c.levelStars[levelId] ?? 0;
        const nextStars = Math.max(prevStars, stars);
        const earnedDelta = Math.max(0, nextStars - prevStars);
        const nextGifts =
          level?.rewardGiftLabel && !c.unlockedGifts.includes(level.rewardGiftLabel)
            ? [...c.unlockedGifts, level.rewardGiftLabel]
            : c.unlockedGifts;
        updatedBalance = c.starBalance + (alreadyDone ? earnedDelta : nextStars);

        return {
          ...c,
          completedLevelIds: alreadyDone ? c.completedLevelIds : [...c.completedLevelIds, levelId],
          levelStars: { ...c.levelStars, [levelId]: nextStars },
          starBalance: updatedBalance,
          unlockedGifts: nextGifts,
        };
      }),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudLevelCompletion({
        childId,
        levelId,
        islandId: level?.islandName.toLowerCase().replace(/\s+/g, '_') ?? levelId,
        starsEarned: stars,
        newStarBalance: updatedBalance,
        souvenir: level?.rewardGiftLabel
          ? {
              type: level.id,
              labelEl: level.rewardGiftLabelEl,
              labelEn: level.rewardGiftLabel,
            }
          : undefined,
      });
    }
  },

  recordMiniGameResult: (childId, result) => {
    let updatedBalance = 0;
    const starsToAdd = Math.max(1, Math.min(3, Math.round(result.starsEarned)));

    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        updatedBalance = c.starBalance + starsToAdd;
        const nextGifts =
          result.souvenir && !c.unlockedGifts.includes(result.souvenir.labelEn)
            ? [...c.unlockedGifts, result.souvenir.labelEn]
            : c.unlockedGifts;
        return {
          ...c,
          starBalance: updatedBalance,
          unlockedGifts: nextGifts,
        };
      }),
    }));

    if (result.levelId) {
      get().completeLevel(childId, result.levelId, starsToAdd);
    }

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result,
        newStarBalance: updatedBalance,
      });
    }
  },

  awardStoryCompletion: (childId, storyId, stars = 2) => {
    let updatedBalance = 0;
    const safeStars = Math.max(1, Math.min(3, Math.round(stars)));
    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        updatedBalance = c.starBalance + safeStars;
        return {
          ...c,
          starBalance: updatedBalance,
        };
      }),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'story_time',
          levelId: `story_${storyId}`,
          starsEarned: safeStars,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 60,
          hintsUsed: 0,
          attempts: 1,
        },
        newStarBalance: updatedBalance,
      });
    }
  },

  unlockTrophyWithStars: (childId, trophyId) => {
    const trophy = VILLAGE_TROPHIES.find((t) => t.id === trophyId);
    if (!trophy) return { ok: false, error: 'Trophy not found.' };
    const child = get().children.find((c) => c.id === childId);
    if (!child) return { ok: false, error: 'Explorer profile not found.' };
    if (isTrophyUnlockedForChild(child, trophy)) {
      return { ok: true };
    }
    if (child.starBalance < trophy.starCost) {
      return {
        ok: false,
        error: `Needs ${trophy.starCost} ★ (you have ${child.starBalance} ★).`,
      };
    }

    const updatedBalance = Math.max(0, child.starBalance - trophy.starCost);
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId
          ? {
              ...c,
              starBalance: updatedBalance,
              unlockedGifts: [...c.unlockedGifts, trophy.giftNameEn],
            }
          : c,
      ),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'open_world_village',
          levelId: `trophy_${trophy.id}`,
          starsEarned: 1,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 1,
          hintsUsed: 0,
          attempts: 1,
          souvenir: {
            type: trophy.id,
            labelEl: trophy.giftNameEl,
            labelEn: trophy.giftNameEn,
          },
        },
        newStarBalance: updatedBalance,
      });
    }

    return { ok: true };
  },

  unlockVillagePropWithStars: (childId, propId) => {
    const prop = VILLAGE_STAR_PROPS.find((p) => p.id === propId);
    if (!prop) return { ok: false, error: 'Village prop not found.' };
    const child = get().children.find((c) => c.id === childId);
    if (!child) return { ok: false, error: 'Explorer profile not found.' };
    if (isVillagePropUnlocked(child, prop)) {
      return { ok: true };
    }
    if (child.starBalance < prop.starCost) {
      return {
        ok: false,
        error: `Needs ${prop.starCost} ★ (you have ${child.starBalance} ★).`,
      };
    }

    const updatedBalance = Math.max(0, child.starBalance - prop.starCost);
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId
          ? {
              ...c,
              starBalance: updatedBalance,
              unlockedGifts: [...c.unlockedGifts, prop.id],
            }
          : c,
      ),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'open_world_village',
          levelId: `village_prop_${prop.id}`,
          starsEarned: 1,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 1,
          hintsUsed: 0,
          attempts: 1,
          souvenir: {
            type: prop.id,
            labelEl: prop.nameEl,
            labelEn: prop.nameEn,
          },
        },
        newStarBalance: updatedBalance,
      });
    }

    return { ok: true };
  },

  setClassReleaseStatus: (levelId, status, releaseAt = null, dueAt = null) => {
    if (status === 'locked') {
      get().lockLevel(levelId);
      return;
    }
    const active = get().classroom;
    if (!active) return;

    const resolvedReleaseAt =
      status === 'scheduled' ? (releaseAt ?? '2026-10-14T08:00:00Z') : releaseAt;
    const existingDueAt = active.releases[levelId]?.dueAt ?? null;
    const resolvedDueAt = dueAt ?? existingDueAt;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status: 'locked' as ReleaseStatus,
        releaseAt: null,
        dueAt: null,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status,
            releaseAt: resolvedReleaseAt,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, status, resolvedReleaseAt, resolvedDueAt);
    }
  },

  unlockLevel: (levelId, dueAtIso = null) => {
    const active = get().classroom;
    if (!active) return;

    const releaseAt = new Date().toISOString();
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status: 'unlocked' as ReleaseStatus,
        releaseAt,
        dueAt: resolvedDueAt,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status: 'unlocked',
            releaseAt,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, 'unlocked', releaseAt, resolvedDueAt);
    }
  },

  scheduleLevelRelease: (levelId, releaseAtIso, dueAtIso = null) => {
    const active = get().classroom;
    if (!active) return;

    const status: ReleaseStatus = new Date(releaseAtIso) <= new Date() ? 'unlocked' : 'scheduled';
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status,
        releaseAt: releaseAtIso,
        dueAt: resolvedDueAt,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status,
            releaseAt: releaseAtIso,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, status, releaseAtIso, resolvedDueAt);
    }
  },

  scheduleBatchLevelRelease: (levelIds, releaseAtIso, dueAtIso = null) => {
    const active = get().classroom;
    if (!active || levelIds.length === 0) return;

    const status: ReleaseStatus = new Date(releaseAtIso) <= new Date() ? 'unlocked' : 'scheduled';
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const nextReleases = { ...state.classroom.releases };
      for (const levelId of levelIds) {
        const existing = nextReleases[levelId] ?? {
          levelId,
          status,
          releaseAt: releaseAtIso,
          dueAt: resolvedDueAt,
          completedCount: 0,
          playingCount: 0,
        };
        nextReleases[levelId] = {
          ...existing,
          status,
          releaseAt: releaseAtIso,
          dueAt: resolvedDueAt,
        };
      }
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: nextReleases,
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      for (const levelId of levelIds) {
        void upsertClassLevelRelease(active.id, levelId, status, releaseAtIso, resolvedDueAt);
      }
    }
  },

  lockLevel: (levelId) => {
    const active = get().classroom;
    if (!active) return;

    set((state) => {
      if (!state.classroom) return state;
      const nextReleases = { ...state.classroom.releases };
      delete nextReleases[levelId];
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: nextReleases,
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void deleteClassLevelRelease(active.id, levelId);
    }
  },

  removeLevelRelease: (levelId) => {
    get().lockLevel(levelId);
  },

  awardLaurelPoints: (studentId, skillName, points = 1, note) => {
    const state = get();
    if (!state.classroom) return;
    const student = state.classroom.students.find((s) => s.id === studentId);
    if (!student) return;

    const eventNote = note?.trim() || `Earned +${points} ${skillName} Laurel Points in class!`;
    const newEvent: LaurelPointEvent = {
      id: `evt-${Date.now()}`,
      childId: student.linkedChildId ?? student.id,
      childName: student.displayName,
      skillName,
      points,
      note: eventNote,
      createdAtLabel: 'Just now',
    };

    const newPost: ClassStoryPost = {
      id: `post-${Date.now()}`,
      classroomId: state.classroom.id,
      authorName: state.classroom.teacherDisplayName,
      schoolName: state.classroom.schoolName,
      childName: student.displayName,
      message: `${student.displayName} earned +${points} ${skillName} Laurel Points — ${eventNote}`,
      createdAtLabel: 'Just now',
    };

    set((s) => {
      if (!s.classroom) return s;
      const updatedClassroom: Classroom = {
        ...s.classroom,
        students: s.classroom.students.map((st) =>
          st.id === studentId ? { ...st, laurelPoints: st.laurelPoints + points } : st,
        ),
      };
      return {
        classroom: updatedClassroom,
        classrooms: s.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
        children: s.children.map((c) =>
          student.linkedChildId && c.id === student.linkedChildId
            ? { ...c, laurelPoints: c.laurelPoints + points }
            : c,
        ),
        laurelEvents: [newEvent, ...s.laurelEvents],
        classStoryPosts: [newPost, ...s.classStoryPosts],
      };
    });

    if (
      state.authUser &&
      isUuid(state.classroom.id) &&
      isUuid(student.linkedChildId ?? student.id)
    ) {
      void recordCloudLaurelAward({
        classroomId: state.classroom.id,
        childId: student.linkedChildId ?? student.id,
        skillName,
        points,
        note: newPost.message,
        authorName: state.classroom.teacherDisplayName,
      });
    }
  },

  postClassStory: (message) => {
    const trimmed = message.trim();
    const { classroom, authUser } = get();
    if (!trimmed || !classroom) return;

    set((s) => {
      if (!s.classroom) return s;
      return {
        classStoryPosts: [
          {
            id: `post-${Date.now()}`,
            classroomId: s.classroom.id,
            authorName: s.classroom.teacherDisplayName,
            schoolName: s.classroom.schoolName,
            message: trimmed,
            createdAtLabel: 'Just now',
          },
          ...s.classStoryPosts,
        ],
      };
    });

    if (authUser && isUuid(classroom.id)) {
      void postCloudClassStory(classroom.id, classroom.teacherDisplayName, trimmed);
    }
  },

  updateFamilySettings: (patch) => {
    set((s) => ({ family: { ...s.family, ...patch } }));

    const fid = get().cloudFamilyId;
    if (get().authUser && fid) {
      void updateCloudFamilySettings(fid, patch);
    }
  },

  toggleSoundMuted: () => {
    const next = !get().soundMuted;
    saveSoundMuted(next);
    set({ soundMuted: next });
  },

  unlockParentGate: () => set({ parentGateUnlocked: true }),
  lockParentGate: () => set({ parentGateUnlocked: false }),

  resetAccountState: () => {
    set({ ...EMPTY_ACCOUNT_STATE });
  },

  refreshParentPinStatus: async () => {
    if (!get().authUser || get().accountRole !== 'parent') return;
    const res = await fetchParentPinStatus();
    if (res.ok) set({ parentPinSet: Boolean(res.pinSet) });
  },

  verifyParentPin: async (pin) => {
    const res = await checkParentPin(pin);
    if (res.ok) set({ parentGateUnlocked: true, parentPinSet: true });
    else if (res.pinSet === false) set({ parentPinSet: false });
    return res;
  },

  setParentPin: async (newPin, currentPin) => {
    const res = await saveParentPin(newPin, currentPin);
    if (res.ok) set({ parentPinSet: true, parentGateUnlocked: true });
    return res;
  },

  refreshWeeklyQuests: async () => {
    const cid = get().classroom?.id;
    if (!cid || !get().authUser) {
      set({ weeklyQuests: [] });
      return;
    }
    const quests = await fetchActiveWeeklyQuests(cid);
    // Ignore stale responses if the teacher switched class meanwhile
    if (get().classroom?.id === cid) set({ weeklyQuests: quests });
  },

  createWeeklyQuest: async (input) => {
    const { authUser, classroom } = get();
    if (!authUser || !classroom) return { ok: false, error: 'Select a classroom first.' };
    const res = await createCloudWeeklyQuest({
      ...input,
      classroomId: classroom.id,
      createdByUserId: authUser.userId,
    });
    if (res.ok) await get().refreshWeeklyQuests();
    return res;
  },

  deleteWeeklyQuest: async (questId) => {
    const ok = await deleteCloudWeeklyQuest(questId);
    if (ok) set((s) => ({ weeklyQuests: s.weeklyQuests.filter((q) => q.id !== questId) }));
    return ok;
  },
}));

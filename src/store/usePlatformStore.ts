import { create } from 'zustand';
import { AESOP_FABLES, CURRICULUM_LEVELS } from '../core/levelRelease';
import { DEFAULT_VOCABULARY_WORDS } from '../core/miniGamesEngine';
import { VILLAGE_TROPHIES, isTrophyUnlockedForChild } from '../core/villageTrophies';
import type {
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
  ReleaseStatus,
  VocabularyWord,
} from '../core/types';
import {
  createCloudChildProfile,
  createCloudTeacherClassroom,
  fetchSharedCatalog,
  hydrateCloudAccountState,
  isUuid,
  linkCloudChildByClassCode,
  persistCloudLevelCompletion,
  persistCloudMiniGameScore,
  postCloudClassStory,
  recordCloudLaurelAward,
  unlinkCloudChildFromClass,
  updateCloudFamilySettings,
  upsertCloudLevelRelease,
  type AuthSessionSummary,
} from '../services/platformSupabase';

const STORAGE_KEY = 'mythiko-chorio-platform-v1';

interface PersistedPlatformState {
  family: FamilySettings;
  children: ChildProfile[];
  activeChildId: string;
  classroom: Classroom;
  laurelEvents: LaurelPointEvent[];
  classStoryPosts: ClassStoryPost[];
  soundMuted: boolean;
}

const DEFAULT_CLASSROOM: Classroom = {
  id: 'class-oak-204',
  schoolName: 'Oakwood Primary',
  className: 'Year 2',
  teacherDisplayName: 'Ms. Patel',
  classCode: 'OAK-204',
  activeTerm: 2,
  totalStudents: 24,
  connectedFamilies: 22,
  releases: {
    'level-1': { levelId: 'level-1', status: 'unlocked', releaseAt: null, completedCount: 24, playingCount: 0 },
    'level-2': { levelId: 'level-2', status: 'unlocked', releaseAt: null, completedCount: 24, playingCount: 0 },
    'level-3': { levelId: 'level-3', status: 'unlocked', releaseAt: null, completedCount: 23, playingCount: 1 },
    'level-4': { levelId: 'level-4', status: 'unlocked', releaseAt: null, completedCount: 22, playingCount: 2 },
    'level-5': { levelId: 'level-5', status: 'unlocked', releaseAt: null, completedCount: 6, playingCount: 18 },
    'level-6': {
      levelId: 'level-6',
      status: 'scheduled',
      releaseAt: '2026-10-14T08:00:00Z',
      completedCount: 0,
      playingCount: 0,
    },
    'level-7': { levelId: 'level-7', status: 'locked', releaseAt: null, completedCount: 0, playingCount: 0 },
    'level-8': { levelId: 'level-8', status: 'locked', releaseAt: null, completedCount: 0, playingCount: 0 },
  },
  students: [
    {
      id: 'stu-elena',
      displayName: 'Elena',
      companion: 'athena_owl',
      wearable: 'laurel_wreath',
      laurelPoints: 18,
      statusLabel: 'Level 5 Active',
      linkedChildId: 'child-elena',
    },
    {
      id: 'stu-noah',
      displayName: 'Noah',
      companion: 'athena_owl',
      wearable: 'aegean_cap',
      laurelPoints: 15,
      statusLabel: 'Athena Owl',
    },
    {
      id: 'stu-priya',
      displayName: 'Priya',
      companion: 'baby_pegasus',
      wearable: 'sun_crown',
      laurelPoints: 17,
      statusLabel: 'Baby Pegasus',
    },
    {
      id: 'stu-sam',
      displayName: 'Sam',
      companion: 'aegean_dolphin',
      wearable: 'hermes_cap',
      laurelPoints: 14,
      statusLabel: 'Aegean Dolphin',
    },
  ],
};

const DEFAULT_PERSISTED: PersistedPlatformState = {
  family: {
    parentName: 'Maria',
    parentPin: '1234',
    dailyLimitMinutes: 45,
    dailyLimitEnabled: true,
    bedtimeStoryTime: '19:30',
    bedtimeModeEnabled: true,
  },
  children: [
    {
      id: 'child-elena',
      displayName: 'Elena',
      age: 7,
      classroomId: 'class-oak-204',
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
      starBalance: 24,
      laurelPoints: 18,
      dailyMinutesToday: 25,
      completedLevelIds: ['level-1', 'level-2', 'level-3', 'level-4'],
      levelStars: { 'level-1': 3, 'level-2': 3, 'level-3': 3, 'level-4': 3 },
      unlockedGifts: ['Cycladic Amphora Chest'],
    },
    {
      id: 'child-nikos',
      displayName: 'Nikos',
      age: 5,
      classroomId: null,
      wearable: 'hermes_cap',
      companion: 'baby_pegasus',
      starBalance: 14,
      laurelPoints: 12,
      dailyMinutesToday: 15,
      completedLevelIds: ['level-1', 'level-2'],
      levelStars: { 'level-1': 3, 'level-2': 3 },
      unlockedGifts: [],
    },
  ],
  activeChildId: 'child-elena',
  classroom: DEFAULT_CLASSROOM,
  laurelEvents: [
    {
      id: 'evt-1',
      childId: 'child-elena',
      childName: 'Elena',
      skillName: 'Perseverance',
      points: 2,
      note: 'Wonderful focus on Pattern Island!',
      createdAtLabel: 'Today, 3:15 PM',
    },
    {
      id: 'evt-2',
      childId: 'child-elena',
      childName: 'Elena',
      skillName: 'Curiosity',
      points: 1,
      note: 'Asked thoughtful questions about Greek shapes.',
      createdAtLabel: 'Yesterday',
    },
    {
      id: 'evt-3',
      childId: 'child-elena',
      childName: 'Elena',
      skillName: 'Kindness',
      points: 1,
      note: 'Helped a classmate during story sharing.',
      createdAtLabel: 'Mon',
    },
  ],
  classStoryPosts: [
    {
      id: 'post-1',
      classroomId: 'class-oak-204',
      authorName: 'Ms. Patel',
      schoolName: 'Oakwood Primary',
      childName: 'Elena',
      message: 'Elena earned +2 Perseverance Laurel Points on Pattern Island today — wonderful focus!',
      createdAtLabel: 'Today, 3:15 PM',
    },
    {
      id: 'post-2',
      classroomId: 'class-oak-204',
      authorName: 'Ms. Patel',
      schoolName: 'Oakwood Primary',
      message:
        'Term 2 Update: Level 5 (Isle of Patterns) is now unlocked for everyone! Level 6 (Isle of Fractions) will unlock Monday.',
      createdAtLabel: 'Yesterday',
    },
  ],
  soundMuted: false,
};

function loadInitialState(): PersistedPlatformState {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedPlatformState>;
    if (!parsed.children || parsed.children.length === 0) return DEFAULT_PERSISTED;
    return {
      ...DEFAULT_PERSISTED,
      ...parsed,
      family: { ...DEFAULT_PERSISTED.family, ...(parsed.family ?? {}) },
      classroom: { ...DEFAULT_CLASSROOM, ...(parsed.classroom ?? {}) },
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function persistState(state: PersistedPlatformState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage limits in private mode
  }
}

export interface PlatformStoreState extends PersistedPlatformState {
  parentGateUnlocked: boolean;
  authUser: AuthSessionSummary | null;
  cloudFamilyId: string | null;
  teacherOwnsCloudClassroom: boolean;
  cloudCatalogReady: boolean;
  cloudSyncing: boolean;
  cloudLevels: CurriculumLevel[];
  cloudFables: AesopFable[];
  cloudVocabularyWords: VocabularyWord[];
  cloudWordCount: number;
  hydratePublicCatalog: () => Promise<void>;
  setAuthSession: (user: AuthSessionSummary | null) => Promise<void>;
  refreshCloudState: () => Promise<void>;
  createTeacherClassroom: (input: {
    schoolName: string;
    className: string;
    teacherDisplayName: string;
  }) => Promise<{ ok: boolean; classCode?: string; error?: string }>;
  selectChild: (childId: string) => void;
  addChild: (input: {
    displayName: string;
    age: number;
    wearable: GreekWearable;
    companion: MythicCompanion;
    classCode?: string;
  }) => { ok: boolean; linkedToClass: boolean };
  linkChildToClassCode: (childId: string, rawCode: string) => { ok: boolean; error?: string };
  unlinkChildFromClass: (childId: string) => void;
  completeLevel: (childId: string, levelId: string, stars?: number) => void;
  recordMiniGameResult: (childId: string, result: MiniGameResult) => void;
  awardStoryCompletion: (childId: string, storyId: string, stars?: number) => void;
  unlockTrophyWithStars: (childId: string, trophyId: string) => { ok: boolean; error?: string };
  setClassReleaseStatus: (levelId: string, status: ReleaseStatus, releaseAt?: string | null) => void;
  awardLaurelPoints: (studentId: string, skillName: LaurelSkill, points?: number, note?: string) => void;
  postClassStory: (message: string) => void;
  updateFamilySettings: (patch: Partial<FamilySettings>) => void;
  toggleSoundMuted: () => void;
  unlockParentGate: () => void;
  lockParentGate: () => void;
  resetDemoData: () => void;
}

function snapshotPersisted(s: PlatformStoreState): PersistedPlatformState {
  return {
    family: s.family,
    children: s.children,
    activeChildId: s.activeChildId,
    classroom: s.classroom,
    laurelEvents: s.laurelEvents,
    classStoryPosts: s.classStoryPosts,
    soundMuted: s.soundMuted,
  };
}

const initial = loadInitialState();

export const usePlatformStore = create<PlatformStoreState>((set, get) => ({
  ...initial,
  parentGateUnlocked: false,
  authUser: null,
  cloudFamilyId: null,
  teacherOwnsCloudClassroom: false,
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

  refreshCloudState: async () => {
    const user = get().authUser;
    if (!user) return;
    set({ cloudSyncing: true });
    try {
      const snap = await hydrateCloudAccountState(user.userId);
      if (!snap) return;
      set((s) => ({
        cloudFamilyId: snap.familyId,
        teacherOwnsCloudClassroom: snap.teacherOwnsClassroom,
        family: snap.familyPatch ? { ...s.family, ...snap.familyPatch } : s.family,
        children: snap.children && snap.children.length > 0 ? snap.children : s.children,
        activeChildId:
          snap.children && snap.children.length > 0
            ? snap.children.some((c) => c.id === s.activeChildId)
              ? s.activeChildId
              : snap.children[0].id
            : s.activeChildId,
        classroom: snap.classroom ?? s.classroom,
        laurelEvents: snap.laurelEvents && snap.laurelEvents.length > 0 ? snap.laurelEvents : s.laurelEvents,
        classStoryPosts:
          snap.classStoryPosts && snap.classStoryPosts.length > 0
            ? snap.classStoryPosts
            : s.classStoryPosts,
      }));
    } finally {
      set({ cloudSyncing: false });
    }
  },

  setAuthSession: async (user) => {
    set({ authUser: user });
    if (!user) {
      set({ cloudFamilyId: null, teacherOwnsCloudClassroom: false });
      return;
    }
    await get().refreshCloudState();
  },

  createTeacherClassroom: async ({ schoolName, className, teacherDisplayName }) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to an EU Teacher account first.' };
    }
    const res = await createCloudTeacherClassroom({
      teacherUserId: user.userId,
      schoolName,
      className,
      teacherDisplayName,
    });
    if (!res.ok || !res.classroom) {
      return { ok: false, error: res.error };
    }
    set({
      classroom: res.classroom,
      teacherOwnsCloudClassroom: true,
    });
    persistState(snapshotPersisted(get()));
    return { ok: true, classCode: res.classroom.classCode };
  },

  selectChild: (childId) => {
    set({ activeChildId: childId });
    persistState(snapshotPersisted(get()));
  },

  addChild: ({ displayName, age, wearable, companion, classCode }) => {
    const cleanName = displayName.trim();
    if (!cleanName) return { ok: false, linkedToClass: false };
    const normalizedCode = (classCode ?? '').trim().toUpperCase();
    const matchesLocalClass = normalizedCode === get().classroom.classCode.toUpperCase();

    const tempId = `child-${Date.now()}`;
    const newChild: ChildProfile = {
      id: tempId,
      displayName: cleanName,
      age,
      classroomId: matchesLocalClass ? get().classroom.id : null,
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
    persistState(snapshotPersisted(get()));

    // Async EU Supabase cloud write when authenticated
    const familyId = get().cloudFamilyId;
    if (familyId) {
      void createCloudChildProfile({
        familyId,
        displayName: cleanName,
        age,
        wearable,
        companion,
      }).then(async (cloudChildId) => {
        if (!cloudChildId) return;
        set((s) => ({
          children: s.children.map((c) => (c.id === tempId ? { ...c, id: cloudChildId } : c)),
          activeChildId: s.activeChildId === tempId ? cloudChildId : s.activeChildId,
        }));
        if (normalizedCode) {
          const linkRes = await linkCloudChildByClassCode(cloudChildId, normalizedCode);
          if (linkRes.ok) {
            await get().refreshCloudState();
          }
        }
      });
    }

    return { ok: true, linkedToClass: matchesLocalClass };
  },

  linkChildToClassCode: (childId, rawCode) => {
    const code = rawCode.trim().toUpperCase();
    const { classroom, authUser } = get();

    // If cloud UUID child + signed in, allow linking to ANY real teacher class code in EU DB
    if (authUser && isUuid(childId)) {
      void linkCloudChildByClassCode(childId, code).then(async (res) => {
        if (res.ok) {
          await get().refreshCloudState();
        }
      });
      if (code === classroom.classCode.toUpperCase()) {
        set((state) => ({
          children: state.children.map((c) =>
            c.id === childId ? { ...c, classroomId: classroom.id } : c,
          ),
        }));
        persistState(snapshotPersisted(get()));
      }
      return { ok: true };
    }

    if (code !== classroom.classCode.toUpperCase()) {
      return { ok: false, error: `Class code "${code || 'empty'}" not found. Try ${classroom.classCode}.` };
    }
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId ? { ...c, classroomId: classroom.id } : c,
      ),
    }));
    persistState(snapshotPersisted(get()));
    return { ok: true };
  },

  unlinkChildFromClass: (childId) => {
    set((state) => ({
      children: state.children.map((c) => (c.id === childId ? { ...c, classroomId: null } : c)),
    }));
    persistState(snapshotPersisted(get()));

    if (get().authUser && isUuid(childId)) {
      void unlinkCloudChildFromClass(childId, get().cloudFamilyId);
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
    persistState(snapshotPersisted(get()));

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
    persistState(snapshotPersisted(get()));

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
    persistState(snapshotPersisted(get()));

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
    persistState(snapshotPersisted(get()));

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

  setClassReleaseStatus: (levelId, status, releaseAt = null) => {
    const resolvedReleaseAt = status === 'scheduled' ? releaseAt ?? '2026-10-14T08:00:00Z' : null;
    set((state) => {
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status: 'locked',
        releaseAt: null,
        completedCount: 0,
        playingCount: 0,
      };
      return {
        classroom: {
          ...state.classroom,
          releases: {
            ...state.classroom.releases,
            [levelId]: {
              ...existing,
              status,
              releaseAt: resolvedReleaseAt,
            },
          },
        },
      };
    });
    persistState(snapshotPersisted(get()));

    const cid = get().classroom.id;
    if (get().authUser && isUuid(cid)) {
      void upsertCloudLevelRelease(cid, levelId, status, resolvedReleaseAt);
    }
  },

  awardLaurelPoints: (studentId, skillName, points = 1, note) => {
    const state = get();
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

    set((s) => ({
      classroom: {
        ...s.classroom,
        students: s.classroom.students.map((st) =>
          st.id === studentId ? { ...st, laurelPoints: st.laurelPoints + points } : st,
        ),
      },
      children: s.children.map((c) =>
        student.linkedChildId && c.id === student.linkedChildId
          ? { ...c, laurelPoints: c.laurelPoints + points }
          : c,
      ),
      laurelEvents: [newEvent, ...s.laurelEvents],
      classStoryPosts: [newPost, ...s.classStoryPosts],
    }));
    persistState(snapshotPersisted(get()));

    if (state.authUser && isUuid(state.classroom.id) && isUuid(student.linkedChildId ?? student.id)) {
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
    if (!trimmed) return;
    const { classroom, authUser } = get();
    set((s) => ({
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
    }));
    persistState(snapshotPersisted(get()));

    if (authUser && isUuid(classroom.id)) {
      void postCloudClassStory(classroom.id, classroom.teacherDisplayName, trimmed);
    }
  },

  updateFamilySettings: (patch) => {
    set((s) => ({ family: { ...s.family, ...patch } }));
    persistState(snapshotPersisted(get()));

    const fid = get().cloudFamilyId;
    if (get().authUser && fid) {
      void updateCloudFamilySettings(fid, patch);
    }
  },

  toggleSoundMuted: () => {
    set((s) => ({ soundMuted: !s.soundMuted }));
    persistState(snapshotPersisted(get()));
  },

  unlockParentGate: () => set({ parentGateUnlocked: true }),
  lockParentGate: () => set({ parentGateUnlocked: false }),

  resetDemoData: () => {
    set({ ...DEFAULT_PERSISTED, parentGateUnlocked: false });
    persistState(DEFAULT_PERSISTED);
  },
}));
